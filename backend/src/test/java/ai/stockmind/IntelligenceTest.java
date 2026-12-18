package ai.stockmind;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class IntelligenceTest {
    @Test void reorderUsesLeadDemandAndSafetyStock() {
        assertEquals(15,Intelligence.reorder(4.5,5,7,15));
        assertEquals(0,Intelligence.reorder(1,2,3,20));
    }
    @Test void coverageHandlesZeroSales() {
        assertEquals(5,Intelligence.coverage(2,10));
        assertEquals(0,Intelligence.coverage(0,10));
    }
}
