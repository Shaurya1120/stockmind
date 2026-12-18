# Project explained

Imagine a distributor with three warehouses. A retailer orders five headphones. StockMind checks the chosen warehouse, reserves five units and creates an order. When the shipment leaves, the reservation and physical quantity both decrease. A ledger entry records the outgoing stock.

## How the pieces connect

React displays screens and sends requests through Axios. Spring validates the request and checks the signed JWT. The token identifies a user whose current role and organization are loaded from MySQL. Services enforce permissions and perform database work. Flyway applies versioned SQL migrations at startup.

```mermaid
sequenceDiagram
  participant UI
  participant API
  participant DB
  UI->>API: Confirm order
  API->>DB: Lock inventory rows
  API->>DB: Reserve stock and insert order
  DB-->>API: Commit
  API-->>UI: Order ID
```

## Transactions and concurrency

A transaction groups changes into one unit. If any product lacks stock, the transaction rolls back. A locking read holds the inventory row until commit. Two requests for the last unit therefore serialize on that row. The later request sees the updated reservation and receives a conflict.

## Planning

Daily sales equal units shipped or delivered over 30 days divided by 30. The seven-day average uses seven days. The estimate uses minimum supplier lead time and the product threshold as safety stock. Reorder quantity is the positive difference between lead-time demand plus safety stock and available stock plus confirmed incoming purchases. Available stock already excludes reservations. Coverage is unavailable when daily sales are zero.

Supplier scores combine normalized cost and lead time with reliability and fulfillment percentages. The default weights are 0.40, 0.25, 0.20 and 0.15. Administrators can change them while keeping their sum at one.

## AI and automation

The scheduled monitor calculates reorder suggestions hourly when enabled. Administrators can pause it or run a scan manually. Each successful scan records its trigger and number of recommendations. A lock on the organization prevents overlapping scans from creating duplicate pending recommendations. Approval creates a purchase request using the lowest-cost quotation and the warehouse with the least available stock. An administrator must approve the purchase before receipt. Notifications are stored in MySQL and update connected clients over WebSocket.

Copilot sends organization-scoped metrics and the question to Gemini. The service checks the response shape and limits request frequency. The model cannot execute SQL or approve transactions. Gemini requires an API key.

## Running and deploying

Docker Compose starts MySQL, the Java service and the Nginx frontend. For separate development, Vite proxies requests to Spring Boot. Production hosting needs a managed database, HTTPS and secret management. PDF documents are generated from stored records. CSV product imports generate new SKUs.
