-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enums
CREATE TYPE user_role AS ENUM ('admin', 'waiter', 'cashier');
CREATE TYPE order_status AS ENUM ('preparing', 'served', 'paid');

-- profiles（商戶成員，對應 Supabase Auth users）
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  role user_role NOT NULL DEFAULT 'waiter',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- tables（餐桌）
CREATE TABLE tables (
  id SERIAL PRIMARY KEY,
  number SMALLINT NOT NULL UNIQUE CHECK (number BETWEEN 1 AND 99),
  is_active BOOLEAN NOT NULL DEFAULT true
);

-- categories（菜單分類）
CREATE TABLE categories (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  sort_order SMALLINT NOT NULL DEFAULT 0
);

-- menu_items（菜品）
CREATE TABLE menu_items (
  id SERIAL PRIMARY KEY,
  category_id INTEGER NOT NULL REFERENCES categories(id),
  name TEXT NOT NULL,
  description TEXT,
  price INTEGER NOT NULL CHECK (price >= 0),
  image_url TEXT,
  is_available BOOLEAN NOT NULL DEFAULT true,
  sort_order SMALLINT NOT NULL DEFAULT 0
);

-- orders（訂單）
CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  table_number SMALLINT NOT NULL,
  status order_status NOT NULL DEFAULT 'preparing',
  total_amount INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- order_items（訂單明細）
CREATE TABLE order_items (
  id SERIAL PRIMARY KEY,
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  menu_item_id INTEGER REFERENCES menu_items(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  price INTEGER NOT NULL,
  quantity SMALLINT NOT NULL CHECK (quantity > 0),
  note TEXT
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

-- RLS Policies
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;

-- profiles: 登入用戶可讀自己，admin 可讀全部
CREATE POLICY "profiles_select_own" ON profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "profiles_select_admin" ON profiles
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "profiles_insert_admin" ON profiles
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "profiles_update_admin" ON profiles
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- tables: 登入用戶可讀，admin 可寫
CREATE POLICY "tables_select_auth" ON tables
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "tables_select_anon" ON tables
  FOR SELECT USING (true);

CREATE POLICY "tables_write_admin" ON tables
  FOR ALL USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- categories: 公開讀取，登入用戶可寫
CREATE POLICY "categories_select_all" ON categories
  FOR SELECT USING (true);

CREATE POLICY "categories_write_auth" ON categories
  FOR ALL USING (auth.role() = 'authenticated');

-- menu_items: 公開讀取，登入用戶可寫
CREATE POLICY "menu_items_select_all" ON menu_items
  FOR SELECT USING (true);

CREATE POLICY "menu_items_write_auth" ON menu_items
  FOR ALL USING (auth.role() = 'authenticated');

-- orders: 公開可寫（顧客建立訂單），登入用戶可讀/更新
CREATE POLICY "orders_insert_anon" ON orders
  FOR INSERT WITH CHECK (true);

CREATE POLICY "orders_select_anon" ON orders
  FOR SELECT USING (true);

CREATE POLICY "orders_update_auth" ON orders
  FOR UPDATE USING (auth.role() = 'authenticated');

-- order_items: 公開可寫，公開可讀
CREATE POLICY "order_items_insert_anon" ON order_items
  FOR INSERT WITH CHECK (true);

CREATE POLICY "order_items_select_anon" ON order_items
  FOR SELECT USING (true);
