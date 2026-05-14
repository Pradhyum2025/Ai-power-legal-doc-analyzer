import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  FileText,
  MessageSquare,
  BarChart2,
  Loader2,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react'
import { createChat } from '../../apis/chats.js'

const RISK_DOT = {
  error: 'bg-error',
  tertiary: 'bg-tertiary',
  outline: 'bg-outline-variant',
  outlineMuted: 'bg-outline-variant opacity-40',
}

const STATUS_CONFIG = {
  ready: {
    icon: <CheckCircle2 size={14} aria-hidden="true" />,
    label: 'Ready',
    className: 'text-primary',
  },
  processing: {
    icon: <RefreshCw size={13} className="animate-spin" aria-hidden="true" />,
    label: 'Processing',
    className: 'text-on-surface-variant',
  },
  uploading: {
    icon: <RefreshCw size={13} className="animate-spin" aria-hidden="true" />,
    label: 'Uploading',
    className: 'text-on-surface-variant',
  },
  failed: {
    icon: <AlertCircle size={14} aria-hidden="true" />,
    label: 'Failed',
    className: 'text-error',
  },
}

/**
 * @param {object} props
 * @param {string} props.id
 * @param {string} props.title
 * @param {string} props.uploaded
 * @param {'ready' | 'processing' | 'uploading' | 'failed'} props.status
 * @param {boolean} [props.disabled]
 * @param {('error'|'tertiary'|'outline'|'outlineMuted')[]} [props.riskDots]
 */
export default function DocumentCard({
  id,
  title,
  uploaded,
  status,
  disabled = false,
  riskDots = ['outlineMuted', 'outlineMuted', 'outlineMuted'],
}) {
  const navigate = useNavigate()
  const [chatLoading, setChatLoading] = useState(false)

  const statusConfig = STATUS_CONFIG[status] ?? STATUS_CONFIG.processing

  async function handleChat() {
    if (disabled || chatLoading) return
    try {
      setChatLoading(true)
      const res = await createChat({ title: title || null, docIds: [id] })
      const created = res.data?.chatSessions || res.data
      const chatId = created._id || created.id || created
      navigate(`/chat/${chatId}`, { state: { attachDocumentId: id } })
    } catch (e) {
      console.error('failed to create chat', e)
    } finally {
      setChatLoading(false)
    }
  }

  function handleAnalyze() {
    if (!disabled) navigate(`/documents/${id}`)
  }

  return (
    <div className="group flex flex-col rounded-xl border border-outline-variant bg-surface-container p-md transition-colors hover:border-primary/40">

      {/* ---- header ---- */}
      <div className="mb-md flex items-start gap-md">
        <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-lg bg-surface-container-highest text-primary">
          <FileText size={22} aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1 pt-[2px]">
          <h4
            className="truncate font-headline-sm text-headline-sm text-on-surface"
            title={title}
          >
            {title}
          </h4>
          <p className="font-body-sm text-body-sm text-on-surface-variant">{formatTime(uploaded)}</p>
        </div>
      </div>

      {/* ---- status + risk dots ---- */}
      <div className="mb-md mt-auto flex items-center justify-between border-t border-outline-variant/40 pt-sm">
        <div className={`flex items-center gap-[5px] ${statusConfig.className}`}>
          {statusConfig.icon}
          <span className="font-label-md text-label-md">{statusConfig.label}</span>
        </div>

        <div className="flex items-center gap-[5px]" aria-label="Risk summary">
          {riskDots.map((key, i) => (
            <span key={i} className={`h-2 w-2 rounded-full ${RISK_DOT[key] ?? RISK_DOT.outlineMuted}`} />
          ))}
        </div>
      </div>

      {/* ---- actions ---- */}
      <div className="flex gap-sm">
        <button
          type="button"
          disabled={disabled || chatLoading}
          onClick={handleChat}
          aria-label={`Chat about ${title}`}
          className={[
            'flex flex-1 items-center justify-center gap-xs rounded-lg py-sm px-md font-label-md text-label-md transition-colors',
            disabled
              ? 'cursor-not-allowed bg-surface-variant text-on-surface-variant opacity-50'
              : 'bg-primary text-on-primary hover:bg-primary-fixed disabled:opacity-70',
          ].join(' ')}
        >
          {chatLoading ? (
            <Loader2 size={15} className="animate-spin" aria-hidden="true" />
          ) : (
            <MessageSquare size={15} aria-hidden="true" />
          )}
          {chatLoading ? 'Opening…' : 'Chat'}
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={handleAnalyze}
          aria-label={`Analyze ${title}`}
          className={[
            'flex flex-1 items-center justify-center gap-xs rounded-lg border border-outline-variant py-sm px-md font-label-md text-label-md transition-colors',
            disabled
              ? 'cursor-not-allowed text-on-surface-variant opacity-50'
              : 'text-on-surface hover:bg-surface-variant',
          ].join(' ')}
        >
          <BarChart2 size={15} aria-hidden="true" />
          Analyze
        </button>
      </div>
    </div>
  )
}



/**
 * formatTime — converts an ISO timestamp into a human-friendly label.
 *
 * Examples:
 *   "Just now"          → < 1 minute ago
 *   "5m ago"            → < 1 hour ago
 *   "2h ago"            → earlier today (same calendar day)
 *   "Yesterday, 4:55 PM"→ yesterday
 *   "Wed, 4:55 PM"      → within the last 7 days
 *   "May 14"            → same year, older than 7 days
 *   "May 14, 2025"      → different year
 *
 * @param {string | Date} input  — ISO string or Date object
 * @param {string} [locale]      — BCP-47 locale tag, defaults to user's locale
 * @returns {string}
 */
export function formatTime(input, locale) {
  const date = input instanceof Date ? input : new Date(input)
  if (isNaN(date.getTime())) return '—'

  const now = new Date()
  const diffMs = now - date
  const diffMins = Math.floor(diffMs / 60_000)
  const diffHours = Math.floor(diffMs / 3_600_000)

  // < 1 minute
  if (diffMins < 1) return 'Just now'

  // < 1 hour  →  "5m ago"
  if (diffMins < 60) return `${diffMins}m ago`

  // same calendar day  →  "2h ago"
  const isToday =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()

  if (isToday) return `${diffHours}h ago`

  // build the time portion  →  "4:55 PM"
  const timePart = date.toLocaleTimeString(locale, {
    hour: 'numeric',
    minute: '2-digit',
  })

  // yesterday
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  const isYesterday =
    date.getFullYear() === yesterday.getFullYear() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getDate() === yesterday.getDate()

  if (isYesterday) return `Yesterday, ${timePart}`

  // within the last 7 days  →  "Wed, 4:55 PM"
  const diffDays = Math.floor(diffMs / 86_400_000)
  if (diffDays < 7) {
    const weekday = date.toLocaleDateString(locale, { weekday: 'short' })
    return `${weekday}, ${timePart}`
  }

  // same year  →  "May 14"
  if (date.getFullYear() === now.getFullYear()) {
    return date.toLocaleDateString(locale, { month: 'short', day: 'numeric' })
  }

  // different year  →  "May 14, 2025"
  return date.toLocaleDateString(locale, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}