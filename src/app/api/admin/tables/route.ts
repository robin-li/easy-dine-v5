import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import sql from '@/lib/db'

// GET: 取得所有桌位（需登入）
export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const tables = await sql`SELECT * FROM tables ORDER BY number`
    return NextResponse.json(tables)
  } catch (err) {
    console.error('[GET /api/admin/tables]', err)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}

// POST: 新增桌位（需 admin 角色）
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { role } = session.user as { role: string }
    if (role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const { number } = body as { number: number }

    if (!number || typeof number !== 'number') {
      return NextResponse.json({ error: '桌號為必填' }, { status: 400 })
    }

    if (number < 1 || number > 99) {
      return NextResponse.json({ error: '桌號需介於 1–99 之間' }, { status: 400 })
    }

    const [newTable] = await sql`
      INSERT INTO tables (number, is_active)
      VALUES (${number}, true)
      RETURNING *
    `

    return NextResponse.json(newTable, { status: 201 })
  } catch (err: unknown) {
    console.error('[POST /api/admin/tables]', err)
    // unique constraint violation
    if ((err as { code?: string })?.code === '23505') {
      return NextResponse.json({ error: '桌號已存在' }, { status: 400 })
    }
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
