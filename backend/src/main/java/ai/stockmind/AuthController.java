package ai.stockmind;

import io.jsonwebtoken.Jwts;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
import javax.crypto.SecretKey;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;

@RestController
@RequestMapping("/api/v1")
public class AuthController {
    private final JdbcTemplate db;
    private final PasswordEncoder passwords;
    private final SecretKey key; private final DemoSeed demo;
    public AuthController(JdbcTemplate db, PasswordEncoder passwords, SecretKey key, DemoSeed demo) { this.demo=demo;
        this.db=db; this.passwords=passwords; this.key=key;
    }
    public record Login(@Email @NotBlank String email, @NotBlank @Size(max=100) String password) {}
    @GetMapping("/health") public Map<String,String> health() { try { db.queryForObject("SELECT 1",Integer.class); return Map.of("status","UP"); } catch(org.springframework.dao.DataAccessException ex) { throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"Database unavailable"); } }
    @PostMapping("/auth/login") public Map<String,Object> login(@Valid @RequestBody Login input) {
        var rows=db.queryForList("SELECT id,org_id,email,name,role,password_hash FROM users WHERE email=?",input.email().trim().toLowerCase(Locale.ROOT));
        if (rows.isEmpty() || !passwords.matches(input.password(),(String)rows.get(0).get("password_hash")))
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Invalid email or password");
        return session(rows.get(0));
    }
    public record Reset(@AssertTrue boolean confirm) {}
    @PostMapping("/auth/demo/reset") public void resetDemo(@Valid @RequestBody Reset input) { demo.reset(); }
    @PostMapping("/auth/demo") public Object openDemo() {
        SecurityConfig.require("ADMIN");
        if(fictional(SecurityConfig.actor().id())) throw new ResponseStatusException(HttpStatus.CONFLICT,"Already in demo");
        long id=demo.open(SecurityConfig.actor().id());
        return session(db.queryForMap("SELECT id,name,email,role FROM users WHERE id=?",id));
    }
    boolean fictional(Object id) {
        return db.queryForObject("SELECT COUNT(*) FROM users u JOIN users d ON d.org_id=u.org_id JOIN demo_accounts a ON a.demo_id=d.id WHERE u.id=?",Integer.class,id)>0;
    }
    private Map<String,Object> session(Map<String,Object> u) {
        String token=Jwts.builder().subject(u.get("id").toString()).issuedAt(new Date()).expiration(new Date(System.currentTimeMillis()+3600000)).signWith(key).compact();
        return Map.of("demo",fictional(u.get("id")),"token",token,"name",u.get("name"),"email",u.get("email"),"role",u.get("role"));
    }
    @GetMapping("/auth/me") public Object me() {
        var a=SecurityConfig.actor();
        String name=db.queryForObject("SELECT name FROM users WHERE id=? AND org_id=?",String.class,a.id(),a.org());
        return Map.of("demo",fictional(a.id()),"id",a.id(),"org",a.org(),"email",a.email(),"role",a.role(),"name",name);
    }
    public record Registration(@NotBlank @Size(max=160) String organization,@NotBlank @Size(max=120) String name,@Email @NotBlank @Size(max=190) String email,@NotBlank @Size(min=12,max=72) String password) {}
    @Transactional @PostMapping("/auth/register") public void register(@Valid @RequestBody Registration r) {
        String email=r.email().trim().toLowerCase(Locale.ROOT);
        if(db.queryForObject("SELECT COUNT(*) FROM users WHERE email=?",Long.class,email)>0) throw new ResponseStatusException(HttpStatus.CONFLICT,"Email already registered");
        db.update("INSERT INTO organizations(name) VALUES(?)",r.organization());
        long org=db.queryForObject("SELECT LAST_INSERT_ID()",Long.class);
        db.update("INSERT INTO users(org_id,email,password_hash,role,name) VALUES(?,?,?,'ADMIN',?)",org,email,passwords.encode(r.password()),r.name());
    }
    public record Invite(@NotBlank @Size(max=120) String name,@Email @NotBlank String email,@NotBlank @Size(min=12,max=72) String password,@NotBlank @Pattern(regexp="ADMIN|WAREHOUSE|SALES|SUPPLIER") String role,Long supplierId) {}
    @Transactional @PostMapping("/users") public void createUser(@Valid @RequestBody Invite r) {
        SecurityConfig.require("ADMIN");
        long org=SecurityConfig.actor().org();
        if("SUPPLIER".equals(r.role()) && (r.supplierId()==null || db.queryForObject("SELECT COUNT(*) FROM suppliers WHERE id=? AND org_id=?",Long.class,r.supplierId(),org)!=1))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Select an organization supplier");
        String email=r.email().trim().toLowerCase(Locale.ROOT);
        if(db.queryForObject("SELECT COUNT(*) FROM users WHERE email=?",Long.class,email)>0) throw new ResponseStatusException(HttpStatus.CONFLICT,"Email already registered");
        db.update("INSERT INTO users(org_id,email,password_hash,role,name) VALUES(?,?,?,?,?)",org,email,passwords.encode(r.password()),r.role(),r.name());
        long id=db.queryForObject("SELECT LAST_INSERT_ID()",Long.class);
        if("SUPPLIER".equals(r.role())) db.update("INSERT INTO user_suppliers(user_id,supplier_id) VALUES(?,?)",id,r.supplierId());
        db.update("INSERT INTO audit_logs(org_id,actor,action) VALUES(?,?,?)",org,SecurityConfig.actor().email(),"User created #"+id);
    }
}
