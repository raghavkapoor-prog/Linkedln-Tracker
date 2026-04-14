// src/app/api/export/route.ts
import { NextResponse } from 'next/server'
import { getAllPosts } from '@/lib/storage'

export async function GET() {
  const posts = await getAllPosts()

  const headers = [
    'Date Posted', 'Author', 'Type', 'Title / Content',
    'Impressions', 'Reactions', 'Comments', 'Reposts', 'Clicks', 'Follows',
    'Engagement Rate (%)', 'Tags', 'Notes', 'URL', 'Date Logged'
  ]

  const rows = posts.map(p => [
    p.datePosted,
    `"${p.author}"`,
    p.type,
    `"${p.title.replace(/"/g, '""')}"`,
    p.impressions,
    p.reactions,
    p.comments,
    p.reposts,
    p.clicks,
    p.follows,
    p.engagementRate,
    `"${p.tags.join(', ')}"`,
    `"${p.notes.replace(/"/g, '""')}"`,
    p.url,
    p.dateLogged,
  ])

  const csv = [headers, ...rows].map(r => r.join(',')).join('\n')

  return new NextResponse(csv, {
    headers: {
      'Content-Type': 'text/csv',
      'Content-Disposition': `attachment; filename="linkedin_metrics_${new Date().toISOString().slice(0,10)}.csv"`,
    },
  })
}
