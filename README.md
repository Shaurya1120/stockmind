# StockMind AI

An electronics distributor can buy from suppliers, track stock by warehouse, reserve units for customer orders and review restocking suggestions in one workspace. Every purchase requires human approval.

[Open StockMind](https://stockmind-beta-six.vercel.app) · [Interview guide](INTERVIEW_GUIDE.md) · [API reference](docs/API_REFERENCE.md) · [Production screenshots and checks](docs/workspace/README.md)

![Dashboard with fictional Northstar Electronics records](docs/workspace/overview.png)

| Inventory | Warehouses | Orders |
|---|---|---|
| ![Inventory](docs/workspace/products.png) | ![Warehouses](docs/workspace/warehouses.png) | ![Orders](docs/workspace/orders.png) |

| Suppliers & Purchases | Demand & Insights | AI Assistant |
|---|---|---|
| ![Suppliers](docs/workspace/suppliers.png) | ![Demand](docs/workspace/forecast.png) | ![Assistant in database mode](docs/workspace/copilot.png) |

## Try a private demo

Choose **Sign in → Create a workspace** or sign in with an existing admin account. Go to **Team & Settings → Profile → Open demo workspace**. A separate organization stores fictional records for that admin. Allow extra time for the first request on a sleeping server. Team & Settings → Exit demo restores your original session if it is still valid.

Northstar starts with 20 electronics products, 3 warehouses, 5 suppliers, 10 customers, 60 orders spanning 75 days, 10 purchases and 4 transfers. Opening it again keeps changes. The demo owner can choose **Team & Settings → Reset demo → Reset fictional data** to restore fresh records. Reset retains team logins and is blocked if a supplier login is linked. Normal organizations cannot reset through this endpoint. The history stays dated to initialization and will age out of the 30-day charts. A new admin can start a separate demonstration. No shared demo password or startup seed flag is needed. Upgrades leave previously seeded accounts intact. Review access to any legacy demo accounts before public use.

## Architecture

```mermaid
flowchart LR
  Browser --> Vercel[React and Vite on Vercel]
  Browser -->|HTTPS and WebSocket| API[Spring Boot on Render]
  API --> Neon[(PostgreSQL on Neon)]
  API -->|Optional explanations| Gemini
```

Spring Security verifies JWTs. Spring transactions protect stock changes. Flyway manages MySQL and PostgreSQL migrations. JDBC handles explicit locks and reporting queries. JPA persists new products. The mobile layout uses tabs and a collapsible menu. Charts load separately from the sign-in page.

## Local setup

With Docker Compose, copy `.env.example` to `.env` and set unique `DB_PASSWORD`, `MYSQL_ROOT_PASSWORD` and `JWT_SECRET` values. Use at least 32 random bytes for the signing secret. Run `docker compose up --build` from the root. This starts MySQL, the backend and the frontend. Open [localhost](http://localhost:5173) and [Swagger](http://localhost:8080/swagger-ui.html).

For separate processes, install Java 17, Maven 3.9+, Node 22 and npm. Create an empty PostgreSQL or MySQL database. Configure the backend variables below. Run `mvn spring-boot:run` in `backend`, then `npm ci` and `npm run dev` in `frontend`. Use localhost port 5173. Vite proxies the API to port 8080.

| Variable | Where and why |
|---|---|
| `DB_URL` | Backend JDBC URL or standard Neon PostgreSQL URI including credentials and TLS settings |
| `DB_USER`, `DB_PASSWORD` | Backend credentials for JDBC URLs |
| `FLYWAY_LOCATIONS` | Set `classpath:db/postgresql` for PostgreSQL. MySQL uses the default `classpath:db/migration` |
| `JWT_SECRET` | Backend signing secret |
| `FRONTEND_ORIGIN` | Exact frontend origin allowed for HTTP and WebSocket traffic |
| `PORT` | Backend HTTP port, default 8080 |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Optional server-side settings. Default model is `gemini-3.8-flash` |
| `VITE_API_URL` | Vercel build variable pointing to the Render API including `/api/v1` |
| `VITE_WS_URL` | Optional WebSocket origin. Otherwise derived from the API origin |

For Gemini, open the StockMind web service in Render, choose **Environment**, add `GEMINI_API_KEY` and deploy. Use a model your account can access. Never put the key in Vercel frontend variables. Ask a suggested question and check for a successful `/intelligence/ask` response. The configuration check only checks key presence. With no key, `/intelligence/facts` returns clearly labeled database results. Only enable Gemini when sending the question and selected business facts to Google is appropriate.

## Verification and deployment

Run `npm run build` in `frontend`. Run `mvn test` in `backend`. To include integration tests, set `MYSQL_TEST_URL` to a **disposable** JDBC database, `MYSQL_TEST_USER` and `MYSQL_TEST_PASSWORD` to test credentials, and the PostgreSQL Flyway location when applicable. These historical variable names work with either driver. The tests create durable fixtures. CI supplies an isolated PostgreSQL service.

Render uses the root Dockerfile and `render.yaml`. Deploy the backend first so Flyway can apply V6. Vercel uses `frontend` as its root with `npm ci`, `npm run build` and `dist`. Check `/api/v1/health` and the authenticated demo flow after rollout. The warehouse cutaway is illustrative. Counts and charts use API data. Module photos, product contact sheet and cutaway are generated local WebP assets.
