class Attachment < ApplicationRecord
  belongs_to :attachable, polymorphic: true
  belongs_to :task, optional: true  # set when a chat image is linked to a task

  validates :file_path, presence: true
  validates :file_name, presence: true
end
