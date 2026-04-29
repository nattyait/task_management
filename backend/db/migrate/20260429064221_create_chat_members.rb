class CreateChatMembers < ActiveRecord::Migration[8.1]
  def change
    create_table :chat_members do |t|
      t.references :chat, null: false, foreign_key: true
      t.references :user, null: false, foreign_key: true
      t.datetime :left_at

      t.timestamps
    end
  end
end
