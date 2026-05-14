import { useNavigate, NavLink, useLocation } from 'react-router-dom'
import Icon from '../Icon.jsx'
import { useAuth } from '../../context/useAuth.js'
import { useEffect, useState } from 'react'
import { listChats } from '../../apis/chats.js'

const navItems = [
  { icon: 'dashboard',    label: 'Dashboard',    to: '/dashboard' },
  { icon: 'description',  label: 'My documents', to: '/documents' },
  { icon: 'history',      label: 'Chat history', to: '/chats' },
]

const SideNavBar = () => {
  const { logout, user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [recentChats, setRecentChats] = useState([])

  useEffect(() => {
    let mounted = true
    listChats()
      .then((res) => {
        if (mounted) setRecentChats(res.data.allChatSessions?.slice(0, 5) || [])
      })
      .catch(() => {})
    return () => { mounted = false }
  }, [])

  return (
    <nav className="hidden md:flex flex-col h-screen w-60 border-r border-outline-variant bg-surface-container-low">

      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-4 border-b border-outline-variant shrink-0">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <span className="material-symbols-outlined text-lg">shield</span>
        </div>
        <div>
          <p className="text-sm font-bold text-primary leading-tight tracking-tight">LexisGuard</p>
          <p className="text-xs text-on-surface-variant leading-tight">AI Legal Suite</p>
        </div>
      </div>

      {/* Scrollable middle */}
      <div className="flex-1 min-h-0 overflow-y-auto flex flex-col px-2 py-3 gap-0.5">

        {/* New Chat CTA */}
        <button
          type="button"
          onClick={() => navigate('/chat/new')}
          className="flex items-center justify-center gap-2 w-full mb-3 px-3 py-1.5 rounded-lg bg-primary text-on-primary text-sm font-medium transition-opacity hover:opacity-90 active:opacity-80 cursor-pointer"
        >
          <span className="material-symbols-outlined text-base leading-none">add</span>
          New chat
        </button>

        {/* Section label */}
        <p className="px-2 pb-1 text-xs font-medium text-on-surface-variant uppercase tracking-wider">
          Menu
        </p>

        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                isActive
                  ? 'bg-primary/10 text-primary font-medium'
                  : 'text-on-surface-variant font-normal hover:bg-surface-variant/50 hover:text-on-surface'
              }`
            }
          >
            <span className="material-symbols-outlined text-[18px] leading-none shrink-0">
              {item.icon}
            </span>
            {item.label}
          </NavLink>
        ))}

        {/* Recent chats */}
        {recentChats.length > 0 && (
          <>
            <div className="my-2 border-t border-outline-variant" />
            <p className="px-2 pb-1 text-xs font-medium text-on-surface-variant uppercase tracking-wider">
              Recent
            </p>

            {recentChats.map((chat) => {
              const isActive = location.pathname === `/chat/${chat._id}`
              return (
                <button
                  key={chat._id}
                  type="button"
                  onClick={() => navigate(`/chat/${chat._id}`)}
                  className={`flex items-center gap-2.5 w-full px-3 py-1.5 rounded-lg text-left transition-colors ${
                    isActive
                      ? 'bg-primary/10 text-primary'
                      : 'text-on-surface-variant hover:bg-surface-variant/50 hover:text-on-surface'
                  }`}
                >
                  <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-outline-variant" />
                  <span className="truncate text-xs">{chat.title || 'Untitled chat'}</span>
                </button>
              )
            })}

            <button
              type="button"
              onClick={() => navigate('/chats')}
              className="flex items-center gap-1 px-3 py-1 text-xs text-on-surface-variant hover:text-primary transition-colors"
            >
              View all
              <span className="material-symbols-outlined text-xs leading-none">arrow_forward</span>
            </button>
          </>
        )}
      </div>

      {/* Bottom */}
      <div className="shrink-0 border-t border-outline-variant px-2 py-2 flex flex-col gap-0.5">
        <NavLink
          to="/settings"
          className={({ isActive }) =>
            `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
              isActive
                ? 'bg-primary/10 text-primary font-medium'
                : 'text-on-surface-variant hover:bg-surface-variant/50 hover:text-on-surface'
            }`
          }
        >
          <span className="material-symbols-outlined text-[18px] leading-none shrink-0">settings</span>
          Settings
        </NavLink>

        {/* User row */}
        <div className="flex items-center gap-2.5 px-3 py-2 mt-1 rounded-lg">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-medium text-primary">
            {user?.name?.[0]?.toUpperCase() ?? 'U'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-on-surface truncate leading-tight">
              {user?.firstName ?? 'User'}
              {user?.lastName ?? 'User'}
            </p>
            <p className="text-xs text-on-surface-variant leading-tight">Free plan</p>
          </div>
          <button
            type="button"
            title="Log out"
            onClick={() => { logout(); navigate('/login', { replace: true }) }}
            className="shrink-0 text-on-surface-variant hover:text-error transition-colors"
          >
            <span className="material-symbols-outlined text-[18px] leading-none">logout</span>
          </button>
        </div>
      </div>

    </nav>
  )
}

export default SideNavBar