class Task < ApplicationRecord
  belongs_to :chat
  belongs_to :creator, class_name: "User", foreign_key: :created_by_id
  has_many :task_assignments, dependent: :destroy
  has_many :assignees, through: :task_assignments, source: :user
  has_many :attachments, as: :attachable, dependent: :destroy

  enum :status, { pending: "pending", done: "done" }
  enum :priority, { low: "low", medium: "medium", high: "high" }

  validates :title, presence: true
  validates :status, presence: true
  validates :priority, presence: true

  def done!
    update!(status: :done)
  end
end
