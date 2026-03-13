# Easy Dine v5

小型餐廳點餐系統。

## 一鍵部署到 Railway

[![Deploy on Railway](https://railway.com/button.svg)](https://railway.com/template/deploy?template=https://github.com/YOUR_GITHUB_USERNAME/easy-dine-v5)

## 部署後設定

1. Railway 會自動建立 PostgreSQL，並注入 `DATABASE_URL`
2. 需手動設定以下環境變數：
   - `NEXTAUTH_SECRET`：任意隨機字串（32字元以上），可用 `openssl rand -base64 32` 產生
   - `NEXTAUTH_URL`：Railway 給你的 URL（例：`https://easy-dine-v5.railway.app`）
3. 在 Railway PostgreSQL 的 Query 介面執行 `scripts/init.sql`
4. 執行 `scripts/seed.sql` 填入測試資料
5. 預設管理員帳號：`admin@easydine.com` / `Admin1234!`

## 本地開發

```bash
cp .env.local.example .env.local
# 填入 DATABASE_URL、NEXTAUTH_SECRET、NEXTAUTH_URL
npm install
npm run dev
```
