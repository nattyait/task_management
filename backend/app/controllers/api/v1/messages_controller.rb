module Api
  module V1
    class MessagesController < BaseController
      before_action :set_chat

      def index
        messages = @chat.messages.chronological.includes(:user, :attachments, :reply_to_task, reply_to: :user)
        render json: messages.map { |m| message_json(m) }
      end

      def create
        msg_type = params[:message_type] || "text"
        message = @chat.messages.build(
          user: current_user,
          content: params[:content],
          message_type: msg_type,
          reply_to_id:      params[:reply_to_id].presence,
          reply_to_task_id: params[:reply_to_task_id].presence
        )

        Message.transaction do
          message.save!
          # Create attachment for image or file messages
          if %w[image file].include?(msg_type) && params[:file_path].present?
            message.attachments.create!(
              file_path: params[:file_path],
              file_name: params[:file_name] || params[:content]
            )
          end
        end

        ActionCable.server.broadcast("chat_#{@chat.id}", {
          type: "message",
          message: message_json(message.reload)
        })
        render json: message_json(message.reload), status: :created
      rescue ActiveRecord::RecordInvalid => e
        render json: { error: e.message }, status: :unprocessable_entity
      end

      private

      def set_chat
        @chat = current_user.chats.find(params[:chat_id])
      end

      def message_json(msg)
        {
          id: msg.id,
          user: { id: msg.user.id, name: msg.user.name, avatar_url: msg.user.avatar_url },
          content: msg.content,
          message_type: msg.message_type,
          reply_to: msg.reply_to ? {
            id: msg.reply_to.id,
            content: msg.reply_to.content,
            message_type: msg.reply_to.message_type,
            user: { id: msg.reply_to.user.id, name: msg.reply_to.user.name }
          } : nil,
          reply_to_task: msg.reply_to_task ? {
            id: msg.reply_to_task.id,
            title: msg.reply_to_task.title,
            status: msg.reply_to_task.status,
            priority: msg.reply_to_task.priority
          } : nil,
          attachments: msg.attachments.map { |a| { id: a.id, file_name: a.file_name, file_path: a.file_path, task_id: a.task_id } },
          created_at: msg.created_at
        }
      end
    end
  end
end
