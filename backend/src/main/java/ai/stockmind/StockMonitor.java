package ai.stockmind;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class StockMonitor {
    private final JdbcTemplate db;
    private final Intelligence intelligence;
    public StockMonitor(JdbcTemplate db, Intelligence intelligence) { this.db=db; this.intelligence=intelligence; }
    @Scheduled(fixedDelay=3600000) public void scan() {
        for(Long org:db.queryForList("SELECT id FROM organizations",Long.class))
            if(intelligence.scheduledEnabled(org)) intelligence.scan(org,"SCHEDULED");
    }
}
