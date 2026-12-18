package ai.stockmind;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name="products")
public class ProductEntity {
    @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
    @Column(name="org_id",nullable=false) public long organizationId;
    @Column(nullable=false) public String sku;
    @Column(nullable=false) public String name;
    @Column(nullable=false) public String category;
    @Column(nullable=false) public BigDecimal cost;
    @Column(nullable=false) public BigDecimal price;
    @Column(name="threshold_qty",nullable=false) public int threshold;
    @Column(nullable=false) public boolean archived;
    @Column(name="image_url") public String imageUrl;
}
