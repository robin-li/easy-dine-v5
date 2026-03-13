# Easy Dine v5 — 分階段開發計畫 (DEV-PLAN)

> 版本：v2.0
> 日期：2026-03-13
> 狀態：確認

---

## 開發原則

- 每個 Phase 結束後可獨立運行與測試
- 優先讓核心流程跑通，再補齊細節
- 商戶後台優先於顧客端美化

---

## Sub-agent 分工總覽

```
Wave 1（序列，必須先完成）
└── Agent-A：基礎建設
        ↓ 完成後同時啟動 ↓
Wave 2（並行）
├── Agent-B：顧客點餐
├── Agent-C：訂單管理 + 結帳
├── Agent-D：菜單管理
└── Agent-E：Admin 管理
        ↓ 全部完成後 ↓
Wave 3（序列）
└── Agent-F：整合收尾
```

| Agent | 負責範圍 | 依賴 | 可並行 |
|-------|---------|------|--------|
| **Agent-A** | 基礎建設（Phase 0） | 無 | 否（必須最先完成） |
| **Agent-B** | 顧客點餐（Phase 1） | Agent-A | ✅ 與 C/D/E 並行 |
| **Agent-C** | 訂單管理 + 結帳（Phase 2+3） | Agent-A | ✅ 與 B/D/E 並行 |
| **Agent-D** | 菜單管理（Phase 4） | Agent-A | ✅ 與 B/C/E 並行 |
| **Agent-E** | Admin 管理（Phase 5） | Agent-A | ✅ 與 B/C/D 並行 |
| **Agent-F** | 整合收尾（Phase 6） | B+C+D+E | 否（必須最後） |

---

## Agent 職責邊界

### 負責目錄與檔案

```
src/
├── app/
│   ├── menu/                    ← Agent-B
│   ├── admin/
│   │   ├── login/               ← Agent-C
│   │   ├── orders/              ← Agent-C
│   │   ├── checkout/            ← Agent-C
│   │   ├── menu/                ← Agent-D
│   │   ├── members/             ← Agent-E
│   │   └── tables/              ← Agent-E
│   └── api/
│       ├── orders/              ← Agent-B（POST）+ Agent-C（PATCH status）
│       └── admin/
│           ├── menu/            ← Agent-D
│           ├── members/         ← Agent-E
│           └── tables/          ← Agent-E
├── lib/
│   ├── supabase/                ← Agent-A（建立，其他 agent 共用）
│   └── types/                   ← Agent-A（建立，其他 agent 共用）
└── components/
    ├── ui/                      ← Agent-A（shadcn/ui，共用）
    ├── menu/                    ← Agent-B
    ├── orders/                  ← Agent-C
    ├── admin-menu/              ← Agent-D
    └── admin/                   ← Agent-E
```

### Agent-A 提供給其他 Agent 的共用介面

Agent-A 完成後須交付以下，其他 Agent 才能開始：

1. **`src/lib/types/index.ts`** — 所有共用 TypeScript 型別
2. **`src/lib/supabase/client.ts`** — 瀏覽器端 Supabase client
3. **`src/lib/supabase/server.ts`** — Server Component / API Route 用 client
4. **`supabase/migrations/001_init.sql`** — 完整 Schema（已在 Supabase 執行完畢）
5. **`middleware.ts`** — `/admin/*` 路由保護骨架
6. **`.env.local.example`** — 環境變數範本

---

## Phase 0 — 基礎建設（Agent-A）

**目標**：建好骨架，能本地跑起來並部署到 Vercel

### 任務清單

- [ ] 初始化 Next.js 14 專案（TypeScript + App Router + Tailwind CSS）
- [ ] 安裝並設定 shadcn/ui（Button、Input、Table、Dialog、Badge、Tabs 等常用元件）
- [ ] 建立 Supabase 專案
  - [ ] 撰寫並執行完整 Schema SQL（含 Enum、Index、RLS 政策）
  - [ ] 開啟 Supabase Auth（Email/Password）
  - [ ] 建立 Supabase Storage bucket（`menu-images`，公開讀取）
- [ ] 建立共用型別（`src/lib/types/index.ts`）
  - [ ] `Profile`、`Table`、`Category`、`MenuItem`、`Order`、`OrderItem`
  - [ ] `OrderStatus` enum（`preparing` / `served` / `paid`）
  - [ ] `UserRole` enum（`admin` / `waiter` / `cashier`）
- [ ] 建立 Supabase client 工具函式
- [ ] 設定 `.env.local`（Supabase 金鑰）
- [ ] 連接 GitHub → Vercel，完成首次部署
- [ ] 建立 Admin 初始帳號（手動在 Supabase Dashboard 建立）

