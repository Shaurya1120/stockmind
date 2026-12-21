package ai.stockmind;

import java.util.*;
import java.util.concurrent.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.server.ResponseStatusException;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@EnabledIfEnvironmentVariable(named="MYSQL_TEST_URL",matches=".+")
class ConcurrentOrderTest {
    @DynamicPropertySource static void properties(DynamicPropertyRegistry r) {
        r.add("spring.datasource.url",()->System.getenv("MYSQL_TEST_URL"));
        r.add("spring.datasource.username",()->System.getenv().getOrDefault("MYSQL_TEST_USER","stockmind"));
        r.add("spring.datasource.password",()->System.getenv("MYSQL_TEST_PASSWORD"));
        r.add("stockmind.jwt-secret",()->"integration-test-only-secret-at-least-32-characters");
        r.add("stockmind.demo",()->"false");
        r.add("stockmind.gemini-key",()->"");
    }
    @Autowired JdbcTemplate db;
    @Autowired Operations ops;
    @Autowired TransactionTemplate tx;
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Test void onlyOneConcurrentOrderCanReserveTheLastUnit() throws Exception {
        long[] ids=tx.execute(s->{
            db.update("INSERT INTO organizations(name) VALUES(?)","Concurrency test "+UUID.randomUUID());
            long org=id();
            db.update("INSERT INTO warehouses(org_id,name,location,capacity) VALUES(?,'Test','Test',10)",org); long warehouse=id();
            db.update("INSERT INTO customers(org_id,name) VALUES(?,'Test')",org); long customer=id();
            db.update("INSERT INTO products(org_id,sku,name,category,cost,price) VALUES(?,'TEST','Test','Test',1,2)",org); long product=id();
            db.update("INSERT INTO inventory(org_id,product_id,warehouse_id,quantity,reserved) VALUES(?,?,?,1,0)",org,product,warehouse);
            return new long[]{org,warehouse,customer,product};
        });
        var barrier=new CyclicBarrier(2);
        var pool=Executors.newFixedThreadPool(2);
        Callable<Boolean> reserve=()->{
            var actor=new SecurityConfig.Actor(1,ids[0],"test","ADMIN");
            SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(actor,null));
            try {
                barrier.await(10,TimeUnit.SECONDS);
                ops.order(new Operations.NewOrder(ids[2],ids[1],List.of(new Operations.OrderLine(ids[3],1))));
                return true;
            } catch(ResponseStatusException ex) {
                assertEquals(409,ex.getStatusCode().value()); return false;
            } finally { SecurityContextHolder.clearContext(); }
        };
        try {
            var a=pool.submit(reserve); var b=pool.submit(reserve);
            assertNotEquals(a.get(20,TimeUnit.SECONDS),b.get(20,TimeUnit.SECONDS));
            assertEquals(1,db.queryForObject("SELECT reserved FROM inventory WHERE org_id=?",Integer.class,ids[0]));
            assertEquals(1,db.queryForObject("SELECT COUNT(*) FROM orders WHERE org_id=?",Integer.class,ids[0]));
        } finally { pool.shutdownNow(); }
    }
    long id() { return db.queryForObject("SELECT LAST_INSERT_ID()",Long.class); }
    @Test void authenticatedWorkflowAndTenantIsolation() throws Exception {
        String email="admin-"+UUID.randomUUID()+"@example.com", password="IntegrationTest123!";
        send("/auth/register",Map.of("organization","Test workspace","name","Test Admin","email",email,"password",password),null,200);
        send("/auth/login",Map.of("email",email,"password","wrong"),null,401);
        String token=json.readTree(send("/auth/login",Map.of("email",email,"password",password),null,200)).path("token").asText();
        send("/products",Map.of("name","Test Mouse","category","Electronics","cost",10,"price",20,"threshold",5),token,200);
        var products=json.readTree(mvc.perform(get("/api/v1/records/products").header("Authorization","Bearer "+token)).andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
        long product=products.get(0).path("id").asLong();
        send("/directory/warehouses",Map.of("name","Test Warehouse","detail","Test City","number",100),token,200);
        send("/directory/customers",Map.of("name","Test Customer","detail","test@example.com","number",1),token,200);
        long warehouse=db.queryForObject("SELECT MAX(id) FROM warehouses WHERE name='Test Warehouse'",Long.class);
        long customer=db.queryForObject("SELECT MAX(id) FROM customers WHERE name='Test Customer'",Long.class);
        send("/inventory/adjust",Map.of("productId",product,"warehouseId",warehouse,"delta",3,"reason","Test opening"),token,200);
        String result=send("/orders",Map.of("customerId",customer,"warehouseId",warehouse,"items",List.of(Map.of("productId",product,"quantity",2))),token,200);
        long order=json.readTree(result).path("id").asLong();
        send("/orders",Map.of("customerId",customer,"warehouseId",warehouse,"items",List.of(Map.of("productId",product,"quantity",2))),token,409);
        mvc.perform(get("/api/v1/documents/invoice/"+order).header("Authorization","Bearer "+token)).andExpect(status().isOk()).andExpect(content().contentType(MediaType.APPLICATION_PDF));
        send("/orders/"+order+"/status",Map.of("status","CANCELLED"),token,200);
        send("/directory/suppliers",Map.of("name","Test Supplier","detail","supply@example.com","number",3),token,200);
        long supplier=db.queryForObject("SELECT MAX(id) FROM suppliers WHERE name='Test Supplier'",Long.class);
        send("/quotes",Map.of("supplierId",supplier,"productId",product,"cost",10,"minimum",1),token,200);
        send("/intelligence/scan",Map.of(),token,200);
        long recommendation=db.queryForObject("SELECT id FROM recommendations WHERE product_id=? AND status='PENDING'",Long.class,product);
        send("/recommendations/"+recommendation+"/status",Map.of("status","APPROVED"),token,200);
        long purchase=db.queryForObject("SELECT id FROM purchase_orders WHERE product_id=?",Long.class,product);
        for(String status:List.of("APPROVED","SENT","ACCEPTED","IN_TRANSIT","RECEIVED"))
            send("/procurement/"+purchase+"/status",Map.of("status",status),token,200);
        send("/procurement/"+purchase+"/status",Map.of("status","RECEIVED"),token,200);
        assertEquals(5,db.queryForObject("SELECT quantity FROM inventory WHERE product_id=? AND warehouse_id=?",Integer.class,product,warehouse));
        send("/directory/warehouses",Map.of("name","Second","detail","City","number",100),token,200);
        long destination=db.queryForObject("SELECT MAX(id) FROM warehouses WHERE name='Second'",Long.class);
        send("/transfers",Map.of("from",warehouse,"to",destination,"product",product,"quantity",2),token,200);
        long transfer=db.queryForObject("SELECT id FROM transfers WHERE product_id=?",Long.class,product);
        for(String stage:List.of("APPROVED","IN_TRANSIT","RECEIVED"))
            send("/transfers/"+transfer+"/status",Map.of("status",stage),token,200);
        assertEquals(3,db.queryForObject("SELECT quantity FROM inventory WHERE product_id=? AND warehouse_id=?",Integer.class,product,warehouse));
        assertEquals(2,db.queryForObject("SELECT quantity FROM inventory WHERE product_id=? AND warehouse_id=?",Integer.class,product,destination));
        send("/procurement",Map.of("supplierId",supplier,"warehouseId",warehouse,"productId",product,"quantity",2),token,200);
        long direct=db.queryForObject("SELECT MAX(id) FROM purchase_orders WHERE product_id=?",Long.class,product);
        send("/procurement/"+direct+"/status",Map.of("status","RECEIVED"),token,200);
        send("/procurement/"+direct+"/status",Map.of("status","RECEIVED"),token,200);
        assertEquals(5,db.queryForObject("SELECT quantity FROM inventory WHERE product_id=? AND warehouse_id=?",Integer.class,product,warehouse));
        send("/auth/demo",Map.of(),null,401);
        send("/auth/demo/reset",Map.of("confirm",true),token,403);
        String practice=json.readTree(send("/auth/demo",Map.of(),token,200)).path("token").asText();
        send("/auth/demo/reset",Map.of("confirm",false),practice,400);
        send("/auth/demo/reset",Map.of("confirm",true),practice,200);
        assertEquals(5,db.queryForObject("SELECT quantity FROM inventory WHERE product_id=? AND warehouse_id=?",Integer.class,product,warehouse));
        String demo=json.readTree(send("/auth/demo",Map.of(),token,200)).path("email").asText();
        assertEquals(demo,json.readTree(send("/auth/demo",Map.of(),token,200)).path("email").asText());
        long org=db.queryForObject("SELECT org_id FROM users WHERE email=?",Long.class,demo);
        assertEquals(10,db.queryForObject("SELECT COUNT(*) FROM products WHERE org_id=?",Integer.class,org));
        assertEquals(2,db.queryForObject("SELECT COUNT(*) FROM warehouses WHERE org_id=?",Integer.class,org));
        assertEquals(3,db.queryForObject("SELECT COUNT(*) FROM suppliers WHERE org_id=?",Integer.class,org));
        assertEquals(24,db.queryForObject("SELECT COUNT(*) FROM orders WHERE org_id=?",Integer.class,org));
        assertTrue(db.queryForList("SELECT i.id FROM inventory i LEFT JOIN stock_movements m ON m.inventory_id=i.id WHERE i.org_id=? GROUP BY i.id,i.quantity HAVING i.quantity<>SUM(m.delta_qty)",org).isEmpty());
        send("/intelligence/schedule",Map.of("enabled",false),token,200);
        send("/intelligence/ask",Map.of("question","What needs stock?"),token,503);
        String email2="other-"+UUID.randomUUID()+"@example.com";
        send("/auth/register",Map.of("organization","Other","name","Other Admin","email",email2,"password",password),null,200);
        String token2=json.readTree(send("/auth/login",Map.of("email",email2,"password",password),null,200)).path("token").asText();
        send("/orders/"+order+"/status",Map.of("status","CANCELLED"),token2,404);
    }
    String send(String path,Object body,String token,int expected) throws Exception {
        var req=post("/api/v1"+path).contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsBytes(body));
        if(token!=null) req.header("Authorization","Bearer "+token);
        return mvc.perform(req).andExpect(status().is(expected)).andReturn().getResponse().getContentAsString();
    }
}
