import { NextRequest, NextResponse } from 'next/server'
import sql from '@/lib/db'

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params

    if (!id) {
      return NextResponse.json({ error: '缺少訂單 ID' }, { status: 400 })
    }

    const [order] = await sql`SELECT * FROM orders WHERE id = ${id}`

    if (!order) {
      return NextResponse.json({ error: '訂單不存在' }, { status: 404 })
    }

    const orderItems = await sql`
      SELECT * FROM order_items WHERE order_id = ${id} ORDER BY id
    `

    return NextResponse.json({ ...order, order_items: orderItems })
  } catch (err) {
    console.error('[GET /api/orders/[id]]', err)
    return NextResponse.json({ error: '伺服器錯誤' }, { status: 500 })
  }
}
