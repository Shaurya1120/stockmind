# StockMind AI interview guide

## The problem

A shop shows ten headsets on a shelf. Two salespeople each promise eight to different customers. A spreadsheet can leave both believing the stock is theirs. StockMind checks and reserves units inside a database transaction. Purchasing staff can then see the shortage and decide what to buy.

## 60-second introduction

“I built StockMind AI to follow an electronics distributor’s stock from purchase through sale. React shows the available units at each warehouse. Spring Boot checks permissions and locks the inventory rows when someone orders. That protects the last unit when two people order at once. I calculate suggested purchases from recent sales, supplier lead time, safety stock and incoming deliveries. A person reviews the quantity and approves a draft. Gemini can explain selected business facts when configured. Database answers still work without it. My favorite demonstration is to create an order, receive a purchase and show the stock changes in the ledger. I also wrote a concurrency test that starts two orders together and checks that only one gets the last unit.”

## Five-minute walkthrough

Sign in as an admin and choose **Team & Settings → Profile → Open demo workspace**. Allow time for a cold start before the interview. Use a fresh demo for the first run. Reopening preserves your changes.

| Time | Show and explain |
|---|---|
| 0:00 | Dashboard. Point to product count, stock at cost, pending orders and products at or below threshold. Identify the fictional workspace. |
| 0:30 | Inventory. Open Wireless Headphones Lite and note availability at Mumbai. Show the warehouse breakdown and close the drawer. |
| 1:00 | Orders → Create order. Select a customer, Mumbai Distribution and one Wireless Headphones Lite. Enter more than available to show validation, then choose one. Review and confirm. Revisit Inventory and show that one unit is reserved. |
| 1:40 | Demand & Insights. Select a product and warehouse. Solid history uses shipped and delivered orders. The dashed projection is a daily average. A confirmation alone will not raise sales. |
| 2:10 | Restock Recommendations. Review the current shortage for a pending product such as Microphone. Select Approve draft. This creates a purchase awaiting a second decision. |
| 2:40 | In Suppliers, compare prices for that product. Open Supplier Selection Preferences and explain how price and delivery speed affect the score. Open Purchase Orders. On the new row choose Approve, Send order, Accept, Dispatch and Receive stock in sequence. Pause after each update. These simulate the supplier steps as admin. Check the received product in Inventory. |
| 3:45 | AI Assistant. Ask “Which products are running low?” Explain whether the response is database-only or includes Gemini. Never present the fallback as generated text. |
| 4:20 | Stock History. Find Purchase # and the positive change. Activity History records confirmation even though a physical order deduction waits until shipping. Exit demo from Profile. |

If all suggestions have been reviewed, pick a product with quotes and no open purchase. Adjust stock in Stock History with a clear reason, respecting reservations. Run a stock scan. The scan skips existing pending suggestions and open purchases.

## Architecture and files

```mermaid
flowchart TD
  UI[React page] --> Client[Axios]
  Client --> Auth[JWT filter and role checks]
  Auth --> Controller[REST controller]
  Controller --> Ops[Operations]
  Controller --> Forecast[Intelligence]
  Ops --> DB[(Relational database)]
  Forecast --> DB
  Forecast --> Gemini[Optional explanation]
  Monitor[Hourly stock check] --> Forecast
```

- `frontend/src/main.jsx` contains routes, login, profile, record forms and actions. `WorkspaceFrame.jsx` groups old URLs into ten navigation entries. `api.js` adds the bearer token and handles timeouts and session expiry.
- `DeskVisuals.jsx` renders KPI values, product drawers and warehouse capacity. `IntelligenceDesks.jsx` renders Recharts projections and the conversation. Framer Motion handles transitions. Vite builds static files for Vercel.
- Under `backend/src/main/java/ai/stockmind`, `SecurityConfig.java` validates JWTs and loads current user roles. `AuthController.java` handles registration, sessions and switching to a demo. `DemoSeed.java` creates private records once per owner.
- `OperationsController.java` maps HTTP requests to `Operations.java`. Spring validation rejects invalid inputs. JDBC gives explicit control over SQL and locks. The JPA `ProductRepository` saves new products. `ApiErrors.java` maps validation and integrity failures to HTTP problem details.
- `Intelligence.java` handles moving averages, quote scores, stock scans and Gemini. `StockMonitor.java` schedules scans. `Notifications.java` persists notifications and delivers WebSocket updates.
- Flyway scripts in `backend/src/main/resources/db` define the schema. `DatabaseConfiguration.java` adapts a small set of MySQL statements to PostgreSQL. The Render service uses Neon PostgreSQL. Local Docker Compose uses MySQL. Vercel receives the public API origin. Only Render needs database credentials and the Gemini key.

