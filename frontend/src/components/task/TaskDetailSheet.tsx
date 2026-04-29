import { useRef, useState } from 'react'
import dayjs from 'dayjs'
import type { Task, Chat } from '../../types'
import { api } from '../../api'

interface Props {
  task: Task
  chat: Chat
  onClose: () => void
  onUpdated: (task: Task) => void
  onDeleted: (task: Task) => void
}

const PRIORITIES = [
  { value: 'high'   as const, label: 'ด่วนมาก', active: 'bg-red-500 text-white border-red-500',    idle: 'bg-red-50 text-red-500 border-red-200' },
  { value: 'medium' as const, label: 'ปานกลาง', active: 'bg-yellow-400 text-white border-yellow-400', idle: 'bg-yellow-50 text-yellow-600 border-yellow-200' },
  { value: 'low'    as const, label: 'ต่ำ',      active: 'bg-green-500 text-white border-green-500',  idle: 'bg-green-50 text-green-600 border-green-200' },
]

const PRIORITY_BADGE = {
  high:   'bg-red-100 text-red-600',
  medium: 'bg-yellow-100 text-yellow-600',
  low:    'bg-green-100 text-green-600',
}

export default function TaskDetailSheet({ task, chat, onClose, onUpdated, onDeleted }: Props) {
  const [editing, setEditing] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  // Edit form state (mirrors task fields)
  const [title,       setTitle]       = useState(task.title)
  const [description, setDescription] = useState(task.description ?? '')
  const [priority,    setPriority]    = useState(task.priority)
  const [label,       setLabel]       = useState(task.label ?? '')
  const [dueDate,     setDueDate]     = useState(task.due_date ?? '')

  // Assignees (editable separately, always shown)
  const [assigneeIds, setAssigneeIds] = useState<Set<number>>(new Set(task.assignees.map(a => a.id)))

  const [saving,    setSaving]    = useState(false)
  const [deleting,  setDeleting]  = useState(false)
  const [uploading, setUploading] = useState(false)

  const fileInputRef = useRef<HTMLInputElement>(null)

  const toggleAssignee = (id: number) =>
    setAssigneeIds(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n })

  const cancelEdit = () => {
    setTitle(task.title)
    setDescription(task.description ?? '')
    setPriority(task.priority)
    setLabel(task.label ?? '')
    setDueDate(task.due_date ?? '')
    setEditing(false)
  }

  const handleSave = async () => {
    if (!title.trim()) return
    setSaving(true)
    try {
      const updated = await api.updateTask(chat.id, task.id, {
        title: title.trim(),
        description: description || undefined,
        priority,
        label:    label    || undefined,
        due_date: dueDate  || undefined,
      } as Partial<Task>)
      onUpdated(updated)
      setEditing(false)
    } finally {
      setSaving(false)
    }
  }

  const saveAssignees = async () => {
    setSaving(true)
    try {
      const updated = await api.assignTask(chat.id, task.id, Array.from(assigneeIds))
      onUpdated(updated)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!confirmDelete) { setConfirmDelete(true); return }
    setDeleting(true)
    try {
      await onDeleted(task)
    } finally {
      setDeleting(false)
    }
  }

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const { file_path, file_name } = await api.uploadFile(file)
      const att = await api.addAttachmentToTask(chat.id, task.id, { file_path, file_name })
      // Optimistically append to current task data
      onUpdated({ ...task, attachments: [...task.attachments, att] })
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const assigneesChanged = Array.from(assigneeIds).sort().join() !== task.assignees.map(a => a.id).sort().join()

  return (
    <div className="fixed inset-0 z-50 flex items-end">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative w-full bg-white rounded-t-3xl px-5 pt-4 pb-10 max-h-[92vh] overflow-y-auto">

        {/* Handle */}
        <div className="w-10 h-1 bg-gray-200 rounded-full mx-auto mb-4" />

        {/* ── Header ── */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className={`text-xs font-medium rounded-full px-2.5 py-0.5 ${PRIORITY_BADGE[task.priority]}`}>
              {PRIORITIES.find(p => p.value === task.priority)?.label}
            </span>
            <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${
              task.status === 'done' ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-500'
            }`}>
              {task.status === 'done' ? '✓ เสร็จแล้ว' : 'กำลังดำเนินการ'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {!editing && (
              <button onClick={() => setEditing(true)}
                className="flex items-center gap-1 text-blue-600 text-xs font-medium border border-blue-200 rounded-full px-3 py-1.5">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                </svg>
                แก้ไข
              </button>
            )}
            <button onClick={onClose} className="text-gray-400 p-1">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div className="space-y-5">

          {/* ── View mode ── */}
          {!editing && (
            <>
              <div>
                <h2 className={`text-lg font-bold leading-snug ${task.status === 'done' ? 'line-through text-gray-400' : 'text-gray-800'}`}>
                  {task.title}
                </h2>
                {task.description && (
                  <p className="text-sm text-gray-500 mt-1 leading-relaxed">{task.description}</p>
                )}
              </div>

              <div className="flex flex-wrap gap-4 text-sm">
                <div>
                  <p className="text-xs text-gray-400 mb-0.5">สร้างโดย</p>
                  <p className="font-medium text-gray-700">{task.creator.name.split(' ')[0]}</p>
                </div>
                {task.due_date && (
                  <div>
                    <p className="text-xs text-gray-400 mb-0.5">กำหนดส่ง</p>
                    <p className={`font-medium ${
                      dayjs(task.due_date).isBefore(dayjs(), 'day') && task.status !== 'done'
                        ? 'text-red-500' : 'text-gray-700'
                    }`}>
                      {dayjs(task.due_date).format('D MMM BBBB')}
                    </p>
                  </div>
                )}
                {task.label && (
                  <div>
                    <p className="text-xs text-gray-400 mb-0.5">Label</p>
                    <span className="text-xs bg-blue-50 text-blue-600 rounded-full px-2.5 py-0.5 font-medium">{task.label}</span>
                  </div>
                )}
                <div>
                  <p className="text-xs text-gray-400 mb-0.5">อัปเดต</p>
                  <p className="font-medium text-gray-700">{dayjs(task.updated_at).format('D MMM HH:mm')}</p>
                </div>
              </div>
            </>
          )}

          {/* ── Edit mode ── */}
          {editing && (
            <div className="space-y-4">
              {/* Title */}
              <div>
                <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide">ชื่องาน *</label>
                <input
                  type="text"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  autoFocus
                  className="w-full mt-1.5 border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-blue-400"
                />
              </div>

              {/* Description */}
              <div>
                <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide">รายละเอียด</label>
                <textarea
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  rows={2}
                  className="w-full mt-1.5 border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-blue-400 resize-none"
                />
              </div>

              {/* Priority */}
              <div>
                <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide">ความสำคัญ</label>
                <div className="flex gap-2 mt-1.5">
                  {PRIORITIES.map(p => (
                    <button key={p.value} onClick={() => setPriority(p.value)}
                      className={`flex-1 py-2 rounded-xl text-xs font-medium border transition-all ${priority === p.value ? p.active : p.idle}`}>
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Due date + Label */}
              <div className="flex gap-3">
                <div className="flex-1">
                  <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide">กำหนดส่ง</label>
                  <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)}
                    className="w-full mt-1.5 border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-blue-400" />
                </div>
                <div className="flex-1">
                  <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Label</label>
                  <input type="text" value={label} onChange={e => setLabel(e.target.value)} placeholder="เช่น รายงาน"
                    className="w-full mt-1.5 border border-gray-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-blue-400" />
                </div>
              </div>

              {/* Save / Cancel */}
              <div className="flex gap-2">
                <button onClick={cancelEdit}
                  className="flex-1 py-3 rounded-2xl border border-gray-200 text-sm text-gray-500 font-medium">
                  ยกเลิก
                </button>
                <button onClick={handleSave} disabled={saving || !title.trim()}
                  className="flex-1 py-3 rounded-2xl bg-blue-600 disabled:bg-gray-200 text-white text-sm font-semibold">
                  {saving ? 'กำลังบันทึก...' : 'บันทึก'}
                </button>
              </div>
            </div>
          )}

          {/* ── Assignees (always editable) ── */}
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">ผู้รับผิดชอบ</p>
            <div className="flex flex-wrap gap-2">
              {chat.members.map(member => {
                const selected = assigneeIds.has(member.id)
                return (
                  <button key={member.id} onClick={() => toggleAssignee(member.id)}
                    className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium border transition-all ${
                      selected ? 'bg-blue-600 text-white border-blue-600' : 'bg-gray-50 text-gray-600 border-gray-200'
                    }`}>
                    <div className={`w-4 h-4 rounded-full flex items-center justify-center text-xs font-bold ${
                      selected ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-600'
                    }`}>
                      {member.name.charAt(0)}
                    </div>
                    {member.name.split(' ')[0]}
                  </button>
                )
              })}
            </div>
            {assigneesChanged && (
              <button onClick={saveAssignees} disabled={saving}
                className="mt-2 text-sm text-blue-600 font-medium">
                {saving ? 'กำลังบันทึก...' : 'บันทึกการมอบหมาย'}
              </button>
            )}
          </div>

          {/* ── Attachments ── */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
                ไฟล์แนบ {task.attachments.length > 0 ? `(${task.attachments.length})` : ''}
              </p>
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="flex items-center gap-1 text-xs text-blue-600 font-medium border border-blue-200 rounded-full px-2.5 py-1 disabled:opacity-40"
              >
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                </svg>
                {uploading ? 'กำลังอัปโหลด...' : 'แนบไฟล์'}
              </button>
              <input ref={fileInputRef} type="file" accept="*/*" className="hidden" onChange={handleUpload} />
            </div>

            {task.attachments.length > 0 && (
              <div className="space-y-2">
                {task.attachments.map(att => {
                  const isImage = /\.(jpg|jpeg|png|gif|webp)$/i.test(att.file_name)
                  return isImage ? (
                    <a key={att.id} href={att.file_path} target="_blank" rel="noreferrer"
                      className="block rounded-xl overflow-hidden bg-gray-100">
                      <img src={att.file_path} alt={att.file_name} className="w-full max-h-48 object-cover" />
                    </a>
                  ) : (
                    <a key={att.id} href={att.file_path} target="_blank" rel="noreferrer" download={att.file_name}
                      className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 border border-gray-100">
                      <div className="w-9 h-9 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600 text-xs font-bold flex-shrink-0">
                        {att.file_name.split('.').pop()?.toUpperCase().slice(0, 4) ?? 'FILE'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-800 truncate">{att.file_name}</p>
                        <p className="text-xs text-gray-400">แตะเพื่อดาวน์โหลด</p>
                      </div>
                      <svg className="w-4 h-4 text-gray-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                      </svg>
                    </a>
                  )
                })}
              </div>
            )}
          </div>

          {/* ── Delete ── */}
          <div className="pt-2 border-t border-gray-100">
            <button
              onClick={handleDelete}
              disabled={deleting}
              className={`w-full py-3 rounded-2xl text-sm font-semibold transition-all ${
                confirmDelete
                  ? 'bg-red-500 text-white'
                  : 'bg-red-50 text-red-500 border border-red-100'
              } disabled:opacity-50`}
            >
              {deleting ? 'กำลังลบ...' : confirmDelete ? '⚠ กดอีกครั้งเพื่อยืนยันลบ' : 'ลบงานนี้'}
            </button>
            {confirmDelete && (
              <button onClick={() => setConfirmDelete(false)}
                className="w-full mt-2 text-xs text-gray-400 text-center">
                ยกเลิก
              </button>
            )}
          </div>

        </div>
      </div>
    </div>
  )
}
