import type { Task } from '../../types'

interface Props {
  task: Task
  onToggle: (task: Task) => void
  onOpen: (task: Task) => void
  onReply?: (task: Task) => void
}

const PRIORITY_CONFIG = {
  high:   { dot: 'bg-red-400',    badge: 'bg-red-50 text-red-500',    label: 'ด่วนมาก' },
  medium: { dot: 'bg-yellow-400', badge: 'bg-yellow-50 text-yellow-600', label: 'ปานกลาง' },
  low:    { dot: 'bg-green-400',  badge: 'bg-green-50 text-green-600', label: 'ต่ำ' },
}

export default function TaskCardBubble({ task, onToggle, onOpen, onReply }: Props) {
  const isDone = task.status === 'done'
  const p = PRIORITY_CONFIG[task.priority]

  return (
    <div className="flex justify-center my-1 group">
      <div className="w-full max-w-xs bg-white border border-blue-100 rounded-2xl shadow-sm overflow-hidden">
        {/* Top accent */}
        <div className="h-1 bg-gradient-to-r from-sky-400 to-blue-600" />

        <div className="px-3 py-3 flex items-start gap-2.5">
          {/* Checkbox */}
          <button
            onClick={() => onToggle(task)}
            className={`w-5 h-5 rounded-md border-2 flex-shrink-0 mt-0.5 flex items-center justify-center transition-all ${
              isDone ? 'bg-blue-600 border-blue-600' : 'border-gray-300 hover:border-blue-400'
            }`}
          >
            {isDone && (
              <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
              </svg>
            )}
          </button>

          {/* Content */}
          <button className="flex-1 text-left min-w-0" onClick={() => onOpen(task)}>
            <div className="flex items-center gap-1.5 mb-0.5">
              <span className="text-xs text-blue-500 font-medium">📋 งานใหม่</span>
              <div className={`w-1.5 h-1.5 rounded-full ${p.dot}`} />
              <span className={`text-xs font-medium px-1.5 py-0.5 rounded-full ${p.badge}`}>{p.label}</span>
            </div>

            <p className={`text-sm font-semibold leading-snug ${isDone ? 'line-through text-gray-400' : 'text-gray-800'}`}>
              {task.title}
            </p>

            {task.assignees.length > 0 && (
              <div className="flex items-center gap-1 mt-1.5">
                {task.assignees.map(a => (
                  <div key={a.id} title={a.name}
                    className="w-4 h-4 rounded-full bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center text-white text-xs font-bold">
                    {a.name.charAt(0)}
                  </div>
                ))}
                <span className="text-xs text-gray-400">{task.assignees.map(a => a.name.split(' ')[0]).join(', ')}</span>
              </div>
            )}
          </button>
        </div>

        {/* Reply button */}
        {onReply && (
          <div className="px-3 pb-2.5 flex justify-end">
            <button
              onClick={() => onReply(task)}
              className="flex items-center gap-1 text-xs text-gray-400 hover:text-blue-500 transition-colors opacity-0 group-hover:opacity-100"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
              </svg>
              ตอบกลับ
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
