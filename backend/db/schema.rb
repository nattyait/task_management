# This file is auto-generated from the current state of the database. Instead
# of editing this file, please use the migrations feature of Active Record to
# incrementally modify your database, and then regenerate this schema definition.
#
# This file is the source Rails uses to define your schema when running `bin/rails
# db:schema:load`. When creating a new database, `bin/rails db:schema:load` tends to
# be faster and is potentially less error prone than running all of your
# migrations from scratch. Old migrations may fail to apply correctly if those
# migrations use external dependencies or application code.
#
# It's strongly recommended that you check this file into your version control system.

ActiveRecord::Schema[8.1].define(version: 2026_04_29_110000) do
  create_table "attachments", force: :cascade do |t|
    t.integer "attachable_id", null: false
    t.string "attachable_type", null: false
    t.datetime "created_at", null: false
    t.string "file_name", null: false
    t.string "file_path", null: false
    t.integer "task_id"
    t.datetime "updated_at", null: false
    t.index ["attachable_type", "attachable_id"], name: "index_attachments_on_attachable"
    t.index ["task_id"], name: "index_attachments_on_task_id"
  end

  create_table "chat_members", force: :cascade do |t|
    t.integer "chat_id", null: false
    t.datetime "created_at", null: false
    t.datetime "left_at"
    t.datetime "updated_at", null: false
    t.integer "user_id", null: false
    t.index ["chat_id"], name: "index_chat_members_on_chat_id"
    t.index ["user_id"], name: "index_chat_members_on_user_id"
  end

  create_table "chats", force: :cascade do |t|
    t.integer "assigner_id", null: false
    t.datetime "created_at", null: false
    t.integer "created_by_id", null: false
    t.string "name"
    t.datetime "updated_at", null: false
    t.index ["assigner_id"], name: "index_chats_on_assigner_id"
    t.index ["created_by_id"], name: "index_chats_on_created_by_id"
  end

  create_table "messages", force: :cascade do |t|
    t.integer "chat_id", null: false
    t.text "content"
    t.datetime "created_at", null: false
    t.string "message_type"
    t.integer "reply_to_id"
    t.integer "reply_to_task_id"
    t.datetime "updated_at", null: false
    t.integer "user_id", null: false
    t.index ["chat_id"], name: "index_messages_on_chat_id"
    t.index ["reply_to_id"], name: "index_messages_on_reply_to_id"
    t.index ["reply_to_task_id"], name: "index_messages_on_reply_to_task_id"
    t.index ["user_id"], name: "index_messages_on_user_id"
  end

  create_table "task_assignments", force: :cascade do |t|
    t.datetime "created_at", null: false
    t.integer "task_id", null: false
    t.datetime "updated_at", null: false
    t.integer "user_id", null: false
    t.index ["task_id"], name: "index_task_assignments_on_task_id"
    t.index ["user_id"], name: "index_task_assignments_on_user_id"
  end

  create_table "tasks", force: :cascade do |t|
    t.integer "chat_id", null: false
    t.datetime "created_at", null: false
    t.integer "created_by_id", null: false
    t.text "description"
    t.date "due_date"
    t.string "label"
    t.string "priority", default: "medium", null: false
    t.string "status", default: "pending", null: false
    t.string "title", null: false
    t.datetime "updated_at", null: false
    t.index ["chat_id"], name: "index_tasks_on_chat_id"
    t.index ["created_by_id"], name: "index_tasks_on_created_by_id"
  end

  create_table "users", force: :cascade do |t|
    t.string "avatar_url"
    t.datetime "created_at", null: false
    t.string "department"
    t.string "division"
    t.string "name"
    t.string "position"
    t.datetime "updated_at", null: false
  end

  add_foreign_key "attachments", "tasks"
  add_foreign_key "chat_members", "chats"
  add_foreign_key "chat_members", "users"
  add_foreign_key "chats", "users", column: "assigner_id"
  add_foreign_key "chats", "users", column: "created_by_id"
  add_foreign_key "messages", "chats"
  add_foreign_key "messages", "messages", column: "reply_to_id"
  add_foreign_key "messages", "tasks", column: "reply_to_task_id"
  add_foreign_key "messages", "users"
  add_foreign_key "task_assignments", "tasks"
  add_foreign_key "task_assignments", "users"
  add_foreign_key "tasks", "chats"
  add_foreign_key "tasks", "users", column: "created_by_id"
end
