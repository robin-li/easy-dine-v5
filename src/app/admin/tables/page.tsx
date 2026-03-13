'use client'

import { useEffect, useState, useRef, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import type { Table } from '@/lib/types'

type TableWithQR = Table & { qrDataUrl?: string }

export default function TablesPage() {
  const [tables, setTables] = useState<TableWithQR[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // 新增餐桌
  const [addNumber, setAddNumber] = useState('')
  const [addLoading, setAddLoading] = useState(false)
  const [addError, setAddError] = useState<string | null>(null)

  // QR 預覽 Dialog
  const [qrPreviewOpen, setQrPreviewOpen] = useState(false)
  const [qrPreviewTable, setQrPreviewTable] = useState<TableWithQR | null>(null)
  const [qrPreviewUrl, setQrPreviewUrl] = useState<string>('')

  // 刪除確認 Dialog
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<TableWithQR | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const qrCacheRef = useRef<Map<number, string>>(new Map())

  const fetchTables = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/admin/tables')
      if (!res.ok) {
        const data = await res.json()
        setError(data.error ?? '載入失敗')
        return
      }
      const data: Table[] = await res.json()
      setTables(data)
      // 預先產生 QR 縮圖
      generateAllQRCodes(data)
    } catch {
      setError('網路錯誤')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchTables()
  }, [fetchTables])

  const generateAllQRCodes = async (tableList: Table[]) => {
    const QRCode = await import('qrcode')
    const updated: TableWithQR[] = await Promise.all(
      tableList.map(async (table) => {
        if (qrCacheRef.current.has(table.number)) {
          return { ...table, qrDataUrl: qrCacheRef.current.get(table.number) }
        }
        const tableNum = String(table.number).padStart(2, '0')
        const dataUrl = await QRCode.toDataURL(
          `${window.location.origin}/menu/${tableNum}`,
          { width: 120, margin: 1 }
        )
        qrCacheRef.current.set(table.number, dataUrl)
        return { ...table, qrDataUrl: dataUrl }
      })
    )
    setTables(updated)
  }

  const handleAdd = async () => {
    const num = parseInt(addNumber, 10)
    if (isNaN(num) || num < 1 || num > 99) {
      setAddError('桌號需介於 1–99 之間')
      return
    }
    setAddLoading(true)
    setAddError(null)
    try {
      const res = await fetch('/api/admin/tables', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ number: num }),
      })
      const data = await res.json()
      if (!res.ok) {
        setAddError(data.error ?? '新增失敗')
        return
      }
      // 產生 QR 並加入列表
      const QRCode = await import('qrcode')
      const tableNum = String(data.number).padStart(2, '0')
      const qrDataUrl = await QRCode.toDataURL(
        `${window.location.origin}/menu/${tableNum}`,
        { width: 120, margin: 1 }
      )
      qrCacheRef.current.set(data.number, qrDataUrl)
      setTables((prev) =>
        [...prev, { ...data, qrDataUrl }].sort((a, b) => a.number - b.number)
      )
      setAddNumber('')
    } catch {
      setAddError('網路錯誤')
    } finally {
      setAddLoading(false)
    }
  }

  const handlePreviewQR = async (table: TableWithQR) => {
    setQrPreviewTable(table)
    const tableNum = String(table.number).padStart(2, '0')
    // 產生大尺寸 QR
    const QRCode = await import('qrcode')
    const dataUrl = await QRCode.toDataURL(
      `${window.location.origin}/menu/${tableNum}`,
      { width: 300, margin: 2 }
    )
    setQrPreviewUrl(dataUrl)
    setQrPreviewOpen(true)
  }

  const handleDownloadQR = async (table: TableWithQR) => {
    const tableNum = String(table.number).padStart(2, '0')
    const QRCode = await import('qrcode')
    const dataUrl = await QRCode.toDataURL(
      `${window.location.origin}/menu/${tableNum}`,
      { width: 300, margin: 2 }
    )
    const a = document.createElement('a')
    a.href = dataUrl
    a.download = `table-${tableNum}-qr.png`
    a.click()
  }

  const openDelete = (table: TableWithQR) => {
    setDeleteTarget(table)
    setDeleteError(null)
    setDeleteOpen(true)
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleteLoading(true)
    setDeleteError(null)
    try {
      const res = await fetch(`/api/admin/tables/${deleteTarget.id}`, {
        method: 'DELETE',
      })
      if (!res.ok) {
        const data = await res.json()
        setDeleteError(data.error ?? '刪除失敗')
        return
      }
      setTables((prev) => prev.filter((t) => t.id !== deleteTarget.id))
      qrCacheRef.current.delete(deleteTarget.number)
      setDeleteOpen(false)
    } catch {
      setDeleteError('網路錯誤')
    } finally {
      setDeleteLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">餐桌管理</h1>
          <p className="mt-1 text-sm text-gray-500">管理餐廳桌位與 QR 碼</p>
        </div>
      </div>

      {/* 新增餐桌 */}
      <div className="flex items-end gap-3 rounded-lg border bg-white p-4 shadow-sm">
        <div className="space-y-1.5">
          <Label htmlFor="add-table-number">新增餐桌（桌號 1–99）</Label>
          <Input
            id="add-table-number"
            type="number"
            min={1}
            max={99}
            placeholder="輸入桌號"
            value={addNumber}
            onChange={(e) => { setAddNumber(e.target.value); setAddError(null) }}
            className="w-36"
            onKeyDown={(e) => { if (e.key === 'Enter') handleAdd() }}
          />
          {addError && <p className="text-xs text-red-600">{addError}</p>}
        </div>
        <Button onClick={handleAdd} disabled={addLoading || !addNumber}>
          {addLoading ? '新增中...' : '+ 新增餐桌'}
        </Button>
      </div>

      {error && (
        <div className="rounded-md bg-red-50 p-4 text-sm text-red-700">{error}</div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16 text-gray-400">載入中...</div>
      ) : tables.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-gray-400">
          <p className="text-lg">尚無餐桌資料</p>
          <p className="mt-1 text-sm">請先新增餐桌</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {tables.map((table) => (
            <Card key={table.id} className="overflow-hidden">
              <CardContent className="flex flex-col items-center gap-3 p-4">
                <div className="text-4xl font-bold text-gray-800">
                  {String(table.number).padStart(2, '0')}
                </div>
                {table.qrDataUrl ? (
                  <img
                    src={table.qrDataUrl}
                    alt={`桌號 ${table.number} QR 碼`}
                    className="h-20 w-20 rounded"
                  />
                ) : (
                  <div className="flex h-20 w-20 items-center justify-center rounded bg-gray-100 text-xs text-gray-400">
                    產生中...
                  </div>
                )}
                <div className="flex w-full flex-col gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full text-xs"
                    onClick={() => handlePreviewQR(table)}
                  >
                    預覽 QR
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full text-xs"
                    onClick={() => handleDownloadQR(table)}
                  >
                    下載 PNG
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full border-red-200 text-xs text-red-600 hover:bg-red-50 hover:text-red-700"
                    onClick={() => openDelete(table)}
                  >
                    刪除
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* QR 預覽 Dialog */}
      <Dialog open={qrPreviewOpen} onOpenChange={setQrPreviewOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>
              桌號 {qrPreviewTable ? String(qrPreviewTable.number).padStart(2, '0') : ''} — QR 碼
            </DialogTitle>
          </DialogHeader>
          <div className="flex flex-col items-center gap-4 py-4">
            {qrPreviewUrl && (
              <img
                src={qrPreviewUrl}
                alt="QR 碼"
                className="h-[300px] w-[300px] rounded border"
              />
            )}
            {qrPreviewTable && (
              <p className="text-xs text-gray-500 text-center break-all">
                {`${window.location.origin}/menu/${String(qrPreviewTable.number).padStart(2, '0')}`}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => qrPreviewTable && handleDownloadQR(qrPreviewTable)}
            >
              下載 PNG
            </Button>
            <Button onClick={() => setQrPreviewOpen(false)}>關閉</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 刪除確認 Dialog */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>確認刪除餐桌</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            {deleteError && (
              <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{deleteError}</div>
            )}
            <p className="text-sm text-gray-600">
              確定要刪除桌號{' '}
              <strong>{deleteTarget ? String(deleteTarget.number).padStart(2, '0') : ''}</strong>{' '}
              嗎？此操作無法復原。
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)} disabled={deleteLoading}>
              取消
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={deleteLoading}
            >
              {deleteLoading ? '刪除中...' : '確認刪除'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
