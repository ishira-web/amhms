// controllers/songController.js
import fs from "fs";
import cloudinary from "../configs/cloudinary.js";
import Song from "../models/songs.js";
import Mood from "../models/mood.js";
import mongoose from "mongoose";

/* ------------------------ helpers ------------------------ */
const safeUnlink = (p) => { try { if (p && fs.existsSync(p)) fs.unlinkSync(p); } catch {} };

const isMp3File = (file) =>
  /audio\/(mpeg|mp3)/.test(file?.mimetype || "") || /\.mp3$/i.test(file?.originalname || "");

const destroyCloudinary = async (publicId, resourceType = "image") => {
  if (!publicId) return;
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
  } catch {}
};


const uploadCover = async (localPath) => {
  return cloudinary.uploader.upload(localPath, {
    folder: "mind-relaxing/covers",
    resource_type: "image",
  });
};

const uploadAudio = async (localPath, originalName = "") => {
  // Audio files go through Cloudinary's "video" pipeline
  const stat = fs.statSync(localPath);
  const common = {
    folder: "mind-relaxing/audio",
    resource_type: "video",
    filename_override: originalName?.replace(/\.[^.]+$/, "") || undefined,
    use_filename: !!originalName,
    unique_filename: true,
    format: "mp3", // keep mp3 delivery
  };
  if (stat.size > 80 * 1024 * 1024) {
    return cloudinary.uploader.upload_large(localPath, common);
  }
  return cloudinary.uploader.upload(localPath, common);
};

