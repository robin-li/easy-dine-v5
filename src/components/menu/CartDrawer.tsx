'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import type { CartItem } from '@/lib/types'

interface CartDrawerProps {
  isOpen: boolean
  onClose: () => void
  cartItems: CartItem[]
  tableNumber: number
  onUpdateQuantity: (menuItemId: number, delta: number) => void
  onUpdateNote: (menuItemId: number, note: string) => void
  onClearCart: () => void
}

export default function CartDrawer({
  isOpen,
  onClose,
  cartItems,
  tableNumber,
  onUpdateQuantity,
  onUpdateNote,
  onClearCart,
}: CartDrawerProps) {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const total = cartItems.reduce(
    (sum, item) => sum + item.menuItem.price * item.quantity,
    0
  )

  const handleSubmit = async () => {
    if (isSubmitting) return
    setIsSubmitting(true)
    setErrorMsg(null)

    try {
      const payload = {
        table_number: tableNumber,
        items: cartItems.map((item) => ({
          menu_item_id: item.menuItem.id,
          quantity: item.quantity,
          note: item.note || undefined,
        })),
      }

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const data = await res.json()

      if (!res.ok) {
        setErrorMsg(data.error ?? '送出失敗，請重試')
        return
      }

      onClearCart()
      router.push(`/menu/${tableNumber}/order/${data.order_id}`)
    } catch {
      setErrorMsg('網路錯誤，請重試')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <>
      {/* 背景遮罩 */}
      <div
        className={`fixed inset-0 bg-black/40 z-40 transition-opacity duration-300 ${
          isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
      />

      {/* 抽屜本體 */}
      <div
        className={`fixed bottom-0 left-0 right-0 z-50 bg-white rounded-t-2xl shadow-lg
          transition-transform duration-300 ease-out max-h-[80vh] flex flex-col
          ${isOpen ? 'translate-y-0' : 'translate-y-full'}`}
      >
        {/* 拖動把手 */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 bg-gray-300 rounded-full" />
        </div>

        {/* 標題列 */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-800">購物車</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 p-1"
            aria-label="關閉"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* 品項列表 */}
        <div className="flex-1 overflow-y-auto px-4 py-2 space-y-3">
          {cartItems.length === 0 ? (
            <p className="text-center text-gray-400 py-8">購物車是空的</p>
          ) : (
            cartItems.map((item) => (
              <div
                key={item.menuItem.id}
                className="bg-gray-50 rounded-xl p-3 space-y-2"
              >
                {/* 品項名稱 + 數量控制 */}
                <div className="flex items-center justify-between">
                  <span className="font-medium text-gray-800 flex-1 mr-2">
                    {item.menuItem.name}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onUpdateQuantity(item.menuItem.id, -1)}
                      className="w-7 h-7 rounded-full bg-orange-100 text-orange-600 font-bold text-lg
                        flex items-center justify-center hover:bg-orange-200 transition-colors"
                    >
                      −
                    </button>
                    <span className="w-5 text-center font-semibold text-gray-800">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => onUpdateQuantity(item.menuItem.id, 1)}
                      className="w-7 h-7 rounded-full bg-orange-500 text-white font-bold text-lg
                        flex items-center justify-center hover:bg-orange-600 transition-colors"
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* 小計 */}
                <div className="text-right text-sm text-gray-500">
                  NT${item.menuItem.price} × {item.quantity} ={' '}
                  <span className="font-semibold text-orange-600">
                    NT${item.menuItem.price * item.quantity}
                  </span>
                </div>

                {/* 備註 */}
                <input
                  type="text"
                  value={item.note}
                  onChange={(e) => onUpdateNote(item.menuItem.id, e.target.value)}
                  placeholder="備註（不辣、不蔥...）"
                  className="w-full text-sm border border-gray-200 rounded-lg px-3 py-1.5
                    text-gray-700 placeholder-gray-400 focus:outline-none focus:border-orange-400"
                />
              </div>
            ))
          )}
        </div>

        {/* 錯誤訊息 */}
        {errorMsg && (
          <div className="mx-4 mb-2 px-3 py-2 bg-red-50 border border-red-200 rounded-lg
            text-sm text-red-600">
            {errorMsg}
          </div>
        )}

        {/* 底部：總計 + 送出 */}
        <div className="px-4 pb-6 pt-3 border-t border-gray-100 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-gray-600">合計</span>
            <span className="text-xl font-bold text-orange-600">NT${total}</span>
          </div>
          <button
            onClick={handleSubmit}
            disabled={isSubmitting || cartItems.length === 0}
            className="w-full py-3.5 bg-orange-500 text-white font-bold rounded-xl text-base
              hover:bg-orange-600 active:bg-orange-700 transition-colors
              disabled:bg-gray-300 disabled:cursor-not-allowed"
          >
            {isSubmitting ? '送出中...' : '確認送出'}
          </button>
        </div>
      </div>
    </>
  )
}
