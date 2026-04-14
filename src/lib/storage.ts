// lib/storage.ts
// Uses Vercel KV in production, in-memory Map in local dev

export interface Post {
  id: string
  url: string
  title: string
  author: string
  type: 'Text' | 'Article' | 'Image' | 'Video' | 'Carousel' | 'Poll' | 'Document'
  datePosted: string
  dateLogged: string
  impressions: number
  reactions: number
  comments: number
  reposts: number
  clicks: number
  follows: number
  engagementRate: number
  tags: string[]
  notes: string
}

// In-memory fallback for local dev without KV
const memStore = new Map<string, string>()

async function kvGet(key: string): Promise<string | null> {
  if (process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN) {
    try {
      const { kv } = await import('@vercel/kv')
      const val = await kv.get<string>(key)
      return val ?? null
    } catch {
      return memStore.get(key) ?? null
    }
  }
  return memStore.get(key) ?? null
}

async function kvSet(key: string, value: string): Promise<void> {
  if (process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN) {
    try {
      const { kv } = await import('@vercel/kv')
      await kv.set(key, value)
      return
    } catch {
      memStore.set(key, value)
      return
    }
  }
  memStore.set(key, value)
}

const POSTS_KEY = 'li_tracker:posts'

export async function getAllPosts(): Promise<Post[]> {
  const raw = await kvGet(POSTS_KEY)
  if (!raw) return []
  try {
    return JSON.parse(raw) as Post[]
  } catch {
    return []
  }
}

export async function savePost(post: Post): Promise<void> {
  const posts = await getAllPosts()
  const existing = posts.findIndex(p => p.id === post.id)
  if (existing >= 0) {
    posts[existing] = post
  } else {
    posts.unshift(post)
  }
  await kvSet(POSTS_KEY, JSON.stringify(posts))
}

export async function deletePost(id: string): Promise<void> {
  const posts = await getAllPosts()
  const updated = posts.filter(p => p.id !== id)
  await kvSet(POSTS_KEY, JSON.stringify(updated))
}

export function calcEngagementRate(post: Omit<Post, 'engagementRate'>): number {
  if (!post.impressions) return 0
  const eng = post.reactions + post.comments + post.reposts + post.clicks
  return parseFloat(((eng / post.impressions) * 100).toFixed(2))
}
