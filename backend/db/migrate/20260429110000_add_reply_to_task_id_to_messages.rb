class AddReplyToTaskIdToMessages < ActiveRecord::Migration[8.1]
  def change
    add_reference :messages, :reply_to_task, null: true, foreign_key: { to_table: :tasks }
  end
end
