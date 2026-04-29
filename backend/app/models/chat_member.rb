class ChatMember < ApplicationRecord
  belongs_to :chat
  belongs_to :user

  scope :active, -> { where(left_at: nil) }

  def leave!
    update!(left_at: Time.current)
  end
end
