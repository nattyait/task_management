module Api
  module V1
    class TasksController < BaseController
      before_action :set_chat
      before_action :set_task, only: [ :show, :update, :destroy, :toggle, :assign, :attach_image, :add_attachment ]

      def index
        tasks = @chat.tasks.includes(:creator, :assignees, :attachments)
        render json: tasks.map { |t| task_json(t) }
      end

      def show
        render json: task_json(@task, detailed: true)
      end

      def create
        task = @chat.tasks.build(
          creator: current_user,
          title: params[:title],
          description: params[:description],
          priority: params[:priority] || :medium,
          label: params[:label],
          due_date: params[:due_date]
        )

        Task.transaction do
          task.save!
          assignee_ids = Array(params[:assignee_ids])
          assignee_ids.each do |uid|
            user = @chat.members.find_by(id: uid)
            task.task_assignments.create!(user: user) if user
          end
        end

        ActionCable.server.broadcast("chat_#{@chat.id}", {
          type: "task_created",
          task: task_json(task)
        })

        render json: task_json(task), status: :created
      rescue ActiveRecord::RecordInvalid => e
        render json: { error: e.message }, status: :unprocessable_entity
      end

      def update
        old_title = @task.title
        changes = build_change_summary(@task, task_params)
        @task.update!(task_params)

        msg = @chat.messages.create!(
          user: current_user,
          content: "#{current_user.name} แก้ไขงาน \"#{old_title}\"#{changes.present? ? " — #{changes}" : ""}",
          message_type: :system
        )

        ActionCable.server.broadcast("chat_#{@chat.id}", {
          type: "task_updated",
          task: task_json(@task),
          system_message: message_json(msg)
        })

        render json: task_json(@task)
      end

      def destroy
        title = @task.title
        @task.destroy!

        msg = @chat.messages.create!(
          user: current_user,
          content: "#{current_user.name} ลบงาน \"#{title}\" ออกแล้ว",
          message_type: :system
        )

        ActionCable.server.broadcast("chat_#{@chat.id}", {
          type: "task_deleted",
          task_id: @task.id,
          system_message: message_json(msg)
        })

        head :no_content
      end

      def toggle
        new_status = @task.pending? ? :done : :pending
        @task.update!(status: new_status)

        # System message in chat
        action_text = new_status == :done ? "ทำเสร็จแล้ว" : "ยังไม่เสร็จ"
        msg = @chat.messages.create!(
          user: current_user,
          content: "#{current_user.name} อัปเดตงาน \"#{@task.title}\" → #{action_text}",
          message_type: :system
        )

        ActionCable.server.broadcast("chat_#{@chat.id}", {
          type: "task_updated",
          task: task_json(@task),
          system_message: message_json(msg)
        })

        render json: task_json(@task)
      end

      def assign
        assignee_ids = Array(params[:assignee_ids])
        @task.task_assignments.destroy_all
        assignee_ids.each do |uid|
          user = @chat.members.find_by(id: uid)
          @task.task_assignments.create!(user: user) if user
        end
        ActionCable.server.broadcast("chat_#{@chat.id}", { type: "task_updated", task: task_json(@task) })
        render json: task_json(@task)
      end

      def attach_image
        attachment = Attachment.find(params[:attachment_id])
        attachment.update!(task: @task)
        render json: { ok: true }
      end

      def add_attachment
        att = @task.attachments.create!(
          file_path: params[:file_path],
          file_name: params[:file_name]
        )
        ActionCable.server.broadcast("chat_#{@chat.id}", {
          type: "task_updated",
          task: task_json(@task.reload)
        })
        render json: { id: att.id, file_path: att.file_path, file_name: att.file_name }, status: :created
      rescue ActiveRecord::RecordInvalid => e
        render json: { error: e.message }, status: :unprocessable_entity
      end

      private

      def set_chat
        @chat = current_user.chats.find(params[:chat_id])
      end

      def set_task
        @task = @chat.tasks.find(params[:id])
      end

      def task_params
        params.permit(:title, :description, :priority, :label, :due_date)
      end

      PRIORITY_TH = { "low" => "ต่ำ", "medium" => "ปานกลาง", "high" => "ด่วนมาก" }.freeze

      def build_change_summary(task, new_params)
        parts = []
        parts << "ชื่อ → \"#{new_params[:title]}\"" if new_params[:title].present? && new_params[:title] != task.title
        parts << "ความสำคัญ → #{PRIORITY_TH[new_params[:priority]]}" if new_params[:priority].present? && new_params[:priority] != task.priority
        parts << "กำหนดส่ง → #{new_params[:due_date]}" if new_params[:due_date].present? && new_params[:due_date] != task.due_date&.to_s
        parts.join(", ")
      end

      def task_json(task, detailed: false)
        {
          id: task.id,
          title: task.title,
          description: task.description,
          status: task.status,
          priority: task.priority,
          label: task.label,
          due_date: task.due_date,
          creator: { id: task.creator.id, name: task.creator.name },
          assignees: task.assignees.map { |u| { id: u.id, name: u.name, avatar_url: u.avatar_url } },
          attachments: task.attachments.map { |a| { id: a.id, file_name: a.file_name, file_path: a.file_path } },
          created_at: task.created_at,
          updated_at: task.updated_at
        }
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
