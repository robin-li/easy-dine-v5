import sql from '@/lib/db'
import MenuClient from '@/components/menu/MenuClient'

interface MenuPageProps {
  params: { tableId: string }
}

export default async function MenuPage({ params }: MenuPageProps) {
  const { tableId } = params
  const tableNumber = parseInt(tableId, 10)

  // 驗證 tableId 是否為有效數字
  if (isNaN(tableNumber) || tableNumber <= 0) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-orange-50 px-6">
        <div className="text-center max-w-sm">
          <div className="text-6xl mb-4">⚠️</div>
          <h1 className="text-xl font-bold text-gray-800 mb-2">桌號無效</h1>
          <p className="text-gray-500">請掃描正確的桌面 QR Code</p>
        </div>
      </div>
    )
  }

  // 驗證桌號是否存在且啟用
  const [table] = await sql`
    SELECT id, number, is_active FROM tables
    WHERE number = ${tableNumber} AND is_active = true
  `

  if (!table) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-orange-50 px-6">
        <div className="text-center max-w-sm">
          <div className="text-6xl mb-4">🪑</div>
          <h1 className="text-xl font-bold text-gray-800 mb-2">此桌號不存在</h1>
          <p className="text-gray-500 text-sm">
            桌號「{tableId}」未找到或已停用，<br />
            請聯絡服務人員協助。
          </p>
        </div>
      </div>
    )
  }

  return <MenuClient tableNumber={tableNumber} />
}
