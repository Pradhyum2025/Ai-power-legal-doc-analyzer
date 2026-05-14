import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import {
  ArrowLeft,
  FileText,
  Info,
  Tag,
  BarChart2,
  Sparkles,
  AlertTriangle,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Lightbulb,
  Gavel,
  ShieldAlert,
  Eye,
  Loader2,
} from 'lucide-react'
import { getDocument } from '../apis/documents.js'
import { formatTime } from '../components/dashboard/DocumentCard.jsx'

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------

function getRiskMeta(score) {
  if (score >= 70) return { label: 'High Risk', color: '#ef4444', textClass: 'text-error' }
  if (score >= 40) return { label: 'Moderate Risk', color: '#f59e0b', textClass: 'text-[#f59e0b]' }
  return { label: 'Low Risk', color: '#10b981', textClass: 'text-[#10b981]' }
}

function calcRiskScore(riskSummary = {}) {
  const { high = 0, medium = 0, low = 0 } = riskSummary
  return Math.min(100, high * 10 + medium * 4 + low * 1)
}

function normalizeDoc(doc) {
  const riskSummary = doc.riskSummary || {}
  const total = doc.totalChunks || doc.totalPages || 1
  const pct = (n) => Math.round(((n || 0) / Math.max(total, 1)) * 100)
  const score = calcRiskScore(riskSummary)

  return {
    id: doc._id || doc.id,
    name: doc.filename,
    type: doc.type || null,
    parties: doc.parties || [],
    date: doc.createdAt ? formatTime(doc.createdAt) : null,
    pages: doc.totalPages || doc.pages || null,
    totalChunks: doc.totalChunks || null,
    aiConfidence: doc.aiConfidence ?? null,
    riskScore: score,
    status: doc.status,
    clauses: doc.clausesSummary || [],
    riskBreakdown: {
      high: { count: riskSummary.high || 0, percentage: pct(riskSummary.high) },
      medium: { count: riskSummary.medium || 0, percentage: pct(riskSummary.medium) },
      low: { count: riskSummary.low || 0, percentage: pct(riskSummary.low) },
      none: { count: riskSummary.none || 0, percentage: pct(riskSummary.none) },
    },
    aiSummary: doc.aiSummary || null,
    fullText: doc.fullText || null,
  }
}

// ---------------------------------------------------------------------------
// sub-components
// ---------------------------------------------------------------------------

function DetailRow({ label, value }) {
  if (value === null || value === undefined || value === '') return null
  return (
    <li className="flex items-start justify-between gap-md border-b border-outline-variant/40 pb-xs last:border-0">
      <span className="flex-shrink-0 font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
        {label}
      </span>
      <span className="text-right font-body-sm text-body-sm text-on-surface">{value}</span>
    </li>
  )
}

