module Api
  module V1
    class TaskSummariesController < BaseController
      # Task Summary: chats where current_user is assigner, with task progress
      def index
        chats = Chat.where(assigner_id: current_user.id).includes(:tasks, :members)

        render json: chats.map { |chat|
          tasks = chat.tasks.includes(:assignees)
          {
            chat_id: chat.id,
            chat_name: chat.name,
            members: chat.members.map { |m| { id: m.id, name: m.name, avatar_url: m.avatar_url } },
            total: tasks.count,
            done: tasks.done.count,
            pending: tasks.pending.count,
            tasks: tasks.map { |t|
              {
                id: t.id,
                title: t.title,
                status: t.status,
                priority: t.priority,
                due_date: t.due_date,
                assignees: t.assignees.map { |u| { id: u.id, name: u.name } }
              }
            }
          }
        }
      end
    end
  end
end
