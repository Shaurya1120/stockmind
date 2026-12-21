# StockMind production review

[Open StockMind](https://stockmind-beta-six.vercel.app) · [Application revision](https://github.com/Shaurya1120/stockmind/commit/58b30c60b091db92e7797b50353fbf8570246afc) · [GitHub build and tests](https://github.com/Shaurya1120/stockmind/actions/runs/50669914759) · [Five-minute walkthrough](../../INTERVIEW_GUIDE.md)

## Screenshots

These captures use a fictional QA workspace on the deployed Vercel site. The extra cancelled order, completed transfer and sales user are test records. Product and order IDs are assigned by the database.

| Area | Screens |
|---|---|
| Overview | [Dashboard](overview.png) |
| Inventory | [Product catalog](products.png) · [Mobile](mobile-stock.png) |
| Warehouses | [Location cards](warehouses.png) · [Transfers](transfers.png) |
| Orders | [Order history](orders.png) · [Mobile](mobile-orders.png) · [Quantity validation](order-validation.png) · [Customers](customers.png) |
| Purchasing | [Weighted price comparison](suppliers.png) · [Purchase orders](procurement.png) |
| Planning | [Stock forecast](forecast.png) · [Recommendations](recommendations.png) · [Automation](automation.png) |
| Assistant | [Database mode](copilot.png) |
| Management | [Stock history](movements.png) · [Activity history](audit.png) · [Profile](settings.png) · [Team](users.png) |

## What changed

The existing React routes now share navigation, plain-language fields and dashboard shortcuts. The order form shows available stock and a review step. Warehouse cards open their inventory. Supplier preferences use percentages while the server continues to calculate weighted scores. The forecast keeps its 30-day sales average. The assistant links back to the relevant records.

The main frontend changes are in `main.jsx`, `Buying.jsx`, `Guide.jsx`, `DeskVisuals.jsx`, `IntelligenceDesks.jsx`, `WorkspaceFrame.jsx`, `experience.css` and three local WebP files. On the server, `AuthController` and `DemoSeed` handle confirmed demo resets. `Operations` returns product names for warehouses and orders, supplier product counts and clearer stock errors. `Intelligence` returns supplier IDs for purchase drafts and recognizes more question wording. `ConcurrentOrderTest` covers reset safeguards. No schema or credential changes were required.

## Results

- GitHub Actions compiled the backend, passed six tests with no skips, and built the Vite frontend. The Render API exposed the new reset endpoint. Vercel reported the application revision ready.
- Checked all 16 signed-in routes at 390, 768, 1366 and 1920 pixels wide, including 1366 × 768 and 1920 × 1080. Checked mobile navigation, sidebar collapse, page search, empty onboarding and offline retry.
- Verified live login, anonymous rejection, sales-role restrictions, demo isolation and reset through the deployed API and browser. Reset was denied outside the demo. The regular QA workspace stayed empty.
- Tested a two-unit transfer, two concurrent orders competing for the same remaining stock, rejection of excessive quantities, an order reservation and a received purchase. Confirmed stock changes against the API. Created a product, added seven units and verified its history. Tested manual product-code lookup and CSV download.
- Compared five supplier quotes. The form blocked a 101% total. Saved a 41% price weight and restored 40%, checking both through the API. Verified that Start purchase carried the supplier and product to the form.
- Tested a filtered forecast and both chart lines. The database assistant returned HTTP 200. The Gemini endpoint returned HTTP 503 without a configured key, as expected.
- One warm request from the test environment took about 0.15 seconds for Vercel HTML and 0.36 seconds for Render health. This is a single observation. A cold start was not forced or timed.

## Configuration and limits

See [environment setup](../../README.md). The current backend uses Groq. Set `GROQ_API_KEY` only on the Render backend and optionally set `GROQ_MODEL` to an enabled model. Redeploy Render and verify a successful `/api/v1/intelligence/ask` request before demonstrating generated explanations. Live generation, physical barcode hardware, camera capture and a complete CSV import were not verified in this run. The demo reset keeps team logins and refuses to reset when there is a linked supplier account.
