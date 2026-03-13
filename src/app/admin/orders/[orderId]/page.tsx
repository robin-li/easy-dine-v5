'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import type { OrderWithItems, OrderStatus } from '@/lib/types'
import StatusBadge from '@/components/orders/StatusBadge'
import { Button } from '@/components/ui/button'

function formatDateTime(dateStr: string): string {
  return new Date(dateStr).toLocaleString('zh-TW', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function OrderDetailPage() {
  const params = useParams()
  const orderId = params.orderId as string

  const [order, setOrder] = useState<OrderWithItems | null>(null)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchOrder = async () => {
      setLoading(true)
      try {
        const res = await fetch(`/api/admin/orders/${orderId}`)
        if (!res.ok) {
          setError('找不到此訂單')
        } else {
          const data = await res.json()
          setOrder(data as OrderWithItems)
        }
      } catch {
        setError('網路錯誤，請稍後再試')
      } finally {
        setLoading(false)
      }
    }

    if (orderId) fetchOrder()
  }, [orderId])

  const updateStatus = async (newStatus: OrderStatus) => {
    setActionLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      })

      const json = await res.json()

      if (!res.ok) {
        setError(json.error ?? '更新失敗')
        return
      }

      // 更新本地狀態，不需重新整理頁面
      setOrder((prev) =>
        prev
          ? { ...prev, status: newStatus, updated_at: json.order.updated_at }
          : prev
      )
    } catch {
      setError('網路錯誤，請稍後再試')
    } finally {
      setActionLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="text-center py-12 text-gray-500">載入中...</div>
    )
  }

  if (!order) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500 mb-4">找不到此訂單</p>
        <Link
          href="/admin/orders"
          className="text-blue-600 hover:underline text-sm"
        >
          ← 返回訂單列表
        </Link>
      </div>
    )
  }

  const subtotal = order.order_items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  )

  return (
    <div className="max-w-2xl">
      {/* Back link */}
      <Link
        href="/admin/orders"
        className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-5 transition-colors"
      >
        ← 返回訂單列表
      </Link>

      {/* Order Info Card */}
      <div className="bg-white rounded-lg border border-gray-200 p-6 mb-4">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h1 className="text-xl font-bold text-gray-900">
              {order.table_number} 桌
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              訂單編號：{order.id.slice(0, 8)}...
            </p>
          </div>
          <StatusBadge status={order.status as OrderStatus} />
        </div>

        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-gray-500">建立時間</p>
            <p className="font-medium text-gray-900 mt-0.5">
              {formatDateTime(order.created_at)}
            </p>
          </div>
          <div>
            <p className="text-gray-500">更新時間</p>
            <p className="font-medium text-gray-900 mt-0.5">
              {formatDateTime(order.updated_at)}
            </p>
          </div>
        </div>
      </div>

      {/* Order Items */}
      <div className="bg-white rounded-lg border border-gray-200 mb-4 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">訂單明細</h2>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left font-medium text-gray-600">品項</th>
              <th className="px-6 py-3 text-center font-medium text-gray-600">數量</th>
              <th className="px-6 py-3 text-right font-medium text-gray-600">單價</th>
              <th className="px-6 py-3 text-right font-medium text-gray-600">小計</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {order.order_items.map((item) => (
              <tr key={item.id}>
                <td className="px-6 py-3">
                  <p className="font-medium text-gray-900">{item.name}</p>
                  {item.note && (
                    <p className="text-xs text-gray-400 mt-0.5">備註：{item.note}</p>
                  )}
                </td>
                <td className="px-6 py-3 text-center text-gray-700">
                  {item.quantity}
                </td>
                <td className="px-6 py-3 text-right text-gray-700">
                  NT$ {item.price.toLocaleString()}
                </td>
                <td className="px-6 py-3 text-right font-medium text-gray-900">
                  NT$ {(item.price * item.quantity).toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t border-gray-200 bg-gray-50">
            <tr>
              <td
                colSpan={3}
                className="px-6 py-3 text-right font-semibold text-gray-700"
              >
                合計
              </td>
              <td className="px-6 py-3 text-right font-bold text-gray-900 text-base">
                NT$ {subtotal.toLocaleString()}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-4 px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Action Buttons */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        {order.status === 'preparing' && (
          <Button
            onClick={() => updateStatus('served')}
            disabled={actionLoading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 text-base"
          >
            {actionLoading ? '處理中...' : '✓ 標記為上菜完成'}
          </Button>
        )}

        {order.status === 'served' && (
          <Button
            onClick={() => updateStatus('paid')}
            disabled={actionLoading}
            className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 text-base"
          >
            {actionLoading
              ? '處理中...'
              : `收款完成（結帳）NT$ ${subtotal.toLocaleString()}`}
          </Button>
        )}

        {order.status === 'paid' && (
          <div className="flex items-center justify-center gap-2 py-3">
            <span className="text-green-600 text-lg">✓</span>
            <span className="font-semibold text-green-700 text-base">
              此訂單已結帳完成
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