/* ------------------------ queries ------------------------ */
export const getSongs = async (req, res) => {
  try {
    const filter = req.query.mood ? { mood: req.query.mood } : {};
    const songs = await Song.find(filter).populate("mood");
    res.json(songs);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

export const getSongById = async (req, res) => {
  try {
    const song = await Song.findById(req.params.id).populate("mood");
    if (!song) return res.status(404).json({ message: "Song not found" });
    res.json(song);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

/* ------------------------ create ------------------------ */
export const createSong = async (req, res) => {
  let audioTemp, coverTemp;
  try {
    const { title, artist = "", mood } = req.body;
    const audioFile = req.files?.audio?.[0] || req.files?.file?.[0];
    const coverFile =
      req.files?.cover?.[0] || req.files?.image?.[0] || req.files?.coverphoto?.[0];

    if (!title || !mood) return res.status(400).json({ message: "title and mood are required" });
    if (!audioFile) return res.status(400).json({ message: "audio (mp3) is required" });
    if (!coverFile) return res.status(400).json({ message: "cover image is required" });

    const moodDoc = await Mood.findById(mood);
    if (!moodDoc) return res.status(400).json({ message: "Invalid mood id" });

    if (!isMp3File(audioFile)) {
      return res.status(400).json({ message: "Only .mp3 audio is allowed" });
    }

    // 1) Upload audio (Cloudinary - video pipeline)
    audioTemp = audioFile.path;
    const audioUp = await uploadAudio(audioTemp, audioFile.originalname);

    // 2) Upload cover (Cloudinary - image)
    coverTemp = coverFile.path;
    const coverUp = await uploadCover(coverTemp);

    // 3) Save
    const song = await Song.create({
      title,
      artist,
      url: audioUp.secure_url,          // Cloudinary delivery URL for MP3
      audioPublicId: audioUp.public_id, // for cleanup
      coverphoto: coverUp.secure_url,
      coverPublicId: coverUp.public_id,
      mood: moodDoc._id,
    });

    res.status(201).json(song);
  } catch (e) {
    res.status(500).json({ message: e.message });
  } finally {
    safeUnlink(audioTemp);
    safeUnlink(coverTemp);
  }
};

/* ------------------------ update ------------------------ */
export const updateSong = async (req, res) => {
  let audioTemp, coverTemp;
  try {
    const song = await Song.findById(req.params.id);
    if (!song) return res.status(404).json({ message: "Song not found" });

    const { title, artist, mood } = req.body;
    if (title !== undefined) song.title = title;
    if (artist !== undefined) song.artist = artist;

    if (mood !== undefined) {
      const moodDoc = await Mood.findById(mood);
      if (!moodDoc) return res.status(400).json({ message: "Invalid mood id" });
      song.mood = moodDoc._id;
    }

    const audioFile = req.files?.audio?.[0] || req.files?.file?.[0];
    const coverFile =
      req.files?.cover?.[0] || req.files?.image?.[0] || req.files?.coverphoto?.[0];

    if (audioFile) {
      if (!isMp3File(audioFile)) {
        return res.status(400).json({ message: "Only .mp3 audio is allowed" });
      }
      audioTemp = audioFile.path;
      const audioUp = await uploadAudio(audioTemp, audioFile.originalname);

      // remove old audio
      await destroyCloudinary(song.audioPublicId, "video");

      song.url = audioUp.secure_url;
      song.audioPublicId = audioUp.public_id;
    }

    if (coverFile) {
      coverTemp = coverFile.path;
      const up = await uploadCover(coverTemp);

      // remove old cover
      await destroyCloudinary(song.coverPublicId, "image");

      song.coverphoto = up.secure_url;
      song.coverPublicId = up.public_id;
    }

    await song.save();
    res.json(song);
  } catch (e) {
    res.status(500).json({ message: e.message });
  } finally {
    safeUnlink(audioTemp);
    safeUnlink(coverTemp);
  }
};

/* ------------------------ delete ------------------------ */
export const deleteSong = async (req, res) => {
  try {
    const song = await Song.findByIdAndDelete(req.params.id);
    if (!song) return res.status(404).json({ message: "Song not found" });

    await destroyCloudinary(song.audioPublicId, "video");
    await destroyCloudinary(song.coverPublicId, "image");

    res.json({ message: "Song deleted" });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};


export const getSongsByMood = async (req, res) => {
  try {
    const { moodId: paramMoodId } = req.params;
    const {
      mood: queryMoodId,
      moodName,
      page = 1,
      limit = 20,
      sort = "-createdAt",
      random = "false",
    } = req.query;

    let moodIdToUse = paramMoodId || queryMoodId;
    let moodDoc = null;

    // Resolve by moodName if no id supplied
    if (!moodIdToUse && moodName) {
      moodDoc = await Mood.findOne({ name: moodName.trim() }).lean();
      if (!moodDoc) return res.status(404).json({ message: "Mood not found" });
      moodIdToUse = moodDoc._id.toString();
    }

    if (!moodIdToUse) {
      return res
        .status(400)
        .json({ message: "Provide moodId (param or ?mood=) or ?moodName=" });
    }

    if (!mongoose.Types.ObjectId.isValid(moodIdToUse)) {
      return res.status(400).json({ message: "Invalid mood id" });
    }

    // Fetch mood doc if we haven't yet
    if (!moodDoc) {
      moodDoc = await Mood.findById(moodIdToUse).lean();
      if (!moodDoc) return res.status(404).json({ message: "Mood not found" });
    }

    const numericLimit = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);
    const numericPage = Math.max(parseInt(page, 10) || 1, 1);
    const skip = (numericPage - 1) * numericLimit;

    // Random sample path (aggregation)
    if (String(random).toLowerCase() === "true") {
      const pipeline = [
        { $match: { mood: new mongoose.Types.ObjectId(moodIdToUse) } },
        { $sample: { size: numericLimit } },
        // lightweight lookup of mood to mimic populate
        {
          $lookup: {
            from: "moods",
            localField: "mood",
            foreignField: "_id",
            as: "mood",
          },
        },
        { $unwind: "$mood" },
      ];

      const items = await Song.aggregate(pipeline);
      const total = await Song.countDocuments({ mood: moodIdToUse });

      return res.json({
        mood: { _id: moodDoc._id, name: moodDoc.name },
        page: numericPage,
        limit: numericLimit,
        total,
        items,
      });
    }

    // Normal path (find + populate + sort + paginate)
    const [items, total] = await Promise.all([
      Song.find({ mood: moodIdToUse })
        .populate("mood")
        .sort(sort)
        .skip(skip)
        .limit(numericLimit),
      Song.countDocuments({ mood: moodIdToUse }),
    ]);

    return res.json({
      mood: { _id: moodDoc._id, name: moodDoc.name },
      page: numericPage,
      limit: numericLimit,
      total,
      items,
    });
  } catch (e) {
    return res.status(500).json({ message: e.message });
  }
};