import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useAuthStore } from './store/auth'
import LoginPage from './pages/LoginPage'
import ChatListPage from './pages/ChatListPage'
import NewChatPage from './pages/NewChatPage'
import ChatDetailPage from './pages/ChatDetailPage'
import AssignmentsPage from './pages/AssignmentsPage'
import TaskSummaryPage from './pages/TaskSummaryPage'

const queryClient = new QueryClient()

function RequireAuth({ children }: { children: React.ReactNode }) {
  const currentUser = useAuthStore(s => s.currentUser)
  if (!currentUser) return <Navigate to="/" replace />
  return <>{children}</>
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <div className="max-w-md mx-auto min-h-screen">
          <Routes>
            <Route path="/" element={<LoginPage />} />
            <Route path="/chats" element={<RequireAuth><ChatListPage /></RequireAuth>} />
            <Route path="/chats/new" element={<RequireAuth><NewChatPage /></RequireAuth>} />
            <Route path="/chats/:id" element={<RequireAuth><ChatDetailPage /></RequireAuth>} />
            <Route path="/assignments" element={<RequireAuth><AssignmentsPage /></RequireAuth>} />
            <Route path="/summary" element={<RequireAuth><TaskSummaryPage /></RequireAuth>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
