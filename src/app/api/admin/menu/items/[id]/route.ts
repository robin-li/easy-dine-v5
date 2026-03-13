import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import sql from '@/lib/db'

// GET: 取得單筆菜品（JOIN categories）
export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const id = parseInt(params.id, 10)
    if (isNaN(id)) {
      return NextResponse.json({ error: '無效的 ID' }, { status: 400 })
    }

    const [item] = await sql`
      SELECT mi.*, c.name as category_name, c.sort_order as category_sort_order
      FROM menu_items mi
      JOIN categories c ON c.id = mi.category_id
      WHERE mi.id = ${id}
    `

    if (!item) {
      return NextResponse.json({ error: '找不到此菜品' }, { status: 404 })
    }

    return NextResponse.json(item)
  } catch (err) {
    console.error('[GET /api/admin/menu/items/[id]]', err)
    return NextResponse.json({ error: 'Failed to fetch menu item' }, { status: 500 })
  }
}

// PUT: 更新菜品（需登入）—— 不處理 image_url
export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const id = parseInt(params.id, 10)
    if (isNaN(id)) {
      return NextResponse.json({ error: '無效的 ID' }, { status: 400 })
    }

    const body = await request.json()

    if (body.name !== undefined) {
      if (typeof body.name !== 'string' || body.name.trim() === '') {
        return NextResponse.json({ error: '菜品名稱不能為空' }, { status: 400 })
      }
      await sql`UPDATE menu_items SET name = ${body.name.trim()} WHERE id = ${id}`
    }

    if (body.category_id !== undefined) {
      await sql`UPDATE menu_items SET category_id = ${parseInt(String(body.category_id), 10)} WHERE id = ${id}`
    }

    if (body.description !== undefined) {
      await sql`UPDATE menu_items SET description = ${body.description || null} WHERE id = ${id}`
    }

    if (body.price !== undefined) {
      await sql`UPDATE menu_items SET price = ${Number(body.price)} WHERE id = ${id}`
    }

    if (body.is_available !== undefined) {
      await sql`UPDATE menu_items SET is_available = ${Boolean(body.is_available)} WHERE id = ${id}`
    }

    if (body.sort_order !== undefined) {
      await sql`UPDATE menu_items SET sort_order = ${body.sort_order} WHERE id = ${id}`
    }

    const [updated] = await sql`
      SELECT mi.*, c.name as category_name, c.sort_order as category_sort_order
      FROM menu_items mi
      JOIN categories c ON c.id = mi.category_id
      WHERE mi.id = ${id}
    `

    if (!updated) {
      return NextResponse.json({ error: '找不到此菜品' }, { status: 404 })
    }

    return NextResponse.json(updated)
  } catch (err) {
    console.error('[PUT /api/admin/menu/items/[id]]', err)
    return NextResponse.json({ error: 'Failed to update menu item' }, { status: 500 })
  }
}

// DELETE: 刪除菜品（需登入）
// 有歷史訂單 → 下架（deactivated）；無歷史訂單 → 物理刪除（deleted）
export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const id = parseInt(params.id, 10)
    if (isNaN(id)) {
      return NextResponse.json({ error: '無效的 ID' }, { status: 400 })
    }

    // 檢查是否有歷史訂單
    const [hasOrder] = await sql`
      SELECT 1 FROM order_items WHERE menu_item_id = ${id} LIMIT 1
    `

    if (hasOrder) {
      // 有歷史訂單：將菜品下架
      await sql`UPDATE menu_items SET is_available = false WHERE id = ${id}`
      return NextResponse.json({ action: 'deactivated' })
    }

    // 無歷史訂單：物理刪除
    await sql`DELETE FROM menu_items WHERE id = ${id}`
    return NextResponse.json({ action: 'deleted' })
  } catch (err) {
    console.error('[DELETE /api/admin/menu/items/[id]]', err)
    return NextResponse.json({ error: 'Failed to delete menu item' }, { status: 500 })
  }
}
