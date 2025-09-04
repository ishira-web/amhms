import { v2 as cloudinary } from "cloudinary";
import "dotenv/config";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME, // e.g. "dxxx"
  api_key: process.env.CLOUDINARY_API_KEY,       // e.g. "123456"
  api_secret: process.env.CLOUDINARY_API_SECRET, // e.g. "xxxxxxxx"
});

export default cloudinary;
