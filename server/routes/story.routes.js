import express from "express";
import Story from "../models/Story.js";
import Follow from "../models/Follow.js";
import User from "../models/User.js";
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
    cb(null, `story-${Date.now()}${path.extname(file.originalname) || ".jpg"}`),
});
const upload = multer({ storage, limits: { fileSize: 15 * 1024 * 1024 } });

const STORY_EXPIRY_MS = 24 * 60 * 60 * 1000; // 24 hours

// Create story
router.post("/", protect, upload.single("media"), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: "Media required" });
  const story = await Story.create({
    user: req.user._id,
    mediaUrl: `/uploads/${req.file.filename}`,
    mediaType: req.body.mediaType || "image",
  });
  const populated = await Story.findById(story._id).populate(
    "user",
    "username fullName profilePic"
  );
  res.status(201).json(populated);
});

// Feed: stories from people I follow (only non-expired)
router.get("/feed", protect, async (req, res) => {
  const cutoff = new Date(Date.now() - STORY_EXPIRY_MS);
  const follows = await Follow.find({
    follower: req.user._id,
    status: "accepted",
  }).select("following");
  const followingIds = follows.map((f) => f.following);
  followingIds.push(req.user._id);
  const stories = await Story.find({
    user: { $in: followingIds },
    createdAt: { $gte: cutoff },
  })
    .populate("user", "username fullName profilePic")
    .sort({ createdAt: -1 })
    .lean();
  // Group by user
  const byUser = {};
  stories.forEach((s) => {
    const uid = s.user._id.toString();
    if (!byUser[uid]) byUser[uid] = { user: s.user, stories: [] };
    byUser[uid].stories.push(s);
  });
  const feed = Object.values(byUser).map((g) => ({
    user: g.user,
    stories: g.stories.sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    ),
  }));
  res.json(feed);
});

// Delete my story
router.delete("/:id", protect, async (req, res) => {
  const story = await Story.findById(req.params.id);
  if (!story) return res.status(404).json({ message: "Story not found" });
  if (story.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: "Not authorized" });
  }
  await story.deleteOne();
  res.json({ message: "Story deleted" });
});

export default router;
