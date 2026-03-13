'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import CartDrawer from './CartDrawer'
import type { CartItem, MenuItem } from '@/lib/types'
import type { CategoryWithItems } from '@/app/api/menu/route'

interface MenuClientProps {
  tableNumber: number
}

export default function MenuClient({ tableNumber }: MenuClientProps) {
  const [categories, setCategories] = useState<CategoryWithItems[]>([])
  const [activeCategory, setActiveCategory] = useState<number | null>(null)
  const [cartItems, setCartItems] = useState<CartItem[]>([])
  const [isCartOpen, setIsCartOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [fetchError, setFetchError] = useState<string | null>(null)
  const categoryRefs = useRef<Record<number, HTMLElement | null>>({})

  // 取得菜單資料
  useEffect(() => {
    fetch('/api/menu')
      .then((res) => res.json())
      .then((data) => {
        if (data.categories) {
          setCategories(data.categories)
          if (data.categories.length > 0) {
            setActiveCategory(data.categories[0].id)
          }
        } else {
          setFetchError('無法載入菜單，請重新整理頁面')
        }
      })
      .catch(() => setFetchError('網路錯誤，請重新整理頁面'))
      .finally(() => setIsLoading(false))
  }, [])

  // 切換分類 Tab，捲動到對應區塊
  const handleTabClick = (categoryId: number) => {
    setActiveCategory(categoryId)
    const el = categoryRefs.current[categoryId]
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  // 加入購物車
  const handleAddToCart = (menuItem: MenuItem) => {
    setCartItems((prev) => {
      const existing = prev.find((c) => c.menuItem.id === menuItem.id)
      if (existing) {
        return prev.map((c) =>
          c.menuItem.id === menuItem.id
            ? { ...c, quantity: c.quantity + 1 }
            : c
        )
      }
      return [...prev, { menuItem, quantity: 1, note: '' }]
    })
  }

  // 更新數量（delta: +1 / -1），數量為 0 時移除
  const handleUpdateQuantity = (menuItemId: number, delta: number) => {
    setCartItems((prev) => {
      return prev
        .map((c) =>
          c.menuItem.id === menuItemId
            ? { ...c, quantity: c.quantity + delta }
            : c
        )
        .filter((c) => c.quantity > 0)
    })
  }

  // 更新備註
  const handleUpdateNote = (menuItemId: number, note: string) => {
    setCartItems((prev) =>
      prev.map((c) =>
        c.menuItem.id === menuItemId ? { ...c, note } : c
      )
    )
  }

  const totalCount = cartItems.reduce((sum, c) => sum + c.quantity, 0)
  const totalAmount = cartItems.reduce(
    (sum, c) => sum + c.menuItem.price * c.quantity,
    0
  )

  const cartCountForItem = (menuItemId: number) =>
    cartItems.find((c) => c.menuItem.id === menuItemId)?.quantity ?? 0

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-orange-50">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-orange-600 font-medium">載入菜單中...</p>
        </div>
      </div>
    )
  }

  if (fetchError) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-orange-50 px-6">
        <div className="text-center">
          <p className="text-red-500 font-medium text-lg">{fetchError}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 px-6 py-2 bg-orange-500 text-white rounded-xl font-medium"
          >
            重新整理
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-gray-50 min-h-screen pb-24">
      {/* Header */}
      <header className="bg-orange-500 text-white sticky top-0 z-30 shadow-md">
        <div className="px-4 py-3 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold tracking-wide">Easy Dine</h1>
            <p className="text-orange-100 text-sm">桌號 {tableNumber}</p>
          </div>
          <div className="bg-orange-400/50 rounded-xl px-3 py-1.5">
            <span className="text-sm font-semibold">桌 {tableNumber}</span>
          </div>
        </div>

        {/* 分類 Tab 列 */}
        <div className="overflow-x-auto scrollbar-hide">
          <div className="flex gap-1 px-3 pb-3 w-max">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => handleTabClick(cat.id)}
                className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors
                  ${
                    activeCategory === cat.id
                      ? 'bg-white text-orange-600'
                      : 'bg-orange-400/50 text-white hover:bg-orange-400/70'
                  }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* 菜品列表 */}
      <main className="px-3 pt-4 space-y-6">
        {categories.map((cat) => (
          <section
            key={cat.id}
            ref={(el: HTMLElement | null) => { categoryRefs.current[cat.id] = el }}
          >
            <h2 className="text-base font-bold text-gray-700 mb-3 pl-1 border-l-4 border-orange-500 pl-3">
              {cat.name}
            </h2>

            {cat.menu_items.length === 0 ? (
              <p className="text-gray-400 text-sm pl-3">此分類暫無可點選菜品</p>
            ) : (
              <div className="space-y-3">
                {cat.menu_items.map((item) => {
                  const count = cartCountForItem(item.id)
                  return (
                    <div
                      key={item.id}
                      className="bg-white rounded-lg shadow-sm p-3 flex gap-3"
                    >
                      {/* 圖片 */}
                      {item.image_url && (
                        <div className="w-20 h-20 flex-shrink-0 rounded-lg overflow-hidden bg-gray-100">
                          <Image
                            src={item.image_url}
                            alt={item.name}
                            width={80}
                            height={80}
                            className="w-full h-full object-cover"
                            unoptimized
                          />
                        </div>
                      )}

                      {/* 文字資訊 */}
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-gray-800 text-sm leading-snug">
                          {item.name}
                        </h3>
                        {item.description && (
                          <p className="text-xs text-gray-400 mt-0.5 leading-snug line-clamp-2">
                            {item.description}
                          </p>
                        )}
                        <div className="mt-2 flex items-center justify-between">
                          <span className="text-orange-600 font-bold text-sm">
                            NT${item.price}
                          </span>

                          {/* 加入按鈕 or 數量顯示 */}
                          {count === 0 ? (
                            <button
                              onClick={() => handleAddToCart(item)}
                              className="w-8 h-8 rounded-full bg-orange-500 text-white text-xl font-bold
                                flex items-center justify-center hover:bg-orange-600 active:bg-orange-700
                                transition-colors shadow-sm"
                              aria-label={`加入 ${item.name}`}
                            >
                              +
                            </button>
                          ) : (
                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => handleUpdateQuantity(item.id, -1)}
                                className="w-7 h-7 rounded-full bg-orange-100 text-orange-600 font-bold
                                  flex items-center justify-center hover:bg-orange-200 transition-colors"
                              >
                                −
                              </button>
                              <span className="w-4 text-center text-sm font-bold text-gray-800">
                                {count}
                              </span>
                              <button
                                onClick={() => handleUpdateQuantity(item.id, 1)}
                                className="w-7 h-7 rounded-full bg-orange-500 text-white font-bold
                                  flex items-center justify-center hover:bg-orange-600 transition-colors"
                              >
                                +
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        ))}
      </main>

      {/* 底部購物車浮動按鈕 */}
      {totalCount > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-30 px-4 pb-5 pt-2 bg-gradient-to-t from-gray-50">
          <button
            onClick={() => setIsCartOpen(true)}
            className="w-full py-4 bg-orange-500 text-white font-bold rounded-2xl text-base
              shadow-lg hover:bg-orange-600 active:bg-orange-700 transition-colors
              flex items-center justify-between px-5"
          >
            <span className="bg-orange-400/60 px-2.5 py-0.5 rounded-full text-sm">
              已選 {totalCount} 項
            </span>
            <span>NT${totalAmount}</span>
            <span className="flex items-center gap-1">
              結帳
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
              </svg>
            </span>
          </button>
        </div>
      )}

      {/* 購物車抽屜 */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cartItems={cartItems}
        tableNumber={tableNumber}
        onUpdateQuantity={handleUpdateQuantity}
        onUpdateNote={handleUpdateNote}
        onClearCart={() => setCartItems([])}
      />
    </div>
  )
}
