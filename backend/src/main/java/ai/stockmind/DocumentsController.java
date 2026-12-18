package ai.stockmind;

import java.io.*;
import java.util.*;
import org.apache.pdfbox.pdmodel.*;
import org.apache.pdfbox.pdmodel.font.*;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.jdbc.core.JdbcTemplate;
import static ai.stockmind.SecurityConfig.*;

@RestController
@RequestMapping("/api/v1/documents")
public class DocumentsController {
    private final Operations ops;
    private final JdbcTemplate db;
    public DocumentsController(Operations ops,JdbcTemplate db) { this.ops=ops; this.db=db; }
    @GetMapping("/{kind}/{id}") public ResponseEntity<byte[]> download(@PathVariable String kind,@PathVariable long id) throws IOException {
        require("ADMIN","SALES","WAREHOUSE");
        List<String> lines=new ArrayList<>();
        if(kind.equals("invoice")) {
            ops.owned("orders",id);
            var order=db.queryForMap("SELECT o.status,o.total,c.name FROM orders o JOIN customers c ON c.id=o.customer_id WHERE o.id=? AND o.org_id=?",id,actor().org());
            lines.add("Customer: "+order.get("name")); lines.add("Status: "+order.get("status"));
            for(var r:db.queryForList("SELECT p.name,i.quantity,i.unit_price FROM order_items i JOIN products p ON p.id=i.product_id WHERE i.order_id=?",id))
                lines.add(r.get("name")+"  x"+r.get("quantity")+"  @ INR "+r.get("unit_price"));
            lines.add("Total: INR "+order.get("total"));
        } else if(kind.equals("purchase")) {
            ops.owned("purchase_orders",id);
            var p=db.queryForMap("SELECT s.name AS supplier,p.name AS product,po.quantity,po.unit_cost,po.status FROM purchase_orders po JOIN suppliers s ON s.id=po.supplier_id JOIN products p ON p.id=po.product_id WHERE po.id=? AND po.org_id=?",id,actor().org());
            lines.add("Supplier: "+p.get("supplier")); lines.add("Product: "+p.get("product"));
            lines.add("Quantity: "+p.get("quantity")); lines.add("Unit cost: INR "+p.get("unit_cost")); lines.add("Status: "+p.get("status"));
        } else throw new org.springframework.web.server.ResponseStatusException(HttpStatus.NOT_FOUND);
        try(var doc=new PDDocument(); var out=new ByteArrayOutputStream()) {
            PDPage page=new PDPage(); doc.addPage(page);
            var font=new PDType1Font(Standard14Fonts.FontName.HELVETICA);
            try(var content=new PDPageContentStream(doc,page)) {
                content.beginText(); content.setFont(font,16); content.newLineAtOffset(50,740);
                content.showText(kind.toUpperCase(Locale.ROOT)+" #"+id); content.setFont(font,11);
                for(String line:lines) {
                    content.newLineAtOffset(0,-22);
                    String safe=line.replaceAll("[^\\x20-\\x7E]","?");
                    content.showText(safe.substring(0,Math.min(safe.length(),100)));
                }
                content.endText();
            }
            doc.save(out);
            return ResponseEntity.ok().contentType(MediaType.APPLICATION_PDF).header(HttpHeaders.CONTENT_DISPOSITION,"attachment; filename="+kind+"-"+id+".pdf").body(out.toByteArray());
        }
    }
}
