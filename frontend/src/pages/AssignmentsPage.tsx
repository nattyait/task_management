import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api'
import type { Assignment } from '../types'
import dayjs from 'dayjs'

const PRIORITY_COLOR = { high: 'text-red-500', medium: 'text-yellow-500', low: 'text-green-500' }
const PRIORITY_LABEL = { high: 'ด่วนมาก', medium: 'ปานกลาง', low: 'ต่ำ' }

export default function AssignmentsPage() {
  const [items, setItems] = useState<Assignment[]>([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    api.getAssignments().then(setItems).finally(() => setLoading(false))
  }, [])

  const pending = items.filter(i => i.status === 'pending')
  const done = items.filter(i => i.status === 'done')

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-200 to-blue-50">
      <div className="bg-gradient-to-r from-sky-400 to-blue-600 px-4 pt-12 pb-6 flex items-center gap-3">
        <button onClick={() => navigate('/chats')} className="text-white">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <h1 className="text-white text-xl font-bold">งานของฉัน</h1>
      </div>

      <div className="px-4 py-4">
        {loading ? (
          <div className="text-center text-gray-400 py-12">กำลังโหลด...</div>
        ) : items.length === 0 ? (
          <div className="text-center text-gray-400 py-12">
            <p className="text-4xl mb-3">✅</p>
            <p>ไม่มีงานที่ถูกมอบหมาย</p>
          </div>
        ) : (
          <>
            {pending.length > 0 && (
              <div className="mb-4">
                <p className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">
                  ยังไม่เสร็จ ({pending.length})
                </p>
                <div className="space-y-2">
                  {pending.map(item => (
                    <AssignmentCard key={item.task_id} item={item} onClick={() => navigate(`/chats/${item.chat.id}`)} />
                  ))}
                </div>
              </div>
            )}
            {done.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-gray-400 mb-2 uppercase tracking-wide">
                  เสร็จแล้ว ({done.length})
                </p>
                <div className="space-y-2 opacity-60">
                  {done.map(item => (
                    <AssignmentCard key={item.task_id} item={item} onClick={() => navigate(`/chats/${item.chat.id}`)} />
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

function AssignmentCard({ item, onClick }: { item: Assignment; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="w-full bg-white rounded-2xl p-4 shadow-sm text-left flex items-start gap-3"
    >
      <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${item.status === 'done' ? 'bg-green-400' : 'bg-blue-400'}`} />
      <div className="flex-1 min-w-0">
        <p className={`font-medium text-gray-800 ${item.status === 'done' ? 'line-through text-gray-400' : ''}`}>
          {item.title}
        </p>
        <p className="text-xs text-gray-500 mt-0.5">
          {item.chat.name} · สั่งโดย {item.assigner.name}
        </p>
        <div className="flex items-center gap-3 mt-1.5">
          <span className={`text-xs font-medium ${PRIORITY_COLOR[item.priority]}`}>
            {PRIORITY_LABEL[item.priority]}
          </span>
          {item.due_date && (
            <span className="text-xs text-gray-400">
              ครบกำหนด {dayjs(item.due_date).format('D MMM BBBB')}
            </span>
          )}
        </div>
      </div>
    </button>
  )
}
