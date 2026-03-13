import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import sql from '@/lib/db'

// DELETE: 刪除桌位（需 admin 角色）
export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { role } = session.user as { role: string }
    if (role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const tableId = parseInt(params.id, 10)
    if (isNaN(tableId)) {
      return NextResponse.json({ error: '無效的餐桌 ID' }, { status: 400 })
    }

    // 查詢該餐桌資訊（取得桌號）
    const [tableData] = await sql`
      SELECT id, number FROM tables WHERE id = ${tableId}
    `

    if (!tableData) {
      return NextResponse.json({ error: '找不到該餐桌' }, { status: 404 })
    }

    // 檢查是否有進行中的訂單（status 非 paid）
    const [activeOrder] = await sql`
      SELECT 1 FROM orders
      WHERE table_number = ${tableData.number as number} AND status != 'paid'
      LIMIT 1
    `

    if (activeOrder) {
      return NextResponse.json(
        { error: `桌號 ${tableData.number} 有進行中的訂單，無法刪除` },
        { status: 400 }
      )
    }

    // 執行刪除
    await sql`DELETE FROM tables WHERE id = ${tableId}`

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[DELETE /api/admin/tables/[id]]', err)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
