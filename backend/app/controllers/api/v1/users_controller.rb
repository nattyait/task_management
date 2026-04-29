module Api
  module V1
    class UsersController < ApplicationController
      def index
        render json: User.all.map { |u|
          {
            id: u.id,
            name: u.name,
            position: u.position,
            department: u.department,
            division: u.division,
            avatar_url: u.avatar_url
          }
        }
      end
    end
  end
end
