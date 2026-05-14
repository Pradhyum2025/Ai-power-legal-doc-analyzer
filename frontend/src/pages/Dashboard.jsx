import { useEffect, useState } from 'react'
import StatCard from '../components/dashboard/StatCard.jsx'
import DocumentCard from '../components/dashboard/DocumentCard.jsx'
import ChatListItem from '../components/dashboard/ChatListItem.jsx'
import { useDashboard } from '../hooks/useDashboard.js'

// ---------------------------------------------------------------------------
// Skeleton loaders
// ---------------------------------------------------------------------------

function SkeletonCard() {
  return (
    <div className="rounded-xl border border-outline-variant bg-surface-container p-md animate-pulse">
      <div className="mb-sm h-8 w-8 rounded-lg bg-surface-container-high" />
      <div className="mb-[6px] h-7 w-12 rounded bg-surface-container-high" />
      <div className="h-4 w-24 rounded bg-surface-container-high" />
    </div>
  )
}

function SkeletonDocCard() {
  return (
    <div className="rounded-xl border border-outline-variant bg-surface-container p-md animate-pulse">
      <div className="mb-sm flex items-start justify-between">
        <div className="h-7 w-7 rounded-lg bg-surface-container-high" />
        <div className="h-5 w-16 rounded-full bg-surface-container-high" />
      </div>
      <div className="mb-[6px] h-4 w-3/4 rounded bg-surface-container-high" />
      <div className="mb-md h-3 w-1/2 rounded bg-surface-container-high" />
      <div className="flex gap-[6px]">
        <div className="h-2 w-2 rounded-full bg-surface-container-high" />
        <div className="h-2 w-2 rounded-full bg-surface-container-high" />
      </div>
    </div>
  )
}

