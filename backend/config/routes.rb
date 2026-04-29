Rails.application.routes.draw do
  get "up" => "rails/health#show", as: :rails_health_check

  namespace :api do
    namespace :v1 do
      # POC Auth
      resources :users, only: [ :index ]
      post "auth/login", to: "auth#login"

      # Chats
      resources :chats, only: [ :index, :create, :show ] do
        member do
          post :add_member
          delete :remove_member
          patch :change_assigner
        end
        resources :messages, only: [ :index, :create ]
        resources :tasks, only: [ :index, :create, :show, :update, :destroy ] do
          member do
            patch :toggle
            post :assign
            post :attach_image
            post :add_attachment
          end
        end
      end

      # My Assignment view
      resources :assignments, only: [ :index ]

      # Task Summary view (assigner)
      resources :task_summaries, only: [ :index ]

      # File upload
      post "uploads", to: "uploads#create"
    end
  end

  # ActionCable
  mount ActionCable.server => "/cable"
end
