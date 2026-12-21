# StockMind workspace redesign

## What changed

- Dashboard now leads with two role-aware actions, four business metrics, sales, warehouse capacity, low stock and recent orders. Additional activity and next actions are expandable.
- Operational headers use compact, relevant imagery and consistent typography. Navy, teal and restrained blue, purple and amber accents distinguish actions and modules.
- Inventory filters and view options are expandable. Product editing, labels and archiving are available from record details.
- Order stages, transfer routes, stock charts and secondary record views are expandable to keep the main workflow focused.
- Existing routes, role checks, APIs, data models, comparison preferences, forecasting, AI and automation remain available.

## Verification

The Vite production build passed. Browser preview checks captured all 16 workspace routes using the isolated fictional demo and checked page overflow at 1280, 768 and 390 pixels. Inventory filters and details, CSV menu, supplier comparison and the order form were exercised. Screenshots are in the adjacent `redesign` directory.

Backend code was unchanged. The existing backend test reports show six tests passing. Maven was unavailable on the local PATH for a fresh test run. The frontend build reports a large JavaScript chunk warning.

## Configuration

The frontend needs `VITE_API_URL` pointing to the public API base URL. The backend needs `DB_URL`, `JWT_SECRET` and `FRONTEND_ORIGIN`. Set `GEMINI_API_KEY` and optionally `GEMINI_MODEL` on the backend for Gemini answers. Without Gemini, the assistant offers clearly labeled database answers.

## Five-minute demonstration

1. Open Team & Settings → Profile → Open demo workspace.
2. Review the dashboard and open a low-stock product in Inventory.
3. Create a customer order and inspect the updated stock in Stock History.
4. Compare supplier prices, review selection preferences and create a purchase order.
5. Open Demand & Insights and ask the AI Assistant about stock. Finish with Activity History.

Use the demo workspace for practice changes. Real workspaces remain separate.
