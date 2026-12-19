# StockMind AI

StockMind is a supply chain workspace for a fictional electronics distributor. It connects inventory, customer orders, purchasing, transfers, demand estimates and human-reviewed stock recommendations.

## Start with Docker

Install Docker with Compose. Copy `.env.example` to `.env`, replace all three example secrets with unique values and leave `DEMO_SEED=true` only for a local demonstration.

```sh
docker compose up --build
```

Open http://localhost:5173. The backend runs at http://localhost:8080 and Swagger is at http://localhost:8080/swagger-ui.html. The first startup runs Flyway and seeds the fictional workspace when enabled.

Demo accounts are `admin@stockmind.demo`, `warehouse@stockmind.demo`, `sales@stockmind.demo` and `supplier@stockmind.demo`. Each uses `StockMindDemo2026!`. Disable seeding and use a fresh database for any non-demo environment. Disabling the flag does not remove existing demo accounts.

## Run separately

Requirements are Java 17, Maven 3.9+, Node 22+, npm and MySQL 8. Create a database named `stockmind` and a database user with permissions on it. Set environment variables in the backend shell.

```powershell
$env:DB_URL="jdbc:mysql://localhost:3306/stockmind?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
$env:DB_USER="stockmind"
$env:DB_PASSWORD="<your database password>"
$env:JWT_SECRET="<random secret of at least 32 bytes>"
$env:DEMO_SEED="true"
Set-Location backend
mvn spring-boot:run
```

In another shell, from the project root run `cd frontend`, `npm ci`, then `npm run dev`. Vite proxies API requests to port 8080. Set `VITE_API_URL` at build time when using a separate API origin. Set `FRONTEND_ORIGIN` on the backend to the exact browser origin.

## Configuration

| Variable | Purpose |
| --- | --- |
| DB_URL, DB_USER, DB_PASSWORD | JDBC connection and credentials |
| JWT_SECRET | Required signing key, at least 32 bytes |
| DEMO_SEED | Enables fictional seed records, defaults to false |
| GEMINI_API_KEY | Optional Gemini API key |
| GEMINI_MODEL | Gemini model identifier |
| FRONTEND_ORIGIN | Allowed browser origin |
| MYSQL_ROOT_PASSWORD | Compose MySQL root password |

Copilot requires a Gemini key. Business metrics and the submitted question are sent to Google when a user asks a question. Review your data handling requirements before enabling it.

## Architecture

```mermaid
flowchart LR
  UI[React and Vite] --> API[Spring REST API]
  API --> SEC[JWT and role checks]
  API --> OPS[Transactional operations]
  OPS --> DB[(MySQL)]
  API --> AI[Intelligence service]
  AI --> DB
  AI --> G[Gemini API]
  MON[Scheduled stock monitor] --> AI
```

The API uses JPA for product persistence and parameterized JDBC for reporting and transactional stock operations. Flyway owns the schema. Order confirmation locks inventory rows in product order, reserves stock and commits the order in one transaction. Shipping converts reservations into ledger movements.

## Data relationships

```mermaid
erDiagram
  ORGANIZATIONS ||--o{ USERS : contains
  ORGANIZATIONS ||--o{ WAREHOUSES : owns
  ORGANIZATIONS ||--o{ PRODUCTS : owns
  PRODUCTS ||--o{ INVENTORY : stocked
  WAREHOUSES ||--o{ INVENTORY : stores
  INVENTORY ||--o{ STOCK_MOVEMENTS : records
  CUSTOMERS ||--o{ ORDERS : places
  ORDERS ||--|{ ORDER_ITEMS : contains
  PRODUCTS ||--o{ ORDER_ITEMS : ordered
  SUPPLIERS ||--o{ SUPPLIER_PRODUCTS : quotes
  PRODUCTS ||--o{ SUPPLIER_PRODUCTS : quoted
  SUPPLIERS ||--o{ PURCHASE_ORDERS : supplies
  PRODUCTS ||--o{ PURCHASE_ORDERS : purchased
```

## Verification

Run `mvn -B -ntp test` in backend and `npm run build` in frontend. The MySQL concurrency test is opt-in. Set `MYSQL_TEST_URL`, `MYSQL_TEST_USER` and `MYSQL_TEST_PASSWORD` to a **disposable MySQL 8 database**, then run Maven tests. The test creates persistent test records and runs migrations.

## Deployment

### Single Render service

The root `Dockerfile` builds the React app into the Spring Boot JAR. The `render.yaml` Blueprint deploys both under one Render URL, including API and WebSocket routes. Connect a persistent MySQL 8 database by setting `DB_URL`, `DB_USER`, and `DB_PASSWORD` in Render. Render generates `JWT_SECRET`. The frontend uses same-origin API requests and the service's external URL for WebSocket origin checks. Keep `DEMO_SEED` disabled in production.

Render's free web services have ephemeral filesystems and can sleep when idle. A separate persistent MySQL service is required. Paid hosting requires your approval.

The public frontend is at [StockMind AI](https://stockmind-beta-six.vercel.app). The current deployment displays a connection notice until a hosted API is configured. The source is available at [GitHub](https://github.com/Shaurya1120/stockmind).

For a connected deployment, provision a TLS-enabled MySQL 8 database and deploy the included `render.yaml` Blueprint. Set `DB_URL` to the database JDBC URL, `DB_USER` and `DB_PASSWORD` to its credentials, and use the generated `JWT_SECRET`. Set `FRONTEND_ORIGIN` to the frontend's public origin. After the API is healthy, set `VITE_API_URL` in the Vercel project to `https://<api-host>/api/v1` and redeploy the frontend. Keep database credentials and signing keys in the hosting provider's secret settings. The free Render web service may sleep when idle. Hosting and database charges depend on the chosen plans.

Build the frontend with `npm ci && npm run build` and host the dist directory with SPA fallback. Run the Spring Boot JAR produced by `mvn package` on a Java 17 host connected to managed MySQL. Supply secrets through the host environment, require TLS and restrict database access. Configure the frontend API URL and backend CORS origin. Never enable demo seeding in production.

## Limitations

MySQL migrations, authentication, concurrent reservation, tenant isolation, PDF generation and the approval-to-receipt workflow were tested against MySQL 8.4.6. The landing page, dashboard and inventory were inspected in Chrome. Docker Compose and live Gemini access remain unverified. Camera scanning requires a browser supporting BarcodeDetector and a secure context.

Warehouse-manager assignment restrictions, supplier self-service quotation editing and persistent Copilot conversations remain pending. Scheduled stock scans can be paused or run manually. See [feature status](docs/FEATURE_STATUS.md).

## Further reading

- [Project explained](docs/PROJECT_EXPLAINED.md)
- [Interview questions](docs/INTERVIEW_QUESTIONS.md)
- [Demo script](docs/DEMO_SCRIPT.md)
- [API reference](docs/API_REFERENCE.md)
