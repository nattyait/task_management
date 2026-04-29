import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'
import { useChatChannel } from '../hooks/useWebSocket'
import type { Chat, Message, Task, WsEvent, ReplyPreview, TaskReplyPreview } from '../types'

type ReplyTarget =
  | { kind: 'message'; preview: ReplyPreview }
  | { kind: 'task';    preview: TaskReplyPreview }
import MessageBubble from '../components/chat/MessageBubble'
import TaskCardBubble from '../components/chat/TaskCardBubble'
import ListWidget from '../components/chat/ListWidget'
import MembersSheet from '../components/chat/MembersSheet'
import EmojiPicker from '../components/chat/EmojiPicker'
import TaskItem from '../components/task/TaskItem'
import AddTaskModal from '../components/task/AddTaskModal'
import TaskDetailSheet from '../components/task/TaskDetailSheet'
import { useAuthStore } from '../store/auth'

// ── ChatItem: what can appear in the chat feed ──────────────────────────────
type ChatItem =
  | { kind: 'message';     key: string; data: Message }
  | { kind: 'task_card';   key: string; data: Task }
  | { kind: 'list_widget'; key: string }

function msgItem(m: Message):   ChatItem { return { kind: 'message',     key: `msg-${m.id}`,      data: m } }
function taskItem(t: Task):     ChatItem { return { kind: 'task_card',   key: `task-${t.id}`,     data: t } }
function listItem(uid: string): ChatItem { return { kind: 'list_widget', key: `list-${uid}` } }

// ── Command parser ────────────────────────────────────────────────────────────
type Cmd = { type: 'task'; title: string } | { type: 'list' } | null

function parseCmd(text: string): Cmd {
  const t = text.trim()
  if (t === '/list') return { type: 'list' }
  if (t.startsWith('/task')) {
    const title = t.slice(5).trim()
    return { type: 'task', title }
  }
  return null
}

type Tab = 'chat' | 'tasks'

