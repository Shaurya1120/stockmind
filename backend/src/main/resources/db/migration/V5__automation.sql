CREATE TABLE automation_settings (
  org_id BIGINT PRIMARY KEY,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  FOREIGN KEY(org_id) REFERENCES organizations(id)
);
CREATE TABLE automation_runs (
  id BIGINT PRIMARY KEY AUTO_INCREMENT,
  org_id BIGINT NOT NULL,
  trigger_type VARCHAR(20) NOT NULL,
  recommendations_created INT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(org_id) REFERENCES organizations(id),
  INDEX(org_id,id)
);
