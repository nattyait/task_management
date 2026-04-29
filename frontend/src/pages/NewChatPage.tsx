import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useAuthStore } from '../store/auth'
import type { User } from '../types'
import MemberPicker from '../components/chat/MemberPicker'

export default function NewChatPage() {
  const [users,       setUsers]       = useState<User[]>([])
  const [chatName,    setChatName]    = useState('')
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
  const [submitting,  setSubmitting]  = useState(false)
  const [error,       setError]       = useState('')
  const currentUser = useAuthStore(s => s.currentUser)
  const navigate = useNavigate()

  useEffect(() => {
    api.getUsers().then(all => setUsers(all.filter(u => u.id !== currentUser?.id)))
  }, [currentUser])

  const toggle = (id: number) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const handleCreate = async () => {
    if (!chatName.trim()) { setError('กรุณาตั้งชื่อแชท'); return }
    if (selectedIds.size === 0) { setError('กรุณาเลือกสมาชิกอย่างน้อย 1 คน'); return }
    setSubmitting(true)
    setError('')
    try {
      const chat = await api.createChat({ name: chatName.trim(), member_ids: Array.from(selectedIds) })
      navigate(`/chats/${chat.id}`)
    } catch {
      setError('เกิดข้อผิดพลาด กรุณาลองใหม่')
    } finally {
      setSubmitting(false)
    }
  }

  const selectedUsers = users.filter(u => selectedIds.has(u.id))

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-200 to-blue-50 flex flex-col">

      {/* Header */}
      <div className="bg-gradient-to-r from-sky-400 to-blue-600 px-4 pt-12 pb-6 flex items-center gap-3">
        <button onClick={() => navigate('/chats')} className="text-white">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <h1 className="text-white text-xl font-bold">สร้างแชทใหม่</h1>
      </div>

      <div className="flex-1 flex flex-col min-h-0">

        {/* Chat name */}
        <div className="mx-4 mt-4 bg-white rounded-2xl p-4 shadow-sm flex-shrink-0">
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
            ชื่อแชท / เรื่องงาน
          </label>
          <input
            type="text"
            value={chatName}
            onChange={e => setChatName(e.target.value)}
            placeholder="เช่น ติดตามงาน Q2 ฝ่ายปฏิบัติการ"
            className="w-full mt-2 text-gray-800 placeholder-gray-300 text-base outline-none"
            autoFocus
          />
        </div>

        {/* Assigner info */}
        <div className="mx-4 mt-3 bg-blue-50 rounded-2xl p-4 flex items-center gap-3 flex-shrink-0">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center text-white font-bold flex-shrink-0">
            {currentUser?.name.charAt(0)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-gray-800 text-sm">{currentUser?.name}</p>
            <p className="text-xs text-gray-500">{currentUser?.position}</p>
          </div>
          <span className="bg-blue-600 text-white text-xs rounded-full px-2.5 py-1 font-medium flex-shrink-0">
            ผู้สั่งงาน
          </span>
        </div>

        {/* Selected pills */}
        {selectedUsers.length > 0 && (
          <div className="mx-4 mt-3 flex-shrink-0">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
              สมาชิกที่เลือก ({selectedIds.size} คน)
            </p>
            <div className="flex flex-wrap gap-2">
              {selectedUsers.map(u => (
                <div key={u.id} className="flex items-center gap-1.5 bg-blue-50 border border-blue-100 rounded-full pl-1 pr-2.5 py-1">
                  <div className="w-5 h-5 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold">
                    {u.name.charAt(0)}
                  </div>
                  <span className="text-blue-700 text-xs font-medium">{u.name.split(' ')[0]}</span>
                  <button onClick={() => toggle(u.id)} className="text-blue-300 hover:text-blue-500 ml-0.5">
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Member picker */}
        <div className="mx-4 mt-3 mb-2 bg-white rounded-2xl shadow-sm overflow-hidden flex-shrink-0">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide px-4 pt-3 pb-1">
            เลือกสมาชิก
          </p>
          <MemberPicker users={users} selectedIds={selectedIds} onToggle={toggle} />
        </div>

        {error && <p className="text-red-500 text-sm text-center mx-4">{error}</p>}
      </div>

      {/* Create button */}
      <div className="px-4 pb-8 pt-2 flex-shrink-0">
        <button
          onClick={handleCreate}
          disabled={submitting || !chatName.trim() || selectedIds.size === 0}
          className="w-full bg-blue-600 disabled:bg-gray-200 disabled:text-gray-400 text-white font-semibold rounded-2xl py-4 text-base shadow-md active:scale-95 transition-all"
        >
          {submitting ? 'กำลังสร้าง...' : `สร้างแชท (${selectedIds.size + 1} คน)`}
        </button>
      </div>
    </div>
  )
}
