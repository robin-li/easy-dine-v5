import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import sql from '@/lib/db'

// GET: 取得所有菜品（含分類名稱），可依 category_id 篩選
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const categoryId = searchParams.get('category_id')

    let items

    if (categoryId) {
      const catIdNum = parseInt(categoryId, 10)
      if (isNaN(catIdNum)) {
        return NextResponse.json({ error: '無效的 category_id' }, { status: 400 })
      }
      items = await sql`
        SELECT mi.*, c.name as category_name
        FROM menu_items mi
        JOIN categories c ON c.id = mi.category_id
        WHERE mi.category_id = ${catIdNum}
        ORDER BY mi.sort_order
      `
    } else {
      items = await sql`
        SELECT mi.*, c.name as category_name
        FROM menu_items mi
        JOIN categories c ON c.id = mi.category_id
        ORDER BY c.sort_order, mi.sort_order
      `
    }

    return NextResponse.json(items)
  } catch (err) {
    console.error('[GET /api/admin/menu/items]', err)
    return NextResponse.json({ error: 'Failed to fetch menu items' }, { status: 500 })
  }
}

// POST: 新增菜品（需登入）—— 不接受 image_url（圖片功能停用）
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { category_id, name, description, price, is_available, sort_order } = body

    if (!name || typeof name !== 'string' || name.trim() === '') {
      return NextResponse.json({ error: '菜品名稱為必填' }, { status: 400 })
    }

    if (!category_id || isNaN(parseInt(String(category_id), 10))) {
      return NextResponse.json({ error: '請選擇有效的分類' }, { status: 400 })
    }

    if (price === undefined || price === null || isNaN(Number(price)) || Number(price) < 0) {
      return NextResponse.json({ error: '請輸入有效的價格' }, { status: 400 })
    }

    const [item] = await sql`
      INSERT INTO menu_items (category_id, name, description, price, is_available, sort_order)
      VALUES (
        ${parseInt(String(category_id), 10)},
        ${name.trim()},
        ${description || null},
        ${Number(price)},
        ${is_available !== undefined ? Boolean(is_available) : true},
        ${sort_order ?? 0}
      )
      RETURNING *
    `

    return NextResponse.json(item, { status: 201 })
  } catch (err) {
    console.error('[POST /api/admin/menu/items]', err)
    return NextResponse.json({ error: 'Failed to create menu item' }, { status: 500 })
  }
}
