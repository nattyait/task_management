class AddReplyToIdToMessages < ActiveRecord::Migration[8.1]
  def change
    add_reference :messages, :reply_to, null: true, foreign_key: { to_table: :messages }
  end
end
