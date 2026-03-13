'use client'

import React, { useCallback, useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { PlusIcon, PencilIcon, Trash2Icon } from 'lucide-react'
import { MenuItemWithCategory } from '@/lib/types'
import MenuItemSheet from '@/components/admin-menu/MenuItemSheet'

type GroupedItems = Record<string, MenuItemWithCategory[]>

export default function MenuPage() {
  const [items, setItems] = useState<MenuItemWithCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [editItem, setEditItem] = useState<MenuItemWithCategory | null>(null)
  const [deleteItem, setDeleteItem] = useState<MenuItemWithCategory | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const loadItems = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/menu/items')
      const data = await res.json()
      if (Array.isArray(data)) setItems(data)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadItems()
  }, [loadItems])

  // 依分類分組
  const grouped: GroupedItems = {}
  const categoryOrder: string[] = []
  for (const item of items) {
    const catName = item.category?.name ?? '未分類'
    if (!grouped[catName]) {
      grouped[catName] = []
      categoryOrder.push(catName)
    }
    grouped[catName].push(item)
  }

  const openAdd = () => {
    setEditItem(null)
    setSheetOpen(true)
  }

  const openEdit = (item: MenuItemWithCategory) => {
    setEditItem(item)
    setSheetOpen(true)
  }

  const openDelete = (item: MenuItemWithCategory) => {
    setDeleteItem(item)
    setDeleteError(null)
  }

  const closeDelete = () => {
    setDeleteItem(null)
    setDeleteError(null)
  }

  const handleDelete = async () => {
    if (!deleteItem) return
    setDeleteLoading(true)
    setDeleteError(null)
    try {
      const res = await fetch(`/api/admin/menu/items/${deleteItem.id}`, {
        method: 'DELETE',
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || '操作失敗')
      }
      const result = await res.json()
      closeDelete()
      await loadItems()
      if (result.action === 'deactivated') {
        // 可選：通知已下架
        console.info('菜品已下架（有歷史訂單，無法物理刪除）')
      }
    } catch (err: unknown) {
      setDeleteError(err instanceof Error ? err.message : '發生未知錯誤')
    } finally {
      setDeleteLoading(false)
    }
  }

  return (
    <div className="p-6 space-y-4">
      {/* 標題列 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">菜品管理</h1>
          <p className="text-sm text-muted-foreground mt-0.5">管理餐廳菜單及上架狀態</p>
        </div>
        <Button onClick={openAdd}>
          <PlusIcon />
          新增菜品
        </Button>
      </div>

      {/* 內容 */}
      {loading ? (
        <div className="flex items-center justify-center py-16 text-muted-foreground">
          載入中...
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-2">
          <p>尚無菜品</p>
          <Button variant="outline" onClick={openAdd}>
            <PlusIcon />
            新增第一道菜品
          </Button>
        </div>
      ) : (
        <div className="space-y-6">
          {categoryOrder.map((catName) => (
            <div key={catName} className="rounded-lg border bg-card">
              {/* 分類標題 */}
              <div className="border-b px-4 py-3">
                <h2 className="font-semibold text-base">{catName}</h2>
                <span className="text-xs text-muted-foreground">
                  共 {grouped[catName].length} 項
                </span>
              </div>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">圖片</TableHead>
                    <TableHead>名稱</TableHead>
                    <TableHead>分類</TableHead>
                    <TableHead>價格</TableHead>
                    <TableHead>狀態</TableHead>
                    <TableHead>排序</TableHead>
                    <TableHead className="text-right">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {grouped[catName].map((item) => (
                    <TableRow key={item.id}>
                      {/* 圖片縮圖 */}
                      <TableCell>
                        {item.image_url ? (
                          <img
                            src={item.image_url}
                            alt={item.name}
                            className="h-10 w-10 rounded-md object-cover"
                          />
                        ) : (
                          <div className="h-10 w-10 rounded-md bg-muted flex items-center justify-center text-muted-foreground text-xs">
                            無
                          </div>
                        )}
                      </TableCell>

                      {/* 名稱 */}
                      <TableCell className="font-medium">{item.name}</TableCell>

                      {/* 分類 */}
                      <TableCell className="text-muted-foreground text-sm">
                        {item.category?.name ?? '-'}
                      </TableCell>

                      {/* 價格 */}
                      <TableCell>
                        NT$ {Number(item.price).toLocaleString()}
                      </TableCell>

                      {/* 狀態 Badge */}
                      <TableCell>
                        {item.is_available ? (
                          <span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-green-100 text-green-800">
                            上架中
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium bg-gray-100 text-gray-600">
                            已下架
                          </span>
                        )}
                      </TableCell>

                      {/* 排序號 */}
                      <TableCell className="text-muted-foreground text-sm">
                        {item.sort_order}
                      </TableCell>

                      {/* 操作 */}
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => openEdit(item)}
                            title="編輯"
                          >
                            <PencilIcon />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="text-destructive hover:text-destructive"
                            onClick={() => openDelete(item)}
                            title={item.is_available ? '刪除/下架' : '刪除'}
                          >
                            <Trash2Icon />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ))}
        </div>
      )}

      {/* 新增 / 編輯 Sheet */}
      <MenuItemSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        onSuccess={loadItems}
        item={editItem}
      />

      {/* 刪除確認 Dialog */}
      <Dialog
        open={!!deleteItem}
        onOpenChange={(open) => !open && closeDelete()}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>確認刪除菜品</DialogTitle>
          </DialogHeader>
          <div className="py-2 space-y-2">
            {deleteError && (
              <div className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {deleteError}
              </div>
            )}
            <p className="text-sm text-muted-foreground">
              確定要對菜品「
              <span className="font-medium text-foreground">
                {deleteItem?.name}
              </span>
              」執行操作嗎？
            </p>
            <ul className="text-sm text-muted-foreground list-disc list-inside space-y-1">
              <li>若此菜品有歷史訂單紀錄，將自動改為「下架」</li>
              <li>若無歷史訂單，將永久刪除（含圖片）</li>
            </ul>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={closeDelete}>
              取消
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={deleteLoading}
            >
              {deleteLoading ? '處理中...' : '確認'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
