import Sidebar from './Sidebar.jsx'
import TopBar from './TopBar.jsx'

export default function AppShell({ children }) {
  return (
    <div className="flex h-screen overflow-hidden bg-background text-on-background">
      <Sidebar />
      <div className="relative flex h-screen min-w-0 flex-1 flex-col overflow-hidden">
        <TopBar />
        {children}
      </div>
    </div>
  )
}
