module Api
  module V1
    class AssignmentsController < BaseController
      # My Assignment: all tasks assigned to current_user across all chats
      def index
        assignments = current_user.task_assignments
          .includes(task: [ :chat, :creator, :assignees ])
          .order(Arel.sql("tasks.due_date ASC NULLS LAST"))

        render json: assignments.map { |a|
          task = a.task
          {
            task_id: task.id,
            title: task.title,
            status: task.status,
            priority: task.priority,
            due_date: task.due_date,
            chat: { id: task.chat.id, name: task.chat.name },
            assigner: { id: task.chat.assigner.id, name: task.chat.assigner.name }
          }
        }
      end
    end
  end
end
