import type { Task } from '../../types'

interface Props {
  tasks: Task[]
  onToggle: (task: Task) => void
  onOpen: (task: Task) => void
}

const PRIORITY_DOT = { high: 'bg-red-400', medium: 'bg-yellow-400', low: 'bg-green-400' }

export default function ListWidget({ tasks, onToggle, onOpen }: Props) {
  const pending = tasks.filter(t => t.status === 'pending')
  const done    = tasks.filter(t => t.status === 'done')
  const pct     = tasks.length === 0 ? 0 : Math.round((done.length / tasks.length) * 100)

  return (
    <div className="flex justify-center my-1">
      <div className="w-full max-w-xs bg-white border border-blue-100 rounded-2xl shadow-sm overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-sky-400 to-blue-600 px-3 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="text-white text-sm font-semibold">✅ Checklist</span>
          </div>
          <span className="text-blue-100 text-xs font-medium">{done.length}/{tasks.length} เสร็จ</span>
        </div>

        {/* Progress bar */}
        {tasks.length > 0 && (
          <div className="h-1 bg-blue-50">
            <div className="h-1 bg-blue-500 transition-all" style={{ width: `${pct}%` }} />
          </div>
        )}

        {/* Task rows */}
        <div className="divide-y divide-gray-50">
          {tasks.length === 0 ? (
            <p className="text-xs text-gray-400 text-center py-4">ยังไม่มีงาน</p>
          ) : (
            [...pending, ...done].map(task => {
              const isDone = task.status === 'done'
              return (
                <div key={task.id} className="flex items-center gap-2.5 px-3 py-2.5">
                  {/* Checkbox */}
                  <button
                    onClick={() => onToggle(task)}
                    className={`w-4 h-4 rounded border-2 flex-shrink-0 flex items-center justify-center transition-all ${
                      isDone ? 'bg-blue-600 border-blue-600' : 'border-gray-300 hover:border-blue-400'
                    }`}
                  >
                    {isDone && (
                      <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </button>

                  {/* Priority dot */}
                  <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${PRIORITY_DOT[task.priority]}`} />

                  {/* Title */}
                  <button
                    onClick={() => onOpen(task)}
                    className={`flex-1 text-left text-sm leading-snug ${
                      isDone ? 'line-through text-gray-400' : 'text-gray-700'
                    }`}
                  >
                    {task.title}
                  </button>

                  {/* Assignee avatars */}
                  <div className="flex -space-x-1 flex-shrink-0">
                    {task.assignees.slice(0, 2).map(a => (
                      <div key={a.id} title={a.name}
                        className="w-4 h-4 rounded-full bg-gradient-to-br from-sky-400 to-blue-600 border border-white flex items-center justify-center text-white font-bold"
                        style={{ fontSize: 8 }}
                      >
                        {a.name.charAt(0)}
                      </div>
                    ))}
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
