import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import sql from '@/lib/db'
import type { UserRole } from '@/lib/types'

// PUT: 更新成員（需 admin 角色）
export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { role: callerRole } = session.user as { role: string }
    if (callerRole !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const { id } = params
    const body = await request.json()
    const { name, role, is_active } = body as {
      name?: string
      role?: UserRole
      is_active?: boolean
    }

    if (name === undefined && role === undefined && is_active === undefined) {
      return NextResponse.json({ error: '沒有可更新的欄位' }, { status: 400 })
    }

    if (role !== undefined) {
      const validRoles: UserRole[] = ['admin', 'waiter', 'cashier']
      if (!validRoles.includes(role)) {
        return NextResponse.json({ error: '無效的角色' }, { status: 400 })
      }
    }

    if (name !== undefined) {
      await sql`UPDATE profiles SET name = ${name} WHERE id = ${id}`
    }

    if (role !== undefined) {
      await sql`UPDATE profiles SET role = ${role} WHERE id = ${id}`
    }

    if (is_active !== undefined) {
      await sql`UPDATE profiles SET is_active = ${is_active} WHERE id = ${id}`
    }

    const [updated] = await sql`
      SELECT id, name, email, role, is_active, created_at FROM profiles WHERE id = ${id}
    `

    if (!updated) {
      return NextResponse.json({ error: '找不到該成員' }, { status: 404 })
    }

    return NextResponse.json(updated)
  } catch (err) {
    console.error('[PUT /api/admin/members/[id]]', err)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
