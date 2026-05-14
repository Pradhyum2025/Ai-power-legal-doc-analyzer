import { useCallback, useEffect, useState } from 'react'
import { getDashboard } from '../apis/dashboard.js'
import { formatRelativeTime, formatUploadedLine } from '../lib/format.js'

export function useDashboard(enabled) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(() => enabled)
  const [error, setError] = useState(null)

  const load = useCallback(async () => {
    if (!enabled) return
    setLoading(true)
    setError(null)
    try {
      const res = await getDashboard()
      setData(res.data)
    } catch (e) {
      const msg = e?.response?.data?.message || e?.message || 'Failed to load dashboard'
      setError(msg)
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [enabled])

  useEffect(() => {
    if (!enabled) return
    queueMicrotask(() => {
      void load()
    })
  }, [enabled, load])

  const chatsForUi =
    data?.recentChats?.map((c) => ({
      id: c._id || c.id,
      _id: c._id || c.id,
      title: c.title,
      snippet: c.lastMessagePreview
        ? `Last message: "${c.lastMessagePreview}"`
        : 'No messages yet',
      badgeLabel: c.badgeLabel,
      badgeVariant: c.badgeVariant,
      timeLabel: formatRelativeTime(c.updatedAt),
      icon: c.icon,
      iconWrapClass: c.iconWrapClass,
    })) ?? []

  const docsForUi =
    data?.recentDocuments?.map((d) => ({
      id: d.id,
      title: d.filename,
      uploaded: formatUploadedLine(d.updatedAt || d.createdAt),
      status: d.status,
      riskDots: d.riskDots,
    })) ?? []

  return {
    stats: data?.stats,
    user: data?.user,
    recentDocuments: docsForUi,
    recentChats: chatsForUi,
    loading,
    error,
    refetch: load,
  }
}
