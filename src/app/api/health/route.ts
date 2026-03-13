import { NextResponse } from 'next/server'
import sql from '@/lib/db'

export async function GET() {
  try {
    await sql`SELECT 1`
    return NextResponse.json({ status: 'ok' })
  } catch {
    return NextResponse.json({ status: 'error' }, { status: 500 })
  }
}
