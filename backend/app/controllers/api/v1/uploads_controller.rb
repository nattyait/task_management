module Api
  module V1
    class UploadsController < BaseController
      def create
        file = params[:file]
        return render json: { error: "No file" }, status: :bad_request unless file

        filename = "#{SecureRandom.hex(8)}_#{file.original_filename}"
        upload_dir = Rails.root.join("public", "uploads")
        FileUtils.mkdir_p(upload_dir)
        file_path = upload_dir.join(filename)
        File.open(file_path, "wb") { |f| f.write(file.read) }

        render json: { file_path: "/uploads/#{filename}", file_name: file.original_filename }, status: :created
      end
    end
  end
end
