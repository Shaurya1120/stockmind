package ai.stockmind;

import java.net.URI;
import java.util.Map;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.env.EnvironmentPostProcessor;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;

/** Accept the standard PostgreSQL connection URI supplied by Neon. */
public class NeonUrlEnvironmentProcessor implements EnvironmentPostProcessor {
    @Override public void postProcessEnvironment(ConfigurableEnvironment environment, SpringApplication application) {
        String url=environment.getProperty("DB_URL", "");
        if (!url.startsWith("postgresql://") && !url.startsWith("postgres://")) return;
        URI uri=URI.create(url);
        String userInfo=uri.getUserInfo();
        if (userInfo==null || !userInfo.contains(":")) throw new IllegalArgumentException("DB_URL must include database credentials");
        String[] credentials=userInfo.split(":",2);
        String jdbc="jdbc:postgresql://"+uri.getRawAuthority().substring(uri.getRawAuthority().lastIndexOf('@')+1)+uri.getRawPath()
            +(uri.getRawQuery()==null?"?sslmode=require":"?"+uri.getRawQuery());
        environment.getPropertySources().addFirst(new MapPropertySource("neonConnection", Map.of(
            "spring.datasource.url",jdbc,"spring.datasource.username",credentials[0],"spring.datasource.password",credentials[1])));
    }
}
