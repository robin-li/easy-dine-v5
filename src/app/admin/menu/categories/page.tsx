'use client'

import React, { useCallback, useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
import { Category } from '@/lib/types'

type DialogMode = 'add' | 'edit' | 'delete' | null

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogMode, setDialogMode] = useState<DialogMode>(null)
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null)
  const [formName, setFormName] = useState('')
  const [formSortOrder, setFormSortOrder] = useState('0')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadCategories = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/menu/categories')
      const data = await res.json()
      if (Array.isArray(data)) setCategories(data)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadCategories()
  }, [loadCategories])

  const openAddDialog = () => {
    setSelectedCategory(null)
    setFormName('')
    setFormSortOrder('0')
    setError(null)
    setDialogMode('add')
  }

  const openEditDialog = (cat: Category) => {
    setSelectedCategory(cat)
    setFormName(cat.name)
    setFormSortOrder(String(cat.sort_order))
    setError(null)
    setDialogMode('edit')
  }

  const openDeleteDialog = (cat: Category) => {
    setSelectedCategory(cat)
    setError(null)
    setDialogMode('delete')
  }

  const closeDialog = () => {
    setDialogMode(null)
    setSelectedCategory(null)
    setError(null)
  }

  const handleSave = async () => {
    if (!formName.trim()) {
      setError('分類名稱為必填')
      return
    }
    setSaving(true)
    setError(null)
    try {
      let res: Response
      if (dialogMode === 'add') {
        res = await fetch('/api/admin/menu/categories', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: formName.trim(),
            sort_order: parseInt(formSortOrder, 10) || 0,
          }),
        })
      } else {
        res = await fetch(`/api/admin/menu/categories/${selectedCategory!.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: formName.trim(),
            sort_order: parseInt(formSortOrder, 10) || 0,
          }),
        })
      }

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || '儲存失敗')
      }

      closeDialog()
      await loadCategories()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : '發生未知錯誤')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!selectedCategory) return
    setSaving(true)
    setError(null)
    try {
      const res = await fetch(`/api/admin/menu/categories/${selectedCategory.id}`, {
        method: 'DELETE',
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || '刪除失敗')
      }
      closeDialog()
      await loadCategories()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : '發生未知錯誤')
    } finally {
      setSaving(false)
    }
  }

  const isFormOpen = dialogMode === 'add' || dialogMode === 'edit'
  const isDeleteOpen = dialogMode === 'delete'

  return (
    <div className="p-6 space-y-4">
      {/* 標題列 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">分類管理</h1>
          <p className="text-sm text-muted-foreground mt-0.5">管理菜單分類及排序</p>
        </div>
        <Button onClick={openAddDialog}>
          <PlusIcon />
          新增分類
        </Button>
      </div>

      {/* 列表 */}
      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>分類名稱</TableHead>
              <TableHead>排序號</TableHead>
              <TableHead className="text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={3} className="text-center text-muted-foreground py-8">
                  載入中...
                </TableCell>
              </TableRow>
            ) : categories.length === 0 ? (
              <TableRow>
                <TableCell colSpan={3} className="text-center text-muted-foreground py-8">
                  尚無分類，請點擊「新增分類」建立第一個分類
                </TableCell>
              </TableRow>
            ) : (
              categories.map((cat) => (
                <TableRow key={cat.id}>
                  <TableCell className="font-medium">{cat.name}</TableCell>
                  <TableCell>{cat.sort_order}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => openEditDialog(cat)}
                        title="編輯"
                      >
                        <PencilIcon />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="text-destructive hover:text-destructive"
                        onClick={() => openDeleteDialog(cat)}
                        title="刪除"
                      >
                        <Trash2Icon />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* 新增 / 編輯 Dialog */}
      <Dialog open={isFormOpen} onOpenChange={(open) => !open && closeDialog()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {dialogMode === 'add' ? '新增分類' : '編輯分類'}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {error && (
              <div className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="cat-name">
                分類名稱 <span className="text-destructive">*</span>
              </Label>
              <Input
                id="cat-name"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="請輸入分類名稱"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSave()
                }}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cat-sort">排序號</Label>
              <Input
                id="cat-sort"
                type="number"
                min="0"
                value={formSortOrder}
                onChange={(e) => setFormSortOrder(e.target.value)}
                placeholder="0"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={closeDialog}>
              取消
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? '儲存中...' : '儲存'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 刪除確認 Dialog */}
      <Dialog open={isDeleteOpen} onOpenChange={(open) => !open && closeDialog()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>確認刪除分類</DialogTitle>
          </DialogHeader>
          <div className="py-2 space-y-2">
            {error && (
              <div className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </div>
            )}
            <p className="text-sm text-muted-foreground">
              確定要刪除分類「
              <span className="font-medium text-foreground">
                {selectedCategory?.name}
              </span>
              」嗎？此操作無法復原。
            </p>
            <p className="text-sm text-muted-foreground">
              若此分類下仍有菜品，將無法刪除。
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={closeDialog}>
              取消
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={saving}
            >
              {saving ? '刪除中...' : '確認刪除'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
