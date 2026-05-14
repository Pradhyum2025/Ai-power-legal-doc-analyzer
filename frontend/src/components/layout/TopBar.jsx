import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Bell, HelpCircle, LogOut, User } from 'lucide-react'
import { useAuth } from '../../context/useAuth.js'

/**
 * Generates a DiceBear initials avatar URL from the user's name.
 * Uses the "initials" style — clean, professional, works without a photo.
 * Docs: https://www.dicebear.com/styles/initials
 */
function getDiceBearUrl(firstName = '', lastName = '') {
  const seed = encodeURIComponent(`${firstName} ${lastName}`.trim() || 'User')
  return `https://api.dicebear.com/9.x/initials/svg?seed=${seed}&backgroundColor=6366f1,8b5cf6,0ea5e9,10b981,f59e0b&backgroundType=gradientLinear&fontSize=36&fontWeight=500`
}

export default function TopBar() {
  const navigate = useNavigate()
  const { user, logout } = useAuth()

  const [avatarError, setAvatarError] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  const firstName = user?.firstName || ''
  const lastName = user?.lastName || ''
  const fullName = [firstName, lastName].filter(Boolean).join(' ') || 'User'
  const initials = [firstName[0], lastName[0]].filter(Boolean).join('').toUpperCase() || 'U'

  const avatarUrl = getDiceBearUrl(firstName, lastName)

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <header className="sticky top-0 z-50 flex h-16 w-full items-center justify-between border-b border-outline-variant bg-surface/80 px-gutter backdrop-blur-md">

      {/* ---- brand ---- */}
      <div className="flex items-center gap-xs">
        <span className="font-headline-sm text-headline-sm font-bold text-on-surface">
          Legal Intelligence
        </span>
      </div>

      {/* ---- right side ---- */}
      <div className="flex flex-1 items-center justify-end gap-md">

        {/* search */}
        <div className="relative hidden w-64 md:block">
          <Search
            size={16}
            className="absolute left-sm top-1/2 -translate-y-1/2 text-on-surface-variant"
            aria-hidden="true"
          />
          <input
            type="text"
            placeholder="Search documents, chats…"
            className="w-full rounded-full border border-outline-variant bg-surface-container-high py-[7px] pl-9 pr-md font-body-sm text-body-sm text-on-surface transition-colors placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>

        {/* icon buttons */}
        <div className="flex items-center gap-xs text-on-surface-variant">
          <button
            aria-label="Notifications"
            className="rounded-full p-2 transition-colors hover:bg-surface-variant/50 hover:text-primary"
          >
            <Bell size={18} />
          </button>
          <button
            aria-label="Help"
            className="rounded-full p-2 transition-colors hover:bg-surface-variant/50 hover:text-primary"
          >
            <HelpCircle size={18} />
          </button>
        </div>

        {/* avatar + dropdown */}
        <div className="relative">
          <button
            onClick={() => setMenuOpen((s) => !s)}
            aria-label="Account menu"
            aria-haspopup="true"
            aria-expanded={menuOpen}
            className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-outline-variant bg-secondary-container transition-colors hover:border-primary"
          >
            {!avatarError ? (
              <img
                src={avatarUrl}
                alt={fullName}
                className="h-full w-full object-cover"
                onError={() => setAvatarError(true)}
              />
            ) : (
              /* fallback: text initials */
              <span className="font-label-sm text-label-sm text-primary">{initials}</span>
            )}
          </button>

          {/* dropdown */}
          {menuOpen && (
            <>
              {/* backdrop */}
              <div
                className="fixed inset-0 z-40"
                onClick={() => setMenuOpen(false)}
                aria-hidden="true"
              />
              <div
                role="menu"
                className="absolute right-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-xl border border-outline-variant bg-surface-container shadow-md"
              >
                {/* user info */}
                <div className="flex items-center gap-sm border-b border-outline-variant px-md py-[14px]">
                  <div className="h-9 w-9 flex-shrink-0 overflow-hidden rounded-full border border-outline-variant">
                    {!avatarError ? (
                      <img src={avatarUrl} alt={fullName} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-secondary-container font-label-sm text-label-sm text-primary">
                        {initials}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-label-md text-label-md text-on-surface">{fullName}</p>
                    <p className="truncate font-body-xs text-body-xs text-on-surface-variant">
                      {user?.email || ''}
                    </p>
                  </div>
                </div>

                {/* actions */}
                <button
                  role="menuitem"
                  onClick={() => { setMenuOpen(false); navigate('/profile') }}
                  className="flex w-full items-center gap-sm px-md py-[10px] font-body-sm text-body-sm text-on-surface transition-colors hover:bg-surface-variant/40"
                >
                  <User size={15} className="text-on-surface-variant" aria-hidden="true" />
                  Profile
                </button>

                <button
                  role="menuitem"
                  onClick={() => { setMenuOpen(false); handleLogout() }}
                  className="flex w-full items-center gap-sm px-md py-[10px] font-body-sm text-body-sm text-error transition-colors hover:bg-error/10"
                >
                  <LogOut size={15} aria-hidden="true" />
                  Log out
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  )
}