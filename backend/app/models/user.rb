class User < ApplicationRecord
  has_many :created_chats, class_name: "Chat", foreign_key: :created_by_id
  has_many :assigned_chats, class_name: "Chat", foreign_key: :assigner_id
  has_many :chat_members
  has_many :active_chat_members, -> { where(left_at: nil) }, class_name: "ChatMember"
  has_many :chats, through: :active_chat_members
  has_many :messages
  has_many :created_tasks, class_name: "Task", foreign_key: :created_by_id
  has_many :task_assignments
  has_many :assigned_tasks, through: :task_assignments, source: :task
end
