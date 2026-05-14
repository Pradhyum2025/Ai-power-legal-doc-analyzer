import { useEffect, useState } from 'react'
import { listChats } from '../apis/chats.js'
import { useNavigate } from 'react-router-dom'
// import ChatListItem from '../components/dashboard/ChatListItem.jsx'

const FILTERS = [
  { label: 'All', value: 'all' },
  { label: 'Live', value: 'live' },
  { label: 'Today', value: 'today' },
  { label: 'This week', value: 'week' },
]

export default function ChatHistory() {
  const [chats, setChats] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    let mounted = true
    async function load() {
      try {
        const res = await listChats()
        if (mounted) setChats(res.data.allChatSessions || [])
      } catch (e) {
        if (mounted) setError(e?.response?.data?.message || e.message || 'Failed to load')
      } finally {
        if (mounted) setLoading(false)
      }
    }
    load()
    return () => { mounted = false }
  }, [])

  // console.log(chats)

  const filtered = chats.filter((c) => {
    if (filter === 'live') return c.isLive
    if (filter === 'today') return isToday(c.updatedAt)
    if (filter === 'week') return isThisWeek(c.updatedAt)
    return true
  })

  function isToday(isoString) {
    const d = new Date(isoString)
    const now = new Date()
    return (
      d.getDate() === now.getDate() &&
      d.getMonth() === now.getMonth() &&
      d.getFullYear() === now.getFullYear()
    )
  }

  function isThisWeek(isoString) {
    const d = new Date(isoString)
    const now = new Date()
    const weekAgo = new Date(now)
    weekAgo.setDate(now.getDate() - 7)
    return d >= weekAgo && d <= now
  }

  return (
    <main className="flex-1 flex flex-col p-gutter lg:p-lg min-h-0">
      {/* Header */}
      <div className="mb-md flex items-baseline justify-between">
        <h2 className="font-headline-md text-headline-md">Chat history</h2>
        <span className="text-sm text-on-surface-variant">
          {chats.length} conversation{chats.length !== 1 ? 's' : ''}
        </span>
      </div>

      {/* Filter pills */}
      <div className="mb-md flex gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            className={`rounded-full border px-3 py-1 text-xs transition-colors ${filter === f.value
              ? 'border-on-surface bg-on-surface text-surface'
              : 'border-outline-variant bg-surface text-on-surface-variant hover:bg-surface-container'
              }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Error */}
      {error && <div className="text-error mb-md text-sm">{error}</div>}

      {/* List */}
      {loading ? (
        <ChatListSkeleton />
      ) : filtered.length === 0 ? (
        <EmptyState filtered={filter !== 'all'} />
      ) : (
        <div className="flex-1 overflow-y-auto min-h-0">
          <div className="overflow-hidden rounded-lg border border-outline-variant bg-surface-container">
            <div className="divide-y divide-outline-variant">
              {chats.map((c) => {
                const chatId = c._id || c.id
                return (
                  <ChatListItem
                    key={chatId}
                    {...c}
                    id={chatId}
                    onDeleted={(id) => setChats((prev) => prev.filter((x) => (x._id || x.id) !== id))}
                    onUpdated={(updated) => {
                      const upd = Array.isArray(updated) ? updated[0] : updated
                      const updId = upd?._id || upd?.id || chatId
                      setChats((prev) => prev.map((x) => ((x._id || x.id) === updId ? { ...x, title: upd.title ?? x.title } : x)))
                    }}
                  />
                )
              })}
            </div>
          </div>
        </div>
      )}
    </main>
  )
}

function ChatListSkeleton() {
  return (
    <div className="overflow-hidden rounded-lg border border-outline-variant bg-surface-container">
      {[...Array(4)].map((_, i) => (
        <div key={i} className="flex items-center gap-3 border-b border-outline-variant p-4 last:border-none">
          <div className="h-9 w-9 animate-pulse rounded-full bg-surface-variant" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-2/5 animate-pulse rounded bg-surface-variant" />
            <div className="h-3 w-3/5 animate-pulse rounded bg-surface-variant" />
          </div>
        </div>
      ))}
    </div>
  )
}

function EmptyState({ filtered }) {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center text-on-surface-variant">
      <span className="text-3xl">💬</span>
      <p className="text-sm">
        {filtered ? 'No conversations match this filter.' : 'No chats yet.'}
      </p>
    </div>
  )
}


// components/dashboard/ChatListItem.jsx

function formatTime(isoString) {
  const d = new Date(isoString)
  const diff = Math.floor((Date.now() - d) / 60000)
  if (diff < 1) return 'just now'
  if (diff < 60) return `${diff}m ago`
  if (diff < 1440) return `${Math.floor(diff / 60)}h ago`
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

function ChatListItem({ _id, title, createdAt }) {
  const navigate = useNavigate()

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => navigate(`/chat/${_id}`)}
      onKeyDown={(e) => e.key === 'Enter' && navigate(`/chat/${_id}`)}
      className="group flex cursor-pointer items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      {/* Icon */}
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-outline-variant bg-surface-container text-on-surface-variant">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      </div>

      {/* Text */}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-on-surface">
          {title || 'Untitled chat'}
        </p>
        <p className="mt-0.5 text-xs text-on-surface-variant">
          {_id.slice(-8)}
        </p>
      </div>

      {/* Time + chevron */}
      <div className="flex shrink-0 items-center gap-1.5">
        <span className="text-xs text-on-surface-variant">{formatTime(createdAt)}</span>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="14" height="14"
          viewBox="0 0 24 24"
          fill="none" stroke="currentColor" strokeWidth="2"
          strokeLinecap="round" strokeLinejoin="round"
          className="-translate-x-1 text-on-surface-variant opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100"
        >
          <path d="m9 18 6-6-6-6" />
        </svg>
      </div>
    </div>
  )
}