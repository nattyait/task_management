import { useEffect, useState } from 'react'
import type { Chat, User } from '../../types'
import { api } from '../../api'
import { useAuthStore } from '../../store/auth'
import MemberPicker from './MemberPicker'

interface Props {
  chat: Chat
  onClose: () => void
  onMembersChanged: (members: User[]) => void
}

export default function MembersSheet({ chat, onClose, onMembersChanged }: Props) {
  const currentUser = useAuthStore(s => s.currentUser)
  const isOwner = currentUser
    ? chat.creator.id === currentUser.id || chat.assigner.id === currentUser.id
    : false

  const [allUsers, setAllUsers] = useState<User[]>([])
  const [working,  setWorking]  = useState<number | null>(null)
  const [tab,      setTab]      = useState<'members' | 'add'>('members')

  useEffect(() => {
    if (!isOwner) return
    api.getUsers().then(setAllUsers)
  }, [isOwner])

  const memberIds = new Set(chat.members.map(m => m.id))
  const addable   = allUsers.filter(u => !memberIds.has(u.id))

  const handleAdd = async (userId: number) => {
    const user = allUsers.find(u => u.id === userId)
    if (!user || working !== null) return
    setWorking(userId)
    try {
      await api.addMember(chat.id, userId)
      onMembersChanged([...chat.members, user])
    } finally {
      setWorking(null)
    }
  }

  const handleRemove = async (user: User) => {
    if (working !== null) return
    setWorking(user.id)
    try {
      await api.removeMember(chat.id, user.id)
      onMembersChanged(chat.members.filter(m => m.id !== user.id))
    } finally {
      setWorking(null)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative w-full bg-white rounded-t-3xl max-h-[85vh] flex flex-col">

        {/* Handle */}
        <div className="w-10 h-1 bg-gray-200 rounded-full mx-auto mt-3 mb-2 flex-shrink-0" />

        {/* Header */}
        <div className="flex items-center justify-between px-5 pb-3 flex-shrink-0">
          <h2 className="text-base font-bold text-gray-800">จัดการสมาชิก</h2>
          <button onClick={onClose} className="text-gray-400 p-1">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Tabs — owner only */}
        {isOwner && (
          <div className="flex border-b border-gray-100 flex-shrink-0">
            <button
              onClick={() => setTab('members')}
              className={`flex-1 py-2.5 text-sm font-medium transition-colors ${
                tab === 'members' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-400'
              }`}
            >
              สมาชิก ({chat.members.length})
            </button>
            <button
              onClick={() => setTab('add')}
              className={`flex-1 py-2.5 text-sm font-medium transition-colors ${
                tab === 'add' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-400'
              }`}
            >
              + เพิ่มสมาชิก
            </button>
          </div>
        )}

        {/* Content — scrollable */}
        <div className="flex-1 overflow-y-auto pb-8">

          {/* Members tab */}
          {tab === 'members' && (
            <div className="divide-y divide-gray-50">
              {chat.members.map(member => {
                const isCreator  = member.id === chat.creator.id
                const isAssigner = member.id === chat.assigner.id
                const isSelf     = member.id === currentUser?.id
                const canRemove  = isOwner && !isSelf && !isCreator
                return (
                  <div key={member.id} className="flex items-center gap-3 px-5 py-3.5">
                    <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-sm flex-shrink-0">
                      {member.name.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-800 truncate">{member.name}</p>
                      <p className="text-xs text-gray-400 truncate">{member.position}</p>
                    </div>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      {isCreator  && <span className="text-xs bg-blue-50 text-blue-600 rounded-full px-2 py-0.5">เจ้าของ</span>}
                      {isAssigner && !isCreator && <span className="text-xs bg-purple-50 text-purple-600 rounded-full px-2 py-0.5">ผู้สั่งงาน</span>}
                      {canRemove && (
                        <button
                          onClick={() => handleRemove(member)}
                          disabled={working !== null}
                          className="text-xs text-red-400 border border-red-200 rounded-full px-2.5 py-1 disabled:opacity-40 active:bg-red-50"
                        >
                          {working === member.id ? '...' : 'นำออก'}
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* Add tab — hierarchical picker */}
          {tab === 'add' && isOwner && (
            addable.length === 0 ? (
              <div className="text-center py-10">
                <p className="text-3xl mb-2">🎉</p>
                <p className="text-sm text-gray-400">ทุกคนอยู่ในกลุ่มแล้ว</p>
              </div>
            ) : (
              <MemberPicker
                users={addable}
                selectedIds={new Set()}         // nothing pre-selected; tap = instant add
                onToggle={handleAdd}
              />
            )
          )}
        </div>
      </div>
    </div>
  )
}
