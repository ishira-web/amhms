import User from "../models/user.js";
import Song from "../models/songs.js";
import bcrypt from "bcryptjs";
import Admin from "../models/admin.js"; // to prevent same email in both collections

export const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password)
      return res.status(400).json({ message: "Name, email, and password are required" });

    // disallow email collision with either Admin or User
    const [existsAdmin, existsUser] = await Promise.all([
      Admin.findOne({ email }),
      User.findOne({ email }),
    ]);
    if (existsAdmin || existsUser)
      return res.status(409).json({ message: "Email already in use" });

    const hash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, password: hash, role: "user" });

    // Do NOT return password
    return res.status(201).json({
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    });
  } catch (e) {
    return res.status(500).json({ message: e.message });
  }
};

/** GET all users (admin only) */
export const getUsers = async (req, res) => {
  try {
    const users = await User.find().select("-password").populate("likedSongs");
    res.json(users);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

/** GET single user by id */
export const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password").populate("likedSongs");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};


/** UPDATE user (name, email, or password) */
export const updateUser = async (req, res) => {
  try {
    const updates = { ...req.body };
    if (updates.password) {
      updates.password = await bcrypt.hash(updates.password, 10);
    }
    const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true }).select("-password");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

/** DELETE user */
export const deleteUser = async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json({ message: "User deleted" });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

/** ADD liked song */
export const addLikedSong = async (req, res) => {
  try {
    const { songId } = req.body;
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    const song = await Song.findById(songId);
    if (!song) return res.status(404).json({ message: "Song not found" });

    if (!user.likedSongs.includes(songId)) {
      user.likedSongs.push(songId);
      await user.save();
    }
    res.json(await user.populate("likedSongs"));
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

/** REMOVE liked song */
export const removeLikedSong = async (req, res) => {
  try {
    const { songId } = req.body;
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    user.likedSongs = user.likedSongs.filter(id => id.toString() !== songId);
    await user.save();

    res.json(await user.populate("likedSongs"));
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};
