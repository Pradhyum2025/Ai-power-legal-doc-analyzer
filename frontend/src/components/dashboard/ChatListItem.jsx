import { useNavigate } from 'react-router-dom'
import { useState, useRef, useEffect } from 'react'
import {
  MessageSquare,
  MoreVertical,
  Pencil,
  Trash2,
  Check,
  X,
  Loader2,
  MessageCircleDashed,
} from 'lucide-react'
import { updateChatSession, deleteChatSession } from '../../apis/chats.js'

const BADGE_STYLES = {
  primary: 'border-primary/30 bg-primary/10 text-primary',
  tertiary: 'border-tertiary/30 bg-tertiary/10 text-tertiary',
  neutral: 'border-outline-variant bg-surface-container-highest text-on-surface-variant',
}

export default function ChatListItem({
  title,
  snippet,
  badgeLabel,
  badgeVariant = 'primary',
  timeLabel,
  id,
  onDeleted,
  onUpdated,
}) {
  const navigate = useNavigate()

  // menu
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)

  // inline rename
  const [editing, setEditing] = useState(false)
  const [draftTitle, setDraftTitle] = useState(title || '')
  const inputRef = useRef(null)

  // async state
  const [busy, setBusy] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState(false)

  // close menu on outside click
  useEffect(() => {
    if (!menuOpen) return
    function handleOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false)
        setDeleteConfirm(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [menuOpen])

  // focus input when edit starts
  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus()
      inputRef.current.select()
    }
  }, [editing])

  // sync external title prop
  useEffect(() => {
    setDraftTitle(title || '')
  }, [title])

  // -------------------------------------------------------------------------

  function handleRowClick() {
    if (editing || busy) return
    if (id) navigate(`/chat/${id}`)
  }

  function openEdit(e) {
    e.stopPropagation()
    setMenuOpen(false)
    setEditing(true)
  }

  function cancelEdit(e) {
    e?.stopPropagation()
    setDraftTitle(title || '')
    setEditing(false)
  }

  async function commitEdit(e) {
    e?.stopPropagation()
    const trimmed = draftTitle.trim()
    if (!trimmed || trimmed === title || !id || busy) {
      cancelEdit()
      return
    }
    try {
      setBusy(true)
      const res = await updateChatSession(id, { title: trimmed })
      console.log(res)
      
      if (onUpdated) onUpdated(res.data.chatSessions || res.data)
    } catch (err) {
      console.error('update failed', err)
      setDraftTitle(title || '')
    } finally {
      setBusy(false)
      setEditing(false)
    }
  }

  function handleEditKeyDown(e) {
    if (e.key === 'Enter') commitEdit(e)
    if (e.key === 'Escape') cancelEdit(e)
  }

  async function handleDelete(e) {
    e.stopPropagation()
    if (!deleteConfirm) { setDeleteConfirm(true); return }
    if (!id || busy) return
    try {
      setBusy(true)
      await deleteChatSession(id)
      if (onDeleted) onDeleted(id)
    } catch (err) {
      console.error('delete failed', err)
    } finally {
      setBusy(false)
      setMenuOpen(false)
      setDeleteConfirm(false)
    }
  }

  // -------------------------------------------------------------------------

  return (
    <div
      onClick={handleRowClick}
      role="button"
      tabIndex={editing ? -1 : 0}
      onKeyDown={(e) => e.key === 'Enter' && handleRowClick()}
      aria-label={`Open chat: ${title}`}
      className={[
        'group relative flex items-center gap-md px-md py-[14px]',
        'transition-colors duration-150',
        editing || busy ? 'cursor-default' : 'cursor-pointer hover:bg-surface-variant/30',
      ].join(' ')}
    >
      {/* ---- icon ---- */}
      <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-md bg-primary-container text-primary transition-transform duration-150 group-hover:scale-105">
        <MessageCircleDashed className='w-5 h-5' />
      </div>

      {/* ---- body ---- */}
      <div className="min-w-0 flex-1">
        {editing ? (
          /* inline rename input */
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex items-center gap-xs"
          >
            <input
              ref={inputRef}
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              onKeyDown={handleEditKeyDown}
              disabled={busy}
              aria-label="Edit chat title"
              className="w-full rounded-md border border-primary bg-surface px-sm py-[5px] font-body-sm text-body-sm text-on-surface outline-none ring-2 ring-primary/20 focus:ring-primary/40 disabled:opacity-50"
            />
            <button
              onClick={commitEdit}
              disabled={busy || !draftTitle.trim()}
              aria-label="Save title"
              className="flex-shrink-0 rounded-md p-[6px] text-primary transition-colors hover:bg-primary/10 disabled:opacity-40"
            >
              {busy ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />}
            </button>
            <button
              onClick={cancelEdit}
              disabled={busy}
              aria-label="Cancel edit"
              className="flex-shrink-0 rounded-md p-[6px] text-on-surface-variant transition-colors hover:bg-surface-variant/40 disabled:opacity-40"
            >
              <X size={15} />
            </button>
          </div>
        ) : (
          <>
            <h4 className="truncate font-headline-xs text-headline-xs text-on-surface transition-colors group-hover:text-primary">
              {title}
            </h4>
            {snippet && (
              <p className="truncate font-body-sm text-[.8rem] text-on-surface-variant">
                {snippet}....
              </p>
            )}
          </>
        )}
      </div>

      {/* ---- right side ---- */}
      {!editing && (
        <div className="flex flex-shrink-0 items-center gap-sm">
          {badgeLabel && (
            <span
              className={`hidden rounded-full border px-sm py-xs font-label-sm text-label-sm md:inline-flex ${BADGE_STYLES[badgeVariant]}`}
            >
              {badgeLabel}
            </span>
          )}
          {timeLabel && (
            <span className="hidden font-body-sm text-body-sm text-on-surface-variant md:block">
              {timeLabel}
            </span>
          )}

          {/* ---- kebab menu ---- */}
          <div ref={menuRef} className="relative">
            <button
              onClick={(e) => {
                e.stopPropagation()
                setMenuOpen((s) => !s)
                setDeleteConfirm(false)
              }}
              aria-label="Chat options"
              aria-haspopup="true"
              aria-expanded={menuOpen}
              className={[
                'rounded-md p-[6px] text-on-surface-variant transition-colors',
                'opacity-0 group-hover:opacity-100 focus:opacity-100',
                menuOpen ? 'bg-surface-variant/50 opacity-100' : 'hover:bg-surface-variant/40',
              ].join(' ')}
            >
              <MoreVertical size={16} aria-hidden="true" />
            </button>

            {menuOpen && (
              <div
                onClick={(e) => e.stopPropagation()}
                role="menu"
                className="absolute right-0 top-full z-50 mt-1 w-44 overflow-hidden rounded-lg border border-outline-variant bg-surface-container shadow-md"
              >
                {/* Edit title */}
                <button
                  role="menuitem"
                  onClick={openEdit}
                  className="flex w-full items-center gap-sm px-md py-[10px] font-body-sm text-body-sm text-on-surface transition-colors hover:bg-surface-variant/40"
                >
                  <Pencil size={14} className="text-on-surface-variant" aria-hidden="true" />
                  Edit title
                </button>

                {/* Delete — two-step confirm */}
                <button
                  role="menuitem"
                  onClick={handleDelete}
                  disabled={busy}
                  className={[
                    'flex w-full items-center gap-sm px-md py-[10px] font-body-sm text-body-sm transition-colors disabled:opacity-50',
                    deleteConfirm
                      ? 'bg-error/10 text-error hover:bg-error/20'
                      : 'text-error hover:bg-surface-variant/40',
                  ].join(' ')}
                >
                  {busy ? (
                    <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                  ) : (
                    <Trash2 size={14} aria-hidden="true" />
                  )}
                  {deleteConfirm ? 'Confirm delete' : 'Delete'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}