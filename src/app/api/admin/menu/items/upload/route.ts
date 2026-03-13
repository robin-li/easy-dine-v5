import { NextResponse } from 'next/server'

export async function POST() {
  return NextResponse.json(
    { error: '圖片上傳功能目前已停用' },
    { status: 503 }
  )
}
