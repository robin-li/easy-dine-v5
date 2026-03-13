-- =============================================
-- Easy Dine v5 — pg_cron 自動清除排程
-- =============================================
-- 前置條件：需要在 Supabase Dashboard > Database > Extensions 啟用 pg_cron
--
-- 每日凌晨 3:00 自動清除 7 天以上的已結帳訂單
-- 注意：order_items 會因 ON DELETE CASCADE 自動一起刪除

SELECT cron.schedule(
  'cleanup-paid-orders',
  '0 3 * * *',
  $$
  DELETE FROM orders
  WHERE status = 'paid'
    AND created_at < NOW() - INTERVAL '7 days';
  $$
);
