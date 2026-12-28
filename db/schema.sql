-- Executado por um usuário ADMINISTRADOR (dono das tabelas).
-- A API nunca usa esse usuário: ela conecta como "app_user", que obedece ao RLS.

CREATE SCHEMA IF NOT EXISTS app;
REVOKE ALL ON SCHEMA app FROM PUBLIC;

-- Quem é o usuário da requisição atual (definido pela API dentro de cada transação)
CREATE OR REPLACE FUNCTION app.current_user_id() RETURNS uuid
LANGUAGE sql STABLE AS $$
  SELECT NULLIF(current_setting('app.user_id', true), '')::uuid
$$;

CREATE TABLE IF NOT EXISTS app.users (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name                 text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  email                text NOT NULL UNIQUE CHECK (email = lower(email) AND char_length(email) <= 254),
  password_hash        text NOT NULL,
  monthly_budget_cents bigint NOT NULL DEFAULT 0 CHECK (monthly_budget_cents BETWEEN 0 AND 100000000000),
  token_version        integer NOT NULL DEFAULT 1,
  created_at           timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS app.transactions (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid NOT NULL DEFAULT app.current_user_id() REFERENCES app.users(id) ON DELETE CASCADE,
  type         text NOT NULL CHECK (type IN ('income', 'expense')),
  amount_cents bigint NOT NULL CHECK (amount_cents BETWEEN 1 AND 100000000000),
  category     text NOT NULL CHECK (char_length(category) BETWEEN 1 AND 40),
  description  text NOT NULL DEFAULT '' CHECK (char_length(description) <= 140),
  occurred_on  date NOT NULL,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS transactions_user_date ON app.transactions (user_id, occurred_on);

-- ============ ROW LEVEL SECURITY ============
ALTER TABLE app.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE app.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE app.transactions FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS users_select_own ON app.users;
CREATE POLICY users_select_own ON app.users FOR SELECT
  USING (id = app.current_user_id());

DROP POLICY IF EXISTS users_update_own ON app.users;
CREATE POLICY users_update_own ON app.users FOR UPDATE
  USING (id = app.current_user_id()) WITH CHECK (id = app.current_user_id());

DROP POLICY IF EXISTS users_delete_own ON app.users;
CREATE POLICY users_delete_own ON app.users FOR DELETE
  USING (id = app.current_user_id());

DROP POLICY IF EXISTS transactions_own ON app.transactions;
CREATE POLICY transactions_own ON app.transactions FOR ALL
  USING (user_id = app.current_user_id())
  WITH CHECK (user_id = app.current_user_id());

-- Cadastro e login acontecem ANTES de existir um usuário logado.
-- Estas duas funções são as únicas "portas" que passam por cima do RLS.
CREATE OR REPLACE FUNCTION app.register_user(p_name text, p_email text, p_hash text)
RETURNS uuid LANGUAGE sql SECURITY DEFINER SET search_path = pg_catalog, app AS $$
  INSERT INTO app.users (name, email, password_hash) VALUES (p_name, p_email, p_hash) RETURNING id
$$;

CREATE OR REPLACE FUNCTION app.find_login(p_email text)
RETURNS TABLE (id uuid, password_hash text, token_version integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, app AS $$
  SELECT u.id, u.password_hash, u.token_version FROM app.users u WHERE u.email = p_email
$$;

-- ============ PRIVILÉGIO MÍNIMO ============
REVOKE ALL ON FUNCTION app.register_user(text, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION app.find_login(text) FROM PUBLIC;

GRANT USAGE ON SCHEMA app TO app_user;
GRANT EXECUTE ON FUNCTION app.current_user_id() TO app_user;
GRANT EXECUTE ON FUNCTION app.register_user(text, text, text) TO app_user;
GRANT EXECUTE ON FUNCTION app.find_login(text) TO app_user;

GRANT SELECT, DELETE ON app.users TO app_user;
GRANT UPDATE (name, password_hash, monthly_budget_cents, token_version) ON app.users TO app_user;

-- app_user não consegue escolher nem trocar o dono (user_id) de um lançamento
GRANT SELECT, DELETE ON app.transactions TO app_user;
GRANT INSERT (type, amount_cents, category, description, occurred_on) ON app.transactions TO app_user;
GRANT UPDATE (type, amount_cents, category, description, occurred_on) ON app.transactions TO app_user;
