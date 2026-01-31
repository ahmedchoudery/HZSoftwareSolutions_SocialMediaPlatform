import express from "express";
import Highlight from "../models/Highlight.js";
import Story from "../models/Story.js";
import { protect } from "../middleware/auth.middleware.js";
import multer from "multer";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) =>
    cb(null, `highlight-${Date.now()}${path.extname(file.originalname) || ".jpg"}`),
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

// Create highlight (from selected story IDs)
router.post("/", protect, upload.single("coverImage"), async (req, res) => {
  const { name, storyIds } = req.body;
  if (!name || !name.trim()) return res.status(400).json({ message: "Name required" });
  const ids = Array.isArray(storyIds) ? storyIds : storyIds ? JSON.parse(storyIds) : [];
  const cover = req.file ? `/uploads/${req.file.filename}` : "";
  const highlight = await Highlight.create({
    user: req.user._id,
    name: name.trim(),
    coverImage: cover,
    stories: ids,
  });
  const populated = await Highlight.findById(highlight._id)
    .populate("stories")
    .lean();
  res.status(201).json(populated);
});

// Get highlights for a user (must be before /:id)
router.get("/user/:userId", protect, async (req, res) => {
  const highlights = await Highlight.find({ user: req.params.userId })
    .populate("stories")
    .lean();
  res.json(highlights);
});

// Get single highlight
router.get("/:id", protect, async (req, res) => {
  const highlight = await Highlight.findById(req.params.id)
    .populate("stories")
    .populate("user", "username fullName profilePic")
    .lean();
  if (!highlight) return res.status(404).json({ message: "Highlight not found" });
  res.json(highlight);
});

// Delete highlight
router.delete("/:id", protect, async (req, res) => {
  const highlight = await Highlight.findById(req.params.id);
  if (!highlight) return res.status(404).json({ message: "Highlight not found" });
  if (highlight.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: "Not authorized" });
  }
  await highlight.deleteOne();
  res.json({ message: "Highlight deleted" });
});

export default router;
