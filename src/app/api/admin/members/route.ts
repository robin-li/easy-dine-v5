import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import sql from '@/lib/db'
import bcrypt from 'bcryptjs'
import type { UserRole } from '@/lib/types'

// GET: 取得所有成員（需登入，任何角色）
export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const members = await sql`
      SELECT id, name, email, role, is_active, created_at
      FROM profiles
      ORDER BY created_at
    `

    return NextResponse.json(members)
  } catch (err) {
    console.error('[GET /api/admin/members]', err)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}

// POST: 新增成員（需 admin 角色）
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { role: callerRole } = session.user as { role: string }
    if (callerRole !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json()
    const { email, password, name, role } = body as {
      email: string
      password: string
      name: string
      role: UserRole
    }

    if (!email || !password || !name || !role) {
      return NextResponse.json({ error: '缺少必填欄位' }, { status: 400 })
    }

    const validRoles: UserRole[] = ['admin', 'waiter', 'cashier']
    if (!validRoles.includes(role)) {
      return NextResponse.json({ error: '無效的角色' }, { status: 400 })
    }

    const password_hash = await bcrypt.hash(password, 10)

    const [newMember] = await sql`
      INSERT INTO profiles (name, email, password_hash, role, is_active)
      VALUES (${name}, ${email}, ${password_hash}, ${role}, true)
      RETURNING id, name, email, role, is_active, created_at
    `

    return NextResponse.json(newMember, { status: 201 })
  } catch (err: unknown) {
    console.error('[POST /api/admin/members]', err)
    // unique constraint violation (email 重複)
    if ((err as { code?: string })?.code === '23505') {
      return NextResponse.json({ error: '此 Email 已被使用' }, { status: 400 })
    }
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
