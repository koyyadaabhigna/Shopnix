const cloudinary = require("cloudinary").v2;
const multer = require("multer");

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

class CloudinaryStorage {
  constructor(opts) {
    this.cloudinary = opts.cloudinary;
    this.folder = opts.params?.folder || "uploads";
    this.allowed_formats = opts.params?.allowed_formats || ["jpg", "png", "jpeg"];
  }

  _handleFile(req, file, cb) {
    const uploadStream = this.cloudinary.uploader.upload_stream(
      {
        folder: this.folder,
        allowed_formats: this.allowed_formats,
        resource_type: "auto",
      },
      (error, result) => {
        if (error) {
          return cb(error);
        }
        cb(null, {
          path: result.secure_url,
          filename: result.public_id,
        });
      }
    );

    file.stream.pipe(uploadStream);
  }

  _removeFile(req, file, cb) {
    this.cloudinary.uploader.destroy(file.filename, cb);
  }
}

const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: "uploads",
    allowed_formats: ["jpg", "png", "jpeg"],
  },
});

const upload = multer({ storage });

module.exports = { cloudinary, upload };