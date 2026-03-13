import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import sql from '@/lib/db'

// PUT: 更新分類（需登入）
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
        return NextResponse.json({ error: '分類名稱不能為空' }, { status: 400 })
      }
      await sql`UPDATE categories SET name = ${body.name.trim()} WHERE id = ${id}`
    }

    if (body.sort_order !== undefined) {
      await sql`UPDATE categories SET sort_order = ${body.sort_order} WHERE id = ${id}`
    }

    const [updated] = await sql`SELECT * FROM categories WHERE id = ${id}`

    if (!updated) {
      return NextResponse.json({ error: '找不到此分類' }, { status: 404 })
    }

    return NextResponse.json(updated)
  } catch (err) {
    console.error('[PUT /api/admin/menu/categories/[id]]', err)
    return NextResponse.json({ error: 'Failed to update category' }, { status: 500 })
  }
}

// DELETE: 刪除分類（需登入）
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

    // 檢查分類下是否有菜品
    const [countRow] = await sql`
      SELECT COUNT(*) as count FROM menu_items WHERE category_id = ${id}
    `

    if (Number(countRow?.count) > 0) {
      return NextResponse.json(
        { error: '此分類尚有菜品，無法刪除' },
        { status: 400 }
      )
    }

    await sql`DELETE FROM categories WHERE id = ${id}`

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[DELETE /api/admin/menu/categories/[id]]', err)
    return NextResponse.json({ error: 'Failed to delete category' }, { status: 500 })
  }
}