function RiskBar({ label, count, percentage, colorClass, bgClass }) {
  return (
    <div>
      <div className="mb-[6px] flex justify-between font-label-sm text-label-sm">
        <span className={`uppercase tracking-wider ${colorClass}`}>{label}</span>
        <span className="text-on-surface">{count} clause{count !== 1 ? 's' : ''}</span>
      </div>
      <div className="h-[6px] w-full overflow-hidden rounded-full bg-surface-variant">
        <div
          className={`h-full rounded-full transition-all duration-500 ${bgClass}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  )
}

function EmptyState({ icon: Icon, message }) {
  return (
    <div className="flex flex-col items-center gap-sm py-xl text-on-surface-variant">
      <Icon size={32} className="opacity-40" />
      <p className="font-body-sm text-body-sm">{message}</p>
    </div>
  )
}

const TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'risk-analysis', label: 'Risk Analysis' },
  { key: 'clauses', label: 'Clauses' },
  { key: 'full-text', label: 'Full Text' },
]

// ---------------------------------------------------------------------------
// main page
// ---------------------------------------------------------------------------

export default function DocumentAnalysis() {
  const navigate = useNavigate()
  const { id } = useParams()
  const { logout } = useAuth()

  const [activeTab, setActiveTab] = useState('overview')
  const [document, setDocument] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    async function fetchDocument() {
      setLoading(true)
      setError(null)
      try {
        const res = await getDocument(id)
        const raw = res.data?.document || res.data
        if (!cancelled && raw) setDocument(normalizeDoc(raw))
        else if (!cancelled) setError('Document not found.')
      } catch (e) {
        console.error('Failed to load document', e)
        if (!cancelled) setError('Failed to load document. Please try again.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetchDocument()
    return () => { cancelled = true }
  }, [id])

  // derived risk values
  const riskScore = document?.riskScore ?? 0
  const { label: riskLabel, color: riskColor, textClass: riskTextClass } = getRiskMeta(riskScore)
  const circumference = 2 * Math.PI * 45
  const offset = circumference - (riskScore / 100) * circumference
  const hasAnyRisk = riskScore > 0

  // ---- loading ----
  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <Loader2 size={40} className="animate-spin text-primary" />
      </div>
    )
  }

  // ---- error ----
  if (error || !document) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-md bg-background text-on-surface">
        <AlertCircle size={40} className="text-error" />
        <p className="font-body-md text-body-md text-on-surface-variant">{error || 'Document not found.'}</p>
        <button
          onClick={() => navigate('/documents')}
          className="rounded-lg border border-outline-variant px-md py-sm font-label-md text-label-md text-on-surface transition-colors hover:bg-surface-variant"
        >
          Back to documents
        </button>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col bg-background font-body-md text-on-background">

      {/* ------------------------------------------------------------------ */}
      {/* Header                                                              */}
      {/* ------------------------------------------------------------------ */}
      <header className="sticky top-0 z-50 flex h-16 w-full items-center justify-between border-b border-outline-variant bg-surface/80 px-gutter backdrop-blur-md">
        <div className="flex min-w-0 items-center gap-sm">
          <button
            onClick={() => navigate('/documents')}
            aria-label="Back to documents"
            className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:bg-surface-variant/50 hover:text-primary"
          >
            <ArrowLeft size={20} />
          </button>
          <div className="flex min-w-0 items-center gap-xs">
            <FileText size={14} className="flex-shrink-0 text-primary" aria-hidden="true" />
            <h1 className="truncate w-[70%] font-headline-sm text-sm text-on-surface" title={document.name}>
              {document.name}
            </h1>
          </div>
        </div>

     
      </header>

      <main className="mx-auto w-full max-w-[1200px] flex-1 px-gutter py-lg">

        {/* Tab nav */}
        <nav className="no-scrollbar mb-md flex overflow-x-auto border-b border-outline-variant" aria-label="Document sections">
          {TABS.map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={[
                'whitespace-nowrap px-md py-sm font-headline-sm text-headline-sm transition-colors',
                activeTab === key
                  ? 'border-b-2 border-primary text-primary'
                  : 'text-on-surface-variant hover:bg-surface-variant/20 hover:text-primary',
              ].join(' ')}
            >
              {label}
            </button>
          ))}
        </nav>

        {/* ================================================================ */}
        {/* OVERVIEW TAB                                                     */}
        {/* ================================================================ */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 gap-md lg:grid-cols-12">

            {/* Left: metadata + clauses */}
            <div className="flex flex-col gap-md lg:col-span-4">

              {/* Document Details */}
              <div className="rounded-xl border border-outline-variant bg-surface-container p-md">
                <h3 className="mb-md flex items-center gap-xs font-headline-sm text-headline-sm text-on-surface">
                  <Info size={16} className="text-on-surface-variant" aria-hidden="true" />
                  Document details
                </h3>
                <ul className="space-y-sm">
                  <DetailRow label="Type" value={document.type} />
                  <DetailRow
                    label="Parties"
                    value={document.parties.length > 0 ? document.parties.join(', ') : null}
                  />
                  <DetailRow label="Uploaded" value={document.date} />
                  <DetailRow label="Pages" value={document.pages} />
                  <DetailRow label="Chunks" value={document.totalChunks} />
                  <DetailRow
                    label="AI Confidence"
                    value={document.aiConfidence != null ? `${document.aiConfidence}%` : null}
                  />
                  <DetailRow label="Status" value={document.status} />
                </ul>
              </div>

              {/* Identified Clauses */}
              <div className="rounded-xl border border-outline-variant bg-surface-container p-md">
                <h3 className="mb-sm flex items-center gap-xs font-headline-sm text-headline-sm text-on-surface">
                  <Tag size={15} className="text-on-surface-variant" aria-hidden="true" />
                  Identified clauses
                </h3>
                {document.clauses.length > 0 ? (
                  <div className="flex flex-wrap gap-xs">
                    {document.clauses.map((clause, i) => (
                      <span
                        key={i}
                        className="rounded-md border border-outline-variant/50 bg-surface-variant px-sm py-[3px] font-label-sm text-label-sm text-on-surface"
                      >
                        {clause}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="font-body-sm text-body-sm text-on-surface-variant">No clauses identified.</p>
                )}
              </div>
            </div>

            {/* Center: Risk score dial */}
            <div className="relative flex flex-col items-center justify-center overflow-hidden rounded-xl border border-outline-variant bg-surface-container p-lg text-center lg:col-span-4">
              <div
                className="pointer-events-none absolute inset-0 rounded-xl opacity-10"
                style={{ background: `radial-gradient(circle at 50% 60%, ${riskColor}, transparent 70%)` }}
              />

              <h2 className="relative z-10 mb-xl font-headline-md text-headline-md text-on-surface">
                Overall risk score
              </h2>

              <div className="relative z-10 mb-xl flex h-48 w-48 items-center justify-center">
                <svg className="absolute h-full w-full -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" strokeWidth="8" className="text-surface-variant" />
                  <circle
                    cx="50" cy="50" r="45" fill="none"
                    stroke={riskColor}
                    strokeWidth="8"
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                    strokeLinecap="round"
                    className="transition-all duration-1000 ease-out"
                  />
                </svg>
                <div className="flex flex-col items-center">
                  <span className={`font-display-lg text-display-lg ${riskTextClass}`}>{riskScore}</span>
                  <span className="font-body-sm text-body-sm text-on-surface-variant">/100</span>
                </div>
              </div>

              <div
                className="relative z-10 inline-flex items-center gap-xs rounded-full border px-md py-sm font-label-md text-label-md"
                style={{ color: riskColor, borderColor: `${riskColor}40`, background: `${riskColor}15` }}
              >
                {riskScore >= 70 ? <AlertTriangle size={14} /> : riskScore >= 40 ? <AlertCircle size={14} /> : <ShieldCheck size={14} />}
                {riskLabel}
              </div>

              {!hasAnyRisk && (
                <p className="relative z-10 mt-md font-body-sm text-body-sm text-on-surface-variant">
                  No risk clauses detected in this document.
                </p>
              )}
            </div>

            {/* Right: breakdown + AI summary */}
            <div className="flex flex-col gap-md lg:col-span-4">

              {/* Risk Breakdown */}
              <div className="rounded-xl border border-outline-variant bg-surface-container p-md">
                <h3 className="mb-md flex items-center gap-xs font-headline-sm text-headline-sm text-on-surface">
                  <BarChart2 size={15} className="text-on-surface-variant" aria-hidden="true" />
                  Risk breakdown
                </h3>
                {hasAnyRisk ? (
                  <div className="space-y-sm">
                    <RiskBar
                      label="High"
                      count={document.riskBreakdown.high.count}
                      percentage={document.riskBreakdown.high.percentage}
                      colorClass="text-error"
                      bgClass="bg-error"
                    />
                    <RiskBar
                      label="Medium"
                      count={document.riskBreakdown.medium.count}
                      percentage={document.riskBreakdown.medium.percentage}
                      colorClass="text-[#f59e0b]"
                      bgClass="bg-[#f59e0b]"
                    />
                    <RiskBar
                      label="Low"
                      count={document.riskBreakdown.low.count}
                      percentage={document.riskBreakdown.low.percentage}
                      colorClass="text-[#10b981]"
                      bgClass="bg-[#10b981]"
                    />
                    <RiskBar
                      label="None"
                      count={document.riskBreakdown.none.count}
                      percentage={document.riskBreakdown.none.percentage}
                      colorClass="text-on-surface-variant"
                      bgClass="bg-outline-variant"
                    />
                  </div>
                ) : (
                  <EmptyState icon={ShieldCheck} message="All chunks are risk-free." />
                )}
              </div>

              {/* AI Summary */}
              <div className="flex flex-1 flex-col rounded-xl border border-outline-variant bg-surface-container p-md">
                <h3 className="mb-sm flex items-center gap-xs font-headline-sm text-headline-sm text-on-surface">
                  <Sparkles size={15} className="text-primary" aria-hidden="true" />
                  AI Summary
                </h3>
                {document.aiSummary ? (
                  <p className="mb-md font-body-sm text-body-sm italic text-on-surface-variant">
                    {document.aiSummary}
                  </p>
                ) : (
                  <p className="mb-md font-body-sm text-body-sm text-on-surface-variant">
                    No AI summary available for this document yet.
                  </p>
                )}
                <button
                  onClick={() => setActiveTab('risk-analysis')}
                  className="mt-auto w-full rounded-lg border border-outline-variant py-sm px-md font-label-md text-label-md text-on-surface transition-colors hover:border-primary hover:text-primary"
                >
                  View full analysis
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* RISK ANALYSIS TAB                                                */}
        {/* ================================================================ */}
        {activeTab === 'risk-analysis' && (
          <div className="space-y-md">
            <div className="rounded-xl border border-outline-variant bg-surface-container p-md">
              <h3 className="mb-md font-headline-md text-headline-md text-on-surface">High risk clauses</h3>
              {document.riskBreakdown.high.count > 0 ? (
                <div className="space-y-md">
                  {/* When clause detail is available from API, map here */}
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    {document.riskBreakdown.high.count} high-risk clause{document.riskBreakdown.high.count !== 1 ? 's' : ''} detected.
                    Detailed clause content will appear here once the API provides clause-level data.
                  </p>
                </div>
              ) : (
                <EmptyState icon={ShieldCheck} message="No high-risk clauses found in this document." />
              )}
            </div>

            <div className="rounded-xl border border-outline-variant bg-surface-container p-md">
              <h3 className="mb-md font-headline-md text-headline-md text-on-surface">Recommendations</h3>
              {hasAnyRisk ? (
                <div className="space-y-sm">
                  {[
                    {
                      Icon: Lightbulb,
                      title: 'Negotiate indemnification cap',
                      body: 'Uncapped indemnification clauses expose you to unlimited liability. Consider negotiating a cap equal to the contract value.',
                    },
                    {
                      Icon: Gavel,
                      title: 'Review governing law clause',
                      body: 'Confirm the jurisdiction is favorable and check for any region-specific compliance requirements.',
                    },
                    {
                      Icon: ShieldAlert,
                      title: 'Data protection compliance',
                      body: 'Ensure data processing terms comply with applicable privacy regulations (GDPR, CCPA, IT Act).',
                    },
                  ].map(({ Icon: I, title, body }, idx) => (
                    <div key={idx} className="flex items-start gap-sm rounded-lg border border-primary/20 bg-primary-container/20 p-md">
                      <I size={18} className="mt-[2px] flex-shrink-0 text-primary" aria-hidden="true" />
                      <div>
                        <h4 className="mb-[2px] font-headline-sm text-headline-sm text-on-surface">{title}</h4>
                        <p className="font-body-sm text-body-sm text-on-surface-variant">{body}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState icon={ShieldCheck} message="Document looks clean — no recommendations at this time." />
              )}
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* CLAUSES TAB                                                      */}
        {/* ================================================================ */}
        {activeTab === 'clauses' && (
          <div className="overflow-hidden rounded-xl border border-outline-variant bg-surface-container">
            {document.clauses.length > 0 ? (
              <div className="divide-y divide-outline-variant">
                {document.clauses.map((clause, idx) => {
                  const level = idx === 0 ? 'high' : idx === 1 ? 'medium' : 'low'
                  const meta = {
                    high: { Icon: AlertTriangle, colorClass: 'text-error' },
                    medium: { Icon: AlertCircle, colorClass: 'text-[#f59e0b]' },
                    low: { Icon: CheckCircle2, colorClass: 'text-[#10b981]' },
                  }[level]

                  return (
                    <div
                      key={idx}
                      className="flex items-start justify-between gap-md p-md transition-colors hover:bg-surface-variant/20"
                    >
                      <div className="flex min-w-0 flex-1 items-start gap-sm">
                        <meta.Icon size={18} className={`mt-[2px] flex-shrink-0 ${meta.colorClass}`} aria-hidden="true" />
                        <div className="min-w-0">
                          <h3 className="font-headline-sm text-headline-sm text-on-surface capitalize">{clause}</h3>
                          <p className="mt-[2px] font-body-sm text-body-sm text-on-surface-variant">
                            Clause detected during analysis. Detailed content available in full text.
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => setActiveTab('full-text')}
                        aria-label={`View ${clause} in full text`}
                        className="flex-shrink-0 rounded-md p-[6px] text-on-surface-variant transition-colors hover:bg-surface-variant hover:text-primary"
                      >
                        <ChevronRight size={18} />
                      </button>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="p-xl">
                <EmptyState icon={Tag} message="No clauses identified in this document." />
              </div>
            )}
          </div>
        )}

        {/* ================================================================ */}
        {/* FULL TEXT TAB                                                    */}
        {/* ================================================================ */}
        {activeTab === 'full-text' && (
          <div className="rounded-xl border border-outline-variant bg-surface-container p-md">
            {document.fullText ? (
              <pre className="whitespace-pre-wrap rounded-lg bg-surface-container-lowest p-md font-mono font-body-sm text-body-sm text-on-surface-variant">
                {document.fullText}
              </pre>
            ) : (
              <EmptyState
                icon={FileText}
                message="Full text extraction is not available for this document."
              />
            )}
          </div>
        )}
      </main>

      <style>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  )
}