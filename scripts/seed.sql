-- Easy Dine v5 — Seed Data
-- 預設管理員帳號：admin@easydine.com / Admin1234!

-- 插入管理員（password_hash 為 'Admin1234!' 的 bcrypt hash）
INSERT INTO profiles (name, email, password_hash, role, is_active)
VALUES ('管理員', 'admin@easydine.com', '$2b$10$vp9JIz0Ce9gJCDFggSpKau.IapgAQBFftgytflre/y/R1kPVGqVFi', 'admin', true);

-- 菜單分類
INSERT INTO categories (name, sort_order) VALUES
  ('主餐', 1),
  ('飲料', 2),
  ('甜點', 3);

-- 菜品
INSERT INTO menu_items (category_id, name, description, price, is_available, sort_order) VALUES
  (1, '紅燒牛肉麵',   '慢燉8小時，湯頭濃郁',    180, true, 1),
  (1, '番茄炒蛋飯',   '家常口味，附湯',           120, true, 2),
  (1, '三杯雞腿飯',   '九層塔香氣四溢',           150, true, 3),
  (1, '水煮魚片',     '麻辣鮮香，微辣',           220, true, 4),
  (2, '珍珠奶茶',     '台灣經典，甜度可調',        60, true, 1),
  (2, '美式咖啡',     '現煮，香濃不苦澀',          80, true, 2),
  (2, '鮮榨橙汁',     '新鮮現榨',                 90, true, 3),
  (2, '青草茶',       '消暑退火',                  50, true, 4),
  (3, '芒果雪花冰',   '使用愛文芒果',             120, true, 1),
  (3, '黑糖布丁',     '每日現做',                  70, true, 2),
  (3, '抹茶麻糬',     '日式風味',                  80, true, 3);

-- 餐桌 01–10
INSERT INTO tables (number, is_active) VALUES
  (1,true),(2,true),(3,true),(4,true),(5,true),
  (6,true),(7,true),(8,true),(9,true),(10,true);
