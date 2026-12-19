CREATE TABLE scoring_weights (
  org_id BIGINT PRIMARY KEY,
  cost_weight DECIMAL(6,4) NOT NULL,
  lead_weight DECIMAL(6,4) NOT NULL,
  reliability_weight DECIMAL(6,4) NOT NULL,
  fulfillment_weight DECIMAL(6,4) NOT NULL,
  FOREIGN KEY(org_id) REFERENCES organizations(id)
);


