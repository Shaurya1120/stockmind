package ai.stockmind;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.*;
import javax.crypto.SecretKey;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.*;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.*;
import org.springframework.web.filter.OncePerRequestFilter;

@Configuration
public class SecurityConfig {
    public record Actor(long id, long org, String email, String role) {}
    @Bean PasswordEncoder passwords() { return new BCryptPasswordEncoder(); }
    @Bean SecretKey jwtKey(@Value("${stockmind.jwt-secret}") String secret) {
        return Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
    }
    @Bean CorsConfigurationSource corsConfigurationSource(@Value("${stockmind.origin}") String origin) {
        var config = new CorsConfiguration();
        config.setAllowedOrigins(List.of(origin));
        config.setAllowedMethods(List.of("GET","POST","PUT","DELETE","OPTIONS"));
        config.setAllowedHeaders(List.of("Authorization","Content-Type"));
        var source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }
    @Bean SecurityFilterChain security(HttpSecurity http, SecretKey key, JdbcTemplate db) throws Exception {
        var filter = new OncePerRequestFilter() {
            @Override protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain) throws ServletException, IOException {
                String header = req.getHeader("Authorization");
                if (header != null && header.startsWith("Bearer ")) {
                    try {
                        String id = Jwts.parser().verifyWith(key).build().parseSignedClaims(header.substring(7)).getPayload().getSubject();
                        var actors = db.query("SELECT id,org_id,email,role FROM users WHERE id=?", (r,n) -> new Actor(r.getLong("id"),r.getLong("org_id"),r.getString("email"),r.getString("role")), Long.parseLong(id));
                        if (!actors.isEmpty()) {
                            Actor a = actors.get(0);
                            SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(a,null,List.of(new SimpleGrantedAuthority("ROLE_"+a.role()))));
                        }
                    } catch (org.springframework.dao.DataAccessException ex) { res.setStatus(503); return; } catch (RuntimeException ex) {
                        res.setStatus(401);
                        return;
                    }
                }
                chain.doFilter(req,res);
            }
        };
        return http.csrf(c -> c.disable()).cors(c -> {}).sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(a -> a.dispatcherTypeMatchers(jakarta.servlet.DispatcherType.ERROR).permitAll().requestMatchers("/","/index.html","/assets/**","/images/**","/app/**","/api/v1/auth/login","/api/v1/auth/register","/api/v1/health","/ws/notifications","/v3/api-docs/**","/swagger-ui/**","/swagger-ui.html").permitAll().anyRequest().authenticated())
            .exceptionHandling(e -> e.authenticationEntryPoint((req,res,ex) -> res.sendError(401)))
            .addFilterBefore(filter, UsernamePasswordAuthenticationFilter.class).build();
    }
    public static Actor actor() {
        return (Actor) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
    }
    public static void require(String... roles) {
        if (Arrays.stream(roles).noneMatch(r -> r.equals(actor().role()))) throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.FORBIDDEN,"Insufficient permissions");
    }
}
