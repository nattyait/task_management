import { useState } from 'react'
import type { Chat } from '../../types'

interface Props {
  chat: Chat
  initialTitle?: string
  onClose: () => void
  onSubmit: (data: {
    title: string
    description: string
    priority: 'low' | 'medium' | 'high'
    label: string
    due_date: string
    assignee_ids: number[]
  }) => Promise<void>
}

const PRIORITIES = [
  { value: 'high', label: 'ด่วนมาก', color: 'bg-red-100 text-red-600 border-red-200' },
  { value: 'medium', label: 'ปานกลาง', color: 'bg-yellow-100 text-yellow-600 border-yellow-200' },
  { value: 'low', label: 'ต่ำ', color: 'bg-green-100 text-green-600 border-green-200' },
] as const

export default function AddTaskModal({ chat, initialTitle = '', onClose, onSubmit }: Props) {
  const [title, setTitle] = useState(initialTitle)
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium')
  const [label, setLabel] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [assigneeIds, setAssigneeIds] = useState<Set<number>>(new Set())
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const toggleAssignee = (id: number) => {
    setAssigneeIds(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const handleSubmit = async () => {
    if (!title.trim()) { setError('กรุณาใส่ชื่องาน'); return }
    setSubmitting(true)
    setError('')
    try {
      await onSubmit({
        title: title.trim(),
        description,
        priority,
        label,
        due_date: dueDate,
        assignee_ids: Array.from(assigneeIds),
      })
      onClose()
    } catch {
      setError('เกิดข้อผิดพลาด กรุณาลองใหม่')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />

      {/* Sheet */}
      <div className="relative w-full bg-white rounded-t-3xl px-5 pt-5 pb-8 max-h-[90vh] overflow-y-auto">
        {/* Handle */}
        <div className="w-10 h-1 bg-gray-200 rounded-full mx-auto mb-5" />

        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-gray-800">เพิ่มงานใหม่</h2>
          <button onClick={onClose} className="text-gray-400 p-1">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="space-y-4">
          {/* Title */}
          <div>
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">ชื่องาน *</label>
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="เช่น จัดทำรายงานประจำเดือน"
              className="w-full mt-1.5 border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-blue-400"
              autoFocus
            />
          </div>

          {/* Description */}
          <div>
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">รายละเอียด</label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="รายละเอียดเพิ่มเติม..."
              rows={2}
              className="w-full mt-1.5 border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-blue-400 resize-none"
            />
          </div>

          {/* Priority */}
          <div>
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">ความสำคัญ</label>
            <div className="flex gap-2 mt-1.5">
              {PRIORITIES.map(p => (
                <button
                  key={p.value}
                  onClick={() => setPriority(p.value)}
                  className={`flex-1 py-2 rounded-xl text-xs font-medium border transition-all ${
                    priority === p.value ? p.color : 'bg-gray-50 text-gray-400 border-gray-200'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Due date + Label row */}
          <div className="flex gap-3">
            <div className="flex-1">
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">กำหนดส่ง</label>
              <input
                type="date"
                value={dueDate}
                onChange={e => setDueDate(e.target.value)}
                className="w-full mt-1.5 border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-blue-400"
              />
            </div>
            <div className="flex-1">
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Label</label>
              <input
                type="text"
                value={label}
                onChange={e => setLabel(e.target.value)}
                placeholder="เช่น รายงาน"
                className="w-full mt-1.5 border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-blue-400"
              />
            </div>
          </div>

          {/* Assignees */}
          <div>
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
              มอบหมายให้ ({assigneeIds.size > 0 ? `${assigneeIds.size} คน` : 'ไม่ระบุ'})
            </label>
            <div className="flex flex-wrap gap-2 mt-1.5">
              {chat.members.map(member => {
                const selected = assigneeIds.has(member.id)
                return (
                  <button
                    key={member.id}
                    onClick={() => toggleAssignee(member.id)}
                    className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium border transition-all ${
                      selected
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-gray-50 text-gray-600 border-gray-200'
                    }`}
                  >
                    <div className={`w-4 h-4 rounded-full flex items-center justify-center text-xs font-bold ${
                      selected ? 'bg-white/20' : 'bg-blue-100 text-blue-600'
                    }`}>
                      {member.name.charAt(0)}
                    </div>
                    {member.name.split(' ')[0]}
                  </button>
                )
              })}
            </div>
          </div>

          {error && <p className="text-red-500 text-sm">{error}</p>}

          <button
            onClick={handleSubmit}
            disabled={submitting || !title.trim()}
            className="w-full bg-blue-600 disabled:bg-gray-200 disabled:text-gray-400 text-white font-semibold rounded-2xl py-3.5 text-sm shadow-md active:scale-95 transition-all"
          >
            {submitting ? 'กำลังเพิ่ม...' : 'เพิ่มงาน'}
          </button>
        </div>
      </div>
    </div>
  )
}
