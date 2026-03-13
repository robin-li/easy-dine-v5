import { headers } from 'next/headers'
import type { OrderWithItems } from '@/lib/types'

interface OrderConfirmPageProps {
  params: { tableId: string; orderId: string }
}

async function getOrder(orderId: string): Promise<OrderWithItems | null> {
  try {
    // 取得 host 以建立完整 URL（Server Component 需要絕對路徑）
    const headersList = headers()
    const host = headersList.get('host') ?? 'localhost:3000'
    const protocol = process.env.NODE_ENV === 'production' ? 'https' : 'http'

    const res = await fetch(`${protocol}://${host}/api/orders/${orderId}`, {
      cache: 'no-store',
    })

    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

export default async function OrderConfirmPage({ params }: OrderConfirmPageProps) {
  const { tableId, orderId } = params
  const order = await getOrder(orderId)

  if (!order) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-orange-50 px-6">
        <div className="text-center max-w-sm">
          <div className="text-6xl mb-4">❌</div>
          <h1 className="text-xl font-bold text-gray-800 mb-2">找不到訂單</h1>
          <p className="text-gray-500 text-sm">
            訂單 ID 不存在或已失效，<br />
            請聯絡服務人員確認。
          </p>
          <a
            href={`/menu/${tableId}`}
            className="inline-block mt-5 px-6 py-2.5 bg-orange-500 text-white rounded-xl font-medium
              hover:bg-orange-600 transition-colors"
          >
            返回點餐
          </a>
        </div>
      </div>
    )
  }

  // 取訂單號後6碼
  const shortOrderId = order.id.slice(-6).toUpperCase()

  return (
    <div className="min-h-screen bg-orange-50">
      {/* Header */}
      <header className="bg-orange-500 text-white px-4 py-4 shadow-md">
        <h1 className="text-xl font-bold text-center">Easy Dine</h1>
      </header>

      <main className="px-4 py-6 max-w-md mx-auto space-y-5">
        {/* 成功圖示 */}
        <div className="text-center py-4">
          <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
            <svg
              className="w-10 h-10 text-green-500"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2.5}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-800">訂單已送出！</h2>
          <p className="text-gray-500 text-sm mt-1">廚房正在為您準備</p>
        </div>

        {/* 訂單資訊卡 */}
        <div className="bg-white rounded-2xl shadow-sm p-4 space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-500">桌號</span>
            <span className="font-bold text-gray-800">桌 {order.table_number}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-500">訂單號</span>
            <span className="font-bold text-orange-600 tracking-widest">#{shortOrderId}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-500">狀態</span>
            <span className="px-2 py-0.5 bg-orange-100 text-orange-600 rounded-full text-xs font-medium">
              準備中
            </span>
          </div>
        </div>

        {/* 訂單明細 */}
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100">
            <h3 className="font-bold text-gray-800">訂單明細</h3>
          </div>

          <div className="divide-y divide-gray-50">
            {order.order_items.map((item) => (
              <div key={item.id} className="px-4 py-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0 mr-3">
                    <p className="font-medium text-gray-800 text-sm">{item.name}</p>
                    {item.note && (
                      <p className="text-xs text-gray-400 mt-0.5">備註：{item.note}</p>
                    )}
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-sm text-gray-500">
                      NT${item.price} × {item.quantity}
                    </p>
                    <p className="font-semibold text-gray-800 text-sm">
                      NT${item.price * item.quantity}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* 總金額 */}
          <div className="px-4 py-3 border-t border-gray-200 bg-gray-50 flex items-center justify-between">
            <span className="font-bold text-gray-700">總金額</span>
            <span className="text-xl font-bold text-orange-600">
              NT${order.total_amount}
            </span>
          </div>
        </div>

        {/* 提示訊息 */}
        <div className="bg-orange-50 border border-orange-200 rounded-2xl px-4 py-4 text-center">
          <p className="text-orange-700 font-medium text-sm leading-relaxed">
            感謝您的點餐！<br />
            用餐完畢後請至櫃檯結帳 🙏
          </p>
        </div>

        {/* 再次點餐按鈕 */}
        <a
          href={`/menu/${tableId}`}
          className="block w-full py-3.5 text-center bg-orange-500 text-white font-bold rounded-xl
            hover:bg-orange-600 transition-colors"
        >
          繼續點餐
        </a>
      </main>
    </div>
  )
}
