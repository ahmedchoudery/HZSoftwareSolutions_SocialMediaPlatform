import express from "express";
import User from "../models/User.js";
import Post from "../models/Post.js";
import Follow from "../models/Follow.js";
import Highlight from "../models/Highlight.js";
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
    cb(null, `avatar-${Date.now()}${path.extname(file.originalname) || ".jpg"}`),
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

// Get current user
router.get("/me", protect, async (req, res) => {
  const user = await User.findById(req.user._id).select("-password");
  res.json(user);
});

// Update profile (bio, fullName, profilePic, isPrivate)
router.put("/me", protect, async (req, res) => {
  const { fullName, bio, isPrivate } = req.body;
  const updates = {};
  if (fullName !== undefined) updates.fullName = fullName;
  if (bio !== undefined) updates.bio = bio;
  if (typeof isPrivate === "boolean") updates.isPrivate = isPrivate;
  const user = await User.findByIdAndUpdate(
    req.user._id,
    updates,
    { new: true }
  ).select("-password");
  res.json(user);
});

// Upload profile picture
router.post("/me/avatar", protect, upload.single("avatar"), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: "No file uploaded" });
  const url = `/uploads/${req.file.filename}`;
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { profilePic: url },
    { new: true }
  ).select("-password");
  res.json(user);
});

// Search users
router.get("/search", protect, async (req, res) => {
  const q = (req.query.q || "").trim().toLowerCase();
  if (!q) return res.json([]);
  const users = await User.find({
    $or: [
      { username: { $regex: q, $options: "i" } },
      { fullName: { $regex: q, $options: "i" } },
    ],
    _id: { $ne: req.user._id },
  })
    .select("username fullName profilePic")
    .limit(20)
    .lean();
  res.json(users);
});

// Suggested users (people you don't follow yet, for discover/suggestions)
router.get("/suggested", protect, async (req, res) => {
  const followed = await Follow.find({
    follower: req.user._id,
    status: "accepted",
  })
    .select("following")
    .lean();
  const followingIds = followed.map((f) => f.following);
  followingIds.push(req.user._id);
  const users = await User.find({ _id: { $nin: followingIds } })
    .select("username fullName profilePic _id")
    .limit(20)
    .sort({ createdAt: -1 })
    .lean();
  res.json(users);
});

// Get user by ID (public profile)
router.get("/:id", protect, async (req, res) => {
  const user = await User.findById(req.params.id).select("-password -email");
  if (!user) return res.status(404).json({ message: "User not found" });
  const posts = await Post.find({ user: user._id })
    .sort({ createdAt: -1 })
    .lean();
  const followersCount = await Follow.countDocuments({
    following: user._id,
    status: "accepted",
  });
  const followingCount = await Follow.countDocuments({
    follower: user._id,
    status: "accepted",
  });
  let isFollowing = false;
  let followRequestPending = false;
  const follow = await Follow.findOne({
    follower: req.user._id,
    following: user._id,
  });
  if (follow) {
    isFollowing = follow.status === "accepted";
    followRequestPending = follow.status === "pending";
  }
  const highlights = await Highlight.find({ user: user._id })
    .populate("stories")
    .lean();
  res.json({
    user: { ...user.toObject(), followersCount, followingCount, isFollowing, followRequestPending },
    posts,
    highlights,
  });
});

export default router;
