import dayjs from 'dayjs'
import type { Task } from '../../types'

interface Props {
  task: Task
  onToggle: (task: Task) => void
  onOpen: (task: Task) => void
}

const PRIORITY_DOT = { high: 'bg-red-400', medium: 'bg-yellow-400', low: 'bg-green-400' }
const PRIORITY_LABEL = { high: 'ด่วนมาก', medium: 'ปานกลาง', low: 'ต่ำ' }

export default function TaskItem({ task, onToggle, onOpen }: Props) {
  const isDone = task.status === 'done'
  const isOverdue = task.due_date && !isDone && dayjs(task.due_date).isBefore(dayjs(), 'day')

  return (
    <div className={`bg-white rounded-2xl px-4 py-3 shadow-sm flex items-start gap-3 transition-opacity ${isDone ? 'opacity-60' : ''}`}>
      {/* Checkbox */}
      <button
        onClick={() => onToggle(task)}
        className={`w-5 h-5 rounded-md border-2 flex-shrink-0 mt-0.5 flex items-center justify-center transition-all ${
          isDone
            ? 'bg-blue-600 border-blue-600'
            : 'border-gray-300 hover:border-blue-400'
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
        <p className={`text-sm font-medium leading-snug ${isDone ? 'line-through text-gray-400' : 'text-gray-800'}`}>
          {task.title}
        </p>

        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1.5">
          {/* Priority */}
          <div className="flex items-center gap-1">
            <div className={`w-1.5 h-1.5 rounded-full ${PRIORITY_DOT[task.priority]}`} />
            <span className="text-xs text-gray-400">{PRIORITY_LABEL[task.priority]}</span>
          </div>

          {/* Due date */}
          {task.due_date && (
            <span className={`text-xs ${isOverdue ? 'text-red-500 font-medium' : 'text-gray-400'}`}>
              {isOverdue ? '⚠ ' : ''}ครบ {dayjs(task.due_date).format('D MMM')}
            </span>
          )}

          {/* Label */}
          {task.label && (
            <span className="text-xs bg-blue-50 text-blue-600 rounded-full px-2 py-0.5">
              {task.label}
            </span>
          )}

          {/* Thumbnail attachments */}
          {task.attachments.length > 0 && (
            <span className="text-xs text-gray-400">📎 {task.attachments.length}</span>
          )}
        </div>

        {/* Assignees */}
        {task.assignees.length > 0 && (
          <div className="flex items-center gap-1 mt-2">
            {task.assignees.map(a => (
              <div
                key={a.id}
                title={a.name}
                className="w-5 h-5 rounded-full bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center text-white text-xs font-bold"
              >
                {a.name.charAt(0)}
              </div>
            ))}
            <span className="text-xs text-gray-400 ml-0.5">
              {task.assignees.map(a => a.name.split(' ')[0]).join(', ')}
            </span>
          </div>
        )}
      </button>
    </div>
  )
}
