import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import sql from '@/lib/db'

// GET: 取得所有分類（公開，無需登入）
export async function GET() {
  try {
    const categories = await sql`SELECT * FROM categories ORDER BY sort_order`
    return NextResponse.json(categories)
  } catch (err) {
    console.error('[GET /api/admin/menu/categories]', err)
    return NextResponse.json({ error: 'Failed to fetch categories' }, { status: 500 })
  }
}

// POST: 新增分類（需登入）
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { name, sort_order } = body

    if (!name || typeof name !== 'string' || name.trim() === '') {
      return NextResponse.json({ error: '分類名稱為必填' }, { status: 400 })
    }

    const [category] = await sql`
      INSERT INTO categories (name, sort_order)
      VALUES (${name.trim()}, ${sort_order ?? 0})
      RETURNING *
    `

    return NextResponse.json(category, { status: 201 })
  } catch (err) {
    console.error('[POST /api/admin/menu/categories]', err)
    return NextResponse.json({ error: 'Failed to create category' }, { status: 500 })
  }
}
