// src/app/api/posts/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { deletePost } from '@/lib/storage'

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await deletePost(params.id)
    return NextResponse.json({ success: true })
  } catch (e) {
    return NextResponse.json({ error: 'Failed to delete' }, { status: 500 })
  }
}
