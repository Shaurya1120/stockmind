package ai.stockmind;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.Map;
import org.springframework.web.bind.annotation.*;
import static ai.stockmind.SecurityConfig.*;

@RestController
@RequestMapping("/api/v1/intelligence")
public class IntelligenceController {
    private final Intelligence intelligence;
    public IntelligenceController(Intelligence intelligence) { this.intelligence=intelligence; }
    @GetMapping("/forecast") public Object forecast() { require("ADMIN","WAREHOUSE","SALES"); return intelligence.forecast(actor().org()); }
    @GetMapping("/history") public Object history(@RequestParam(required=false) Long product, @RequestParam(required=false) Long warehouse) {
        require("ADMIN","WAREHOUSE","SALES");
        return intelligence.history(actor().org(),product,warehouse);
    }
    @GetMapping("/config") public Object config() { return Map.of("configured",intelligence.configured()); }
    public record Question(@NotBlank @Size(max=1000) String question) {}
    @PostMapping("/facts") public Object facts(@Valid @RequestBody Question q){require("ADMIN","WAREHOUSE","SALES");return intelligence.facts(q.question());}
    @PostMapping("/ask") public Object ask(@Valid @RequestBody Question q) { require("ADMIN","WAREHOUSE","SALES"); return intelligence.ask(q.question()); }
    @PostMapping("/scan") public void scan() { require("ADMIN"); intelligence.scan(actor().org(),"MANUAL"); }
    public record Schedule(boolean enabled) {}
    @GetMapping("/schedule") public Object schedule() { require("ADMIN"); return Map.of("enabled",intelligence.scheduledEnabled(actor().org())); }
    @PostMapping("/schedule") public void schedule(@RequestBody Schedule s) { intelligence.setScheduled(s.enabled()); }
    @GetMapping("/compare/{product}") public Object compare(@PathVariable long product) { return intelligence.compare(product); }
    @GetMapping("/weights") public Object weights() { require("ADMIN","WAREHOUSE","SALES"); return intelligence.weights(actor().org()); }
    @PostMapping("/weights") public void weights(@RequestBody Intelligence.Weights w) { intelligence.setWeights(w); }
}
