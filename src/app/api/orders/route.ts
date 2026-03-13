import { NextRequest, NextResponse } from 'next/server'
import sql from '@/lib/db'

interface OrderRequestItem {
  menu_item_id: number
  quantity: number
  note?: string
}

interface OrderRequest {
  table_number: number
  items: OrderRequestItem[]
}

export async function POST(request: NextRequest) {
  try {
    const body: OrderRequest = await request.json()
    const { table_number, items } = body

    // --- 驗證 ---
    if (!table_number || typeof table_number !== 'number') {
      return NextResponse.json({ error: '桌號為必填' }, { status: 400 })
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: '訂單品項不能為空' }, { status: 400 })
    }

    // 驗證桌號是否存在且啟用
    const [tableData] = await sql`
      SELECT id, number, is_active
      FROM tables
      WHERE number = ${table_number} AND is_active = true
    `

    if (!tableData) {
      return NextResponse.json({ error: '此桌號不存在或已停用' }, { status: 400 })
    }

    // 驗證所有 menu_item_id 是否存在且可用
    const menuItemIds = items.map((i) => i.menu_item_id)

    const menuItemRows = await sql`
      SELECT id, name, price, is_available
      FROM menu_items
      WHERE id = ANY(${menuItemIds})
    `

    const menuMap = new Map(menuItemRows.map((m) => [m.id as number, m]))

    for (const item of items) {
      const menuItem = menuMap.get(item.menu_item_id)
      if (!menuItem) {
        return NextResponse.json(
          { error: `菜品 ID ${item.menu_item_id} 不存在` },
          { status: 400 }
        )
      }
      if (!menuItem.is_available) {
        return NextResponse.json(
          { error: `菜品「${menuItem.name}」目前無法點選` },
          { status: 400 }
        )
      }
      if (!item.quantity || item.quantity < 1) {
        return NextResponse.json(
          { error: '每個品項的數量至少為 1' },
          { status: 400 }
        )
      }
    }

    // --- 計算總金額 ---
    let total_amount = 0
    for (const item of items) {
      const menuItem = menuMap.get(item.menu_item_id)!
      total_amount += Number(menuItem.price) * item.quantity
    }

    // --- Transaction 寫入 orders + order_items ---
    let orderId: string

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await sql.begin(async (tx: any) => {
      const [order] = await tx`
        INSERT INTO orders (table_number, status, total_amount)
        VALUES (${table_number}, 'preparing', ${total_amount})
        RETURNING id
      `
      orderId = order.id as string

      for (const item of items) {
        const menuItem = menuMap.get(item.menu_item_id)!
        await tx`
          INSERT INTO order_items (order_id, menu_item_id, name, price, quantity, note)
          VALUES (
            ${orderId},
            ${item.menu_item_id},
            ${menuItem.name as string},
            ${Number(menuItem.price)},
            ${item.quantity},
            ${item.note ?? null}
          )
        `
      }
    })

    return NextResponse.json({ order_id: orderId! }, { status: 201 })
  } catch (err) {
    console.error('[POST /api/orders]', err)
    return NextResponse.json({ error: '伺服器錯誤' }, { status: 500 })
  }
}
