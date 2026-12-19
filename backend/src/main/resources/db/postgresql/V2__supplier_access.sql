CREATE TABLE user_suppliers (
  user_id BIGINT PRIMARY KEY,
  supplier_id BIGINT NOT NULL,
  FOREIGN KEY(user_id) REFERENCES users(id),
  FOREIGN KEY(supplier_id) REFERENCES suppliers(id)
);