**驗收**：首頁可在 Vercel 上開啟，Supabase 連線正常，共用型別與 client 就緒

---

## Phase 1 — 顧客點餐（Agent-B）

**目標**：顧客掃 QR 碼後可完整走完點餐 → 提交訂單

**依賴**：Agent-A 完成

### 任務清單

- [ ] `/menu/[tableId]` 點餐頁面
  - [ ] 從資料庫讀取菜單（依分類分組）
  - [ ] 菜品卡片（名稱、描述、價格、圖片）
  - [ ] 加入購物車（含數量調整、備註輸入）
  - [ ] 購物車浮動按鈕 + 底部抽屜（手機友善）
  - [ ] 桌號不存在時顯示錯誤頁
- [ ] `POST /api/orders` API
  - [ ] 寫入 `orders` + `order_items`（含快照）
  - [ ] 驗證桌號存在
- [ ] `/menu/[tableId]/order/[orderId]` 訂單確認頁
  - [ ] 顯示訂單明細、金額
  - [ ] 顯示「請至櫃檯結帳」提示
- [ ] 手機 RWD 調整（以 375px 寬度為基準）

**驗收**：用手機掃 QR 碼，完整點餐並看到訂單明細

---

## Phase 2+3 — 訂單管理 + 結帳（Agent-C）

**目標**：服務員查看訂單更新狀態；櫃檯結帳

**依賴**：Agent-A 完成

### 任務清單

**Auth**
- [ ] `/admin/login` 登入頁（Supabase Auth）
- [ ] `middleware.ts` 完善（未登入導向 login）

**訂單管理**
- [ ] `/admin/orders` 訂單列表
  - [ ] 顯示進行中訂單（桌號、時間、狀態、金額）
  - [ ] 依狀態篩選（全部 / 準備中 / 上菜完成）
- [ ] `/admin/orders/[orderId]` 訂單明細
  - [ ] 顯示完整明細（菜品、數量、備註、小計）
  - [ ] 更新狀態按鈕：`準備中 → 上菜完成`
- [ ] `PATCH /api/orders/[id]/status` API
  - [ ] 驗證登入身份
  - [ ] 狀態流轉驗證（只能往前）

**結帳**
- [ ] `/admin/checkout` 結帳頁
  - [ ] 輸入桌號查詢該桌「上菜完成」訂單
  - [ ] 顯示訂單明細與應付金額
  - [ ] 「確認收款」→ 狀態更新為 `paid`（限 `cashier` / `admin`）

**驗收**：完整跑通「顧客點餐 → 服務員上菜 → 櫃檯結帳」全流程

---

## Phase 4 — 菜單管理（Agent-D）

**目標**：商戶成員可在後台維護分類與菜品

**依賴**：Agent-A 完成

### 任務清單

- [ ] `/admin/menu/categories` 分類管理
  - [ ] 分類列表（含排序）
  - [ ] 新增 / 編輯 / 刪除分類
- [ ] `/admin/menu` 菜品管理
  - [ ] 菜品列表（依分類，含上架狀態）
  - [ ] 新增 / 編輯菜品（名稱、分類、價格、描述、上下架）
  - [ ] 圖片上傳至 Supabase Storage（`menu-images` bucket）
  - [ ] 刪除菜品（有訂單紀錄者僅下架，不物理刪除）
- [ ] `CRUD /api/admin/menu/items` API
- [ ] `CRUD /api/admin/menu/categories` API

**驗收**：新增一道菜，顧客端立即可見；刪除有訂單歷史的菜品會改為下架

---

## Phase 5 — Admin 管理（Agent-E）

**目標**：Admin 可管理成員帳號與餐桌

**依賴**：Agent-A 完成

### 任務清單

- [ ] `/admin/members` 成員管理（限 `admin` 角色）
  - [ ] 成員列表（姓名、角色、狀態）
  - [ ] 新增成員（Supabase Admin API 建立帳號 + 寫入 profiles）
  - [ ] 編輯角色 / 停用帳號
- [ ] `/admin/tables` 餐桌管理（限 `admin` 角色）
  - [ ] 餐桌列表
  - [ ] 新增 / 刪除桌號（01–99）
  - [ ] 產生 QR 碼預覽（`qrcode` 套件）
  - [ ] 下載單張 QR 碼 PNG
- [ ] `CRUD /api/admin/members` API
- [ ] `CRUD /api/admin/tables` API

