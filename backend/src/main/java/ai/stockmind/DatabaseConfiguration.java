package ai.stockmind;

import javax.sql.DataSource;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.jdbc.core.JdbcTemplate;

@Configuration
class DatabaseConfiguration {
    @Bean JdbcTemplate jdbcTemplate(DataSource source, Environment env) {
        boolean postgres = env.getProperty("spring.datasource.url", "").startsWith("jdbc:postgresql:");
        return new StockJdbcTemplate(source, postgres);
    }

    /** Translates the small set of SQL constructs that differ between the supported databases. */
    static class StockJdbcTemplate extends JdbcTemplate {
        private final boolean postgres;
        StockJdbcTemplate(DataSource source, boolean postgres) { super(source); this.postgres=postgres; }

        String sql(String sql) {
            if (!postgres) return sql;
            if (sql.equals("SELECT LAST_INSERT_ID()")) return "SELECT lastval()";
            sql=sql.replace("INSERT IGNORE INTO inventory", "INSERT INTO inventory");
            if (sql.startsWith("INSERT INTO inventory") && !sql.contains("ON DUPLICATE") && sql.contains("VALUES(?,?,?,0,0)"))
                sql+=" ON CONFLICT (product_id,warehouse_id) DO NOTHING";
            if (sql.contains(" ON DUPLICATE KEY UPDATE ")) {
                String conflict;
                if (sql.startsWith("INSERT INTO supplier_products")) conflict="supplier_id,product_id";
                else if (sql.startsWith("INSERT INTO inventory")) conflict="product_id,warehouse_id";
                else if (sql.startsWith("INSERT INTO scoring_weights") || sql.startsWith("INSERT INTO automation_settings")) conflict="org_id";
                else throw new IllegalArgumentException("Unsupported upsert");
                sql=sql.replace(" ON DUPLICATE KEY UPDATE ", " ON CONFLICT ("+conflict+") DO UPDATE SET ")
                    .replaceAll("VALUES\\((\\w+)\\)", "EXCLUDED.$1");
                if (conflict.equals("product_id,warehouse_id")) sql=sql.replace("quantity=quantity+", "quantity=inventory.quantity+");
            }
            return sql.replaceAll("DATE_SUB\\((NOW\\(\\)|CURDATE\\(\\)),INTERVAL (\\d+) DAY\\)", "$1 - INTERVAL '$2 days'")
                .replace("CURDATE()", "CURRENT_DATE")
                .replace(" FROM DUAL WHERE ", " WHERE ");
        }
        @Override public int update(String sql, Object... args) { return super.update(sql(sql), args); }
        @Override public java.util.List<java.util.Map<String,Object>> queryForList(String sql, Object... args) { return super.queryForList(sql(sql), args); }
        @Override public <T> T queryForObject(String sql, Class<T> type) { return super.queryForObject(sql(sql), type); }
    }
}
