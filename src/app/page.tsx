'use client'
import { useState, useEffect, useCallback } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, LineChart, Line,
} from 'recharts'
import { format, parseISO } from 'date-fns'
import type { Post } from '@/lib/storage'

const APP_TITLE = process.env.NEXT_PUBLIC_APP_TITLE || 'LinkedIn Tracker'

const POST_TYPES = ['Text', 'Article', 'Image', 'Video', 'Carousel', 'Poll', 'Document']
const TYPE_COLORS: Record<string, string> = {
  Text: '#0a66c2', Article: '#057642', Image: '#8b5cf6',
  Video: '#dc2626', Carousel: '#d97706', Poll: '#0891b2', Document: '#374151'
}

function num(n: number) {
  if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M'
  if (n >= 1000) return (n / 1000).toFixed(1) + 'K'
  return n.toLocaleString()
}

// ── Add post modal ────────────────────────────────────────────────────────────
const EMPTY_FORM = {
  url: '', title: '', author: '', type: 'Text', datePosted: '',
  impressions: '', reactions: '', comments: '', reposts: '',
  clicks: '', follows: '', tags: '', notes: ''
}

function AddPostModal({ onClose, onSave, editPost }: {
  onClose: () => void
  onSave: (data: Partial<Post>) => Promise<void>
  editPost?: Post | null
}) {
  const [form, setForm] = useState({ ...EMPTY_FORM })
  const [saving, setSaving] = useState(false)
  const [tab, setTab] = useState<'info' | 'metrics'>('info')

  useEffect(() => {
    if (editPost) {
      setForm({
        url: editPost.url,
        title: editPost.title,
        author: editPost.author,
        type: editPost.type,
        datePosted: editPost.datePosted,
        impressions: String(editPost.impressions),
        reactions: String(editPost.reactions),
        comments: String(editPost.comments),
        reposts: String(editPost.reposts),
        clicks: String(editPost.clicks),
        follows: String(editPost.follows),
        tags: editPost.tags.join(', '),
        notes: editPost.notes,
      })
    } else {
      setForm({ ...EMPTY_FORM, datePosted: new Date().toISOString().slice(0, 10) })
    }
  }, [editPost])

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  const engRate = () => {
    const imp = Number(form.impressions) || 0
    const eng = (Number(form.reactions) || 0) + (Number(form.comments) || 0) +
      (Number(form.reposts) || 0) + (Number(form.clicks) || 0)
    if (!imp) return '—'
    return ((eng / imp) * 100).toFixed(2) + '%'
  }

  const submit = async () => {
    if (!form.title.trim()) { alert('Add a title or content snippet'); return }
    setSaving(true)
    await onSave({
      ...(editPost ? { id: editPost.id } : {}),
      url: form.url,
      title: form.title,
      author: form.author,
      type: form.type as Post['type'],
      datePosted: form.datePosted,
      impressions: Number(form.impressions) || 0,
      reactions: Number(form.reactions) || 0,
      comments: Number(form.comments) || 0,
      reposts: Number(form.reposts) || 0,
      clicks: Number(form.clicks) || 0,
      follows: Number(form.follows) || 0,
      tags: form.tags.split(',').map(t => t.trim()).filter(Boolean),
      notes: form.notes,
    })
    setSaving(false)
    onClose()
  }

  const fieldCls = 'w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-[#0a66c2] transition bg-white'

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-gray-100">
          <h2 className="font-display text-xl text-gray-900">{editPost ? 'Edit post' : 'Log new post'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">×</button>
        </div>

        <div className="flex border-b border-gray-100 px-6">
          {(['info', 'metrics'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`py-3 px-4 text-sm font-medium border-b-2 transition capitalize ${tab === t ? 'border-[#0a66c2] text-[#0a66c2]' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
              {t === 'info' ? 'Post info' : 'Metrics'}
            </button>
          ))}
        </div>

        <div className="px-6 py-5 space-y-4">
          {tab === 'info' ? (
            <>
              <div>
                <label className="text-xs font-medium text-gray-500 mb-1.5 block">Post URL</label>
                <input className={fieldCls} placeholder="https://linkedin.com/posts/..." value={form.url} onChange={e => set('url', e.target.value)} />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 mb-1.5 block">Content / title <span className="text-red-400">*</span></label>
                <textarea className={fieldCls + ' resize-none'} rows={3} placeholder="Paste a snippet or describe the post…" value={form.title} onChange={e => set('title', e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1.5 block">Author / team member</label>
                  <input className={fieldCls} placeholder="Name" value={form.author} onChange={e => set('author', e.target.value)} />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1.5 block">Date posted</label>
                  <input type="date" className={fieldCls} value={form.datePosted} onChange={e => set('datePosted', e.target.value)} />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 mb-1.5 block">Content type</label>
                <div className="flex flex-wrap gap-2">
                  {POST_TYPES.map(t => (
                    <button key={t} onClick={() => set('type', t)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition ${form.type === t ? 'bg-[#0a66c2] text-white border-[#0a66c2]' : 'border-gray-200 text-gray-600 hover:border-gray-300'}`}>
                      {t}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 mb-1.5 block">Tags (comma separated)</label>
                <input className={fieldCls} placeholder="product, thought-leadership, hiring" value={form.tags} onChange={e => set('tags', e.target.value)} />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 mb-1.5 block">Notes</label>
                <textarea className={fieldCls + ' resize-none'} rows={2} placeholder="What worked? What to improve?" value={form.notes} onChange={e => set('notes', e.target.value)} />
              </div>
            </>
          ) : (
            <>
              <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 text-xs text-blue-700">
                <strong>Where to find these:</strong> Go to your LinkedIn post → click the view count below it → "Post analytics" panel opens with all numbers.
              </div>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { k: 'impressions', label: 'Impressions', hint: 'How many saw it' },
                  { k: 'reactions', label: 'Reactions', hint: 'Likes + all reactions' },
                  { k: 'comments', label: 'Comments', hint: '' },
                  { k: 'reposts', label: 'Reposts / Shares', hint: '' },
                  { k: 'clicks', label: 'Clicks', hint: 'Link + post clicks' },
                  { k: 'follows', label: 'New Follows', hint: 'From this post' },
                ].map(({ k, label, hint }) => (
                  <div key={k}>
                    <label className="text-xs font-medium text-gray-500 mb-1.5 block">{label} {hint && <span className="font-normal text-gray-400">— {hint}</span>}</label>
                    <input type="number" min="0" className={fieldCls} placeholder="0"
                      value={(form as Record<string,string>)[k]} onChange={e => set(k, e.target.value)} />
                  </div>
                ))}
              </div>
              <div className="bg-gray-50 rounded-xl p-4 flex items-center justify-between">
                <span className="text-sm text-gray-600">Calculated engagement rate</span>
                <span className="text-2xl font-display text-[#0a66c2]">{engRate()}</span>
              </div>
              <p className="text-xs text-gray-400">Engagement rate = (reactions + comments + reposts + clicks) ÷ impressions × 100</p>
            </>
          )}
        </div>

        <div className="px-6 pb-6 flex gap-3">
          <button onClick={submit} disabled={saving}
            className="flex-1 bg-[#0a66c2] hover:bg-[#004182] disabled:opacity-60 text-white rounded-xl py-3 text-sm font-medium transition">
            {saving ? 'Saving…' : editPost ? 'Update post' : 'Save post'}
          </button>
          <button onClick={onClose} className="px-5 border border-gray-200 rounded-xl text-sm text-gray-600 hover:bg-gray-50 transition">
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Stat card ─────────────────────────────────────────────────────────────────
function StatCard({ label, value, sub, color = '#0a66c2', delay = '' }: {
  label: string; value: string; sub?: string; color?: string; delay?: string
}) {
  return (
    <div className={`bg-white rounded-2xl border border-gray-200 p-5 fade-up ${delay}`}>
      <p className="text-xs font-medium text-gray-400 mb-1">{label}</p>
      <p className="text-2xl font-display" style={{ color }}>{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
  )
}

// ── Main dashboard ────────────────────────────────────────────────────────────
export default function Dashboard() {
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editPost, setEditPost] = useState<Post | null>(null)
  const [search, setSearch] = useState('')
  const [filterType, setFilterType] = useState('All')
  const [filterAuthor, setFilterAuthor] = useState('All')
  const [sortBy, setSortBy] = useState<'date' | 'impressions' | 'er'>('date')
  const [activeTab, setActiveTab] = useState<'table' | 'charts'>('table')

  const fetchPosts = useCallback(async () => {
    setLoading(true)
    const res = await fetch('/api/posts')
    const data = await res.json()
    setPosts(data.posts || [])
    setLoading(false)
  }, [])

  useEffect(() => { fetchPosts() }, [fetchPosts])

  const handleSave = async (data: Partial<Post>) => {
    await fetch('/api/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    await fetchPosts()
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this post?')) return
    await fetch(`/api/posts/${id}`, { method: 'DELETE' })
    setPosts(p => p.filter(x => x.id !== id))
  }

  // Filter & sort
  const authors = ['All', ...Array.from(new Set(posts.map(p => p.author).filter(Boolean)))]
  const types = ['All', ...POST_TYPES]

  let filtered = posts.filter(p => {
    const q = search.toLowerCase()
    const matchQ = !q || p.title.toLowerCase().includes(q) || p.author.toLowerCase().includes(q) || p.tags.some(t => t.toLowerCase().includes(q))
    const matchType = filterType === 'All' || p.type === filterType
    const matchAuthor = filterAuthor === 'All' || p.author === filterAuthor
    return matchQ && matchType && matchAuthor
  })

  filtered = [...filtered].sort((a, b) => {
    if (sortBy === 'impressions') return b.impressions - a.impressions
    if (sortBy === 'er') return b.engagementRate - a.engagementRate
    return new Date(b.datePosted).getTime() - new Date(a.datePosted).getTime()
  })

  const totalImp = posts.reduce((s, p) => s + p.impressions, 0)
  const totalReact = posts.reduce((s, p) => s + p.reactions, 0)
  const totalComments = posts.reduce((s, p) => s + p.comments, 0)
  const avgEr = posts.length ? (posts.reduce((s, p) => s + p.engagementRate, 0) / posts.length).toFixed(2) : '0.00'
  const bestPost = posts.length ? posts.reduce((best, p) => p.engagementRate > best.engagementRate ? p : best, posts[0]) : null

  const chartData = [...posts]
    .sort((a, b) => new Date(a.datePosted).getTime() - new Date(b.datePosted).getTime())
    .slice(-12)
    .map(p => ({
      date: format(parseISO(p.datePosted || new Date().toISOString().slice(0, 10)), 'MMM d'),
      impressions: p.impressions,
      reactions: p.reactions,
      er: p.engagementRate,
    }))

  const typeData = POST_TYPES.map(t => ({
    type: t,
    count: posts.filter(p => p.type === t).length,
    avgEr: (() => {
      const tp = posts.filter(p => p.type === t)
      return tp.length ? parseFloat((tp.reduce((s, p) => s + p.engagementRate, 0) / tp.length).toFixed(2)) : 0
    })()
  })).filter(d => d.count > 0)

  const selectCls = 'border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#0a66c2] bg-white text-gray-700'

  return (
    <div className="min-h-screen bg-[#f3f2ef]">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 bg-[#0a66c2] rounded-lg flex items-center justify-center">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="white">
                <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
              </svg>
            </div>
            <span className="font-display text-base text-gray-900">{APP_TITLE}</span>
          </div>
          <div className="flex items-center gap-2">
            <a href="/api/export" className="hidden sm:flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-800 border border-gray-200 rounded-lg px-3 py-1.5 transition hover:bg-gray-50">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7,10 12,15 17,10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              Export CSV
            </a>
            <button onClick={() => { setEditPost(null); setShowModal(true) }}
              className="bg-[#0a66c2] hover:bg-[#004182] text-white rounded-lg px-4 py-1.5 text-sm font-medium transition flex items-center gap-1.5">
              <span className="text-lg leading-none">+</span> Log post
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <StatCard label="Posts tracked" value={String(posts.length)} delay="fade-up-1" />
          <StatCard label="Total impressions" value={num(totalImp)} delay="fade-up-2" />
          <StatCard label="Total reactions" value={num(totalReact)} delay="fade-up-2" />
          <StatCard label="Total comments" value={num(totalComments)} delay="fade-up-3" color="#057642" />
          <StatCard label="Avg. eng. rate" value={avgEr + '%'} sub={bestPost ? `Best: ${bestPost.engagementRate}%` : undefined} delay="fade-up-4" color="#d97706" />
        </div>

        <div className="flex gap-1 bg-white rounded-xl border border-gray-200 p-1 w-fit">
          {(['table', 'charts'] as const).map(t => (
            <button key={t} onClick={() => setActiveTab(t)}
              className={`px-5 py-2 rounded-lg text-sm font-medium transition capitalize ${activeTab === t ? 'bg-[#0a66c2] text-white' : 'text-gray-500 hover:text-gray-700'}`}>
              {t}
            </button>
          ))}
        </div>

        {activeTab === 'table' ? (
          <>
            <div className="flex flex-wrap gap-2 items-center">
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search posts, authors, tags…"
                className="border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-[#0a66c2] bg-white flex-1 min-w-[180px]" />
              <select className={selectCls} value={filterType} onChange={e => setFilterType(e.target.value)}>
                {types.map(t => <option key={t}>{t}</option>)}
              </select>
              <select className={selectCls} value={filterAuthor} onChange={e => setFilterAuthor(e.target.value)}>
                {authors.map(a => <option key={a}>{a}</option>)}
              </select>
              <select className={selectCls} value={sortBy} onChange={e => setSortBy(e.target.value as 'date' | 'impressions' | 'er')}>
                <option value="date">Sort: Latest</option>
                <option value="impressions">Sort: Impressions</option>
                <option value="er">Sort: Eng. Rate</option>
              </select>
              <span className="text-xs text-gray-400">{filtered.length} post{filtered.length !== 1 ? 's' : ''}</span>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
              {loading ? (
                <div className="text-center py-16 text-gray-400 text-sm">Loading…</div>
              ) : filtered.length === 0 ? (
                <div className="text-center py-16">
                  <p className="text-gray-400 text-sm">No posts yet.</p>
                  <button onClick={() => setShowModal(true)} className="mt-3 text-[#0a66c2] text-sm hover:underline">Log your first post →</button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-100">
                        {['Date', 'Author', 'Content', 'Type', 'Impressions', 'Reactions', 'Comments', 'Reposts', 'Clicks', 'Follows', 'Eng. Rate', ''].map(h => (
                          <th key={h} className="text-left text-xs font-medium text-gray-400 px-4 py-3 whitespace-nowrap">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map(p => (
                        <tr key={p.id} className="border-b border-gray-50 hover:bg-gray-50 transition">
                          <td className="px-4 py-3 text-gray-500 whitespace-nowrap text-xs">{p.datePosted}</td>
                          <td className="px-4 py-3 font-medium text-gray-700 whitespace-nowrap">{p.author || '—'}</td>
                          <td className="px-4 py-3 max-w-[200px]">
                            <div className="truncate text-gray-800" title={p.title}>{p.title}</div>
                            {p.tags.length > 0 && (
                              <div className="flex gap-1 mt-1 flex-wrap">
                                {p.tags.slice(0, 2).map(t => (
                                  <span key={t} className="text-xs bg-gray-100 text-gray-500 rounded-full px-2 py-0.5">{t}</span>
                                ))}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <span className="text-xs font-medium px-2 py-1 rounded-full" style={{ backgroundColor: TYPE_COLORS[p.type] + '18', color: TYPE_COLORS[p.type] }}>
                              {p.type}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right font-medium text-gray-800">{num(p.impressions)}</td>
                          <td className="px-4 py-3 text-right text-gray-600">{num(p.reactions)}</td>
                          <td className="px-4 py-3 text-right text-gray-600">{num(p.comments)}</td>
                          <td className="px-4 py-3 text-right text-gray-600">{num(p.reposts)}</td>
                          <td className="px-4 py-3 text-right text-gray-600">{num(p.clicks)}</td>
                          <td className="px-4 py-3 text-right text-gray-600">{num(p.follows)}</td>
                          <td className="px-4 py-3 text-right">
                            <span className={`font-medium ${p.engagementRate > 3 ? 'text-green-600' : p.engagementRate > 1 ? 'text-amber-600' : 'text-gray-500'}`}>
                              {p.engagementRate}%
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1">
                              {p.url && (
                                <a href={p.url} target="_blank" rel="noreferrer" className="text-gray-300 hover:text-[#0a66c2] transition" title="Open post">
                                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                                </a>
                              )}
                              <button onClick={() => { setEditPost(p); setShowModal(true) }} className="text-gray-300 hover:text-gray-600 transition" title="Edit">
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                              </button>
                              <button onClick={() => handleDelete(p.id)} className="text-gray-300 hover:text-red-500 transition" title="Delete">
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a1 1 0 011-1h4a1 