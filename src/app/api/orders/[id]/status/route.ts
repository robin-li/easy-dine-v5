import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import sql from '@/lib/db'
import type { OrderStatus } from '@/lib/types'

// 狀態流轉規則：只能往前（不可逆）
const VALID_TRANSITIONS: Record<OrderStatus, OrderStatus | null> = {
  preparing: 'served',
  served: 'paid',
  paid: null,
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // --- 驗證登入 ---
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: '未授權，請先登入' }, { status: 401 })
    }

    const { role } = session.user as { role: string; id: string }

    // --- 解析 body ---
    let body: { status: OrderStatus }
    try {
      body = await request.json()
    } catch {
      return NextResponse.json({ error: '無效的請求格式' }, { status: 400 })
    }

    const { status: newStatus } = body

    if (!newStatus || !['preparing', 'served', 'paid'].includes(newStatus)) {
      return NextResponse.json({ error: '無效的訂單狀態' }, { status: 400 })
    }

    // --- 查詢當前訂單 ---
    const [order] = await sql`
      SELECT id, status FROM orders WHERE id = ${params.id}
    `

    if (!order) {
      return NextResponse.json({ error: '找不到此訂單' }, { status: 404 })
    }

    const currentStatus = order.status as OrderStatus

    // --- 驗證狀態流轉 ---
    if (VALID_TRANSITIONS[currentStatus] !== newStatus) {
      return NextResponse.json(
        {
          error: `無法從「${currentStatus}」變更為「${newStatus}」，狀態只能依序往前推進`,
        },
        { status: 400 }
      )
    }

    // --- 結帳操作需要 admin 或 cashier 角色 ---
    if (newStatus === 'paid') {
      if (role !== 'admin' && role !== 'cashier') {
        return NextResponse.json(
          { error: '權限不足，只有管理員或櫃檯人員可執行結帳' },
          { status: 403 }
        )
      }
    }

    // --- 更新狀態 ---
    await sql`
      UPDATE orders SET status = ${newStatus}, updated_at = NOW() WHERE id = ${params.id}
    `

    const [updated] = await sql`
      SELECT id, status, updated_at FROM orders WHERE id = ${params.id}
    `

    return NextResponse.json({ order: updated })
  } catch (err) {
    console.error('[PATCH /api/orders/[id]/status]', err)
    return NextResponse.json({ error: '伺服器錯誤' }, { status: 500 })
  }
}
