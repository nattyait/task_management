class ChatChannel < ApplicationCable::Channel
  def subscribed
    chat = Chat.find_by(id: params[:chat_id])
    if chat && chat.members.include?(current_user)
      stream_from "chat_#{params[:chat_id]}"
    else
      reject
    end
  end

  def unsubscribed
    stop_all_streams
  end
end
