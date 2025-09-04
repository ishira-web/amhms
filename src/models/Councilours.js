import mongoose from "mongoose";

const CounselorSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  photo: {
    type: String,          // store Cloudinary/Dropbox URL
    default: "",           // can leave empty initially
  },
  phone: {
    type: String,
    required: true,
    trim: true,
  },
  email: {
    type: String,
    trim: true,
    lowercase: true,
  },
  place: {
    type: String,          // e.g., city or hospital/clinic
    required: true,
    trim: true,
  },
  specialization: {
    type: String,          // e.g., “Psychologist”, “Therapist”
    default: "",
  },
  bio: {
    type: String,          // optional description/about
    default: "",
  },
  available: {
    type: Boolean,
    default: true,         // availability flag
  },
}, { timestamps: true });

const Counselor = mongoose.model("Counselor", CounselorSchema);
export default Counselor;
