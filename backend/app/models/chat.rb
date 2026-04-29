class Chat < ApplicationRecord
  belongs_to :creator, class_name: "User", foreign_key: :created_by_id
  belongs_to :assigner, class_name: "User", foreign_key: :assigner_id

  has_many :chat_members, dependent: :destroy
  has_many :active_members, -> { where(left_at: nil) }, class_name: "ChatMember"
  has_many :members, through: :active_members, source: :user
  has_many :messages, dependent: :destroy
  has_many :tasks, dependent: :destroy

  validates :name, presence: true
end
