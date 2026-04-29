import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useAuthStore } from '../store/auth'
import type { Chat } from '../types'
import dayjs from 'dayjs'
import 'dayjs/locale/th'

dayjs.locale('th')

export default function ChatListPage() {
  const [chats, setChats] = useState<Chat[]>([])
  const [loading, setLoading] = useState(true)
  const currentUser = useAuthStore(s => s.currentUser)
  const logout = useAuthStore(s => s.logout)
  const navigate = useNavigate()

  useEffect(() => {
    api.getChats().then(setChats).finally(() => setLoading(false))
  }, [])

  const progressPct = (chat: Chat) =>
    chat.task_count === 0 ? 0 : Math.round((chat.done_count / chat.task_count) * 100)

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-200 to-blue-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-sky-400 to-blue-600 px-4 pt-12 pb-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-blue-100 text-sm">สวัสดี,</p>
            <h1 className="text-white text-xl font-bold">{currentUser?.name}</h1>
            <p className="text-blue-200 text-xs">{currentUser?.position}</p>
          </div>
          <button
            onClick={() => { logout(); navigate('/') }}
            className="text-white/70 text-xs border border-white/30 rounded-full px-3 py-1"
          >
            เปลี่ยน persona
          </button>
        </div>
      </div>

      {/* Navigation tabs */}
      <div className="bg-white border-b border-blue-100 px-4 flex gap-1">
        <button className="py-3 px-4 text-blue-600 border-b-2 border-blue-600 text-sm font-medium">
          แชท & งาน
        </button>
        <button
          onClick={() => navigate('/assignments')}
          className="py-3 px-4 text-gray-400 text-sm font-medium"
        >
          งานของฉัน
        </button>
        <button
          onClick={() => navigate('/summary')}
          className="py-3 px-4 text-gray-400 text-sm font-medium"
        >
          สรุปภาพรวม
        </button>
      </div>

      {/* Chat list */}
      <div className="px-4 py-4 space-y-3">
        {loading ? (
          <div className="text-center text-gray-400 py-12">กำลังโหลด...</div>
        ) : chats.length === 0 ? (
          <div className="text-center text-gray-400 py-12">
            <p className="text-4xl mb-3">💬</p>
            <p>ยังไม่มีแชท</p>
            <p className="text-sm mt-1">กด + เพื่อสร้างแชทใหม่</p>
          </div>
        ) : (
          chats.map(chat => (
            <button
              key={chat.id}
              onClick={() => navigate(`/chats/${chat.id}`)}
              className="w-full bg-white rounded-2xl p-4 shadow-sm text-left flex items-center gap-3 active:scale-98 transition-transform"
            >
              {/* Avatar group */}
              <div className="relative w-12 h-12 flex-shrink-0">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center text-white font-bold text-lg">
                  {chat.name.charAt(0)}
                </div>
                <span className="absolute -bottom-1 -right-1 bg-blue-100 text-blue-600 text-xs rounded-full w-5 h-5 flex items-center justify-center font-medium">
                  {chat.members.length}
                </span>
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-gray-800 truncate">{chat.name}</p>
                  <span className="text-gray-400 text-xs ml-2 flex-shrink-0">
                    {dayjs(chat.updated_at).format('D MMM')}
                  </span>
                </div>
                <p className="text-gray-500 text-xs mt-0.5 truncate">
                  ผู้สั่ง: {chat.assigner.name}
                </p>

                {/* Progress bar */}
                {chat.task_count > 0 && (
                  <div className="mt-2 flex items-center gap-2">
                    <div className="flex-1 bg-blue-50 rounded-full h-1.5">
                      <div
                        className="bg-blue-500 h-1.5 rounded-full transition-all"
                        style={{ width: `${progressPct(chat)}%` }}
                      />
                    </div>
                    <span className="text-xs text-blue-500 font-medium">
                      {chat.done_count}/{chat.task_count}
                    </span>
                  </div>
                )}
              </div>
            </button>
          ))
        )}
      </div>

      {/* FAB */}
      <button
        onClick={() => navigate('/chats/new')}
        className="fixed bottom-6 right-6 w-14 h-14 bg-blue-600 text-white rounded-full shadow-lg flex items-center justify-center text-2xl active:scale-95 transition-transform"
      >
        +
      </button>
    </div>
  )
}
