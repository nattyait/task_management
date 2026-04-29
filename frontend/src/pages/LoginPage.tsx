import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useAuthStore } from '../store/auth'
import type { User } from '../types'

const ROLE_LABELS: Record<string, string> = {
  'กรรมการผู้จัดการใหญ่': 'กรรมการใหญ่',
  'ผู้จัดการฝ่ายปฏิบัติการ': 'ผู้จัดการ',
  'เจ้าหน้าที่อาวุโส': 'พนักงาน',
}

const ROLE_COLORS: Record<string, string> = {
  'กรรมการผู้จัดการใหญ่': 'from-blue-600 to-blue-800',
  'ผู้จัดการฝ่ายปฏิบัติการ': 'from-sky-500 to-blue-600',
  'เจ้าหน้าที่อาวุโส': 'from-cyan-400 to-sky-500',
}

export default function LoginPage() {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(false)
  const login = useAuthStore(s => s.login)
  const navigate = useNavigate()

  useEffect(() => {
    api.getUsers().then(setUsers)
  }, [])

  const handleLogin = async (user: User) => {
    setLoading(true)
    try {
      const loggedIn = await api.login(user.id)
      login(loggedIn)
      navigate('/chats')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-b from-sky-300 to-blue-600 px-6">
      {/* Logo area */}
      <div className="mb-10 text-center">
        <div className="w-20 h-20 bg-white rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
          <span className="text-3xl font-bold text-blue-600">KTB</span>
        </div>
        <h1 className="text-white text-2xl font-bold">One Krungthai</h1>
        <p className="text-blue-100 text-sm mt-1">Task Management — POC</p>
      </div>

      {/* Role selector */}
      <div className="w-full max-w-sm space-y-3">
        <p className="text-white text-center text-sm font-medium mb-4">เลือก persona สำหรับ demo</p>
        {users.map(user => (
          <button
            key={user.id}
            onClick={() => handleLogin(user)}
            disabled={loading}
            className={`w-full bg-gradient-to-r ${ROLE_COLORS[user.position] ?? 'from-blue-500 to-blue-700'} text-white rounded-2xl p-4 flex items-center gap-4 shadow-md active:scale-95 transition-transform disabled:opacity-60`}
          >
            <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center text-xl font-bold flex-shrink-0">
              {user.name.charAt(0)}
            </div>
            <div className="text-left flex-1">
              <p className="font-semibold text-base leading-tight">{user.name}</p>
              <p className="text-blue-100 text-xs mt-0.5">{ROLE_LABELS[user.position] ?? user.position}</p>
              <p className="text-blue-200 text-xs">{user.department}</p>
            </div>
            <svg className="w-5 h-5 text-white/70" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        ))}
      </div>
    </div>
  )
}
