package ai.stockmind;

import java.util.*;
import java.math.BigDecimal;
import org.junit.jupiter.api.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.server.ResponseStatusException;
import static org.mockito.Mockito.*;
import static org.junit.jupiter.api.Assertions.*;

class OperationsTest {
    private final JdbcTemplate db=mock(JdbcTemplate.class);
    private final Operations ops=new Operations(db,mock(ProductRepository.class));
    @AfterEach void clear() { SecurityContextHolder.clearContext(); }
    @Test void rejectsUnauthorizedProductCreation() {
        var actor=new SecurityConfig.Actor(1,2,"sales@example.com","SALES");
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(actor,null));
        assertThrows(ResponseStatusException.class,()->ops.product(new Operations.Product("Mouse","Electronics",BigDecimal.ONE,BigDecimal.TEN,2)));
        verifyNoInteractions(db);
    }
    @Test void rejectsInvalidPurchaseTransition() {
        var actor=new SecurityConfig.Actor(1,2,"admin@example.com","ADMIN");
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(actor,null));
        when(db.queryForObject("SELECT COUNT(*) FROM purchase_orders WHERE id=? AND org_id=?",Long.class,3L,2L)).thenReturn(1L);
        when(db.queryForMap("SELECT * FROM purchase_orders WHERE id=? AND org_id=? FOR UPDATE",3L,2L)).thenReturn(Map.of("status","PENDING_APPROVAL"));
        assertThrows(ResponseStatusException.class,()->ops.purchaseStatus(3,"DELIVERED"));
        verify(db,never()).update(anyString(),any(Object[].class));
    }
}
