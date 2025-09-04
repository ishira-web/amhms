import mongoose from "mongoose";

const MoodSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true,   // e.g., "Happy", "Sad", "Relaxed"
    trim: true
  },
  description: {
    type: String,
    default: ""
  }
}, { timestamps: true });

const Mood = mongoose.model("Mood", MoodSchema);
export default Mood;
