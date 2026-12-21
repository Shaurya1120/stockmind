package ai.stockmind;


import java.time.LocalDateTime;
import java.util.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class DemoSeed {
    private final JdbcTemplate db;
    private final PasswordEncoder passwords;
    private final Intelligence intelligence;
    public DemoSeed(JdbcTemplate db,PasswordEncoder passwords,Intelligence intelligence) {
        this.db=db; this.passwords=passwords; this.intelligence=intelligence;
    }
    @Transactional public long open(long owner) {
        db.queryForObject("SELECT id FROM users WHERE id=? FOR UPDATE",Long.class,owner);
        var existing=db.queryForList("SELECT demo_id FROM demo_accounts WHERE owner_id=?",Long.class,owner);
        if(!existing.isEmpty()) return existing.get(0);
        db.update("INSERT INTO organizations(name) VALUES(?)","Northstar Electronics Demo");
        long org=id();
        db.update("INSERT INTO users(org_id,email,password_hash,role,name) VALUES(?,?,?,'ADMIN','Alex Morgan')",org,UUID.randomUUID()+"@demo.invalid",passwords.encode(UUID.randomUUID().toString()));
        long user=id();
        db.update("INSERT INTO demo_accounts(owner_id,demo_id) VALUES(?,?)",owner,user);
        populate(org);
        return user;
    }

    // Only the generated demo principal can reset its own organization.
    @Transactional public void reset() {
        SecurityConfig.require("ADMIN");
        var actor=SecurityConfig.actor();
        long org=actor.org();
        var matches=db.queryForList("SELECT u.id FROM demo_accounts d JOIN users u ON u.id=d.demo_id WHERE d.demo_id=? AND u.org_id=? FOR UPDATE",Long.class,actor.id(),org);
        if(matches.isEmpty()) throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Only the demo owner can reset sample data");
        db.queryForObject("SELECT id FROM organizations WHERE id=? FOR UPDATE",Long.class,org);
        if(db.queryForObject("SELECT COUNT(*) FROM user_suppliers us JOIN users u ON u.id=us.user_id WHERE u.org_id=?",Integer.class,org)>0)
            throw new ResponseStatusException(HttpStatus.CONFLICT,"This demo has linked supplier accounts. Reset is disabled to protect their access.");
        db.update("DELETE FROM order_items WHERE order_id IN (SELECT id FROM orders WHERE org_id=?)",org);
        db.update("DELETE FROM supplier_products WHERE product_id IN (SELECT id FROM products WHERE org_id=?)",org);
        for(String table: List.of("notifications","automation_runs","automation_settings","scoring_weights","recommendations","stock_movements","transfers","orders","purchase_orders","inventory","products","customers","suppliers","warehouses","audit_logs"))
            db.update("DELETE FROM "+table+" WHERE org_id=?",org);
        populate(org);
    }

    private void populate(long org) {
        var now=LocalDateTime.now();
        List<Long> warehouses=new ArrayList<>(),products=new ArrayList<>(),suppliers=new ArrayList<>(),customers=new ArrayList<>();
        String[] cities={"Mumbai","Bengaluru"};
        for(String city:cities) {
            db.update("INSERT INTO warehouses(org_id,name,location,capacity) VALUES(?,?,?,?)",org,city+" Distribution",city,3000);
            warehouses.add(id());
        }

        String[] names={"Wireless Headphones","USB-C Dock","Mechanical Keyboard","Portable SSD","Studio Monitor","Power Bank","Wireless Mouse","HD Webcam","Earphones","Router","Camera","Laptop","Tablet","Smartwatch","Bluetooth Speaker","Microphone","Portable SSD Pro","Wireless Mouse Mini","USB-C Dock Max","Wireless Headphones Lite"};
        String[] categories={"Audio","Connectivity","Peripherals","Storage","Displays","Power","Peripherals","Video","Audio","Connectivity","Video","Computers","Computers","Wearables","Audio","Audio","Storage","Peripherals","Connectivity","Audio"};
        int[] costs={2200,1500,3100,4400,11500,950,760,1850,520,3100,29900,48000,18600,4200,2450,3800,6800,620,2700,1200};
        names=Arrays.copyOf(names,10);
        categories=Arrays.copyOf(categories,10);
        costs=Arrays.copyOf(costs,10);
        List<Object[]> quotes=new ArrayList<>(),balances=new ArrayList<>(),items=new ArrayList<>(),audit=new ArrayList<>();
        for(int i=0;i<names.length;i++){
            db.update("INSERT INTO products(org_id,sku,name,category,cost,price,threshold_qty) VALUES(?,?,?,?,?,?,?)",org,"NS-"+(1001+i),names[i],categories[i],costs[i],costs[i]*1.3,24);
            products.add(id());
            for(int j=0;j<warehouses.size();j++)balances.add(new Object[]{org,products.get(i),warehouses.get(j),i%5==0?6+j:40+(i*31+j*47)%150});
        }
        db.batchUpdate("INSERT INTO inventory(org_id,product_id,warehouse_id,quantity,reserved) VALUES(?,?,?,?,0)",balances);
        for(String name:List.of("Arden Audio","Vista Digital","Kite Systems")){
            int i=suppliers.size();
            db.update("INSERT INTO suppliers(org_id,name,email,lead_days,reliability,fulfillment) VALUES(?,?,?,?,?,?)",org,name,"supply"+i+"@example.com",3+i,90+i,92+i);
            suppliers.add(id());
            for(int j=0;j<names.length;j++)quotes.add(new Object[]{suppliers.get(i),products.get(j),costs[j]+((i+j)%3)*50});
        }
        db.batchUpdate("INSERT INTO supplier_products(supplier_id,product_id,cost,min_qty) VALUES(?,?,?,1)",quotes);
        for(String name:List.of("Orbit Retail","Silverline","Summit Stores","Oak Labs","Delta Mobile","Maple & Co","Lumina","Pulse Retail","Bright Tech","Nova Office")){
            db.update("INSERT INTO customers(org_id,name,email) VALUES(?,?,?)",org,name,"retail"+customers.size()+"@example.com");
            customers.add(id());
        }
        // Inventory starts at the desired closing balance. Reconstruct opening stock from signed movements.
        for(int n=0;n<24;n++){
            int p=(n*7)%products.size(),q=1+(n*13%9),w=n%warehouses.size();
            String status=n<21?"DELIVERED":n==21?"SHIPPED":n==22?"PROCESSING":"CONFIRMED";
            var date=now.minusDays(Math.max(0,21-n)*40/21);
            db.update("INSERT INTO orders(org_id,customer_id,warehouse_id,status,total,created_at) VALUES(?,?,?,?,?,?)",org,customers.get(n%10),warehouses.get(w),status,costs[p]*1.3*q,date);
            long order=id();
            items.add(new Object[]{order,products.get(p),q,costs[p]*1.3,costs[p]});
            audit.add(new Object[]{org,"Demo sales","Order #"+order+" "+status,date});
            if(n>=22)db.update("UPDATE inventory SET reserved=reserved+? WHERE product_id=? AND warehouse_id=?",q,products.get(p),warehouses.get(w));
        }
        db.batchUpdate("INSERT INTO order_items(order_id,product_id,quantity,unit_price,unit_cost) VALUES(?,?,?,?,?)",items);
        for(int i=0;i<4;i++){
            int p=1+i%4;
            db.update("INSERT INTO purchase_orders(org_id,supplier_id,warehouse_id,product_id,quantity,unit_cost,status,created_at) VALUES(?,?,?,?,?,?,?,?)",org,suppliers.get(i%suppliers.size()),warehouses.get(i%warehouses.size()),products.get(p),12,costs[p]+((i+p)%3)*50,i<2?"RECEIVED":i==2?"IN_TRANSIT":"PENDING_APPROVAL",now.minusDays(10-i));
        }
        for(int i=0;i<2;i++)db.update("INSERT INTO transfers(org_id,from_warehouse,to_warehouse,product_id,quantity,status) VALUES(?,?,?,?,5,?)",org,warehouses.get(i%warehouses.size()),warehouses.get((i+1)%warehouses.size()),products.get(i+6),i==0?"RECEIVED":"REQUESTED");
        db.batchUpdate("INSERT INTO audit_logs(org_id,actor,action,created_at) VALUES(?,?,?,?)",audit);
        String movement="INSERT INTO stock_movements(org_id,inventory_id,delta_qty,reason,created_at) ";
        db.update(movement+"SELECT i.org_id,i.id,-l.quantity,CONCAT('Order #',o.id),o.created_at FROM orders o JOIN order_items l ON l.order_id=o.id JOIN inventory i ON i.product_id=l.product_id AND i.warehouse_id=o.warehouse_id WHERE o.org_id=? AND o.status IN ('DELIVERED','SHIPPED')",org);
        db.update(movement+"SELECT i.org_id,i.id,p.quantity,CONCAT('Purchase #',p.id),p.created_at FROM purchase_orders p JOIN inventory i ON i.product_id=p.product_id AND i.warehouse_id=p.warehouse_id WHERE p.org_id=? AND p.status='RECEIVED'",org);
        db.update(movement+"SELECT i.org_id,i.id,CASE WHEN t.from_warehouse=i.warehouse_id THEN -t.quantity ELSE t.quantity END,CONCAT('Transfer #',t.id),t.created_at FROM transfers t JOIN inventory i ON i.product_id=t.product_id AND i.warehouse_id IN (t.from_warehouse,t.to_warehouse) WHERE t.org_id=? AND t.status='RECEIVED'",org);
        db.update(movement+"SELECT i.org_id,i.id,i.quantity-COALESCE(SUM(m.delta_qty),0),'Opening balance',? FROM inventory i LEFT JOIN stock_movements m ON m.inventory_id=i.id WHERE i.org_id=? GROUP BY i.id,i.quantity,i.org_id",now.minusDays(90),org);
        intelligence.scan(org,"MANUAL");
    }
    long id() { return db.queryForObject("SELECT LAST_INSERT_ID()",Long.class); }
}