export default function ChatDetailPage() {
  const { id } = useParams<{ id: string }>()
  const chatId = Number(id)
  const navigate = useNavigate()

  const currentUser = useAuthStore(s => s.currentUser)

  const [chat,     setChat]     = useState<Chat | null>(null)
  const [items,    setItems]    = useState<ChatItem[]>([])   // unified chat feed
  const [tasks,    setTasks]    = useState<Task[]>([])
  const [tab,      setTab]      = useState<Tab>('chat')
  const [loading,  setLoading]  = useState(true)

  // Input
  const [text,          setText]          = useState('')
  const [sending,       setSending]       = useState(false)
  const [uploadingImg,  setUploadingImg]  = useState(false)
  const [showPlusMenu,  setShowPlusMenu]  = useState(false)

  // Modals
  const [showAddTask,    setShowAddTask]    = useState(false)
  const [taskPrefill,    setTaskPrefill]    = useState('')
  const [selectedTask,   setSelectedTask]   = useState<Task | null>(null)
  const [showMembers,    setShowMembers]    = useState(false)
  const [showEmoji,      setShowEmoji]      = useState(false)
  const [replyTarget,    setReplyTarget]    = useState<ReplyTarget | null>(null)
  const [uploadingFile,  setUploadingFile]  = useState(false)

  const fileInputRef2 = useRef<HTMLInputElement>(null) // for generic files

  const bottomRef    = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const textareaRef  = useRef<HTMLTextAreaElement>(null)

  const scrollToBottom = useCallback(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  useEffect(() => { scrollToBottom() }, [items, scrollToBottom])

  // ── Initial load ────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!chatId) return
    Promise.all([api.getChat(chatId), api.getMessages(chatId), api.getTasks(chatId)])
      .then(([c, msgs, ts]) => {
        setChat(c)
        setTasks(ts)
        // Merge messages + task cards chronologically so task cards persist for all members
        const feed: ChatItem[] = [
          ...msgs.map(msgItem),
          ...ts.map(taskItem),
        ].sort((a, b) =>
          new Date(a.data.created_at).getTime() - new Date(b.data.created_at).getTime()
        )
        setItems(feed)
      })
      .finally(() => setLoading(false))
  }, [chatId])

  // ── helpers to update tasks list and corresponding task_card items ──────────
  const upsertTask = useCallback((task: Task) => {
    setTasks(prev => {
      const exists = prev.find(t => t.id === task.id)
      return exists ? prev.map(t => t.id === task.id ? task : t) : [...prev, task]
    })
    setItems(prev => {
      // Update any task_card already in feed
      const hasCard = prev.some(i => i.kind === 'task_card' && i.data.id === task.id)
      if (hasCard) return prev.map(i => i.kind === 'task_card' && i.data.id === task.id ? taskItem(task) : i)
      return prev
    })
  }, [])

  // ── WebSocket ───────────────────────────────────────────────────────────────
  const handleWsEvent = useCallback((event: WsEvent) => {
    if (event.type === 'message') {
      setItems(prev => prev.find(i => i.kind === 'message' && i.data.id === event.message.id)
        ? prev : [...prev, msgItem(event.message)])

    } else if (event.type === 'task_created') {
      setTasks(prev => prev.find(t => t.id === event.task.id) ? prev : [...prev, event.task])
      // Inject task card into chat feed (deduplicate)
      setItems(prev => prev.find(i => i.kind === 'task_card' && i.data.id === event.task.id)
        ? prev : [...prev, taskItem(event.task)])

    } else if (event.type === 'task_updated') {
      upsertTask(event.task)
      if (event.system_message) {
        setItems(prev => prev.find(i => i.kind === 'message' && i.data.id === event.system_message!.id)
          ? prev : [...prev, msgItem(event.system_message!)])
      }
    } else if (event.type === 'task_deleted') {
      setTasks(prev => prev.filter(t => t.id !== event.task_id))
      setItems(prev => [
        ...prev.filter(i => !(i.kind === 'task_card' && i.data.id === event.task_id)),
        msgItem(event.system_message),
      ])

    } else if (event.type === 'member_added') {
      setChat(prev => prev ? { ...prev, members: event.members } : prev)
      setItems(prev => prev.find(i => i.kind === 'message' && i.data.id === event.system_message.id)
        ? prev : [...prev, msgItem(event.system_message)])

    } else if (event.type === 'member_removed') {
      setChat(prev => prev ? { ...prev, members: event.members } : prev)
      // If the removed user is the current user, navigate away
      if (event.user_id === currentUser?.id) {
        navigate('/chats')
        return
      }
      setItems(prev => prev.find(i => i.kind === 'message' && i.data.id === event.system_message.id)
        ? prev : [...prev, msgItem(event.system_message)])
    }
  }, [upsertTask, currentUser, navigate])

  useChatChannel(chatId, handleWsEvent)

  // ── Command handling ─────────────────────────────────────────────────────────
  const cmd = parseCmd(text)

  const handleSend = async () => {
    const trimmed = text.trim()
    if (!trimmed || sending) return

    // /list → inject widget, don't send message
    if (cmd?.type === 'list') {
      setItems(prev => [...prev, listItem(Date.now().toString())])
      setText('')
      return
    }

    // /task [title] → quick create with title only
    if (cmd?.type === 'task') {
      const title = cmd.title
      if (!title) {
        // no title → open modal
        setTaskPrefill('')
        setShowAddTask(true)
        setText('')
        return
      }
      setText('')
      setSending(true)
      try {
        const created = await api.createTask(chatId, { title, priority: 'medium' } as Parameters<typeof api.createTask>[1])
        upsertTask(created)
        setItems(prev => prev.find(i => i.kind === 'task_card' && i.data.id === created.id)
          ? prev : [...prev, taskItem(created)])
      } finally {
        setSending(false)
      }
      return
    }

    // Normal message
    const content = trimmed
    const rt = replyTarget
    setText('')
    setReplyTarget(null)
    setSending(true)
    try {
      const msg = await api.sendMessage(chatId, {
        content,
        message_type: 'text',
        reply_to_id:      rt?.kind === 'message' ? rt.preview.id : undefined,
        reply_to_task_id: rt?.kind === 'task'    ? rt.preview.id : undefined,
      })
      setItems(prev => prev.find(i => i.kind === 'message' && i.data.id === msg.id) ? prev : [...prev, msgItem(msg)])
    } finally {
      setSending(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() }
    if (e.key === 'Escape') { setText(''); setReplyTarget(null) }
  }

  // ── Image send ───────────────────────────────────────────────────────────────
  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setShowPlusMenu(false)
    setUploadingImg(true)
    try {
      const { file_path, file_name } = await api.uploadFile(file)
      const msg = await api.sendMessage(chatId, { content: file_name, message_type: 'image', file_path, file_name })
      setItems(prev => prev.find(i => i.kind === 'message' && i.data.id === msg.id) ? prev : [...prev, msgItem(msg)])
    } finally {
      setUploadingImg(false)
      e.target.value = ''
    }
  }

  // ── File send ────────────────────────────────────────────────────────────────
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setShowPlusMenu(false)
    setUploadingFile(true)
    try {
      const { file_path, file_name } = await api.uploadFile(file)
      const msg = await api.sendMessage(chatId, { content: file_name, message_type: 'file', file_path, file_name })
      setItems(prev => prev.find(i => i.kind === 'message' && i.data.id === msg.id) ? prev : [...prev, msgItem(msg)])
    } finally {
      setUploadingFile(false)
      e.target.value = ''
    }
  }

  // ── Toggle task ──────────────────────────────────────────────────────────────
  const handleToggleTask = async (task: Task) => {
    const optimistic = { ...task, status: task.status === 'done' ? 'pending' : 'done' } as Task
    upsertTask(optimistic)
    try {
      const updated = await api.toggleTask(chatId, task.id)
      upsertTask(updated)
    } catch {
      upsertTask(task) // rollback
    }
  }

  // ── Delete task ───────────────────────────────────────────────────────────────
  const handleDeleteTask = async (task: Task) => {
    await api.deleteTask(chatId, task.id)
    setTasks(prev => prev.filter(t => t.id !== task.id))
    setItems(prev => prev.filter(i => !(i.kind === 'task_card' && i.data.id === task.id)))
    setSelectedTask(null)
  }

  // ── Add task (from modal) ─────────────────────────────────────────────────────
  const handleAddTask = async (data: Parameters<typeof api.createTask>[1]) => {
    const created = await api.createTask(chatId, data)
    upsertTask(created)
    setItems(prev => prev.find(i => i.kind === 'task_card' && i.data.id === created.id)
      ? prev : [...prev, taskItem(created)])
  }

  const openAddTask = (prefill = '') => {
    setTaskPrefill(prefill)
    setShowPlusMenu(false)
    setShowAddTask(true)
  }

  // ── Attach image to task ─────────────────────────────────────────────────────
  const handleAttachToTask = async (attachmentId: number, taskId: number) => {
    await api.attachImageToTask(chatId, taskId, attachmentId)
    setItems(prev => prev.map(item =>
      item.kind === 'message'
        ? { ...item, data: { ...item.data, attachments: item.data.attachments.map(a => a.id === attachmentId ? { ...a, task_id: taskId } : a) } }
        : item
    ))
  }

  const pendingTasks  = tasks.filter(t => t.status === 'pending')
  const doneTasks     = tasks.filter(t => t.status === 'done')
  const taskProgress  = tasks.length === 0 ? 0 : Math.round((doneTasks.length / tasks.length) * 100)

  if (loading || !chat) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-sky-200 to-blue-50 flex items-center justify-center">
        <p className="text-gray-400">กำลังโหลด...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-blue-50 flex flex-col">

      {/* ── Header ── */}
      <div className="bg-gradient-to-r from-sky-400 to-blue-600 px-4 pt-12 pb-3 flex-shrink-0">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/chats')} className="text-white">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div className="flex-1 min-w-0">
            <h1 className="text-white font-bold text-base truncate">{chat.name}</h1>
            <p className="text-blue-100 text-xs truncate">
              ผู้สั่งงาน: {chat.assigner.name.split(' ')[0]} · {chat.members.length} คน
            </p>
          </div>
          <button onClick={() => setShowMembers(true)} className="flex -space-x-1 active:opacity-70">
            {chat.members.slice(0, 3).map(m => (
              <div key={m.id} title={m.name}
                className="w-7 h-7 rounded-full bg-white/30 border-2 border-blue-500 flex items-center justify-center text-white text-xs font-bold">
                {m.name.charAt(0)}
              </div>
            ))}
            {chat.members.length > 3 && (
              <div className="w-7 h-7 rounded-full bg-white/20 border-2 border-blue-500 flex items-center justify-center text-white text-xs font-bold">
                +{chat.members.length - 3}
              </div>
            )}
          </button>
        </div>

        {tasks.length > 0 && (
          <div className="mt-3 flex items-center gap-2">
            <div className="flex-1 bg-white/20 rounded-full h-1.5">
              <div className="bg-white h-1.5 rounded-full transition-all" style={{ width: `${taskProgress}%` }} />
            </div>
            <span className="text-blue-100 text-xs font-medium">{doneTasks.length}/{tasks.length} เสร็จ</span>
          </div>
        )}
      </div>

      {/* ── Tabs ── */}
      <div className="bg-white border-b border-blue-100 flex flex-shrink-0">
        <button onClick={() => setTab('chat')}
          className={`flex-1 py-3 text-sm font-medium transition-colors ${tab === 'chat' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-400'}`}>
          💬 แชท
        </button>
        <button onClick={() => setTab('tasks')}
          className={`flex-1 py-3 text-sm font-medium transition-colors relative ${tab === 'tasks' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-400'}`}>
          ✅ งาน
          {pendingTasks.length > 0 && (
            <span className="absolute top-2 right-8 bg-blue-600 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center leading-none">
              {pendingTasks.length}
            </span>
          )}
        </button>
      </div>

      {/* ══ CHAT TAB ══ */}
      {tab === 'chat' && (
        <>
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1">
            {items.length === 0 && (
              <div className="text-center text-gray-400 py-8">
                <p className="text-3xl mb-2">👋</p>
                <p className="text-sm">เริ่มการสนทนาได้เลย</p>
                <div className="flex flex-col items-center gap-1 mt-2 text-xs text-gray-300">
                  <span><span className="font-mono bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded">/task ชื่องาน</span> สร้างงานทันที</span>
                  <span><span className="font-mono bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded">/list</span> แสดง checklist</span>
                </div>
              </div>
            )}

            {items.map(item => {
              if (item.kind === 'message') {
                return (
                  <MessageBubble
                    key={item.key}
                    message={item.data}
                    tasks={tasks}
                    onAttachToTask={handleAttachToTask}
                    onReply={msg => {
                      setReplyTarget({ kind: 'message', preview: { id: msg.id, content: msg.content, message_type: msg.message_type, user: { id: msg.user.id, name: msg.user.name } } })
                      textareaRef.current?.focus()
                    }}
                  />
                )
              }
              if (item.kind === 'task_card') {
                return (
                  <TaskCardBubble
                    key={item.key}
                    task={item.data}
                    onToggle={handleToggleTask}
                    onOpen={setSelectedTask}
                    onReply={task => {
                      setReplyTarget({ kind: 'task', preview: { id: task.id, title: task.title, status: task.status, priority: task.priority } })
                      textareaRef.current?.focus()
                    }}
                  />
                )
              }
              if (item.kind === 'list_widget') {
                return (
                  <ListWidget key={item.key} tasks={tasks} onToggle={handleToggleTask} onOpen={setSelectedTask} />
                )
              }
              return null
            })}

            <div ref={bottomRef} />
          </div>

          {/* ── Input area ── */}
          <div className="bg-white border-t border-gray-100 flex-shrink-0">

            {/* Reply preview bar */}
            {replyTarget && (
              <div className="px-3 pt-2.5 pb-0 flex items-center gap-2">
                <div className={`flex-1 flex items-center gap-2 border-l-2 rounded-r-xl px-3 py-1.5 ${
                  replyTarget.kind === 'task' ? 'bg-purple-50 border-purple-400' : 'bg-blue-50 border-blue-400'
                }`}>
                  <div className="flex-1 min-w-0">
                    {replyTarget.kind === 'message' ? (
                      <>
                        <p className="text-xs font-semibold text-blue-600 truncate">{replyTarget.preview.user.name.split(' ')[0]}</p>
                        <p className="text-xs text-gray-500 truncate">
                          {replyTarget.preview.message_type === 'image' ? '🖼 รูปภาพ'
                            : replyTarget.preview.message_type === 'file' ? '📎 ไฟล์'
                            : replyTarget.preview.content.slice(0, 60)}
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="text-xs font-semibold text-purple-600">📋 ตอบกลับงาน</p>
                        <p className="text-xs text-gray-600 truncate font-medium">{replyTarget.preview.title}</p>
                      </>
                    )}
                  </div>
                  <button onClick={() => setReplyTarget(null)} className="text-gray-400 flex-shrink-0">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
            )}

            {/* Command hint bar */}
            {cmd && (
              <div className="px-3 pt-2.5 pb-1 flex items-center gap-2">
                <div className={`flex-1 flex items-center gap-2.5 rounded-xl px-3 py-2 border ${
                  cmd.type === 'task' ? 'bg-blue-50 border-blue-200' : 'bg-purple-50 border-purple-200'
                }`}>
                  <span className="text-base flex-shrink-0">{cmd.type === 'task' ? '📋' : '✅'}</span>
                  <div className="flex-1 min-w-0">
                    {cmd.type === 'task' && cmd.title ? (
                      <>
                        <p className="text-xs font-semibold text-blue-600">สร้างงาน — กด Enter เพื่อสร้างทันที</p>
                        <p className="text-sm text-gray-800 font-medium truncate">{cmd.title}</p>
                      </>
                    ) : cmd.type === 'task' ? (
                      <p className="text-xs text-blue-500">พิมพ์ชื่องานต่อ หรือกด Enter เพื่อเปิดฟอร์มเต็ม</p>
                    ) : (
                      <p className="text-xs text-purple-600 font-semibold">แสดง Checklist ทั้งหมดใน chat — กด Enter</p>
                    )}
                  </div>
                  <button onClick={() => setText('')} className="text-gray-300 flex-shrink-0">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
            )}

            {/* Input row */}
            <div className="px-3 py-3 flex items-end gap-2">

              {/* + button */}
              <div className="relative">
                <button
                  onClick={() => setShowPlusMenu(v => !v)}
                  className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 active:scale-90 transition-all duration-200 ${
                    showPlusMenu ? 'bg-blue-600 text-white rotate-45' : 'bg-blue-50 text-blue-500'
                  }`}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                </button>

                {showPlusMenu && (
                  <>
                    <div className="fixed inset-0 z-30" onClick={() => setShowPlusMenu(false)} />
                    <div className="absolute bottom-12 left-0 z-40 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 min-w-44">
                      <div className="absolute -bottom-1.5 left-4 w-3 h-3 bg-white border-r border-b border-gray-100 rotate-45" />

                      <button onClick={() => openAddTask()}
                        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-blue-50 transition-colors text-left">
                        <div className="w-9 h-9 rounded-xl bg-blue-100 flex items-center justify-center flex-shrink-0">
                          <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                          </svg>
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-gray-800">สร้างงาน</p>
                          <p className="text-xs text-gray-400">เพิ่ม task ใน checklist</p>
                        </div>
                      </button>

                      <div className="h-px bg-gray-50 mx-3" />

                      <button onClick={() => fileInputRef.current?.click()} disabled={uploadingImg}
                        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-blue-50 transition-colors text-left disabled:opacity-40">
                        <div className="w-9 h-9 rounded-xl bg-sky-100 flex items-center justify-center flex-shrink-0">
                          <svg className="w-5 h-5 text-sky-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-gray-800">ส่งรูปภาพ</p>
                          <p className="text-xs text-gray-400">แนบรูปใน chat</p>
                        </div>
                      </button>

                      <div className="h-px bg-gray-50 mx-3" />

                      <button onClick={() => fileInputRef2.current?.click()} disabled={uploadingFile}
                        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-blue-50 transition-colors text-left disabled:opacity-40">
                        <div className="w-9 h-9 rounded-xl bg-orange-100 flex items-center justify-center flex-shrink-0">
                          <svg className="w-5 h-5 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                          </svg>
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-gray-800">แนบไฟล์</p>
                          <p className="text-xs text-gray-400">PDF, Word, Excel และอื่นๆ</p>
                        </div>
                      </button>
                    </div>
                  </>
                )}
              </div>

              <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageSelect} />
              <input ref={fileInputRef2} type="file" accept="*/*" className="hidden" onChange={handleFileSelect} />

              {/* Emoji / Sticker button */}
              <div className="relative">
                <button
                  onClick={() => { setShowEmoji(v => !v); setShowPlusMenu(false) }}
                  className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 text-xl active:scale-90 transition-all duration-200 ${
                    showEmoji ? 'bg-yellow-100' : 'bg-gray-100'
                  }`}
                >
                  😊
                </button>
                {showEmoji && (
                  <EmojiPicker
                    onClose={() => setShowEmoji(false)}
                    onSelect={async (emoji) => {
                      setSending(true)
                      try {
                        const msg = await api.sendMessage(chatId, { content: emoji, message_type: 'text' })
                        setItems(prev => prev.find(i => i.kind === 'message' && i.data.id === msg.id) ? prev : [...prev, msgItem(msg)])
                      } finally {
                        setSending(false)
                      }
                    }}
                  />
                )}
              </div>

              {/* Textarea */}
              <div className={`flex-1 rounded-2xl px-4 py-2.5 flex items-end transition-colors ${
                cmd ? 'bg-blue-50 ring-1 ring-blue-300' : 'bg-gray-100'
              }`}>
                <textarea
                  ref={textareaRef}
                  value={text}
                  onChange={e => {
                    setText(e.target.value)
                    if (showPlusMenu) setShowPlusMenu(false)
                    e.target.style.height = 'auto'
                    e.target.style.height = `${Math.min(e.target.scrollHeight, 96)}px`
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder="พิมพ์ข้อความ, /task ชื่องาน, หรือ /list..."
                  rows={1}
                  className={`flex-1 bg-transparent text-sm placeholder-gray-400 outline-none resize-none max-h-24 ${
                    cmd ? 'text-blue-700 font-mono' : 'text-gray-800'
                  }`}
                />
              </div>

              {/* Send button */}
              <button onClick={handleSend} disabled={!text.trim() || sending}
                className="w-10 h-10 rounded-full bg-blue-600 disabled:bg-gray-200 flex items-center justify-center flex-shrink-0 active:scale-90 transition-all">
                {cmd?.type === 'task' ? (
                  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                ) : cmd?.type === 'list' ? (
                  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2M9 12h6m-6 4h6" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4 text-white rotate-90" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" />
                  </svg>
                )}
              </button>
            </div>
          </div>
        </>
      )}

      {/* ══ TASKS TAB ══ */}
      {tab === 'tasks' && (
        <>
          <div className="flex-1 overflow-y-auto px-4 py-4">
            {tasks.length === 0 ? (
              <div className="text-center text-gray-400 py-12">
                <p className="text-4xl mb-3">📋</p>
                <p>ยังไม่มีงาน</p>
                <p className="text-sm mt-1">พิมพ์ <span className="font-mono bg-gray-100 text-gray-500 px-1.5 rounded">/task ชื่องาน</span> ในแชท</p>
              </div>
            ) : (
              <>
                {pendingTasks.length > 0 && (
                  <div className="mb-4">
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
                      กำลังดำเนินการ ({pendingTasks.length})
                    </p>
                    <div className="space-y-2">
                      {pendingTasks.map(task => (
                        <TaskItem key={task.id} task={task} onToggle={handleToggleTask} onOpen={setSelectedTask} />
                      ))}
                    </div>
                  </div>
                )}
                {doneTasks.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-gray-300 uppercase tracking-wide mb-2">
                      เสร็จแล้ว ({doneTasks.length})
                    </p>
                    <div className="space-y-2 opacity-70">
                      {doneTasks.map(task => (
                        <TaskItem key={task.id} task={task} onToggle={handleToggleTask} onOpen={setSelectedTask} />
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          <button onClick={() => openAddTask()}
            className="fixed bottom-6 right-6 w-14 h-14 bg-blue-600 text-white rounded-full shadow-lg flex items-center justify-center text-2xl active:scale-95 transition-transform">
            +
          </button>
        </>
      )}

      {/* ── Modals ── */}
      {showAddTask && (
        <AddTaskModal
          chat={chat}
          initialTitle={taskPrefill}
          onClose={() => { setShowAddTask(false); setTaskPrefill('') }}
          onSubmit={handleAddTask}
        />
      )}

      {selectedTask && (
        <TaskDetailSheet
          task={selectedTask}
          chat={chat}
          onClose={() => setSelectedTask(null)}
          onUpdated={updated => {
            upsertTask(updated)
            setSelectedTask(updated)
          }}
          onDeleted={handleDeleteTask}
        />
      )}

      {showMembers && (
        <MembersSheet
          chat={chat}
          onClose={() => setShowMembers(false)}
          onMembersChanged={members => setChat(prev => prev ? { ...prev, members } : prev)}
        />
      )}
    </div>
  )
}
