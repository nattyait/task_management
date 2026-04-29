export interface User {
  id: number
  name: string
  position: string
  department?: string
  division?: string | null
  avatar_url: string | null
}

export interface ChatMember extends User {}

export interface Chat {
  id: number
  name: string
  assigner: User
  creator: User
  members: ChatMember[]
  task_count: number
  done_count: number
  updated_at: string
}

export interface Attachment {
  id: number
  file_name: string
  file_path: string
  task_id?: number | null
}

export interface ReplyPreview {
  id: number
  content: string
  message_type: 'text' | 'image' | 'file' | 'system'
  user: { id: number; name: string }
}

export interface TaskReplyPreview {
  id: number
  title: string
  status: 'pending' | 'done'
  priority: 'low' | 'medium' | 'high'
}

export interface Message {
  id: number
  user: Pick<User, 'id' | 'name' | 'avatar_url'>
  content: string
  message_type: 'text' | 'image' | 'file' | 'system'
  reply_to?: ReplyPreview | null
  reply_to_task?: TaskReplyPreview | null
  attachments: Attachment[]
  created_at: string
}

export interface Task {
  id: number
  title: string
  description: string | null
  status: 'pending' | 'done'
  priority: 'low' | 'medium' | 'high'
  label: string | null
  due_date: string | null
  creator: Pick<User, 'id' | 'name'>
  assignees: Pick<User, 'id' | 'name' | 'avatar_url'>[]
  attachments: Attachment[]
  created_at: string
  updated_at: string
}

export interface Assignment {
  task_id: number
  title: string
  status: 'pending' | 'done'
  priority: 'low' | 'medium' | 'high'
  due_date: string | null
  chat: { id: number; name: string }
  assigner: { id: number; name: string }
}

export interface TaskSummary {
  chat_id: number
  chat_name: string
  members: Pick<User, 'id' | 'name' | 'avatar_url'>[]
  total: number
  done: number
  pending: number
  tasks: Pick<Task, 'id' | 'title' | 'status' | 'priority' | 'due_date' | 'assignees'>[]
}

// WebSocket event types
export type WsEvent =
  | { type: 'message'; message: Message }
  | { type: 'task_created'; task: Task }
  | { type: 'task_updated'; task: Task; system_message?: Message }
  | { type: 'task_deleted'; task_id: number; system_message: Message }
  | { type: 'member_added'; user: User; members: User[]; system_message: Message }
  | { type: 'member_removed'; user_id: number; members: User[]; system_message: Message }