## Data model and transaction boundaries

```mermaid
erDiagram
  ORGANIZATIONS ||--o{ USERS : employs
  ORGANIZATIONS ||--o{ WAREHOUSES : operates
  PRODUCTS ||--o{ INVENTORY : stocked
  WAREHOUSES ||--o{ INVENTORY : stores
  INVENTORY ||--o{ STOCK_MOVEMENTS : records
  CUSTOMERS ||--o{ ORDERS : places
  ORDERS ||--|{ ORDER_ITEMS : contains
  PRODUCTS ||--o{ ORDER_ITEMS : sold
  SUPPLIERS ||--o{ SUPPLIER_PRODUCTS : quotes
  PRODUCTS ||--o{ SUPPLIER_PRODUCTS : priced
  SUPPLIERS ||--o{ PURCHASE_ORDERS : supplies
  PRODUCTS ||--o{ PURCHASE_ORDERS : replenished
  PRODUCTS ||--o{ RECOMMENDATIONS : reviewed
```

An inventory row is unique per product and warehouse. A customer order has one source warehouse and multiple lines. A purchase row represents one product at one destination. A transfer has two warehouses. Organizations separate business records. The demo mapping associates one owner with a separate demo user.

**Login.** Registration hashes the password with BCrypt. Login compares the hash, then signs a one-hour JWT with the user ID as subject. Axios reads the token from tab session storage. The filter verifies the signature and expiration and looks up the organization and role. Role checks and organization-scoped queries apply on the server.

**Ordering.** Sort lines by product ID to acquire locks consistently. Lock each stock row using `SELECT ... FOR UPDATE`. Check `quantity − reserved`, reject duplicate products and insufficient stock, reserve units, save the order and prices, then write an audit entry. A runtime failure rolls back the whole transaction. Concurrent requests wait for a lock and recheck the current balance.

**Physical stock.** Cancellation releases reservations. Shipping reduces both reserved and physical quantity and writes a negative movement. Delivery records completion. Purchase receipt adds units and a positive movement. A transfer removes units at dispatch and credits the destination at receipt. The status row is locked during transitions. Repeating the current status returns without applying stock twice.

## Important endpoints

All paths start with `/api/v1`.

| Method | Path | Purpose |
|---|---|---|
| POST | `/auth/register`, `/auth/login`, `/auth/demo`, `/auth/demo/reset` | Create organization, obtain token, open a private demo or reset its sample records |
| GET | `/auth/me`, `/health` | Session identity and database reachability |
| GET | `/dashboard`, `/records/{module}` | Aggregate data and module records |
| GET | `/inventory/by-warehouse`, `/details/{kind}/{id}` | Warehouse balances and contextual history |
| POST | `/products`, `/inventory/adjust`, `/quotes` | Create product, record adjustment, set quotation |
| POST | `/orders`, `/procurement`, `/transfers` | Create a business transaction |
| POST | `/orders/{id}/status`, `/procurement/{id}/status`, `/transfers/{id}/status` | Validate and apply status changes |
| GET | `/intelligence/history`, `/intelligence/forecast` | Filtered sales history and organization estimates |
| POST | `/intelligence/scan`, `/recommendations/{id}/status` | Generate proposals and review them |
| POST | `/intelligence/facts`, `/intelligence/ask` | Database results and Gemini-assisted analysis |

## Forecasting and AI

