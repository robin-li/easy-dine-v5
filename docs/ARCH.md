# Easy Dine v5 — 技術架構文件 (ARCH)

> 版本：v1.0
> 日期：2026-03-13
> 狀態：確認

---

## 1. 技術堆棧

| 層 | 技術 | 版本 | 說明 |
|----|------|------|------|
| 前端框架 | **Next.js** (App Router) | 14+ | 顧客端 + 商戶後台 + API 統一專案 |
| 語言 | **TypeScript** | 5+ | 全端型別安全 |
| 樣式 | **Tailwind CSS** | 3+ | 快速 RWD 排版 |
| UI 元件 | **shadcn/ui** | latest | 商戶後台元件庫 |
| 資料庫 | **Supabase** (PostgreSQL) | - | 免費方案，即開即用 |
| 認證 | **Supabase Auth** | - | 商戶後台登入 |
| 圖片儲存 | **Supabase Storage** | - | 菜品圖片 |
| 佈署 | **Vercel** | - | git push 自動部署 |

---

## 2. 系統架構

```
┌─────────────────────────────────────────────────────┐
│                    Vercel (部署)                     │
│                                                      │
│   ┌─────────────────────────────────────────────┐   │
│   │              Next.js App                    │   │
│   │                                             │   │
│   │  ┌──────────────┐  ┌─────────────────────┐ │   │
│   │  │  顧客端       │  │    商戶後台          │ │   │
│   │  │  /[table]    │  │    /admin/*          │ │   │
│   │  │  手機 RWD    │  │    電腦/平板         │ │   │
│   │  └──────────────┘  └─────────────────────┘ │   │
│   │                                             │   │
│   │  ┌─────────────────────────────────────┐   │   │
│   │  │         API Routes (/api/*)          │   │   │
│   │  └─────────────────────────────────────┘   │   │
│   └─────────────────────────────────────────────┘   │
│                         │                            │
└─────────────────────────┼────────────────────────────┘
                          │
              ┌───────────▼───────────┐
              │       Supabase        │
              │  ┌─────────────────┐  │
              │  │   PostgreSQL    │  │
              │  └─────────────────┘  │
              │  ┌─────────────────┐  │
              │  │   Auth          │  │
              │  └─────────────────┘  │
              │  ┌─────────────────┐  │
              │  │   Storage       │  │
              │  └─────────────────┘  │
              └───────────────────────┘
```

---

## 3. 路由結構

### 顧客端（無需登入）

| 路由 | 說明 |
|------|------|
| `/menu/[tableId]` | 掃 QR 碼後的點餐頁（含菜單、購物車） |
| `/menu/[tableId]/order/[orderId]` | 訂單提交後的明細頁 |

### 商戶後台（需登入）

| 路由 | 說明 |
|------|------|
| `/admin/login` | 登入頁 |
| `/admin/orders` | 訂單管理（服務員主頁） |
| `/admin/orders/[orderId]` | 訂單明細 |
| `/admin/checkout` | 結帳查詢（櫃檯主頁） |
| `/admin/menu` | 菜單管理 |
| `/admin/menu/categories` | 分類管理 |
| `/admin/tables` | 餐桌與 QR 碼管理（Admin） |
| `/admin/members` | 成員帳號管理（Admin） |

### API Routes

| 路徑 | 說明 |
|------|------|
| `POST /api/orders` | 顧客提交訂單 |
| `GET /api/orders` | 查詢訂單列表 |
| `PATCH /api/orders/[id]/status` | 更新訂單狀態 |
| `GET /api/menu` | 取得菜單（顧客端用） |
| `CRUD /api/admin/menu/*` | 菜單管理 |
| `CRUD /api/admin/members/*` | 帳號管理 |
| `CRUD /api/admin/tables/*` | 餐桌管理 |

---

## 4. 資料庫 Schema

### `profiles`（商戶成員，對應 Supabase Auth users）

| 欄位 | 型別 | 說明 |
|------|------|------|
| `id` | uuid (PK) | 對應 auth.users.id |
| `name` | text | 顯示名稱 |
| `role` | enum | `admin` / `waiter` / `cashier` |
| `is_active` | boolean | 是否啟用 |
| `created_at` | timestamptz | |

### `tables`（餐桌）

| 欄位 | 型別 | 說明 |
|------|------|------|
| `id` | serial (PK) | |
| `number` | smallint | 桌號 01–99，唯一 |
| `is_active` | boolean | 是否啟用 |

### `categories`（菜單分類）

| 欄位 | 型別 | 說明 |
|------|------|------|
| `id` | serial (PK) | |
| `name` | text | 分類名稱 |
| `sort_order` | smallint | 排序 |

### `menu_items`（菜品）

| 欄位 | 型別 | 說明 |
|------|------|------|
| `id` | serial (PK) | |
| `category_id` | int (FK) | 所屬分類 |
| `name` | text | 菜品名稱 |
| `description` | text | 說明（可空） |
| `price` | integer | 價格（新台幣） |
| `image_url` | text | Supabase Storage URL（可空） |
| `is_available` | boolean | 是否上架 |
| `sort_order` | smallint | 排序 |

### `orders`（訂單）

| 欄位 | 型別 | 說明 |
|------|------|------|
| `id` | uuid (PK) | |
| `table_number` | smallint | 桌號（快照，不做 FK） |
| `status` | enum | `preparing` / `served` / `paid` |
| `total_amount` | integer | 總金額（新台幣） |
| `created_at` | timestamptz | 建立時間 |
| `updated_at` | timestamptz | 最後更新時間 |

### `order_items`（訂單明細）

| 欄位 | 型別 | 說明 |
|------|------|------|
| `id` | serial (PK) | |
| `order_id` | uuid (FK) | 所屬訂單 |
| `menu_item_id` | int (FK) | 菜品（可空，防菜品刪除後遺失） |
| `name` | text | 菜品名稱快照 |
| `price` | integer | 單價快照 |
| `quantity` | smallint | 數量 |
| `note` | text | 備註（可空，例：不辣） |

> **快照設計**：`order_items` 儲存當時的菜品名稱與價格，避免日後菜品修改影響歷史訂單。

### 訂單保留策略

- 已結帳訂單（`status = paid`）建立超過 **7 天**後，由 Supabase 排程（pg_cron）或每日查詢時軟刪除。

---

## 5. 認證與權限

- 商戶後台使用 **Supabase Auth**（Email + Password）
- Next.js Middleware 攔截 `/admin/*` 路由，未登入導向 `/admin/login`
- 角色權限透過 `profiles.role` 判斷，敏感操作（帳號管理、餐桌管理）限 `admin`
- 顧客端完全公開，無需任何 token

---

## 6. QR 碼

- 格式：`https://<domain>/menu/<tableNumber>`（例：`/menu/05`）
- 由後台產生並顯示，Admin 可下載 PNG 自行列印
- 使用 `qrcode` npm 套件產生

---

## 7. 部署流程

```
本地開發
   │
   ├─ .env.local（Supabase 金鑰，不 commit）
   │
   └─ git push → GitHub
                    │
                    └─ Vercel 自動部署
                              │
                              └─ 環境變數設定於 Vercel Dashboard
```

### 環境變數

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

---

*下一步：確認 ARCH.md 內容後，進入 DEV-PLAN.md 分階段開發計畫。*
