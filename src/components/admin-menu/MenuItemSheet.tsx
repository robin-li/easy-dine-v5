'use client'

import React, { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { XIcon } from 'lucide-react'
import { Category, MenuItem } from '@/lib/types'

interface MenuItemSheetProps {
  open: boolean
  onClose: () => void
  onSuccess: () => void
  item?: MenuItem | null // 若有值則為編輯模式
}

interface FormData {
  name: string
  category_id: string
  price: string
  description: string
  is_available: boolean
  sort_order: string
}

const defaultForm: FormData = {
  name: '',
  category_id: '',
  price: '',
  description: '',
  is_available: true,
  sort_order: '0',
}

export default function MenuItemSheet({
  open,
  onClose,
  onSuccess,
  item,
}: MenuItemSheetProps) {
  const [form, setForm] = useState<FormData>(defaultForm)
  const [categories, setCategories] = useState<Category[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // 載入分類
  useEffect(() => {
    fetch('/api/admin/menu/categories')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setCategories(data)
      })
      .catch(() => {})
  }, [])

  // 初始化表單資料
  useEffect(() => {
    if (!open) return
    if (item) {
      setForm({
        name: item.name,
        category_id: String(item.category_id),
        price: String(item.price),
        description: item.description || '',
        is_available: item.is_available,
        sort_order: String(item.sort_order),
      })
    } else {
      setForm(defaultForm)
    }
    setError(null)
  }, [open, item])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSaving(true)

    try {
      const payload = {
        name: form.name,
        category_id: parseInt(form.category_id, 10),
        price: parseFloat(form.price),
        description: form.description || null,
        is_available: form.is_available,
        sort_order: parseInt(form.sort_order, 10) || 0,
        image_url: null,
      }

      const url = item
        ? `/api/admin/menu/items/${item.id}`
        : '/api/admin/menu/items'
      const method = item ? 'PUT' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        const errData = await res.json()
        throw new Error(errData.error || '儲存失敗')
      }

      onSuccess()
      onClose()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : '發生未知錯誤')
    } finally {
      setSaving(false)
    }
  }

  if (!open) return null

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/40"
        onClick={onClose}
      />

      {/* Sheet panel */}
      <div className="fixed right-0 top-0 z-50 h-full w-full max-w-lg bg-background shadow-xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h2 className="text-lg font-semibold">
            {item ? '編輯菜品' : '新增菜品'}
          </h2>
          <Button variant="ghost" size="icon-sm" onClick={onClose}>
            <XIcon />
          </Button>
        </div>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto px-6 py-4 space-y-4"
        >
          {error && (
            <div className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </div>
          )}

          {/* 名稱 */}
          <div className="space-y-1.5">
            <Label htmlFor="item-name">
              名稱 <span className="text-destructive">*</span>
            </Label>
            <Input
              id="item-name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="請輸入菜品名稱"
              required
            />
          </div>

          {/* 分類 */}
          <div className="space-y-1.5">
            <Label>
              分類 <span className="text-destructive">*</span>
            </Label>
            <Select
              value={form.category_id}
              onValueChange={(value) =>
                setForm({ ...form, category_id: value ?? '' })
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="請選擇分類" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={String(cat.id)}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* 價格 */}
          <div className="space-y-1.5">
            <Label htmlFor="item-price">
              價格 <span className="text-destructive">*</span>
            </Label>
            <Input
              id="item-price"
              type="number"
              min="0"
              step="1"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              placeholder="請輸入價格"
              required
            />
          </div>

          {/* 描述 */}
          <div className="space-y-1.5">
            <Label htmlFor="item-description">描述（選填）</Label>
            <Textarea
              id="item-description"
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              placeholder="請輸入菜品描述"
              rows={3}
            />
          </div>

          {/* 排序號 */}
          <div className="space-y-1.5">
            <Label htmlFor="item-sort">排序號</Label>
            <Input
              id="item-sort"
              type="number"
              min="0"
              value={form.sort_order}
              onChange={(e) =>
                setForm({ ...form, sort_order: e.target.value })
              }
              placeholder="0"
            />
          </div>

          {/* 上架狀態 */}
          <div className="flex items-center gap-3">
            <Label htmlFor="item-available" className="cursor-pointer">
              上架狀態
            </Label>
            <button
              id="item-available"
              type="button"
              role="switch"
              aria-checked={form.is_available}
              onClick={() =>
                setForm({ ...form, is_available: !form.is_available })
              }
              className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                form.is_available ? 'bg-primary' : 'bg-input'
              }`}
            >
              <span
                className={`pointer-events-none block h-4 w-4 rounded-full bg-background shadow-lg ring-0 transition-transform ${
                  form.is_available ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </button>
            <span className="text-sm text-muted-foreground">
              {form.is_available ? '上架中' : '已下架'}
            </span>
          </div>

          {/* 圖片上傳（已停用） */}
          <div className="space-y-1.5">
            <Label>圖片</Label>
            <p className="text-sm text-muted-foreground">
              圖片上傳功能目前暫停，敬請期待
            </p>
          </div>
        </form>

        {/* Footer */}
        <div className="border-t px-6 py-4 flex justify-end gap-2 bg-muted/30">
          <Button type="button" variant="outline" onClick={onClose}>
            取消
          </Button>
          <Button type="submit" disabled={saving} onClick={handleSubmit}>
            {saving ? '儲存中...' : '儲存'}
          </Button>
        </div>
      </div>
    </>
  )
}
