'use client'

import { useState, useEffect, useCallback } from 'react'
import type { Order, OrderStatus } from '@/lib/types'
import StatusBadge from '@/components/orders/StatusBadge'
import { Button } from '@/components/ui/button'

type FilterTab = 'all' | 'preparing' | 'served'

function formatRelativeTime(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const minutes = Math.floor(diff / 60000)
  if (minutes < 1) return '剛剛'
  if (minutes < 60) return `${minutes} 分鐘前`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} 小時前`
  return `${Math.floor(hours / 24)} 天前`
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<FilterTab>('all')
  const [showPaid, setShowPaid] = useState(false)

  const fetchOrders = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/orders')
      if (res.ok) {
        const data = await res.json()
        if (Array.isArray(data)) setOrders(data as Order[])
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchOrders()
  }, [fetchOrders])

  // 進行中訂單（準備中 + 上菜完成）
  const activeOrders = orders.filter((o) => o.status !== 'paid')
  const paidOrders = orders.filter((o) => o.status === 'paid')

  const filteredActive =
    tab === 'all'
      ? activeOrders
      : activeOrders.filter((o) => o.status === tab)

  const TAB_ITEMS: { key: FilterTab; label: string }[] = [
    { key: 'all', label: '全部' },
    { key: 'preparing', label: '準備中' },
    { key: 'served', label: '上菜完成' },
  ]

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">訂單管理</h1>
        <Button variant="outline" size="sm" onClick={fetchOrders} disabled={loading}>
          {loading ? '載入中...' : '重新整理'}
        </Button>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-1 mb-4 border-b border-gray-200">
        {TAB_ITEMS.map((item) => {
          const count =
            item.key === 'all'
              ? activeOrders.length
              : activeOrders.filter((o) => o.status === item.key).length

          return (
            <button
              key={item.key}
              onClick={() => setTab(item.key)}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                tab === item.key
                  ? 'border-gray-900 text-gray-900'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {item.label}
              <span className="ml-1.5 text-xs bg-gray-100 text-gray-600 rounded-full px-1.5 py-0.5">
                {count}
              </span>
            </button>
          )
        })}
      </div>

      {/* Active Orders Table */}
      {loading ? (
        <div className="text-center py-12 text-gray-500">載入中...</div>
      ) : filteredActive.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <p className="text-lg">目前沒有進行中的訂單</p>
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden mb-6">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left font-semibold text-gray-600">桌號</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-600">狀態</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-600">建立時間</th>
                <th className="px-4 py-3 text-right font-semibold text-gray-600">總金額</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredActive.map((order) => (
                <tr
                  key={order.id}
                  className="hover:bg-gray-50 cursor-pointer transition-colors"
                  onClick={() => {
                    window.location.href = `/admin/orders/${order.id}`
                  }}
                >
                  <td className="px-4 py-3 font-medium text-gray-900">
                    {order.table_number} 桌
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={order.status as OrderStatus} />
                  </td>
                  <td className="px-4 py-3 text-gray-500">
                    {formatRelativeTime(order.created_at)}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-gray-900">
                    NT$ {order.total_amount.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Paid Orders Toggle */}
      <div className="mt-4">
        <button
          onClick={() => setShowPaid((v) => !v)}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 transition-colors"
        >
          <span>{showPaid ? '▼' : '▶'}</span>
          已結帳訂單（{paidOrders.length} 筆）
        </button>

        {showPaid && paidOrders.length > 0 && (
          <div className="mt-3 bg-white rounded-lg border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-gray-600">桌號</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-600">狀態</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-600">建立時間</th>
                  <th className="px-4 py-3 text-right font-semibold text-gray-600">總金額</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {paidOrders.map((order) => (
                  <tr
                    key={order.id}
                    className="hover:bg-gray-50 cursor-pointer transition-colors opacity-60"
                    onClick={() => {
                      window.location.href = `/admin/orders/${order.id}`
                    }}
                  >
                    <td className="px-4 py-3 font-medium text-gray-900">
                      {order.table_number} 桌
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status="paid" />
                    </td>
                    <td className="px-4 py-3 text-gray-500">
                      {formatRelativeTime(order.created_at)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-gray-900">
                      NT$ {order.total_amount.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {showPaid && paidOrders.length === 0 && (
          <p className="mt-3 text-sm text-gray-400">沒有已結帳訂單</p>
        )}
      </div>
    </div>
  )
}
