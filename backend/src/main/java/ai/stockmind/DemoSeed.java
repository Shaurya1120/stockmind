package ai.stockmind;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@ConditionalOnProperty(name="stockmind.demo",havingValue="true")
public class DemoSeed implements ApplicationRunner {
    private final JdbcTemplate db;
    private final PasswordEncoder passwords;
    public DemoSeed(JdbcTemplate db,PasswordEncoder passwords) { this.db=db; this.passwords=passwords; }
    @Override @Transactional public void run(ApplicationArguments args) {
        if(db.queryForObject("SELECT COUNT(*) FROM organizations WHERE name='Northstar Electronics Demo'",Long.class)>0) return;
        db.update("INSERT INTO organizations(name) VALUES('Northstar Electronics Demo')");
        long org=id();
        String hash=passwords.encode("StockMindDemo2026!");
        for(String role:List.of("ADMIN","WAREHOUSE","SUPPLIER","SALES"))
            db.update("INSERT INTO users(org_id,email,password_hash,role,name) VALUES(?,?,?,?,?)",org,role.toLowerCase(Locale.ROOT)+"@stockmind.demo",hash,role,role.substring(0,1)+role.substring(1).toLowerCase(Locale.ROOT)+" User");
        List<Long> warehouses=new ArrayList<>(),products=new ArrayList<>(),suppliers=new ArrayList<>(),customers=new ArrayList<>();
        String[] cities={"Mumbai","Bengaluru","Delhi"};
        for(String city:cities) {
            db.update("INSERT INTO warehouses(org_id,name,location,capacity) VALUES(?,?,?,?)",org,city+" Distribution",city,25000);
            warehouses.add(id());
        }
        String[] types={"Wireless Headphones","USB-C Dock","Mechanical Keyboard","Portable SSD","Studio Monitor","Power Bank","Wireless Mouse","HD Webcam"};
        for(int i=0;i<64;i++) {
            String name=types[i%types.length]+" "+(char)('A'+i/types.length);
            db.update("INSERT INTO products(org_id,sku,name,category,cost,price,threshold_qty) VALUES(?,?,?,?,?,?,?)",org,String.format("NS-%04d",i+1),name, i%8<2?"Audio & connectivity":"Electronics",350+i*37,550+i*48,15);
            long product=id(); products.add(product);
            for(int j=0;j<3;j++) {
                int qty=i%9==0?3+j:50+(i*31+j*47)%300;
                db.update("INSERT INTO inventory(org_id,product_id,warehouse_id,quantity,reserved) VALUES(?,?,?,?,0)",org,product,warehouses.get(j),qty);
                long inv=id();
                db.update("INSERT INTO stock_movements(org_id,inventory_id,delta_qty,reason) VALUES(?,?,?,'Opening balance')",org,inv,qty);
            }
        }
        for(int i=0;i<10;i++) {
            db.update("INSERT INTO suppliers(org_id,name,email,lead_days,reliability,fulfillment) VALUES(?,?,?,?,?,?)",org,"Partner Electronics "+(i+1),"supply"+i+"@example.com",3+i,90+i,91+i);
            long supplier=id(); suppliers.add(supplier);
            for(int j=0;j<products.size();j++) db.update("INSERT INTO supplier_products(supplier_id,product_id,cost,min_qty) VALUES(?,?,?,1)",supplier,products.get(j),350+j*37+i*5);
        }
        db.update("INSERT INTO user_suppliers(user_id,supplier_id) SELECT id,? FROM users WHERE org_id=? AND role='SUPPLIER'",suppliers.get(0),org);
        for(int i=0;i<35;i++) {
            db.update("INSERT INTO customers(org_id,name,email) VALUES(?,?,?)",org,"Retail Partner "+(i+1),"retail"+i+"@example.com"); customers.add(id());
        }
        Random random=new Random(42);
        for(int day=89;day>=0;day--) for(int n=0;n<2+random.nextInt(5);n++) {
            int p=random.nextInt(64), qty=1+random.nextInt(5);
            BigDecimal price=BigDecimal.valueOf(550+p*48),cost=BigDecimal.valueOf(350+p*37);
            db.update("INSERT INTO orders(org_id,customer_id,warehouse_id,status,total,created_at) VALUES(?,?,?,'DELIVERED',?,?)",org,customers.get(random.nextInt(35)),warehouses.get(random.nextInt(3)),price.multiply(BigDecimal.valueOf(qty)),LocalDateTime.now().minusDays(day));
            db.update("INSERT INTO order_items(order_id,product_id,quantity,unit_price,unit_cost) VALUES(?,?,?,?,?)",id(),products.get(p),qty,price,cost);
        }
        for(int i=0;i<3;i++) db.update("INSERT INTO purchase_orders(org_id,supplier_id,warehouse_id,product_id,quantity,unit_cost,status) VALUES(?,?,?,?,?,?, 'PENDING_APPROVAL')",org,suppliers.get(i),warehouses.get(i),products.get(i*9),100,350+i*9*37);
        for(int i=1;i<=3;i++) {
            int qty=i*2;
            BigDecimal price=BigDecimal.valueOf(550+i*48),cost=BigDecimal.valueOf(350+i*37);
            db.update("UPDATE inventory SET reserved=reserved+? WHERE org_id=? AND product_id=? AND warehouse_id=?",qty,org,products.get(i),warehouses.get(0));
            db.update("INSERT INTO orders(org_id,customer_id,warehouse_id,status,total) VALUES(?,?,?, ?,?)",org,customers.get(i),warehouses.get(0),i==1?"PROCESSING":"CONFIRMED",price.multiply(BigDecimal.valueOf(qty)));
            db.update("INSERT INTO order_items(order_id,product_id,quantity,unit_price,unit_cost) VALUES(?,?,?,?,?)",id(),products.get(i),qty,price,cost);
        }
        db.update("INSERT INTO transfers(org_id,from_warehouse,to_warehouse,product_id,quantity,status) VALUES(?,?,?,?,10,'REQUESTED')",org,warehouses.get(1),warehouses.get(2),products.get(4));
        db.update("INSERT INTO audit_logs(org_id,actor,action) VALUES(?,'system','Demo workspace initialized')",org);
    }
    long id() { return db.queryForObject("SELECT LAST_INSERT_ID()",Long.class); }
}
