export default function StatCard({ label, value, icon, iconClass = '', variant = 'default' }) {
  const iconMap = {
    folder: 'folder',
    forum: 'message',
    warning: 'alert-triangle',
  }

  const iconStyles = {
    folder: { bg: '#EEEDFE', color: '#534AB7' },
    forum: { bg: '#E1F5EE', color: '#0F6E56' },
    warning: { bg: '#FAECE7', color: '#993C1D' },
  }

  const tiIcon = iconMap[icon] || icon
  const style = iconStyles[icon] || { bg: '#F1EFE8', color: '#5F5E5A' }

  return (
    <div className="relative rounded-xl border border-outline-variant bg-surface-container p-md">
      <div
        className="mb-sm flex h-8 w-8 items-center justify-center rounded-lg"
        style={{ background: style.bg, color: style.color }}
      >
        <span className={`material-symbols-outlined text-[18px]`} aria-hidden="true">
          {tiIcon === 'folder'
            ? 'folder'
            : tiIcon === 'message'
              ? 'forum'
              : 'warning'}
        </span>
      </div>
      <p className="font-headline-md text-headline-md text-on-surface">{value}</p>
      <p className="font-body-sm text-body-sm text-on-surface-variant">{label}</p>
    </div>
  )
}