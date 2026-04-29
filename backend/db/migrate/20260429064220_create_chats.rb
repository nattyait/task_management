class CreateChats < ActiveRecord::Migration[8.1]
  def change
    create_table :chats do |t|
      t.string :name
      t.references :created_by, null: false, foreign_key: { to_table: :users }
      t.references :assigner, null: false, foreign_key: { to_table: :users }

      t.timestamps
    end
  end
end
