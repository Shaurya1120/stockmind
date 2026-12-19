CREATE TABLE notifications (
  id BIGSERIAL PRIMARY KEY,
  org_id BIGINT NOT NULL,
  message VARCHAR(200) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(org_id) REFERENCES organizations(id)
);

CREATE INDEX notifications_org_id_id_idx ON notifications (org_id,id);
