-- Easy Dine v5 — Init Schema (Railway PostgreSQL)

-- Enums
CREATE TYPE user_role AS ENUM ('admin', 'waiter', 'cashier');
CREATE TYPE order_status AS ENUM ('preparing', 'served', 'paid');

-- profiles（商戶成員，含登入資訊）
CREATE TABLE profiles (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  email       TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role        user_role NOT NULL DEFAULT 'waiter',
  is_active   BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- tables（餐桌）
CREATE TABLE tables (
  id       SERIAL PRIMARY KEY,
  number   SMALLINT NOT NULL UNIQUE CHECK (number BETWEEN 1 AND 99),
  is_active BOOLEAN NOT NULL DEFAULT true
);

-- categories（菜單分類）
CREATE TABLE categories (
  id         SERIAL PRIMARY KEY,
  name       TEXT NOT NULL,
  sort_order SMALLINT NOT NULL DEFAULT 0
);

-- menu_items（菜品）
CREATE TABLE menu_items (
  id           SERIAL PRIMARY KEY,
  category_id  INTEGER NOT NULL REFERENCES categories(id),
  name         TEXT NOT NULL,
  description  TEXT,
  price        INTEGER NOT NULL CHECK (price >= 0),
  image_url    TEXT,
  is_available BOOLEAN NOT NULL DEFAULT true,
  sort_order   SMALLINT NOT NULL DEFAULT 0
);

-- orders（訂單）
CREATE TABLE orders (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  table_number SMALLINT NOT NULL,
  status       order_status NOT NULL DEFAULT 'preparing',
  total_amount INTEGER NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- order_items（訂單明細）
CREATE TABLE order_items (
  id           SERIAL PRIMARY KEY,
  order_id     UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  menu_item_id INTEGER REFERENCES menu_items(id) ON DELETE SET NULL,
  name         TEXT NOT NULL,
  price        INTEGER NOT NULL,
  quantity     SMALLINT NOT NULL CHECK (quantity > 0),
  note         TEXT
);

-- Indexes
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_table_number ON orders(table_number);
CREATE INDEX idx_orders_created_at ON orders(created_at);
CREATE INDEX idx_menu_items_category ON menu_items(category_id);
CREATE INDEX idx_order_items_order ON order_items(order_id);

-- Updated at trigger
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER orders_updated_at
  BEFORE UPDATE ON orders
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- pg_cron 自動清除（需在 Railway 控制台啟用 pg_cron extension）
-- SELECT cron.schedule('cleanup-paid-orders', '0 3 * * *',
--   $$ DELETE FROM orders WHERE status = 'paid' AND created_at < NOW() - INTERVAL '7 days'; $$
-- );
