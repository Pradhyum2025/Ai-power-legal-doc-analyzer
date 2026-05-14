import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AuthProvider } from './context/AuthProvider.jsx'
import { useAuth } from './context/useAuth.js'
import AppShell from './components/layout/AppShell.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Login from './pages/Login.jsx'
import Documents from './pages/Documents.jsx'
import NewChat from './pages/NewChat.jsx'
import ChatHistory from './pages/ChatHistory.jsx'
import Settings from './pages/Settings.jsx'
import DocumentAnalysis from './pages/DocumentAnalysis.jsx'

function ProtectedRoute({ children }) {
  const { token, bootstrapping } = useAuth()
  const location = useLocation()

  if (bootstrapping) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background font-body-md text-on-surface-variant">
        Loading…
      </div>
    )
  }

  if (!token) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return children
}

function PublicOnlyLogin() {
  const { bootstrapping } = useAuth()

  const token = localStorage.getItem("lexisguard_token");
  if (bootstrapping) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background font-body-md text-on-surface-variant">
        Loading…
      </div>
    )
  }

  if (token) {
    return <Navigate to="/dashboard" replace />
  }

  return <Login />
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<PublicOnlyLogin />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <AppShell>
                <Dashboard />
              </AppShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/documents"
          element={
            <ProtectedRoute>
              <AppShell>
                <Documents />
              </AppShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/documents/:id"
          element={
            <ProtectedRoute>
              <AppShell>
                <DocumentAnalysis />
              </AppShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/chat/new"
          element={
            <ProtectedRoute>
              <AppShell>
                <NewChat />
              </AppShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/chat/:id"
          element={
            <ProtectedRoute>
              <AppShell>
                <NewChat />
              </AppShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/chats"
          element={
            <ProtectedRoute>
              <AppShell>
                <ChatHistory />
              </AppShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <AppShell>
                <Settings />
              </AppShell>
            </ProtectedRoute>
          }
        />
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </AuthProvider>
  )
}
