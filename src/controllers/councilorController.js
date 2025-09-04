import fs from "fs";
import cloudinary from "../configs/cloudinary.js";
import Counselor from "../models/Councilours.js"; // <-- fix the filename/spelling

// tiny helper
const safeUnlinkTmp = (file) => {
  try {
    if (file?.path && fs.existsSync(file.path)) fs.unlinkSync(file.path);
  } catch {}
};

// GET /api/counselors?place=&specialization=&available=true
export const getCounselors = async (req, res) => {
  try {
    const { place, specialization, available } = req.query;
    const filter = {};
    if (place) filter.place = new RegExp(`^${place}$`, "i");
    if (specialization) filter.specialization = new RegExp(specialization, "i");
    if (available !== undefined) filter.available = available === "true";
    const list = await Counselor.find(filter).sort({ createdAt: -1 });
    res.json(list);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

// GET /api/counselors/:id
export const getCounselorById = async (req, res) => {
  try {
    const item = await Counselor.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "Counselor not found" });
    res.json(item);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

// POST /api/counselors
// form-data: name, phone, place, email?, specialization?, bio?, available?, photo(File|image)
export const createCounselor = async (req, res) => {
  let photoFile;
  try {
    const { name, phone, place, email = "", specialization = "", bio = "", available } = req.body;
    if (!name || !phone || !place) {
      return res.status(400).json({ message: "name, phone, place are required" });
    }

    // support both .fields and .any shapes
    const keyed = req.files?.photo?.[0] || req.files?.image?.[0];
    const arr = Array.isArray(req.files) ? req.files : [];
    photoFile = keyed || arr.find(f => ["photo", "image"].includes(f.fieldname));

    let photoUrl = "";
    if (photoFile?.path) {
      const up = await cloudinary.uploader.upload(photoFile.path, {
        folder: "mind-relaxing/counselors",
        resource_type: "image",
      });
      photoUrl = up.secure_url;
    }

    const doc = await Counselor.create({
      name,
      phone,
      place,
      email,
      specialization,
      bio,
      available: available !== undefined ? available === "true" : true,
      photo: photoUrl,
    });

    res.status(201).json(doc);
  } catch (e) {
    res.status(500).json({ message: e.message });
  } finally {
    safeUnlinkTmp(photoFile);
  }
};

// PUT /api/counselors/:id
export const updateCounselor = async (req, res) => {
  let photoFile;
  try {
    const item = await Counselor.findById(req.params.id);
    if (!item) return res.status(404).json({ message: "Counselor not found" });

    const { name, phone, place, email, specialization, bio, available } = req.body;
    if (name !== undefined) item.name = name;
    if (phone !== undefined) item.phone = phone;
    if (place !== undefined) item.place = place;
    if (email !== undefined) item.email = email;
    if (specialization !== undefined) item.specialization = specialization;
    if (bio !== undefined) item.bio = bio;
    if (available !== undefined) item.available = available === "true";

    const keyed = req.files?.photo?.[0] || req.files?.image?.[0];
    const arr = Array.isArray(req.files) ? req.files : [];
    photoFile = keyed || arr.find(f => ["photo", "image"].includes(f.fieldname));

    if (photoFile?.path) {
      const up = await cloudinary.uploader.upload(photoFile.path, {
        folder: "mind-relaxing/counselors",
        resource_type: "image",
      });
      item.photo = up.secure_url;
      // (optional) if you store public_id, destroy the old one here
    }

    await item.save();
    res.json(item);
  } catch (e) {
    res.status(500).json({ message: e.message });
  } finally {
    safeUnlinkTmp(photoFile);
  }
};

// DELETE /api/counselors/:id
export const deleteCounselor = async (req, res) => {
  try {
    const item = await Counselor.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ message: "Counselor not found" });
    // (optional) if you track Cloudinary public_id, destroy it here
    res.json({ message: "Counselor deleted" });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};
