import client from './client'
import type { Chat, Message, Task, Assignment, TaskSummary, User } from '../types'

export const api = {
  // Auth / Users
  getUsers: () => client.get<User[]>('/users').then(r => r.data),
  login: (userId: number) => client.post<{ user: User }>('/auth/login', { user_id: userId }).then(r => r.data.user),

  // Chats
  getChats: () => client.get<Chat[]>('/chats').then(r => r.data),
  getChat: (id: number) => client.get<Chat>(`/chats/${id}`).then(r => r.data),
  createChat: (data: { name: string; member_ids: number[] }) =>
    client.post<Chat>('/chats', data).then(r => r.data),
  addMember: (chatId: number, userId: number) =>
    client.post(`/chats/${chatId}/add_member`, { user_id: userId }),
  removeMember: (chatId: number, userId: number) =>
    client.delete(`/chats/${chatId}/remove_member`, { data: { user_id: userId } }),
  changeAssigner: (chatId: number, assignerId: number) =>
    client.patch(`/chats/${chatId}/change_assigner`, { assigner_id: assignerId }),

  // Messages
  getMessages: (chatId: number) =>
    client.get<Message[]>(`/chats/${chatId}/messages`).then(r => r.data),
  sendMessage: (chatId: number, data: { content: string; message_type?: string; file_path?: string; file_name?: string; reply_to_id?: number; reply_to_task_id?: number }) =>
    client.post<Message>(`/chats/${chatId}/messages`, data).then(r => r.data),

  // Tasks
  getTasks: (chatId: number) =>
    client.get<Task[]>(`/chats/${chatId}/tasks`).then(r => r.data),
  getTask: (chatId: number, taskId: number) =>
    client.get<Task>(`/chats/${chatId}/tasks/${taskId}`).then(r => r.data),
  createTask: (chatId: number, data: Partial<Task> & { assignee_ids?: number[] }) =>
    client.post<Task>(`/chats/${chatId}/tasks`, data).then(r => r.data),
  updateTask: (chatId: number, taskId: number, data: Partial<Task>) =>
    client.patch<Task>(`/chats/${chatId}/tasks/${taskId}`, data).then(r => r.data),
  toggleTask: (chatId: number, taskId: number) =>
    client.patch<Task>(`/chats/${chatId}/tasks/${taskId}/toggle`).then(r => r.data),
  assignTask: (chatId: number, taskId: number, assigneeIds: number[]) =>
    client.post<Task>(`/chats/${chatId}/tasks/${taskId}/assign`, { assignee_ids: assigneeIds }).then(r => r.data),
  attachImageToTask: (chatId: number, taskId: number, attachmentId: number) =>
    client.post(`/chats/${chatId}/tasks/${taskId}/attach_image`, { attachment_id: attachmentId }),
  addAttachmentToTask: (chatId: number, taskId: number, data: { file_path: string; file_name: string }) =>
    client.post<{ id: number; file_path: string; file_name: string }>(`/chats/${chatId}/tasks/${taskId}/add_attachment`, data).then(r => r.data),
  deleteTask: (chatId: number, taskId: number) =>
    client.delete(`/chats/${chatId}/tasks/${taskId}`),

  // My Assignment
  getAssignments: () => client.get<Assignment[]>('/assignments').then(r => r.data),

  // Task Summary
  getTaskSummaries: () => client.get<TaskSummary[]>('/task_summaries').then(r => r.data),

  // Upload
  uploadFile: (file: File) => {
    const form = new FormData()
    form.append('file', file)
    return client.post<{ file_path: string; file_name: string }>('/uploads', form).then(r => r.data)
  },
}
