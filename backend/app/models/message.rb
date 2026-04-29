class Message < ApplicationRecord
  belongs_to :chat
  belongs_to :user
  has_many :attachments, as: :attachable, dependent: :destroy

  enum :message_type, { text: "text", image: "image", file: "file", system: "system" }

  belongs_to :reply_to,      class_name: "Message", optional: true
  belongs_to :reply_to_task, class_name: "Task",    optional: true

  validates :content, presence: true, unless: :image?
  validates :message_type, presence: true

  scope :chronological, -> { order(:created_at) }
end
