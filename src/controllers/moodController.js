import Mood from "../models/mood.js";

/** GET all moods */
export const getMoods = async (req, res) => {
  try {
    const moods = await Mood.find();
    res.json(moods);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

/** GET single mood by ID */
export const getMoodById = async (req, res) => {
  try {
    const mood = await Mood.findById(req.params.id);
    if (!mood) return res.status(404).json({ message: "Mood not found" });
    res.json(mood);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

/** CREATE mood (admin only) */
export const createMood = async (req, res) => {
  try {
    const { name, description } = req.body;
    const exists = await Mood.findOne({ name });
    if (exists) return res.status(409).json({ message: "Mood already exists" });

    const mood = await Mood.create({ name, description });
    res.status(201).json(mood);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

/** UPDATE mood */
export const updateMood = async (req, res) => {
  try {
    const { name, description } = req.body;
    const mood = await Mood.findByIdAndUpdate(
      req.params.id,
      { name, description },
      { new: true }
    );
    if (!mood) return res.status(404).json({ message: "Mood not found" });
    res.json(mood);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

/** DELETE mood */
export const deleteMood = async (req, res) => {
  try {
    const mood = await Mood.findByIdAndDelete(req.params.id);
    if (!mood) return res.status(404).json({ message: "Mood not found" });
    res.json({ message: "Mood deleted" });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};
