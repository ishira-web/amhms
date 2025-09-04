// configs/upload.js
import multer from "multer";
import path from "path";
import fs from "fs";

const UPLOAD_DIR = path.join(process.cwd(), "uploads", "tmp"); // absolute + tmp subdir
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    const base = path.basename(file.originalname, ext).replace(/\s+/g, "_");
    cb(null, `${Date.now()}_${base}${ext}`);
  },
});

const fileFilter = (_req, file, cb) => {
  const isAudio =
    /audio\/(mpeg|mp3)/.test(file.mimetype) || /\.mp3$/i.test(file.originalname);
  const isImage = /^image\//.test(file.mimetype);

  if (isAudio || isImage) return cb(null, true);
  cb(new Error("Only MP3 audio or image files are allowed"));
};

const limits = {
  fileSize: 200 * 1024 * 1024, // 200MB
  files: 3,                     // optional: at most 3 files per request
};

const upload = multer({ storage, fileFilter, limits });

// Canonical + aliases for your song route
export const uploadSongFields = upload.fields([
  { name: "audio", maxCount: 1 },      // mp3
  { name: "file", maxCount: 1 },       // alias for audio
  { name: "cover", maxCount: 1 },      // image
  { name: "image", maxCount: 1 },      // alias for cover
  { name: "coverphoto", maxCount: 1 }, // alias for cover
]);

// Handy for counselor route (accept any file field, e.g., "photo" or "image")
export const uploadAny = upload.any();

// Tiny error handler that shows which field broke it
export const multerErrorHandler = (err, _req, res, next) => {
  if (!err) return next();

  if (err instanceof multer.MulterError) {
    // e.g. LIMIT_UNEXPECTED_FILE
    return res.status(400).json({
      message: err.message,
      code: err.code,
      field: err.field || null,
    });
  }

  // Non-multer errors from fileFilter, etc.
  return res.status(400).json({
    message: err.message || "Upload error",
  });
};
