module Api
  module V1
    class AuthController < ApplicationController
      # POC: no real auth — just return user by id
      def login
        user = User.find_by(id: params[:user_id])
        if user
          render json: { user: user_json(user) }
        else
          render json: { error: "User not found" }, status: :not_found
        end
      end

      private

      def user_json(user)
        {
          id: user.id,
          name: user.name,
          position: user.position,
          department: user.department,
          avatar_url: user.avatar_url
        }
      end
    end
  end
end