**驗收**：Admin 可新增服務員帳號並產出桌號 QR 碼供列印

---

## Phase 6 — 整合收尾（Agent-F）

**目標**：整合所有模組，確保系統穩定可上線

**依賴**：Agent-B + C + D + E 全部完成

### 任務清單

- [ ] **Seed 資料腳本**（`supabase/seed.sql`）
  - [ ] 範例分類（主餐、飲料、甜點）
  - [ ] 範例菜品（含定價）
  - [ ] 範例餐桌（01–10）
- [ ] **訂單 7 天自動清除**
  - [ ] Supabase pg_cron 排程（每日凌晨 3:00）
  - [ ] SQL：`DELETE FROM orders WHERE status = 'paid' AND created_at < NOW() - INTERVAL '7 days'`
- [ ] **錯誤處理統一**
  - [ ] API 統一錯誤回應格式
  - [ ] 顧客端友善錯誤頁（桌號不存在、訂單不存在）
  - [ ] 商戶後台 loading / empty state
- [ ] **全端整合測試**
  - [ ] 完整點餐 → 結帳流程（手機 + 桌機）
  - [ ] 菜單管理 CRUD
  - [ ] 成員帳號新增與登入
  - [ ] QR 碼掃描測試
- [ ] Vercel 生產環境變數確認
- [ ] Admin 後台側邊導覽統一整理

**驗收**：完整流程在生產環境跑通，QR 碼可掃，錯誤情境有友善提示

---

## 執行時間軸

```
Wave 1
  Agent-A ████████████ (基礎建設)
                       |
Wave 2                 ▼
  Agent-B              ████████ (顧客點餐)        ─┐
  Agent-C              ████████████ (訂單+結帳)    ─┤ 並行
  Agent-D              ██████ (菜單管理)            ─┤
  Agent-E              ██████ (Admin管理)           ─┘
                                    |
Wave 3                              ▼
  Agent-F                           █████ (整合收尾)
```

> Wave 2 完成後（Phase 1–5），核心流程已全通，可部署給餐廳試用。

---

## Agent 啟動提示（Prompt 範本）

### Agent-A
```
你是 Easy Dine v5 的 Agent-A（基礎建設）。
請依照 docs/ARCH.md 的技術堆棧與 Schema，完成以下工作：
1. 初始化 Next.js 14（TypeScript + App Router + Tailwind）
2. 安裝 shadcn/ui
3. 產出 supabase/migrations/001_init.sql（完整 Schema + RLS）
4. 建立 src/lib/types/index.ts（所有共用型別）
5. 建立 src/lib/supabase/client.ts 與 server.ts
完成後，其他 Agent 才能啟動。
```

### Agent-B
```
你是 Easy Dine v5 的 Agent-B（顧客點餐）。
Agent-A 已完成基礎建設，共用型別在 src/lib/types/index.ts。
請完成 Phase 1 的所有任務（docs/DEV-PLAN.md Phase 1 任務清單）。
負責目錄：src/app/menu/、src/app/api/orders/（POST）、src/components/menu/
```

### Agent-C
```
你是 Easy Dine v5 的 Agent-C（訂單管理 + 結帳）。
Agent-A 已完成基礎建設，共用型別在 src/lib/types/index.ts。
請完成 Phase 2+3 的所有任務（docs/DEV-PLAN.md Phase 2+3 任務清單）。
負責目錄：src/app/admin/login/、orders/、checkout/、src/app/api/orders/（PATCH）
```

### Agent-D
```
你是 Easy Dine v5 的 Agent-D（菜單管理）。
Agent-A 已完成基礎建設，共用型別在 src/lib/types/index.ts。
請完成 Phase 4 的所有任務（docs/DEV-PLAN.md Phase 4 任務清單）。
負責目錄：src/app/admin/menu/、src/app/api/admin/menu/
```

### Agent-E
```
你是 Easy Dine v5 的 Agent-E（Admin 管理）。
Agent-A 已完成基礎建設，共用型別在 src/lib/types/index.ts。
請完成 Phase 5 的所有任務（docs/DEV-PLAN.md Phase 5 任務清單）。
負責目錄：src/app/admin/members/、tables/、src/app/api/admin/members/、tables/
```

### Agent-F
```
你是 Easy Dine v5 的 Agent-F（整合收尾）。
所有功能 Agent 已完成，請完成 Phase 6 的所有任務（docs/DEV-PLAN.md Phase 6 任務清單）。
整合全端，確保錯誤處理統一、Seed 資料完整、生產環境可正常運行。
```

---

*確認後，執行 Agent-A 開始實作。*
