CREATE TABLE demo_accounts (owner_id BIGINT PRIMARY KEY REFERENCES users(id), demo_id BIGINT NOT NULL UNIQUE REFERENCES users(id));
