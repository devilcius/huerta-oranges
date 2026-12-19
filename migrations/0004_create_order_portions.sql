CREATE TABLE order_portions (
  id TEXT PRIMARY KEY NOT NULL,
  buyer_id TEXT NOT NULL REFERENCES buyers(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (length(trim(name)) > 0),
  bags_of_ten INTEGER NOT NULL CHECK (bags_of_ten >= 0),
  bags_of_twenty INTEGER NOT NULL CHECK (bags_of_twenty >= 0),
  oranges_picked INTEGER NOT NULL CHECK (oranges_picked IN (0, 1)),
  oranges_paid INTEGER NOT NULL CHECK (oranges_paid IN (0, 1)),
  paid_method TEXT CHECK (paid_method IS NULL OR (oranges_paid = 1 AND paid_method IN ('cash', 'bizum'))),
  CHECK (bags_of_ten + bags_of_twenty > 0)
);

CREATE INDEX idx_order_portions_buyer ON order_portions(buyer_id);
