# API reference

All routes use the prefix `/api/v1`. Except health, login and registration, send `Authorization: Bearer <token>`. Requests and responses use JSON. Swagger is available at `/swagger-ui.html`.

| Method and path | Purpose |
| --- | --- |
| GET /health | Health response |
| POST /auth/register | Create organization and administrator |
| POST /auth/login | Return token and user details |
| POST /auth/demo | Open or create the signed-in admin’s private fictional organization |
| POST /auth/demo/reset | Replace practice records with fresh sample data. Requires the demo owner's token and JSON `{"confirm":true}`. Preserves team users. Linked supplier logins block reset. |
| POST /intelligence/facts | Read-only database report selected by question, with no generative model |
| GET /details/{kind}/{id} | Order events, product movements or supplier quotations for an authorized workspace |
| GET /auth/me | Current authenticated actor |
| GET /dashboard | Organization metrics and sales series |
| GET /records/{module} | List products, warehouses, orders, customers, suppliers, procurement, transfers, recommendations, movements, users or audit |
| POST /products | Create product |
| PUT /products/{id} | Edit product |
| POST /products/import | Import validated product items |
| POST /products/{id}/archive | Archive product |
| POST /inventory/adjust | Record stock adjustment |
| POST /orders | Confirm and reserve order |
| POST /orders/{id}/status | Transition order |
| POST /directory/{kind} | Create warehouse, customer or supplier |
| POST /users | Create team member |
| POST /quotes | Upsert supplier quotation |
| POST /procurement | Request purchase |
| POST /procurement/{id}/status | Transition purchase |
| POST /transfers | Request transfer |
| POST /transfers/{id}/status | Transition transfer |
| POST /recommendations/{id}/status | Approve or reject recommendation |
| GET /intelligence/forecast | Demand estimates |
| GET /intelligence/compare/{product} | Supplier scores |
| GET or POST /intelligence/weights | Read or set scoring weights |
| POST /intelligence/scan | Run stock scan |
| GET /intelligence/config | Copilot configuration state |
| POST /intelligence/ask | Ask Gemini |
| GET or POST /intelligence/schedule | Read or change scheduled scanning |
| GET /records/automation | Scan history |
| GET /notifications | Recent notifications |
| GET /documents/invoice/{id} | Download invoice PDF |
| GET /documents/purchase/{id} | Download purchase PDF |

The WebSocket endpoint is `/ws/notifications`. Send a JSON message containing the bearer token in the `token` field after connecting. Authorized clients receive an update signal when notifications change.

Example order body

```json
{"customerId":1,"warehouseId":1,"items":[{"productId":1,"quantity":2}]}
```

Example status body

```json
{"status":"PROCESSING"}
```

Example login body

```json
{"email":"admin@stockmind.demo","password":"StockMindDemo2026!"}
```

Login returns a token, name, email and role. Invalid credentials return 401. Unauthorized operations return 403, missing records 404 and conflicting stock or status changes 409. Gemini configuration failures return 503 and upstream failures 502.
