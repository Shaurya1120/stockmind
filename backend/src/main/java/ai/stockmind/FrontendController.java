package ai.stockmind;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class FrontendController {
    @GetMapping("/app/{module}")
    public String workspace() {
        return "forward:/index.html";
    }
}
