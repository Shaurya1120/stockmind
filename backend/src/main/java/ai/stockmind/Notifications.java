package ai.stockmind;

import com.fasterxml.jackson.databind.ObjectMapper;
import io.jsonwebtoken.Jwts;
import javax.crypto.SecretKey;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.socket.*;
import org.springframework.web.socket.config.annotation.*;
import org.springframework.web.socket.handler.TextWebSocketHandler;
import org.springframework.web.socket.handler.ConcurrentWebSocketSessionDecorator;
import org.springframework.transaction.support.*;
import static ai.stockmind.SecurityConfig.*;

@Configuration
@EnableWebSocket
class SocketConfig implements WebSocketConfigurer {
    private final Notifications notifications;
    private final String origin;
    SocketConfig(Notifications notifications,@org.springframework.beans.factory.annotation.Value("${stockmind.origin}") String origin) {
        this.notifications=notifications; this.origin=origin;
    }
    @Override public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        registry.addHandler(notifications,"/ws/notifications").setAllowedOrigins(origin);
    }
}

@RestController
public class Notifications extends TextWebSocketHandler {
    private final Map<String,Long> organizations=new ConcurrentHashMap<>();
    private final Map<String,Date> expirations=new ConcurrentHashMap<>();
    private final Map<String,WebSocketSession> sessions=new ConcurrentHashMap<>();
    private final JdbcTemplate db;
    private final SecretKey key;
    private final ObjectMapper json;
    public Notifications(JdbcTemplate db,SecretKey key,ObjectMapper json) { this.db=db; this.key=key; this.json=json; }
    @Override public void afterConnectionEstablished(WebSocketSession session) {
        session.setTextMessageSizeLimit(8192);
    }
    @Override protected void handleTextMessage(WebSocketSession session,TextMessage message) throws Exception {
        if(organizations.containsKey(session.getId())) return;
        try {
            String token=json.readTree(message.getPayload()).path("token").asText();
            var claims=Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
            long id=Long.parseLong(claims.getSubject());
            var rows=db.queryForList("SELECT org_id,role FROM users WHERE id=?",id);
            if(rows.isEmpty() || "SUPPLIER".equals(rows.get(0).get("role"))) throw new IllegalArgumentException();
            long org=((Number)rows.get(0).get("org_id")).longValue();
            sessions.put(session.getId(),new ConcurrentWebSocketSessionDecorator(session,5000,16384));
            expirations.put(session.getId(),claims.getExpiration());
            organizations.put(session.getId(),org);
        } catch(Exception ex) { session.close(CloseStatus.POLICY_VIOLATION); }
    }
    @Override public void afterConnectionClosed(WebSocketSession session,CloseStatus status) {
        organizations.remove(session.getId()); sessions.remove(session.getId()); expirations.remove(session.getId());
    }
    public void publish(long org,String message) {
        db.update("INSERT INTO notifications(org_id,message) VALUES(?,?)",org,message);
        if(TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override public void afterCommit() { broadcast(org); }
            });
        } else broadcast(org);
    }
    private void broadcast(long org) {
        organizations.forEach((id,value)->{
            if(value==org) {
                var session=sessions.get(id);
                if(session!=null) try {
                    if(expirations.get(id)==null || expirations.get(id).before(new Date())) { session.close(CloseStatus.POLICY_VIOLATION); return; }
                    session.sendMessage(new TextMessage("{\"type\":\"notifications_updated\"}"));
                }
                catch(Exception ignored) { organizations.remove(id); sessions.remove(id); }
            }
        });
    }
    @GetMapping("/api/v1/notifications") public Object list() {
        require("ADMIN","WAREHOUSE","SALES");
        return db.queryForList("SELECT id,message,created_at FROM notifications WHERE org_id=? ORDER BY id DESC LIMIT 30",actor().org());
    }
}
