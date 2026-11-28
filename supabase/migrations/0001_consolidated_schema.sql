-- Consolidated reference schema for heavendigital-ps-inventory
-- (as applied to Supabase project pygwygwztztthsukalgp; pre-existing objects marked where applicable)
-- Encrypted credentials live in accounts.password_enc as 'v1.<iv>.<tag>.<ct>' (AES-256-GCM, app-side key).

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE SEQUENCE IF NOT EXISTS account_code_seq START 1;

CREATE TABLE IF NOT EXISTS games (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, game_id text, console text DEFAULT 'PS5', region text DEFAULT 'India', created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS sellers (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, contact text, email text, notes text, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS customers (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, whatsapp text, email text, notes text, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_code text NOT NULL DEFAULT ('HD-' || lpad(nextval('account_code_seq')::text, 5, '0')),
  game_id uuid REFERENCES games(id) ON DELETE SET NULL,
  game_name text NOT NULL,
  game_code text,
  console text DEFAULT 'PS5',
  access_type text DEFAULT 'Primary',
  seller_id uuid REFERENCES sellers(id) ON DELETE SET NULL,
  seller_name text,
  seller_contact text,
  purchase_date date,
  purchase_price numeric NOT NULL DEFAULT 0,
  amount_paid numeric NOT NULL DEFAULT 0,
  login_email text NOT NULL,
  password_enc text,
  psn_profile_name text,
  verification_status text NOT NULL DEFAULT 'Unverified',
  status text NOT NULL DEFAULT 'Available',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  customer_id uuid REFERENCES customers(id) ON DELETE SET NULL,
  customer_name text NOT NULL,
  whatsapp text,
  order_id text,
  amount_received numeric NOT NULL DEFAULT 0,
  assignment_date date NOT NULL DEFAULT CURRENT_DATE,
  access_type text DEFAULT 'Primary',
  status text NOT NULL DEFAULT 'Active',
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id uuid REFERENCES sellers(id) ON DELETE CASCADE,
  account_id uuid REFERENCES accounts(id) ON DELETE CASCADE,
  amount numeric NOT NULL DEFAULT 0,
  paid numeric NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'Pending',
  paid_at date,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS audit_log (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor text,
  action text NOT NULL,
  entity text NOT NULL,
  entity_id text,
  detail jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS app_settings (key text PRIMARY KEY, value jsonb, updated_at timestamptz NOT NULL DEFAULT now());

CREATE OR REPLACE VIEW accounts_safe AS
SELECT id, account_code, game_id, game_name, game_code, console, access_type, seller_id, seller_name, seller_contact,
       purchase_date, purchase_price, amount_paid, login_email, psn_profile_name, verification_status, status, notes,
       created_at, updated_at, (password_enc IS NOT NULL AND password_enc <> '') AS has_password
FROM accounts;

CREATE OR REPLACE VIEW account_profit AS
SELECT a.id, a.account_code, a.game_name, a.psn_profile_name, a.login_email, a.purchase_price, a.amount_paid,
       COALESCE(sum(asg.amount_received), 0) AS revenue,
       COALESCE(sum(asg.amount_received), 0) - a.purchase_price AS gross_profit,
       count(asg.id) AS assignment_count
FROM accounts a LEFT JOIN assignments asg ON asg.account_id = a.id
GROUP BY a.id;

CREATE OR REPLACE VIEW seller_summary AS
SELECT s.id, s.name, s.contact, count(a.id) AS account_count,
       COALESCE(sum(a.purchase_price), 0) AS total_spending,
       COALESCE(sum(a.amount_paid), 0) AS total_paid,
       COALESCE(sum(a.purchase_price), 0) - COALESCE(sum(a.amount_paid), 0) AS pending
FROM sellers s LEFT JOIN accounts a ON a.seller_id = s.id
GROUP BY s.id, s.name, s.contact;

ALTER TABLE games ENABLE ROW LEVEL SECURITY;
ALTER TABLE sellers ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_settings ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  CREATE POLICY authenticated_all ON games FOR ALL TO authenticated USING (true) WITH CHECK (true);
  CREATE POLICY authenticated_all ON sellers FOR ALL TO authenticated USING (true) WITH CHECK (true);
  CREATE POLICY authenticated_all ON customers FOR ALL TO authenticated USING (true) WITH CHECK (true);
  CREATE POLICY authenticated_all ON accounts FOR ALL TO authenticated USING (true) WITH CHECK (true);
  CREATE POLICY authenticated_all ON assignments FOR ALL TO authenticated USING (true) WITH CHECK (true);
  CREATE POLICY authenticated_all ON payments FOR ALL TO authenticated USING (true) WITH CHECK (true);
  CREATE POLICY authenticated_all ON audit_log FOR ALL TO authenticated USING (true) WITH CHECK (true);
  CREATE POLICY authenticated_all ON app_settings FOR ALL TO authenticated USING (true) WITH CHECK (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE INDEX IF NOT EXISTS idx_accounts_login_email_lower ON accounts (lower(login_email));
CREATE INDEX IF NOT EXISTS idx_accounts_psn_profile_lower ON accounts (lower(psn_profile_name));
CREATE INDEX IF NOT EXISTS idx_accounts_game ON accounts(game_id);
CREATE INDEX IF NOT EXISTS idx_accounts_seller ON accounts(seller_id);
CREATE INDEX IF NOT EXISTS idx_assignments_account ON assignments(account_id);
CREATE INDEX IF NOT EXISTS idx_assignments_customer ON assignments(customer_id);
CREATE INDEX IF NOT EXISTS idx_assignments_order ON assignments(order_id);
