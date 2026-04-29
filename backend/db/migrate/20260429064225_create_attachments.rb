class CreateAttachments < ActiveRecord::Migration[8.1]
  def change
    create_table :attachments do |t|
      t.references :attachable, polymorphic: true, null: false
      t.string :file_path, null: false
      t.string :file_name, null: false
      # nullable: image sent in chat can be later linked to a task
      t.references :task, null: true, foreign_key: true

      t.timestamps
    end
  end
end
