# Easy Dine v5 — 專案說明

## 專案背景

小型餐廳點餐系統，第五版。前版本：
- **easy-dine**: PRD v0.2（功能規格最完整）
- **easy-dine-v2**: Node.js + React + SQLite + Socket.io（全功能本地版）
- **easy-dine-v3**: Next.js + TypeScript + Prisma + Supabase（未完成）

本版本為全新設計，不繼承前版程式碼，但可參考前版 PRD 作為功能參考。

## 通用規則

1. 請用用繁體中文回覆我
2. 文件格式我偏好 Markdown，若需描述流程圖或架構圖等請用Mermaid格式，並即時渲染成 png (或 jpg) 圖片，以利我筆記及閱讀。
3. 要請在要求我授權執行某些指令時，請**加上簡短的備註** (請儘量使用繁體中文進行備註)，說明這次指令的目的是什麼，備註內容儘量精簡，不要超過200字。
4. `.env` 含有敏感資訊，嚴格禁止 commit 或傳輸 ！

## Performance & Execution Efficiency

* **輸出持久化 (Output Persistence)**：
若某個指令（如 `curl`, `java`, `python`, 或 `sql`）的輸出結果需要透過 `grep`, `sed`, `awk`, 或 `jq` 進行多次分析，**務必**先將該輸出結果儲存至暫存檔中。

* **避免重複執行 (Avoid Redundant Execution)**：
若參數未曾變更，**請勿**重複執行相同的 `java` 或 `python` 腳本。在執行之前，請先檢查當前目錄下是否已存在先前生成的輸出檔案。

* **偏好的工作流程 (Preferred Workflow)**：
1. 執行高成本指令：`python script.py > temp_output.txt`
2. 進行多次分析：`grep "error" temp_output.txt`、`awk '{print $1}' temp_output.txt`
3. 當作業階段結束後再進行清理。

## 專案目標

建立一套適合小型餐廳使用的完整點餐系統，**管理員後台為核心重點**。

## 技術堆棧（待確認）

> 尚在規劃階段，技術選型將於 `docs/ARCH.md` 確認後填入。

## 文件結構

```
easy-dine-v5/
├── CLAUDE.md          # 本檔案（專案總覽）
├── docs/
│   ├── PRD.md         # 產品需求文件（與用戶討論後產出）
│   ├── ARCH.md        # 技術架構文件
│   └── DEV-PLAN.md    # 分階段開發計畫
└── src/               # 原始碼（確認文件後才開始）
```

## 開發原則

1. **文件先行**：PRD → ARCH → DEV-PLAN 全部確認後才開始實作
2. **管理員後台優先**：後台功能完整性優先於顧客端
3. **保持簡潔**：避免過度設計，功能以實用為主

## 進度狀態

- [x] Step 1：建立 CLAUDE.md
- [ ] Step 2：PRD.md（需求討論）
- [ ] Step 3：ARCH.md（技術架構）
- [ ] Step 4：DEV-PLAN.md（開發計畫）
- [ ] Step 5：開始實作
