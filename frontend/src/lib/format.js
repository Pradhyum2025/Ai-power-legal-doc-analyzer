const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })

function startOfDay(d) {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

export function formatRelativeTime(isoDate) {
  if (!isoDate) return ''
  const then = new Date(isoDate)
  if (Number.isNaN(then.getTime())) return ''

  const now = new Date()
  const diffSec = Math.round((then.getTime() - now.getTime()) / 1000)

  const abs = Math.abs(diffSec)
  if (abs < 60) return rtf.format(Math.round(diffSec / 1), 'second')
  if (abs < 3600) return rtf.format(Math.round(diffSec / 60), 'minute')
  if (abs < 86400) return rtf.format(Math.round(diffSec / 3600), 'hour')
  if (abs < 86400 * 7) return rtf.format(Math.round(diffSec / 86400), 'day')

  if (startOfDay(then).getTime() === startOfDay(now).getTime()) return 'Today'
  return then.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export function formatUploadedLine(isoDate) {
  if (!isoDate) return ''
  const d = new Date(isoDate)
  if (Number.isNaN(d.getTime())) return ''

  const now = new Date()
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()

  const yesterday = new Date(now)
  yesterday.setDate(yesterday.getDate() - 1)
  const isYesterday =
    d.getFullYear() === yesterday.getFullYear() &&
    d.getMonth() === yesterday.getMonth() &&
    d.getDate() === yesterday.getDate()

  const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })

  if (sameDay) return `Uploaded Today, ${time}`
  if (isYesterday) return 'Uploaded Yesterday'
  return `Uploaded ${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`
}
