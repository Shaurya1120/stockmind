package ai.stockmind;

import java.math.BigDecimal;
import java.util.*;
import jakarta.validation.constraints.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import static ai.stockmind.SecurityConfig.*;

@Service
public class Operations {
    final JdbcTemplate db;
    final ProductRepository products;
    public Operations(JdbcTemplate db,ProductRepository products) { this.db=db; this.products=products; }
    static ResponseStatusException bad(String message) { return new ResponseStatusException(HttpStatus.CONFLICT,message); }
    long count(String sql, Object... args) { return db.queryForObject(sql,Long.class,args); }
    BigDecimal money(String sql,Object... args) { return db.queryForObject(sql,BigDecimal.class,args); }
    public Object details(String kind,long id) {
        require("ADMIN","WAREHOUSE","SALES");
        long org=actor().org();
        return switch(kind){
            case "products" -> db.queryForList("SELECT w.name,m.delta_qty,m.reason,m.created_at FROM inventory i JOIN warehouses w ON w.id=i.warehouse_id JOIN stock_movements m ON m.inventory_id=i.id WHERE i.org_id=? AND i.product_id=? ORDER BY m.created_at DESC,m.id DESC LIMIT 10",org,id);
            case "orders" -> db.queryForList("SELECT action,created_at FROM audit_logs WHERE org_id=? AND (action=? OR action LIKE ?) ORDER BY id",org,"Order confirmed #"+id,"Order #"+id+" %");
            case "suppliers" -> db.queryForList("SELECT p.name,q.cost,q.min_qty FROM supplier_products q JOIN products p ON p.id=q.product_id WHERE p.org_id=? AND q.supplier_id=?",org,id);
            default -> throw bad("Unknown record type");
        };
    }
    public List<Map<String,Object>> inventoryByWarehouse() {
        long org=actor().org();
        return db.queryForList("""
            SELECT i.product_id,p.name AS product,p.sku,i.warehouse_id,w.name AS warehouse,i.quantity,i.reserved,
                   (i.quantity-i.reserved) AS available
            FROM inventory i JOIN warehouses w ON w.id=i.warehouse_id
            JOIN products p ON p.id=i.product_id
            WHERE i.org_id=? AND w.org_id=? AND p.org_id=? ORDER BY w.name,p.name
            """,org,org,org);
    }
    public List<Map<String,Object>> orderItems(long id) {
        require("ADMIN","WAREHOUSE","SALES"); owned("orders",id);
        return db.queryForList("""
            SELECT p.name,p.sku,p.category,oi.quantity,oi.unit_price,oi.unit_cost
            FROM order_items oi JOIN products p ON p.id=oi.product_id
            JOIN orders o ON o.id=oi.order_id
            WHERE o.id=? AND o.org_id=? AND p.org_id=? ORDER BY oi.id
            """,id,actor().org(),actor().org());
    }
    public List<Map<String,Object>> customerOrders(long id) {
        require("ADMIN","WAREHOUSE","SALES"); owned("customers",id);
        return db.queryForList("""
            SELECT id,status,total,created_at FROM orders
            WHERE org_id=? AND customer_id=? ORDER BY id DESC LIMIT 100
            """,actor().org(),id);
    }
    @Transactional(readOnly = true)
    public Map<String,Object> dashboard() {
        require("ADMIN","WAREHOUSE","SALES");
        long org=actor().org();
        var result=new LinkedHashMap<String,Object>();
        result.put("productCount",count("SELECT COUNT(*) FROM products WHERE org_id=? AND archived=FALSE",org));
        result.put("recent",db.queryForList("SELECT o.id,c.name,o.total,o.status FROM orders o JOIN customers c ON c.id=o.customer_id WHERE o.org_id=? ORDER BY o.id DESC LIMIT 5",org));
        result.put("inventoryValue",money("SELECT COALESCE(SUM(i.quantity*p.cost),0) FROM inventory i JOIN products p ON p.id=i.product_id WHERE i.org_id=?",org));
        result.put("revenue",money("SELECT COALESCE(SUM(total),0) FROM orders WHERE org_id=? AND status IN ('SHIPPED','DELIVERED')",org));
        result.put("profit",money("SELECT COALESCE(SUM((oi.unit_price-oi.unit_cost)*oi.quantity),0) FROM order_items oi JOIN orders o ON o.id=oi.order_id WHERE o.org_id=? AND o.status IN ('SHIPPED','DELIVERED')",org));
        result.put("activeOrders",count("SELECT COUNT(*) FROM orders WHERE org_id=? AND status IN ('CONFIRMED','PROCESSING','SHIPPED')",org));
        result.put("orderStages",db.queryForList("SELECT status,COUNT(*) AS count FROM orders WHERE org_id=? GROUP BY status",org));
        result.put("lowStock",count("SELECT COUNT(*) FROM (SELECT p.id FROM products p LEFT JOIN inventory i ON i.product_id=p.id WHERE p.org_id=? AND p.archived=FALSE GROUP BY p.id,p.threshold_qty HAVING COALESCE(SUM(i.quantity-i.reserved),0)<=p.threshold_qty) x",org));
        result.put("pending",count("SELECT COUNT(*) FROM purchase_orders WHERE org_id=? AND status='PENDING_APPROVAL'",org));
        result.put("suppliers",count("SELECT COUNT(*) FROM suppliers WHERE org_id=?",org));
        result.put("sales",db.queryForList("SELECT DATE(created_at) AS day, SUM(total) AS revenue FROM orders WHERE org_id=? AND status IN ('SHIPPED','DELIVERED') AND created_at>=DATE_SUB(CURDATE(),INTERVAL 30 DAY) GROUP BY DATE(created_at) ORDER BY day",org));
        result.put("warehouses",list("warehouses"));
        result.put("attention",db.queryForList("SELECT p.id,p.name,p.sku,p.threshold_qty,COALESCE(SUM(i.quantity-i.reserved),0) AS available FROM products p LEFT JOIN inventory i ON i.product_id=p.id WHERE p.org_id=? AND p.archived=FALSE GROUP BY p.id,p.name,p.sku,p.threshold_qty HAVING COALESCE(SUM(i.quantity-i.reserved),0)<=p.threshold_qty ORDER BY available LIMIT 8",org));
        result.put("activity",db.queryForList("SELECT action,created_at FROM audit_logs WHERE org_id=? ORDER BY id DESC LIMIT 8",org));
        return result;
    }
    public List<Map<String,Object>> list(String module) {
        if(actor().role().equals("SUPPLIER") && !module.equals("procurement")) require("ADMIN");
        String sql=switch(module) {
            case "products" -> "SELECT p.id,p.sku,p.name,p.category,p.cost,p.price,p.threshold_qty,p.image_url,p.archived,COALESCE(SUM(i.quantity-i.reserved),0) AS available FROM products p LEFT JOIN inventory i ON i.product_id=p.id WHERE p.org_id=? GROUP BY p.id ORDER BY p.id DESC";
            case "warehouses" -> "SELECT w.id,w.name,w.location,w.capacity,COALESCE(SUM(i.quantity),0) AS used,COALESCE(SUM(i.quantity-i.reserved),0) AS available,COUNT(CASE WHEN i.quantity>0 THEN 1 END) AS products,(SELECT COALESCE(SUM(m.delta_qty),0) FROM stock_movements m JOIN inventory a ON a.id=m.inventory_id WHERE a.warehouse_id=w.id AND m.delta_qty>0 AND m.reason<>'Opening balance') AS incoming,(SELECT COALESCE(-SUM(m.delta_qty),0) FROM stock_movements m JOIN inventory a ON a.id=m.inventory_id WHERE a.warehouse_id=w.id AND m.delta_qty<0) AS outgoing FROM warehouses w LEFT JOIN inventory i ON i.warehouse_id=w.id WHERE w.org_id=? GROUP BY w.id ORDER BY w.id";
            case "orders" -> "SELECT o.id,c.name AS customer,w.name AS warehouse,o.status,o.total,o.created_at FROM orders o JOIN customers c ON c.id=o.customer_id JOIN warehouses w ON w.id=o.warehouse_id WHERE o.org_id=? ORDER BY o.id DESC LIMIT 200";
            case "suppliers" -> "SELECT s.id,s.name,s.email,s.lead_days,s.reliability,s.fulfillment,(SELECT COUNT(*) FROM supplier_products q WHERE q.supplier_id=s.id) AS products FROM suppliers s WHERE s.org_id=? ORDER BY s.id";
            case "procurement" -> "SELECT p.id,s.name AS supplier,w.name AS warehouse,x.name AS product,p.quantity,p.unit_cost,p.quantity*p.unit_cost AS total,s.lead_days,p.status,p.created_at FROM purchase_orders p JOIN suppliers s ON s.id=p.supplier_id JOIN warehouses w ON w.id=p.warehouse_id JOIN products x ON x.id=p.product_id WHERE p.org_id=? ORDER BY p.id DESC";
            case "customers" -> "SELECT c.id,c.name,c.email,COUNT(o.id) AS order_count,COALESCE(SUM(CASE WHEN o.status IN ('SHIPPED','DELIVERED') THEN o.total ELSE 0 END),0) AS purchase_value,MAX(o.created_at) AS last_order_at FROM customers c LEFT JOIN orders o ON o.customer_id=c.id AND o.org_id=c.org_id WHERE c.org_id=? GROUP BY c.id,c.name,c.email ORDER BY c.id";
            case "transfers" -> "SELECT t.id,a.name AS origin,b.name AS destination,p.name AS product,t.quantity,t.status,t.created_at FROM transfers t JOIN warehouses a ON a.id=t.from_warehouse JOIN warehouses b ON b.id=t.to_warehouse JOIN products p ON p.id=t.product_id WHERE t.org_id=? ORDER BY t.id DESC";
            case "recommendations" -> "SELECT r.id,r.product_id,p.name AS product,(SELECT s.name FROM supplier_products sp JOIN suppliers s ON s.id=sp.supplier_id WHERE sp.product_id=r.product_id AND s.org_id=r.org_id ORDER BY sp.cost,s.lead_days,s.id LIMIT 1) AS supplier,r.quantity,r.status,r.created_at FROM recommendations r JOIN products p ON p.id=r.product_id WHERE r.org_id=? ORDER BY r.id DESC";
            case "audit" -> "SELECT actor,action,created_at FROM audit_logs WHERE org_id=? ORDER BY id DESC LIMIT 200";
            case "users" -> "SELECT id,name,email,role FROM users WHERE org_id=? ORDER BY id";
            case "automation" -> "SELECT id,trigger_type,recommendations_created,created_at FROM automation_runs WHERE org_id=? ORDER BY id DESC LIMIT 100";
            case "movements" -> "SELECT m.id,p.name AS product,w.name AS warehouse,m.delta_qty,m.reason,m.created_at FROM stock_movements m JOIN inventory i ON i.id=m.inventory_id JOIN products p ON p.id=i.product_id JOIN warehouses w ON w.id=i.warehouse_id WHERE m.org_id=? ORDER BY m.created_at DESC,m.id DESC LIMIT 200";
            default -> throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        };
        if (module.equals("audit") || module.equals("users") || module.equals("automation")) require("ADMIN");
        if(actor().role().equals("SUPPLIER")) {
            sql=sql.replace("WHERE p.org_id=? ORDER BY","WHERE p.org_id=? AND p.status<>'PENDING_APPROVAL' AND p.supplier_id IN (SELECT supplier_id FROM user_suppliers WHERE user_id=?) ORDER BY");
            return db.queryForList(sql,actor().org(),actor().id());
        }
        var records=db.queryForList(sql,actor().org());
        if(module.equals("orders") && !records.isEmpty()){
            Map<Long,List<String>> lines=new HashMap<>();
            long first=((Number)records.get(records.size()-1).get("id")).longValue();
            for(var line:db.queryForList("SELECT l.order_id,p.name,l.quantity FROM order_items l JOIN orders o ON o.id=l.order_id JOIN products p ON p.id=l.product_id WHERE o.org_id=? AND o.id>=? ORDER BY l.id",actor().org(),first)){
                long order=((Number)line.get("order_id")).longValue();
                lines.computeIfAbsent(order,k->new ArrayList<>()).add(line.get("name")+" × "+line.get("quantity"));
            }
            for(var order:records)order.put("products",String.join(", ",lines.getOrDefault(((Number)order.get("id")).longValue(),List.of())));
        }
        return records;
    }
    void audit(String action) { db.update("INSERT INTO audit_logs(org_id,actor,action) VALUES(?,?,?)",actor().org(),actor().email(),action); }
    void owned(String table,long id) {
        if (count("SELECT COUNT(*) FROM "+table+" WHERE id=? AND org_id=?",id,actor().org())!=1) throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Record not found");
    }
    public record DirectoryEntry(@NotBlank @jakarta.validation.constraints.Size(max=160) String name,@jakarta.validation.constraints.Size(max=190) String detail,@Min(1) int number) {}
    @Transactional public void directory(String kind,DirectoryEntry entry) {
        require("ADMIN"); long org=actor().org();
        switch(kind) {
            case "warehouses" -> {
                if(entry.name().length()>120 || entry.detail()==null || entry.detail().length()>160 || entry.detail().isBlank()) throw bad("Warehouse name and location are required");
                db.update("INSERT INTO warehouses(org_id,name,location,capacity) VALUES(?,?,?,?)",org,entry.name(),entry.detail(),entry.number());
            }
            case "customers" -> db.update("INSERT INTO customers(org_id,name,email) VALUES(?,?,?)",org,entry.name(),entry.detail());
            case "suppliers" -> db.update("INSERT INTO suppliers(org_id,name,email,lead_days,reliability,fulfillment) VALUES(?,?,?,?,0,0)",org,entry.name(),entry.detail(),entry.number());
            default -> throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        }
        audit("Created "+kind+": "+entry.name());
    }
    public record Quote(@Min(1) long supplierId,@Min(1) long productId,@NotNull @DecimalMin("0") BigDecimal cost,@Min(1) int minimum) {}
    @Transactional public void quote(Quote q) {
        require("ADMIN"); owned("suppliers",q.supplierId()); owned("products",q.productId());
        db.update("INSERT INTO supplier_products(supplier_id,product_id,cost,min_qty) VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE cost=VALUES(cost),min_qty=VALUES(min_qty)",q.supplierId(),q.productId(),q.cost(),q.minimum());
        audit("Supplier quotation updated");
    }
    public record Product(@NotBlank @Size(max=160) String name,@NotBlank @Size(max=80) String category,@NotNull @DecimalMin("0") BigDecimal cost,@NotNull @DecimalMin("0") BigDecimal price,@Min(0) int threshold) {}
    @Transactional public void product(Product p) {
        require("ADMIN");
        var entity=new ProductEntity();
        entity.organizationId=actor().org();
        entity.sku="SM-"+UUID.randomUUID().toString().substring(0,8).toUpperCase(Locale.ROOT);
        entity.name=p.name(); entity.category=p.category(); entity.cost=p.cost(); entity.price=p.price(); entity.threshold=p.threshold();
        products.save(entity);
        audit("Product created: "+p.name());
    }
    @Transactional public void importProducts(List<Product> items) {
        require("ADMIN");
        for(Product item:items) product(item);
    }
    @Transactional public void archive(long id) { require("ADMIN"); owned("products",id); db.update("UPDATE products SET archived=TRUE WHERE id=? AND org_id=?",id,actor().org()); audit("Product archived #"+id); }
    @Transactional public void updateProduct(long id,Product p) {
        require("ADMIN"); owned("products",id);
        db.update("UPDATE products SET name=?,category=?,cost=?,price=?,threshold_qty=? WHERE id=? AND org_id=?",p.name(),p.category(),p.cost(),p.price(),p.threshold(),id,actor().org());
        audit("Product updated #"+id);
    }
    public record Adjustment(@Min(1) long productId,@Min(1) long warehouseId,int delta,@NotBlank @jakarta.validation.constraints.Size(max=100) String reason) {}
    @Transactional public void adjust(Adjustment a) {
        require("ADMIN","WAREHOUSE"); owned("products",a.productId()); owned("warehouses",a.warehouseId());
        if(a.delta()==0) throw bad("Quantity change must be nonzero");
        db.update("INSERT IGNORE INTO inventory(org_id,product_id,warehouse_id,quantity,reserved) VALUES(?,?,?,0,0)",actor().org(),a.productId(),a.warehouseId());
        var row=db.queryForMap("SELECT id,quantity,reserved FROM inventory WHERE org_id=? AND product_id=? AND warehouse_id=? FOR UPDATE",actor().org(),a.productId(),a.warehouseId());
        if((long)((Number)row.get("quantity")).intValue()+a.delta()<((Number)row.get("reserved")).intValue()) throw bad("Adjustment would consume reserved stock");
        db.update("UPDATE inventory SET quantity=quantity+? WHERE id=?",a.delta(),row.get("id"));
        db.update("INSERT INTO stock_movements(org_id,inventory_id,delta_qty,reason) VALUES(?,?,?,?)",actor().org(),row.get("id"),a.delta(),a.reason());
        audit("Stock adjusted for product #"+a.productId());
    }
    public record OrderLine(long productId,@Min(1) int quantity) {}
    public record NewOrder(long customerId,long warehouseId,@NotEmpty List<@jakarta.validation.Valid OrderLine> items) {}
    @Transactional public long order(NewOrder input) {
        require("ADMIN","SALES"); owned("customers",input.customerId()); owned("warehouses",input.warehouseId());
        var lines=new ArrayList<>(input.items());
        lines.sort(Comparator.comparingLong(OrderLine::productId));
        Set<Long> seen=new HashSet<>();
        BigDecimal total=BigDecimal.ZERO;
        var details=new ArrayList<Object[]>();
        for (var line:lines) {
            if (!seen.add(line.productId())) throw bad("Duplicate product");
            owned("products",line.productId());
            var rows=db.queryForList("SELECT i.id,i.quantity,i.reserved,p.price,p.cost FROM inventory i JOIN products p ON p.id=i.product_id WHERE i.org_id=? AND i.product_id=? AND i.warehouse_id=? AND p.archived=FALSE FOR UPDATE",actor().org(),line.productId(),input.warehouseId());
            if (rows.isEmpty()) throw bad("Product unavailable in warehouse");
            var row=rows.get(0);
            if (((Number)row.get("quantity")).intValue()-((Number)row.get("reserved")).intValue()<line.quantity()) throw bad("Only "+(((Number)row.get("quantity")).intValue()-((Number)row.get("reserved")).intValue())+" units are available. Please reduce the quantity.");
            db.update("UPDATE inventory SET reserved=reserved+? WHERE id=?",line.quantity(),row.get("id"));
            BigDecimal price=(BigDecimal)row.get("price"), cost=(BigDecimal)row.get("cost");
            total=total.add(price.multiply(BigDecimal.valueOf(line.quantity())));
            details.add(new Object[]{line.productId(),line.quantity(),price,cost});
        }
        db.update("INSERT INTO orders(org_id,customer_id,warehouse_id,status,total) VALUES(?,?,?,'CONFIRMED',?)",actor().org(),input.customerId(),input.warehouseId(),total);
        long id=db.queryForObject("SELECT LAST_INSERT_ID()",Long.class);
        for(var d:details) db.update("INSERT INTO order_items(order_id,product_id,quantity,unit_price,unit_cost) VALUES(?,?,?,?,?)",id,d[0],d[1],d[2],d[3]);
        audit("Order confirmed #"+id); return id;
    }
    @Transactional public void orderStatus(long id,String next) {
        require("ADMIN","WAREHOUSE","SALES"); owned("orders",id);
        var row=db.queryForMap("SELECT status,warehouse_id FROM orders WHERE id=? AND org_id=? FOR UPDATE",id,actor().org());
        String old=(String)row.get("status");
        if(old.equals(next)) return;
        boolean valid=switch(old) {
            case "CONFIRMED" -> Set.of("PROCESSING","CANCELLED").contains(next);
            case "PROCESSING" -> Set.of("SHIPPED","CANCELLED").contains(next);
            case "SHIPPED" -> next.equals("DELIVERED");
            default -> false;
        };
        // Staff can record an actual delivery directly. The same locked receipt
        // transaction below updates stock and prevents duplicate receipts.
        if(next.equals("RECEIVED") && !actor().role().equals("SUPPLIER")
            && Set.of("PENDING_APPROVAL","APPROVED","SENT","ACCEPTED","IN_TRANSIT").contains(old)) valid=true;
        if(!valid) throw bad("Invalid order transition");
        if(next.equals("CANCELLED") || next.equals("SHIPPED")) {
            for(var item:db.queryForList("SELECT product_id,quantity FROM order_items WHERE order_id=? ORDER BY product_id",id)) {
                var inv=db.queryForMap("SELECT id FROM inventory WHERE org_id=? AND product_id=? AND warehouse_id=? FOR UPDATE",actor().org(),item.get("product_id"),row.get("warehouse_id"));
                int qty=((Number)item.get("quantity")).intValue();
                if(next.equals("CANCELLED")) db.update("UPDATE inventory SET reserved=reserved-? WHERE id=?",qty,inv.get("id"));
                else {
                    db.update("UPDATE inventory SET reserved=reserved-?,quantity=quantity-? WHERE id=?",qty,qty,inv.get("id"));
                    db.update("INSERT INTO stock_movements(org_id,inventory_id,delta_qty,reason) VALUES(?,?,?,?)",actor().org(),inv.get("id"),-qty,"Order #"+id);
                }
            }
        }
        db.update("UPDATE orders SET status=? WHERE id=?",next,id); audit("Order #"+id+" "+next);
    }
    @Transactional public void purchaseStatus(long id,String next) {
        require("ADMIN","WAREHOUSE","SUPPLIER"); owned("purchase_orders",id);
        var row=db.queryForMap("SELECT * FROM purchase_orders WHERE id=? AND org_id=? FOR UPDATE",id,actor().org());
        String old=(String)row.get("status");
        if(actor().role().equals("SUPPLIER")) {
            if(count("SELECT COUNT(*) FROM user_suppliers WHERE user_id=? AND supplier_id=?",actor().id(),row.get("supplier_id"))!=1) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
            if(!Set.of("ACCEPTED","REJECTED","IN_TRANSIT").contains(next)) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        }
        if(old.equals(next)) return;
        if(next.equals("APPROVED") || (next.equals("REJECTED") && old.equals("PENDING_APPROVAL"))) require("ADMIN");
        boolean valid=switch(old) {
            case "PENDING_APPROVAL" -> Set.of("APPROVED","REJECTED").contains(next);
            case "APPROVED" -> next.equals("SENT");
            case "SENT" -> Set.of("ACCEPTED","REJECTED").contains(next);
            case "ACCEPTED" -> next.equals("IN_TRANSIT");
            case "IN_TRANSIT" -> next.equals("RECEIVED");
            default -> false;
        };
        if(!valid) throw bad("Invalid purchase transition");
        if(next.equals("RECEIVED")) {
            db.update("INSERT INTO inventory(org_id,product_id,warehouse_id,quantity,reserved) VALUES(?,?,?,?,0) ON DUPLICATE KEY UPDATE quantity=quantity+VALUES(quantity)",actor().org(),row.get("product_id"),row.get("warehouse_id"),row.get("quantity"));
            long inv=db.queryForObject("SELECT id FROM inventory WHERE org_id=? AND product_id=? AND warehouse_id=?",Long.class,actor().org(),row.get("product_id"),row.get("warehouse_id"));
            db.update("INSERT INTO stock_movements(org_id,inventory_id,delta_qty,reason) VALUES(?,?,?,?)",actor().org(),inv,row.get("quantity"),"Purchase #"+id);
        }
        db.update("UPDATE purchase_orders SET status=? WHERE id=?",next,id); audit("Purchase #"+id+" "+next);
    }
    public record Purchase(@Min(1) long supplierId,@Min(1) long warehouseId,@Min(1) long productId,@Min(1) int quantity) {}
    @Transactional public void purchase(Purchase p) {
        require("ADMIN"); owned("suppliers",p.supplierId()); owned("warehouses",p.warehouseId()); owned("products",p.productId());
        var quotes=db.queryForList("SELECT cost,min_qty FROM supplier_products WHERE supplier_id=? AND product_id=?",p.supplierId(),p.productId());
        if(quotes.isEmpty()) throw bad("Supplier has no quotation for this product");
        var q=quotes.get(0);
        if(p.quantity()<((Number)q.get("min_qty")).intValue()) throw bad("Quantity below supplier minimum");
        db.update("INSERT INTO purchase_orders(org_id,supplier_id,warehouse_id,product_id,quantity,unit_cost,status) VALUES(?,?,?,?,?,?,'PENDING_APPROVAL')",actor().org(),p.supplierId(),p.warehouseId(),p.productId(),p.quantity(),q.get("cost"));
        audit("Purchase created");
    }
    public record Transfer(@Min(1) long from,@Min(1) long to,@Min(1) long product,@Min(1) int quantity) {}
    @Transactional public void transfer(Transfer t) {
        require("ADMIN","WAREHOUSE"); owned("warehouses",t.from()); owned("warehouses",t.to()); owned("products",t.product());
        if(t.from()==t.to()) throw bad("Choose different warehouses");
        db.update("INSERT INTO transfers(org_id,from_warehouse,to_warehouse,product_id,quantity,status) VALUES(?,?,?,?,?,'REQUESTED')",actor().org(),t.from(),t.to(),t.product(),t.quantity());
        audit("Transfer requested");
    }
    @Transactional public void transferStatus(long id,String next) {
        require("ADMIN","WAREHOUSE"); owned("transfers",id);
        var t=db.queryForMap("SELECT * FROM transfers WHERE id=? AND org_id=? FOR UPDATE",id,actor().org());
        String old=(String)t.get("status");
        if(old.equals(next)) return;
        boolean valid=switch(old) {
            case "REQUESTED" -> Set.of("APPROVED","CANCELLED").contains(next);
            case "APPROVED" -> Set.of("IN_TRANSIT","CANCELLED").contains(next);
            case "IN_TRANSIT" -> next.equals("RECEIVED");
            default -> false;
        };
        if(!valid) throw bad("Invalid transfer transition");
        if(next.equals("APPROVED")) require("ADMIN");
        if(next.equals("IN_TRANSIT")) {
            var rows=db.queryForList("SELECT id,quantity,reserved FROM inventory WHERE org_id=? AND warehouse_id=? AND product_id=? FOR UPDATE",actor().org(),t.get("from_warehouse"),t.get("product_id"));
            int qty=((Number)t.get("quantity")).intValue();
            if(rows.isEmpty() || ((Number)rows.get(0).get("quantity")).intValue()-((Number)rows.get(0).get("reserved")).intValue()<qty) throw bad("Insufficient source stock");
            Object inv=rows.get(0).get("id");
            db.update("UPDATE inventory SET quantity=quantity-? WHERE id=?",qty,inv);
            db.update("INSERT INTO stock_movements(org_id,inventory_id,delta_qty,reason) VALUES(?,?,?,?)",actor().org(),inv,-qty,"Transfer #"+id);
        }
        if(next.equals("RECEIVED")) {
            db.update("INSERT INTO inventory(org_id,product_id,warehouse_id,quantity,reserved) VALUES(?,?,?,?,0) ON DUPLICATE KEY UPDATE quantity=quantity+VALUES(quantity)",actor().org(),t.get("product_id"),t.get("to_warehouse"),t.get("quantity"));
            long inv=db.queryForObject("SELECT id FROM inventory WHERE org_id=? AND product_id=? AND warehouse_id=?",Long.class,actor().org(),t.get("product_id"),t.get("to_warehouse"));
            db.update("INSERT INTO stock_movements(org_id,inventory_id,delta_qty,reason) VALUES(?,?,?,?)",actor().org(),inv,t.get("quantity"),"Transfer #"+id);
        }
        db.update("UPDATE transfers SET status=? WHERE id=?",next,id); audit("Transfer #"+id+" "+next);
    }
    @Transactional public void recommendationStatus(long id,String next) {
        require("ADMIN"); owned("recommendations",id);
        var r=db.queryForMap("SELECT * FROM recommendations WHERE id=? AND org_id=? FOR UPDATE",id,actor().org());
        if(!"PENDING".equals(r.get("status")) || !Set.of("APPROVED","REJECTED").contains(next)) throw bad("Invalid recommendation transition");
        if(next.equals("APPROVED")) {
            var quotes=db.queryForList("SELECT sp.supplier_id,sp.cost,sp.min_qty FROM supplier_products sp JOIN suppliers s ON s.id=sp.supplier_id WHERE sp.product_id=? AND s.org_id=? ORDER BY sp.cost,s.lead_days,s.id LIMIT 1",r.get("product_id"),actor().org());
            var locations=db.queryForList("SELECT w.id FROM warehouses w LEFT JOIN inventory i ON i.warehouse_id=w.id AND i.product_id=? WHERE w.org_id=? ORDER BY COALESCE(i.quantity-i.reserved,0),w.id LIMIT 1",r.get("product_id"),actor().org());
            if(quotes.isEmpty() || locations.isEmpty()) throw bad("A supplier quotation and warehouse are required");
            var q=quotes.get(0);
            int quantity=Math.max(((Number)r.get("quantity")).intValue(),((Number)q.get("min_qty")).intValue());
            db.update("INSERT INTO purchase_orders(org_id,supplier_id,warehouse_id,product_id,quantity,unit_cost,status) VALUES(?,?,?,?,?,?,'PENDING_APPROVAL')",actor().org(),q.get("supplier_id"),locations.get(0).get("id"),r.get("product_id"),quantity,q.get("cost"));
        }
        db.update("UPDATE recommendations SET status=? WHERE id=?",next,id);
        audit("Recommendation #"+id+" "+next);
    }
}
