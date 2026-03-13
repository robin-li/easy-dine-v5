'use client'

import { useState } from 'react'
import type { OrderWithItems } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export default function CheckoutPage() {
  const [tableNumber, setTableNumber] = useState('')
  const [orders, setOrders] = useState<OrderWithItems[]>([])
  const [loading, setLoading] = useState(false)
  const [checkoutLoading, setCheckoutLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const totalAmount = orders.reduce((sum, o) => sum + o.total_amount, 0)

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    const num = parseInt(tableNumber, 10)
    if (!num || num < 1 || num > 99) {
      setError('請輸入有效的桌號（1–99）')
      return
    }

    setLoading(true)
    setError(null)
    setSuccess(false)
    setOrders([])

    try {
      const res = await fetch(`/api/admin/checkout?table_number=${num}`)
      if (!res.ok) {
        setError('查詢失敗，請稍後再試')
      } else {
        const data = await res.json()
        setOrders((data ?? []) as OrderWithItems[])
      }
    } catch {
      setError('網路錯誤，請稍後再試')
    }

    setSearched(true)
    setLoading(false)
  }

  const handleCheckout = async () => {
    if (orders.length === 0) return
    setCheckoutLoading(true)
    setError(null)

    try {
      const results = await Promise.all(
        orders.map((order) =>
          fetch(`/api/orders/${order.id}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: 'paid' }),
          }).then((r) => r.json())
        )
      )

      const failedResults = results.filter((r) => r.error)
      if (failedResults.length > 0) {
        setError(`部分訂單結帳失敗：${failedResults[0].error}`)
        return
      }

      setSuccess(true)
      setOrders([])
      setTableNumber('')
      setSearched(false)
    } catch {
      setError('結帳時發生網路錯誤，請稍後再試')
    } finally {
      setCheckoutLoading(false)
    }
  }

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">結帳</h1>

      {/* Search Form */}
      <form onSubmit={handleSearch} className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
        <Label htmlFor="tableNumber" className="text-base font-semibold text-gray-900 mb-3 block">
          輸入桌號查詢待結帳訂單
        </Label>
        <div className="flex gap-3">
          <Input
            id="tableNumber"
            type="number"
            min={1}
            max={99}
            placeholder="桌號（1–99）"
            value={tableNumber}
            onChange={(e) => {
              setTableNumber(e.target.value)
              setSearched(false)
              setSuccess(false)
              setError(null)
            }}
            className="max-w-[160px]"
          />
          <Button type="submit" disabled={loading || !tableNumber}>
            {loading ? '查詢中...' : '查詢'}
          </Button>
        </div>
      </form>

      {/* Success Message */}
      {success && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center mb-6">
          <p className="text-2xl mb-2">✓</p>
          <p className="font-bold text-green-700 text-lg">結帳完成！</p>
          <p className="text-green-600 text-sm mt-1">請輸入桌號繼續查詢</p>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="mb-4 px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Results */}
      {searched && !loading && !success && (
        <>
          {orders.length === 0 ? (
            <div className="bg-white rounded-lg border border-gray-200 p-10 text-center">
              <p className="text-gray-400 text-base">此桌目前無待結帳訂單</p>
              <p className="text-gray-300 text-sm mt-1">（只顯示「上菜完成」的訂單）</p>
            </div>
          ) : (
            <>
              {/* Orders List */}
              {orders.map((order, idx) => (
                <div
                  key={order.id}
                  className="bg-white rounded-lg border border-gray-200 mb-4 overflow-hidden"
                >
                  <div className="px-6 py-3 bg-gray-50 border-b border-gray-100 flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-700">
                      訂單 {idx + 1}
                    </span>
                    <span className="text-xs text-gray-400">
                      {order.id.slice(0, 8)}...
                    </span>
                  </div>
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-2.5 text-left font-medium text-gray-600">品項</th>
                        <th className="px-6 py-2.5 text-center font-medium text-gray-600">數量</th>
                        <th className="px-6 py-2.5 text-right font-medium text-gray-600">小計</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {order.order_items.map((item) => (
                        <tr key={item.id}>
                          <td className="px-6 py-2.5">
                            <p className="text-gray-900">{item.name}</p>
                            {item.note && (
                              <p className="text-xs text-gray-400">備註：{item.note}</p>
                            )}
                          </td>
                          <td className="px-6 py-2.5 text-center text-gray-700">
                            {item.quantity}
                          </td>
                          <td className="px-6 py-2.5 text-right text-gray-900">
                            NT$ {(item.price * item.quantity).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="border-t border-gray-200 bg-gray-50">
                      <tr>
                        <td
                          colSpan={2}
                          className="px-6 py-2.5 text-right text-sm text-gray-600"
                        >
                          本單小計
                        </td>
                        <td className="px-6 py-2.5 text-right font-semibold text-gray-900">
                          NT$ {order.total_amount.toLocaleString()}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              ))}

              {/* Total + Checkout */}
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-5">
                  <span className="text-gray-700 font-semibold text-lg">合計金額</span>
                  <span className="text-3xl font-bold text-gray-900">
                    NT$ {totalAmount.toLocaleString()}
                  </span>
                </div>
                <Button
                  onClick={handleCheckout}
                  disabled={checkoutLoading}
                  className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-4 text-lg"
                >
                  {checkoutLoading
                    ? '結帳中...'
                    : `確認收款 NT$ ${totalAmount.toLocaleString()}`}
                </Button>
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}
