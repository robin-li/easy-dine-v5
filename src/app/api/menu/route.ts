import { NextResponse } from 'next/server'
import sql from '@/lib/db'
import type { Category, MenuItem } from '@/lib/types'

export interface CategoryWithItems extends Category {
  menu_items: MenuItem[]
}

export async function GET() {
  try {
    const categories = await sql`SELECT * FROM categories ORDER BY sort_order`
    const menuItems = await sql`
      SELECT * FROM menu_items
      WHERE is_available = true
      ORDER BY category_id, sort_order
    `

    const result: CategoryWithItems[] = categories.map((cat) => ({
      ...(cat as unknown as Category),
      menu_items: menuItems
        .filter((item) => item.category_id === cat.id)
        .map((item) => item as unknown as MenuItem),
    }))

    return NextResponse.json({ categories: result })
  } catch (err) {
    console.error('[GET /api/menu]', err)
    return NextResponse.json({ error: 'Failed to fetch menu' }, { status: 500 })
  }
}
