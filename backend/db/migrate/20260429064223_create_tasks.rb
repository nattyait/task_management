class CreateTasks < ActiveRecord::Migration[8.1]
  def change
    create_table :tasks do |t|
      t.references :chat, null: false, foreign_key: true
      t.references :created_by, null: false, foreign_key: { to_table: :users }
      t.string :title, null: false
      t.text :description
      t.string :status, null: false, default: "pending"
      t.string :priority, null: false, default: "medium"
      t.string :label
      t.date :due_date

      t.timestamps
    end
  end
end
