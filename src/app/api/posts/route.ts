import { NextRequest, NextResponse } from 'next/server'
import { getAllPosts, savePost, calcEngagementRate, Post } from '@/lib/storage'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: cors })
}

export async function GET() {
  try {
    const posts = await getAllPosts()
    return NextResponse.json({ posts }, { headers: cors })
  } catch {
    return NextResponse.json({ error: 'Failed to fetch' }, { status: 500, headers: cors })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const post: Post = {
      id: body.id || `post_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      url: body.url || '',
      title: body.title || 'Untitled post',
      author: body.author || 'Unknown',
      type: body.type || 'Text',
      datePosted: body.datePosted || new Date().toISOString().slice(0, 10),
      dateLogged: new Date().toISOString(),
      impressions: Number(body.impressions) || 0,
      reactions: Number(body.reactions) || 0,
      comments: Number(body.comments) || 0,
      reposts: Number(body.reposts) || 0,
      clicks: Number(body.clicks) || 0,
      follows: Number(body.follows) || 0,
      engagementRate: 0,
      tags: Array.isArray(body.tags) ? body.tags : [],
      notes: body.notes || '',
    }
    post.engagementRate = calcEngagementRate(post)
    await savePost(post)
    return NextResponse.json({ post }, { headers: cors })
  } catch {
    return NextResponse.json({ error: 'Failed to save' }, { status: 500, headers: cors })
  }
}
