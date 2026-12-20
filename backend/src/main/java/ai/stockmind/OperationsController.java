package ai.stockmind;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
import ai.stockmind.Operations.Product;
import org.springframework.web.bind.annotation.*;
import static ai.stockmind.SecurityConfig.*;

@RestController
@RequestMapping("/api/v1")
public class OperationsController {
    private final Operations ops;
    public OperationsController(Operations ops) { this.ops=ops; }
    @GetMapping("/details/{kind}/{id}") public Object details(@PathVariable String kind,@PathVariable long id){return ops.details(kind,id);}
    @GetMapping("/dashboard") public Object dashboard() { return ops.dashboard(); }
    @GetMapping("/inventory/by-warehouse") public Object inventoryByWarehouse() {
        SecurityConfig.require("ADMIN","WAREHOUSE","SALES");
        return ops.inventoryByWarehouse();
    }
    @GetMapping("/orders/{id}/items") public Object orderItems(@PathVariable long id) { return ops.orderItems(id); }
    @GetMapping("/customers/{id}/orders") public Object customerOrders(@PathVariable long id) { return ops.customerOrders(id); }
    @GetMapping("/records/{module}") public Object records(@PathVariable String module) { return ops.list(module); }
    @PostMapping("/directory/{kind}") public void directory(@PathVariable String kind,@Valid @RequestBody Operations.DirectoryEntry entry) { ops.directory(kind,entry); }
    @PostMapping("/quotes") public void quote(@Valid @RequestBody Operations.Quote q) { ops.quote(q); }
    @PostMapping("/products") public void product(@Valid @RequestBody Operations.Product p) { ops.product(p); }
    public record ProductImport(@NotEmpty @Size(max=500) List<@Valid Product> items) {}
    @PostMapping("/products/import") public void importProducts(@Valid @RequestBody ProductImport input) { ops.importProducts(input.items()); }
    @PutMapping("/products/{id}") public void updateProduct(@PathVariable long id,@Valid @RequestBody Operations.Product p) { ops.updateProduct(id,p); }
    @PostMapping("/products/{id}/archive") public void archive(@PathVariable long id) { ops.archive(id); }
    @PostMapping("/inventory/adjust") public void adjust(@Valid @RequestBody Operations.Adjustment a) { ops.adjust(a); }
    @PostMapping("/orders") public Object order(@Valid @RequestBody Operations.NewOrder o) { return Map.of("id",ops.order(o)); }
    public record Status(@NotBlank String status) {}
    @PostMapping("/orders/{id}/status") public void orderStatus(@PathVariable long id,@Valid @RequestBody Status s) { ops.orderStatus(id,s.status()); }
    @PostMapping("/procurement/{id}/status") public void purchaseStatus(@PathVariable long id,@Valid @RequestBody Status s) { ops.purchaseStatus(id,s.status()); }
    @PostMapping("/procurement") public void purchase(@Valid @RequestBody Operations.Purchase p) { ops.purchase(p); }
    @PostMapping("/transfers") public void transfer(@Valid @RequestBody Operations.Transfer t) { ops.transfer(t); }
    @PostMapping("/transfers/{id}/status") public void transferStatus(@PathVariable long id,@Valid @RequestBody Status s) { ops.transferStatus(id,s.status()); }
    @PostMapping("/recommendations/{id}/status") public void recommendationStatus(@PathVariable long id,@Valid @RequestBody Status s) { ops.recommendationStatus(id,s.status()); }
}
