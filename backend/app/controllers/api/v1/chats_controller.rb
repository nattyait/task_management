module Api
  module V1
    class ChatsController < BaseController
      def index
        chats = current_user.chats.includes(:creator, :assigner, :members, :tasks)
        render json: chats.map { |c| chat_json(c) }
      end

      def show
        chat = current_user.chats.find(params[:id])
        render json: chat_json(chat)
      end

      def create
        chat = Chat.new(
          name: params[:name],
          creator: current_user,
          assigner: current_user
        )

        Chat.transaction do
          chat.save!
          chat.chat_members.create!(user: current_user)
          member_ids = Array(params[:member_ids])
          member_ids.each do |uid|
            user = User.find_by(id: uid)
            chat.chat_members.create!(user: user) if user && uid.to_i != current_user.id
          end
        end

        render json: chat_json(chat), status: :created
      rescue ActiveRecord::RecordInvalid => e
        render json: { error: e.message }, status: :unprocessable_entity
      end

      def add_member
        chat = current_user.chats.find(params[:id])
        return render json: { error: "ไม่มีสิทธิ์" }, status: :forbidden unless owner?(chat)

        user = User.find(params[:user_id])
        member = chat.chat_members.find_or_initialize_by(user: user)
        member.update!(left_at: nil)

        msg = chat.messages.create!(
          user: current_user,
          content: "#{current_user.name} เพิ่ม #{user.name} เข้ากลุ่ม",
          message_type: :system
        )

        ActionCable.server.broadcast("chat_#{chat.id}", {
          type: "member_added",
          user: user_brief(user),
          members: chat.reload.members.map { |m| user_brief(m) },
          system_message: message_json(msg)
        })

        render json: { ok: true, members: chat.members.map { |m| user_brief(m) } }
      end

      def remove_member
        chat = current_user.chats.find(params[:id])
        return render json: { error: "ไม่มีสิทธิ์" }, status: :forbidden unless owner?(chat)

        member = chat.chat_members.active.find_by!(user_id: params[:user_id])
        removed_user = member.user
        member.leave!

        msg = chat.messages.create!(
          user: current_user,
          content: "#{current_user.name} นำ #{removed_user.name} ออกจากกลุ่ม",
          message_type: :system
        )

        ActionCable.server.broadcast("chat_#{chat.id}", {
          type: "member_removed",
          user_id: removed_user.id,
          members: chat.reload.members.map { |m| user_brief(m) },
          system_message: message_json(msg)
        })

        render json: { ok: true, members: chat.members.map { |m| user_brief(m) } }
      end

      def change_assigner
        chat = current_user.chats.find(params[:id])
        return render json: { error: "ไม่มีสิทธิ์" }, status: :forbidden unless owner?(chat)

        new_assigner = User.find(params[:assigner_id])
        chat.update!(assigner: new_assigner)
        render json: { ok: true }
      end

      private

      def owner?(chat)
        chat.created_by_id == current_user.id || chat.assigner_id == current_user.id
      end

      def chat_json(chat)
        {
          id: chat.id,
          name: chat.name,
          assigner: user_brief(chat.assigner),
          creator: user_brief(chat.creator),
          members: chat.members.map { |m| user_brief(m) },
          task_count: chat.tasks.count,
          done_count: chat.tasks.done.count,
          updated_at: chat.updated_at
        }
      end

      def user_brief(user)
        { id: user.id, name: user.name, position: user.position, avatar_url: user.avatar_url }
      end

      def message_json(msg)
        {
          id: msg.id,
          content: msg.content,
          message_type: msg.message_type,
          user: { id: msg.user.id, name: msg.user.name, avatar_url: msg.user.avatar_url },
          attachments: [],
          created_at: msg.created_at
        }
      end
    end
  end
end
