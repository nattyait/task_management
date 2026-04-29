import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api'
import type { TaskSummary } from '../types'

const PRIORITY_LABEL = { high: 'ด่วนมาก', medium: 'ปานกลาง', low: 'ต่ำ' }
const PRIORITY_COLOR = {
  high:   'bg-red-100 text-red-600',
  medium: 'bg-yellow-100 text-yellow-600',
  low:    'bg-green-100 text-green-600',
}

export default function TaskSummaryPage() {
  const [summaries, setSummaries] = useState<TaskSummary[]>([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    api.getTaskSummaries().then(setSummaries).finally(() => setLoading(false))
  }, [])

  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-200 to-blue-50">
      <div className="bg-gradient-to-r from-sky-400 to-blue-600 px-4 pt-12 pb-6 flex items-center gap-3">
        <button onClick={() => navigate('/chats')} className="text-white">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <h1 className="text-white text-xl font-bold">สรุปภาพรวมงานที่สั่ง</h1>
      </div>

      <div className="px-4 py-4 space-y-4">
        {loading ? (
          <div className="text-center text-gray-400 py-12">กำลังโหลด...</div>
        ) : summaries.length === 0 ? (
          <div className="text-center text-gray-400 py-12">
            <p className="text-4xl mb-3">📋</p>
            <p>ยังไม่มีงานที่สั่ง</p>
          </div>
        ) : (
          summaries.map(s => (
            <div key={s.chat_id} className="bg-white rounded-2xl shadow-sm overflow-hidden">

              {/* Card header — tap to go to chat */}
              <button
                onClick={() => navigate(`/chats/${s.chat_id}`)}
                className="w-full flex items-center justify-between px-4 pt-4 pb-3 active:bg-blue-50 transition-colors"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                    {s.chat_name.charAt(0)}
                  </div>
                  <span className="font-semibold text-gray-800 truncate">{s.chat_name}</span>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                  <span className="text-sm text-blue-600 font-medium">{s.done}/{s.total} เสร็จ</span>
                  <svg className="w-4 h-4 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </button>

              <div className="px-4 pb-4 space-y-3">
                {/* Progress bar */}
                <div className="bg-blue-50 rounded-full h-2">
                  <div
                    className="bg-blue-500 h-2 rounded-full transition-all"
                    style={{ width: `${s.total === 0 ? 0 : Math.round((s.done / s.total) * 100)}%` }}
                  />
                </div>

                {/* Members */}
                <div className="flex items-center gap-1.5">
                  {s.members.map(m => (
                    <div
                      key={m.id}
                      className="w-6 h-6 rounded-full bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                      title={m.name}
                    >
                      {m.name.charAt(0)}
                    </div>
                  ))}
                  <span className="text-xs text-gray-400 ml-1">{s.members.length} คน</span>
                </div>

                {/* Task list */}
                <div className="space-y-2">
                  {s.tasks.map(t => (
                    <div key={t.id} className="flex items-start gap-3">

                      {/* Status badge — display only, not interactive */}
                      <div className={`flex-shrink-0 mt-0.5 rounded-full px-2 py-0.5 text-xs font-medium pointer-events-none ${
                        t.status === 'done'
                          ? 'bg-green-100 text-green-600'
                          : 'bg-gray-100 text-gray-500'
                      }`}>
                        {t.status === 'done' ? '✓ เสร็จ' : '○ รอ'}
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className={`text-sm leading-snug ${
                          t.status === 'done' ? 'line-through text-gray-400' : 'text-gray-700'
                        }`}>
                          {t.title}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                          {t.priority && (
                            <span className={`text-xs rounded-full px-1.5 py-px ${PRIORITY_COLOR[t.priority]}`}>
                              {PRIORITY_LABEL[t.priority]}
                            </span>
                          )}
                          {t.due_date && (
                            <span className="text-xs text-gray-400">
                              📅 {new Date(t.due_date).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' })}
                            </span>
                          )}
                          {t.assignees.length > 0 && (
                            <span className="text-xs text-gray-400">
                              {t.assignees.map(a => a.name.split(' ')[0]).join(', ')}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Go to chat — explicit button at card bottom */}
                <button
                  onClick={() => navigate(`/chats/${s.chat_id}`)}
                  className="w-full mt-1 py-2.5 rounded-xl bg-blue-50 text-blue-600 text-sm font-medium flex items-center justify-center gap-1.5 active:bg-blue-100 transition-colors"
                >
                  ไปที่กลุ่ม "{s.chat_name}"
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                  </svg>
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
