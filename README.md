# StockMind AI

A simple inventory workspace for an electronics distributor. Track products, take orders, compare suppliers and review stock suggestions.

[Open StockMind](https://stockmind-beta-six.vercel.app) · [Interview guide](INTERVIEW_GUIDE.md) · [API reference](docs/API_REFERENCE.md)

## Five main pages

- **Dashboard** shows available stock, low stock, pending orders and sales.
- **Products & Stock** contains the product catalog and a warehouse tab.
- **Orders** contains orders and a customer tab.
- **Suppliers & Purchases** compares supplier prices and tracks purchases. Staff confirm receipt to add stock.
- **AI Assistant** shows stock suggestions and answers questions using workspace data.

Account settings and logout are at the bottom of the sidebar. Existing links to older pages redirect to the relevant workspace.

## Screenshots

Live demo views are in [five-page screenshots](docs/workspace/five-page/).

![Dashboard](docs/workspace/five-page/overview.jpg)

![Products and stock](docs/workspace/five-page/products.jpg)

![AI Assistant](docs/workspace/five-page/copilot.jpg)

## Try the demo

Create a workspace or sign in as an admin. Open **Account settings → Open demo workspace**. The private fictional workspace starts with 10 products, two warehouses, three suppliers and 24 orders. Existing demos keep their data until explicitly reset. Reset affects only the demo.

## Architecture

React and Vite run on Vercel. Spring Boot runs on Render and connects to PostgreSQL on Neon. Spring Security verifies JWTs. Database transactions protect stock reservations and receipts. Supplier ranking and stock suggestions use recorded data. Gemini is optional and runs on the backend.

## Local setup

Install Java 17, Maven, Node 22 and npm. Configure a disposable PostgreSQL or MySQL database, then run `mvn spring-boot:run` in `backend`. In `frontend`, run `npm ci` and `npm run dev`. The Vite development server proxies API requests to port 8080.

Docker Compose is also available. Copy `.env.example` to `.env`, set unique passwords and a signing secret of at least 32 random bytes, then run `docker compose up --build`.

| Variable | Purpose |
|---|---|
| `DB_URL` | Backend JDBC URL or Neon PostgreSQL URI |
| `DB_USER`, `DB_PASSWORD` | Backend database credentials when needed |
| `FLYWAY_LOCATIONS` | `classpath:db/postgresql` for PostgreSQL |
| `JWT_SECRET` | Backend signing secret |
| `FRONTEND_ORIGIN` | Allowed frontend origin |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Optional backend Gemini configuration |
| `VITE_API_URL` | Frontend build variable, public API URL ending in `/api/v1` |

Keep database credentials, JWT secrets and Gemini keys on the backend.

## Checks and deployment

Run `npm run build` in `frontend` and `mvn test` in `backend`. Integration tests use a disposable database configured through `MYSQL_TEST_URL`, `MYSQL_TEST_USER` and `MYSQL_TEST_PASSWORD` with the matching Flyway location. The GitHub build runs these checks.

Render uses the root Dockerfile and `render.yaml`. Vercel builds the `frontend` directory with `npm ci`, `npm run build` and output `dist`. Check the API health endpoint and sign in after deployment.
