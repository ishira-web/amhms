// models/songs.js (only the relevant bits shown)
import mongoose from "mongoose";

const SongSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    artist: { type: String, default: "" },

    // audio (Cloudinary)
    url: { type: String, required: true },          // secure_url for the MP3
    audioPublicId: { type: String },                // for cleanup

    // cover (Cloudinary)
    coverphoto: { type: String, required: true },
    coverPublicId: { type: String },

    // relation
    mood: { type: mongoose.Schema.Types.ObjectId, ref: "Mood", required: true },
  },
  { timestamps: true }
);

export default mongoose.model("Song", SongSchema);