Daily demand equals shipped and delivered order units from the rolling 30-day window divided by 30. Sales are grouped by order creation date. The chart extends that average for 14 days. Coverage equals available units divided by daily demand. When demand is zero the UI reports missing history. The selected warehouse estimate measures shortage before incoming orders. Purchase decisions use all warehouses.

```text
lead demand = ceil(daily demand × shortest quoted lead time)
available = physical quantity − reserved units
incoming = approved + sent + accepted + in-transit purchase units
reorder = max(0, lead demand + threshold − available − incoming)
```

Ten units per day for seven days imply 70 units. With 20 available, no buffer and nothing incoming, order 50. With a buffer of 8 and 15 incoming, order 43. Lead time defaults to seven days without a quote. Approval uses the cheapest quote, breaks price ties by lead time and respects the minimum quantity. The fastest supplier may differ from the cheapest. The draft goes to the warehouse with least available stock for that product. A saved proposal can age, so review current figures before approval.

The assistant uses keyword matching to select a report. The server computes the facts and sends the question and selected results to Gemini when configured. It requests JSON, combines non-thinking text parts, checks the response shape and returns database evidence. Explanations containing digits fall back to the report heading. This check cannot guarantee factual prose. Use the evidence rows as the source of truth. The model cannot place orders. The chat lasts only while the page stays open. See the README for server configuration and live verification.

## 30 practice questions

1. **What problem does the app solve?** It keeps sales and purchasing teams working from the same stock balances.
2. **Why React?** The table, drawer and filters can share state without reloading the page.
3. **Why Vite?** It serves the development app and bundles static production assets.
4. **Why Spring Boot?** It wires HTTP endpoints, validation, security, persistence and transactions together.
5. **Why SQL?** Keys, constraints and transactions fit linked orders and stock records.
6. **Why separate products from inventory?** One product can have a different quantity at every warehouse.
7. **What is an SKU?** A product code used in search, labels and scanning.
8. **Why store prices on order lines?** Later catalog edits should leave old order values unchanged.
9. **Why use decimal money?** Decimal values avoid binary rounding errors in business calculations.
10. **Who creates orders?** Administrators and sales users.
11. **How are suppliers restricted?** A user-to-supplier mapping limits purchase access and allowed transitions.
12. **Can a forged organization ID switch accounts?** The server obtains the organization from the authenticated user and checks resource ownership.
13. **Why BCrypt?** It stores a salted password hash that can be checked at login.
14. **What happens on token expiry?** A 401 clears the active session and returns the user to sign-in.
15. **What is reserved stock?** Units promised to an order that are still physically present.
16. **When is revenue counted?** For shipped and delivered orders.
17. **What prevents overselling?** Inventory locks and a fresh availability check in the same transaction.
18. **What if the second order line fails?** The transaction rolls back the first reservation too.
19. **Why sort lines first?** Consistent lock order reduces deadlock risk.
20. **How do you test concurrent orders?** A barrier releases two workers against one available unit. Exactly one reservation should succeed.
21. **How do you prevent duplicate receipt?** Lock the purchase, check its current state and skip the same transition.
22. **Where is stock during a transfer?** Between dispatch and receipt it belongs to the in-transit record and is unavailable at both sites.
23. **How does an audit log differ from a ledger?** The audit identifies actions and actors. The ledger explains physical quantity changes.
24. **Why use a moving average?** It is transparent and easy to recalculate. It can miss seasonal changes.
25. **Does every low-stock alert create a purchase?** No. The calculated shortage must be positive and a human must review the proposal.
26. **How are suppliers compared?** Weighted normalized cost, lead time, stored reliability and fulfillment scores. Draft selection separately prioritizes cost.
27. **What if Gemini is unavailable?** A missing key enables database mode. Provider failures show errors, including quota and timeout messages.
28. **What keeps demos separate?** An owner lock, a unique mapping and a separate organization and user.
29. **Why Flyway?** Ordered versioned migrations apply the schema consistently without resetting existing records.
30. **What would you improve next?** Add pagination to the recent-record queries and measure forecast accuracy against subsequent sales.
