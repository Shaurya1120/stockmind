# StockMind interview questions

## Java and object design

1. **Why Java 17?** The backend targets the Java 17 runtime supported by Spring Boot 3.
2. **What is a record?** The request DTOs use records to represent immutable field values.
3. **Where is encapsulation used?** Operations keeps database access inside service methods.
4. **Why use BigDecimal?** Prices and totals need decimal arithmetic.
5. **What is an interface here?** ProductRepository extends the Spring Data repository interface.
6. **What is dependency injection?** Spring supplies the database and repository to service constructors.
7. **Why sort order lines?** Acquiring inventory locks in product order reduces deadlock risk.
8. **What does Optional mean?** It represents a value that might be absent. The scoring code uses it for minimum values.
9. **Where is polymorphism used?** PasswordEncoder hides the BCrypt implementation behind an interface.
10. **Why use enums?** The current implementation uses validated status strings. Enums could further constrain them.

## Spring and REST

11. **What starts the application?** Application calls SpringApplication.run.
12. **What is a controller?** OperationsController maps HTTP routes to service calls.
13. **What is a service?** Operations contains transaction and business logic.
14. **What does @Transactional do?** It groups database work into a transaction.
15. **Why use DTOs?** Request records expose only accepted input fields.
16. **How is validation applied?** Controllers use @Valid with Jakarta constraints.
17. **What is a 409 response?** Stock conflicts and invalid transitions use conflict responses.
18. **Why use POST for status changes?** The request triggers a state transition.
19. **What does Flyway do?** It applies versioned SQL migrations.
20. **What does JPA do here?** ProductRepository persists new product entities.
21. **Why use JDBC too?** Reporting and locking queries are explicit SQL.
22. **What is Swagger?** Springdoc exposes the API specification and interactive UI.
23. **What is CORS?** The backend allows the configured frontend origin.
24. **Why disable sessions?** API authentication uses a bearer token per request.
25. **How does scheduling work?** StockMonitor invokes the scan service hourly.

## Databases and transactions

26. **What is a primary key?** It identifies a row, such as a product.
27. **What is a foreign key?** Inventory references product and warehouse rows.
28. **Why have an inventory table?** Each product can be stocked in several warehouses.
29. **What is a unique constraint?** It prevents duplicate product and warehouse inventory pairs.
30. **Why a movement ledger?** Physical stock changes retain a reason and timestamp.
31. **What is normalization?** Supplier details live separately from their product quotations.
32. **What does atomicity mean?** A failed order rolls back its reservations.
33. **What does consistency mean?** Constraints prevent reserved stock exceeding physical stock.
34. **What does isolation mean?** Locking reads serialize competing reservations.
35. **What does durability mean?** Committed changes survive normal database restarts.
36. **What does FOR UPDATE do?** It locks selected rows during the transaction.
37. **What is available stock?** Physical quantity minus reserved quantity.
38. **How is cancellation handled?** It releases the order reservation before shipping.
39. **How is duplicate receipt avoided?** A locked purchase row and status checks prevent a second transition.
40. **Why use indexes?** Organization and date indexes support scoped queries.
41. **What is a many-to-many relationship?** Supplier products connect suppliers and products through quotations.
42. **What is a deadlock?** Transactions wait on locks held by each other. Consistent ordering reduces risk.

## Security

43. **How are passwords stored?** BCrypt hashes are stored in users.
44. **What is a JWT?** A signed token identifies the user until expiration.
45. **How is a role verified?** The filter loads the current role from MySQL.
46. **How are tenants separated?** Service queries use the actor's organization ID.
47. **How is SQL injection reduced?** Values are passed as JDBC parameters.
48. **Can a supplier approve a purchase?** No. Supplier transitions are limited to assigned purchases.
49. **Where are secrets stored?** Environment variables supply database and signing credentials.
50. **What does logout do?** The browser removes the token from session storage.

## Intelligence, testing and deployment

51. **How is daily demand estimated?** Thirty-day shipped and delivered units are divided by 30.
52. **How is coverage estimated?** Available stock is divided by daily sales when sales are positive.
53. **How is reorder quantity calculated?** Lead-time demand and safety stock are reduced by available and incoming stock.
54. **How are suppliers ranked?** Weighted normalized cost, lead time, reliability and fulfillment form a score.
55. **What prevents duplicate recommendations?** A scan locks the organization and checks pending records.
56. **What data reaches Gemini?** The question and scoped metrics are included in the request.
57. **Can Gemini execute SQL?** No tool execution or model-generated SQL is exposed.
58. **What does the concurrency test check?** Two requests compete for one unit and only one succeeds.
59. **What is mocked in unit tests?** JdbcTemplate and the product repository are mocked for service tests.
60. **What does Compose start?** MySQL, the Spring backend and the Nginx frontend.