function SkeletonChatItem() {
  return (
    <div className="flex items-center gap-md px-md py-[14px] animate-pulse">
      <div className="h-[30px] w-[30px] rounded-full bg-surface-container-high flex-shrink-0" />
      <div className="flex-1 space-y-[6px]">
        <div className="h-4 w-1/2 rounded bg-surface-container-high" />
        <div className="h-3 w-1/4 rounded bg-surface-container-high" />
      </div>
      <div className="h-3 w-10 rounded bg-surface-container-high" />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Stat badge config
// ---------------------------------------------------------------------------

const STAT_BADGES = {
  totalDocuments: { text: '+3 this week', style: 'bg-[#EAF3DE] text-[#3B6D11]' },
  activeChats: { text: '+1 today', style: 'bg-[#E6F1FB] text-[#185FA5]' },
  highRiskClauses: { text: 'needs review', style: 'bg-[#FAECE7] text-[#993C1D]' },
}

// ---------------------------------------------------------------------------
// Dashboard page
// ---------------------------------------------------------------------------

export default function Dashboard() {
  const { stats, user, recentDocuments, recentChats, loading, error, refetch } =
    useDashboard(true)

  const [localChats, setLocalChats] = useState([])

  // keep a local copy so we can update/delete optimistically
  // only replace localChats when the incoming recentChats actually differ
  function sameChatList(a = [], b = []) {
    if (a.length !== b.length) return false
    for (let i = 0; i < a.length; i++) {
      const aid = a[i]?._id || a[i]?.id
      const bid = b[i]?._id || b[i]?.id
      if (aid !== bid) return false
      if ((a[i]?.title || '') !== (b[i]?.title || '')) return false
    }
    return true
  }

  useEffect(() => {
    if (!sameChatList(recentChats || [], localChats)) {
      setLocalChats(recentChats || [])
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recentChats])

  const displayName = user?.firstName?.trim() || 'there'

  return (
    <main className="flex-1 space-y-xl overflow-y-auto p-gutter lg:p-lg">
      {/* ------------------------------------------------------------------ */}
      {/* Header                                                              */}
      {/* ------------------------------------------------------------------ */}
      <div className="flex items-start justify-between gap-md">
        <div>
          <h2 className="mb-xs font-headline-lg text-headline-md text-on-surface">
            Welcome back, {displayName}
          </h2>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Here is an overview of your legal workspace.
          </p>
        </div>

        <button
          type="button"
          onClick={() => refetch()}
          disabled={loading}
          className="flex flex-shrink-0 items-center gap-xs rounded-full border border-outline-variant bg-surface px-md py-sm font-label-md text-label-md text-on-surface transition-colors hover:bg-surface-container disabled:opacity-50"
          aria-label="Refresh dashboard"
        >
          <span
            className={`material-symbols-outlined text-[16px] ${loading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          >
            refresh
          </span>
          Refresh
        </button>
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* Error banner                                                        */}
      {/* ------------------------------------------------------------------ */}
      {error ? (
        <div
          className="rounded-lg border border-error/40 bg-error/10 p-md font-body-md text-body-md text-error"
          role="alert"
        >
          {error}{' '}
          <button
            type="button"
            onClick={() => refetch()}
            className="ml-sm font-label-md text-label-md text-primary underline hover:text-primary-fixed"
          >
            Retry
          </button>
        </div>
      ) : null}

      {/* ------------------------------------------------------------------ */}
      {/* Stat cards                                                          */}
      {/* ------------------------------------------------------------------ */}
      <div className="grid grid-cols-1 gap-md md:grid-cols-3">
        {loading ? (
          <>
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </>
        ) : (
          <>
            {/* Total Documents */}
            <div className="relative">
              <span
                className={`absolute right-md top-md rounded-full px-[10px] py-[3px] font-label-sm text-label-sm ${STAT_BADGES.totalDocuments.style}`}
              >
                {STAT_BADGES.totalDocuments.text}
              </span>
              <StatCard
                label="Total Documents"
                value={String(stats?.totalDocuments ?? 0)}
                icon="folder"
              />
            </div>

            {/* Active Chats */}
            <div className="relative">
              <span
                className={`absolute right-md top-md rounded-full px-[10px] py-[3px] font-label-sm text-label-sm ${STAT_BADGES.activeChats.style}`}
              >
                {STAT_BADGES.activeChats.text}
              </span>
              <StatCard
                label="Active Chats"
                value={String(stats?.activeChats ?? 0)}
                icon="forum"
                iconClass="text-secondary"
              />
            </div>

            {/* High Risk Clauses */}
            <div className="relative">
              <span
                className={`absolute right-md top-md rounded-full px-[10px] py-[3px] font-label-sm text-label-sm ${STAT_BADGES.highRiskClauses.style}`}
              >
                {STAT_BADGES.highRiskClauses.text}
              </span>
              <StatCard
                label="High Risk Clauses"
                value={String(stats?.highRiskClauses ?? 0)}
                icon="warning"
                variant="risk"
              />
            </div>
          </>
        )}
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* Recent Documents                                                    */}
      {/* ------------------------------------------------------------------ */}
      <section aria-labelledby="recent-docs-heading">
        <div className="mb-md flex items-center justify-between">
          <h3
            id="recent-docs-heading"
            className="font-headline-md text-headline-md text-on-surface"
          >
            Recent documents
          </h3>
          <a
            href="#"
            className="font-label-md text-label-md text-primary transition-colors hover:text-primary-fixed"
          >
            View all →
          </a>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-md md:grid-cols-2 xl:grid-cols-3">
            <SkeletonDocCard />
            <SkeletonDocCard />
            <SkeletonDocCard />
          </div>
        ) : recentDocuments.length === 0 ? (
          <p className="font-body-md text-body-md text-on-surface-variant">
            No documents yet. Upload a PDF from My Documents when that flow is connected.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-md md:grid-cols-2 xl:grid-cols-3">
            {recentDocuments.map((doc) => (
              <DocumentCard
                key={doc.id}
                id={doc.id}
                title={doc.title}
                uploaded={doc.uploaded}
                status={doc.status}
                disabled={doc.status !== 'ready'}
                riskDots={doc.riskDots}
              />
            ))}
          </div>
        )}
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Recent Chats                                                        */}
      {/* ------------------------------------------------------------------ */}
      <section aria-labelledby="recent-chats-heading">
        <div className="mb-md flex items-center justify-between">
          <h3
            id="recent-chats-heading"
            className="font-headline-md text-headline-md text-on-surface"
          >
            Recent chats
          </h3>
          <a
            href="#"
            className="font-label-md text-label-md text-primary transition-colors hover:text-primary-fixed"
          >
            View history →
          </a>
        </div>

        {loading ? (
          <div className="overflow-hidden rounded-lg border border-outline-variant bg-surface-container">
            <div className="divide-y divide-outline-variant">
              <SkeletonChatItem />
              <SkeletonChatItem />
              <SkeletonChatItem />
            </div>
          </div>
        ) : recentChats.length === 0 ? (
          <p className="font-body-md text-body-md text-on-surface-variant">
            No chat sessions yet.
          </p>
        ) : (
          <div className="overflow-hidden rounded-lg border border-outline-variant bg-surface-container">
            <div className="divide-y divide-outline-variant">
              {localChats.map((c) => (
                  <ChatListItem
                    key={c.id}
                    {...c}
                    id={c.id}
                    onDeleted={(id) => setLocalChats((prev) => prev.filter((x) => x.id !== id))}
                    onUpdated={(updated) => {
                      const upd = Array.isArray(updated) ? updated[0] : updated
                      const updId = upd?._id || upd?.id || c.id
                      setLocalChats((prev) => prev.map((x) => (x.id === updId ? { ...x, title: upd.title ?? x.title } : x)))
                    }}
                  />
                ))}
            </div>
          </div>
        )}
      </section>
    </main>
  )
}