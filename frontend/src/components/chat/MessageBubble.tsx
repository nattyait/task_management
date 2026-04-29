import { useState } from 'react'
import dayjs from 'dayjs'
import type { Message, Task } from '../../types'

const PRIORITY_LABEL: Record<string, string> = { high: 'ด่วนมาก', medium: 'ปานกลาง', low: 'ต่ำ' }
import { useAuthStore } from '../../store/auth'

// Detect messages that contain only emoji characters (sticker display)
const EMOJI_ONLY_RE = /^[\p{Extended_Pictographic}\uFE0F\u200D\uFE0E\s]+$/u
function isEmojiOnly(s: string) {
  const t = s.trim()
  return t.length > 0 && t.length <= 12 && EMOJI_ONLY_RE.test(t)
}

function isImageFile(name: string) {
  return /\.(jpg|jpeg|png|gif|webp)$/i.test(name)
}

function FileCard({ filePath, fileName, isMe }: { filePath: string; fileName: string; isMe: boolean }) {
  const ext = fileName.split('.').pop()?.toUpperCase() ?? 'FILE'
  return (
    <a href={filePath} target="_blank" rel="noreferrer" download={fileName}
      className={`flex items-center gap-2.5 py-1 rounded-lg min-w-0 ${isMe ? '' : ''}`}>
      <div className={`w-9 h-9 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0 ${
        isMe ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-600'
      }`}>
        {ext.slice(0, 4)}
      </div>
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-medium truncate ${isMe ? 'text-white' : 'text-gray-800'}`}>{fileName}</p>
        <p className={`text-xs ${isMe ? 'text-blue-200' : 'text-gray-400'}`}>แตะเพื่อดาวน์โหลด</p>
      </div>
      <svg className={`w-4 h-4 flex-shrink-0 ${isMe ? 'text-blue-200' : 'text-gray-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
      </svg>
    </a>
  )
}

interface Props {
  message: Message
  tasks: Task[]
  onAttachToTask: (attachmentId: number, taskId: number) => void
  onReply?: (message: Message) => void
}

export default function MessageBubble({ message, tasks, onAttachToTask, onReply }: Props) {
  const currentUser = useAuthStore(s => s.currentUser)
  const isSystem = message.message_type === 'system'

  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; attachmentId: number } | null>(null)
  const [showReplyBtn, setShowReplyBtn] = useState(false)

  // System messages — render early, no user access
  if (isSystem) {
    return (
      <div className="flex justify-center my-1">
        <span className="text-xs text-gray-400 bg-gray-100 rounded-full px-3 py-1">
          {message.content}
        </span>
      </div>
    )
  }

  const isMe = message.user?.id === currentUser?.id
  const emojiOnly = message.message_type === 'text' && isEmojiOnly(message.content)

  const handleImageContextMenu = (e: React.MouseEvent, attachmentId: number) => {
    e.preventDefault()
    setContextMenu({ x: e.clientX, y: e.clientY, attachmentId })
  }

  return (
    <div
      className={`flex items-end gap-1.5 group ${isMe ? 'flex-row-reverse' : 'flex-row'}`}
      onMouseEnter={() => setShowReplyBtn(true)}
      onMouseLeave={() => setShowReplyBtn(false)}
    >
      {/* Avatar */}
      {!isMe && (
        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0 mb-1">
          {message.user.name.charAt(0)}
        </div>
      )}

      <div className={`max-w-[72%] ${isMe ? 'items-end' : 'items-start'} flex flex-col gap-1`}>
        {/* Sender name */}
        {!isMe && (
          <span className="text-xs text-gray-400 ml-1">{message.user.name.split(' ')[0]}</span>
        )}

        {/* Reply-to message preview */}
        {message.reply_to && (
          <div className={`rounded-xl px-3 py-1.5 text-xs max-w-full border-l-2 ${
            isMe ? 'bg-blue-500/30 border-blue-300 ml-1' : 'bg-gray-100 border-gray-300 mr-1'
          }`}>
            <p className={`font-semibold truncate ${isMe ? 'text-blue-200' : 'text-gray-500'}`}>
              {message.reply_to.user.name.split(' ')[0]}
            </p>
            <p className={`truncate ${isMe ? 'text-blue-100' : 'text-gray-400'}`}>
              {message.reply_to.message_type === 'image' ? '🖼 รูปภาพ'
                : message.reply_to.message_type === 'file' ? '📎 ไฟล์'
                : message.reply_to.content.slice(0, 60)}
            </p>
          </div>
        )}

        {/* Reply-to task preview */}
        {message.reply_to_task && (
          <div className={`rounded-xl px-3 py-1.5 text-xs max-w-full border-l-2 ${
            isMe ? 'bg-purple-400/30 border-purple-300 ml-1' : 'bg-purple-50 border-purple-300 mr-1'
          }`}>
            <p className={`font-semibold truncate ${isMe ? 'text-purple-200' : 'text-purple-500'}`}>
              📋 งาน · {PRIORITY_LABEL[message.reply_to_task.priority]}
            </p>
            <p className={`truncate font-medium ${
              message.reply_to_task.status === 'done'
                ? (isMe ? 'text-purple-200 line-through' : 'text-gray-400 line-through')
                : (isMe ? 'text-purple-100' : 'text-gray-700')
            }`}>
              {message.reply_to_task.title}
            </p>
          </div>
        )}

        {/* Bubble */}
        {emojiOnly ? (
          <div className="px-1">
            <p className="text-6xl leading-tight">{message.content.trim()}</p>
          </div>
        ) : (
          <div className={`rounded-2xl px-4 py-2.5 ${
            isMe
              ? 'bg-blue-600 text-white rounded-br-sm'
              : 'bg-white text-gray-800 shadow-sm rounded-bl-sm'
          }`}>
            {message.message_type === 'text' && (
              <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.content}</p>
            )}

            {message.message_type === 'image' && message.attachments.map(att => (
              <div key={att.id} className="relative">
                <img
                  src={att.file_path}
                  alt={att.file_name}
                  className="max-w-full rounded-xl cursor-pointer max-h-48 object-cover"
                  onContextMenu={e => handleImageContextMenu(e, att.id)}
                  onClick={() => window.open(att.file_path, '_blank')}
                />
                {att.task_id && (
                  <div className="absolute top-1 right-1 bg-blue-600 text-white text-xs rounded-full px-2 py-0.5">
                    📎 งาน
                  </div>
                )}
              </div>
            ))}

            {message.message_type === 'file' && message.attachments.map(att => (
              isImageFile(att.file_name) ? (
                <div key={att.id} className="relative">
                  <img
                    src={att.file_path}
                    alt={att.file_name}
                    className="max-w-full rounded-xl cursor-pointer max-h-48 object-cover"
                    onClick={() => window.open(att.file_path, '_blank')}
                  />
                </div>
              ) : (
                <FileCard key={att.id} filePath={att.file_path} fileName={att.file_name} isMe={isMe} />
              )
            ))}
          </div>
        )}

        {/* Timestamp */}
        <span className={`text-xs text-gray-400 ${isMe ? 'mr-1' : 'ml-1'}`}>
          {dayjs(message.created_at).format('HH:mm')}
        </span>
      </div>

      {/* Reply button — appears on hover */}
      {onReply && (showReplyBtn || false) && (
        <button
          onClick={() => onReply(message)}
          className="mb-1 p-1.5 rounded-full text-gray-400 hover:text-blue-500 hover:bg-blue-50 transition-all opacity-0 group-hover:opacity-100 flex-shrink-0"
          title="ตอบกลับ"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
          </svg>
        </button>
      )}

      {/* Context menu: attach image to task */}
      {contextMenu && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setContextMenu(null)} />
          <div
            className="fixed z-50 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 min-w-48"
            style={{ top: contextMenu.y, left: Math.min(contextMenu.x, window.innerWidth - 200) }}
          >
            <p className="text-xs font-semibold text-gray-400 px-4 py-1 uppercase tracking-wide">
              แนบรูปกับงาน
            </p>
            {tasks.length === 0 ? (
              <p className="text-sm text-gray-400 px-4 py-2">ยังไม่มีงาน</p>
            ) : (
              tasks.map(task => (
                <button
                  key={task.id}
                  onClick={() => { onAttachToTask(contextMenu.attachmentId, task.id); setContextMenu(null) }}
                  className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-blue-50 flex items-center gap-2"
                >
                  <div className={`w-2 h-2 rounded-full flex-shrink-0 ${
                    task.status === 'done' ? 'bg-green-400' : 'bg-blue-400'
                  }`} />
                  <span className="truncate">{task.title}</span>
                </button>
              ))
            )}
          </div>
        </>
      )}
    </div>
  )
}
