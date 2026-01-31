import express from "express";
import Post from "../models/Post.js";
import Comment from "../models/Comment.js";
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
    cb(null, `post-${Date.now()}${path.extname(file.originalname) || ".jpg"}`),
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

// Create post
router.post("/", protect, upload.single("image"), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: "Image required" });
  const post = await Post.create({
    user: req.user._id,
    image: `/uploads/${req.file.filename}`,
    caption: req.body.caption || "",
  });
  const populated = await Post.findById(post._id).populate("user", "username fullName profilePic");
  res.status(201).json(populated);
});

// Feed: posts from people I follow
router.get("/feed", protect, async (req, res) => {
  const follows = await Follow.find({
    follower: req.user._id,
    status: "accepted",
  }).select("following");
  const followingIds = follows.map((f) => f.following);
  followingIds.push(req.user._id); // include own posts
  const posts = await Post.find({ user: { $in: followingIds } })
    .sort({ createdAt: -1 })
    .populate("user", "username fullName profilePic")
    .populate("likes", "username")
    .lean();
  res.json(posts);
});

// Get single post
router.get("/:id", protect, async (req, res) => {
  const post = await Post.findById(req.params.id)
    .populate("user", "username fullName profilePic")
    .populate("likes", "username profilePic")
    .lean();
  if (!post) return res.status(404).json({ message: "Post not found" });
  const comments = await Comment.find({ post: post._id })
    .populate("user", "username fullName profilePic")
    .sort({ createdAt: 1 })
    .lean();
  res.json({ post, comments });
});

// Delete post
router.delete("/:id", protect, async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ message: "Post not found" });
  if (post.user.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: "Not authorized" });
  }
  await Comment.deleteMany({ post: post._id });
  await post.deleteOne();
  res.json({ message: "Post deleted" });
});

// Like post
router.post("/:id/like", protect, async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ message: "Post not found" });
  const idx = post.likes.indexOf(req.user._id);
  if (idx === -1) post.likes.push(req.user._id);
  else post.likes.splice(idx, 1);
  await post.save();
  const updated = await Post.findById(post._id)
    .populate("likes", "username profilePic")
    .lean();
  res.json(updated);
});

// Comments
router.get("/:id/comments", protect, async (req, res) => {
  const comments = await Comment.find({ post: req.params.id })
    .populate("user", "username fullName profilePic")
    .sort({ createdAt: 1 })
    .lean();
  res.json(comments);
});

router.post("/:id/comments", protect, async (req, res) => {
  const { text } = req.body;
  if (!text || !text.trim()) return res.status(400).json({ message: "Comment text required" });
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ message: "Post not found" });
  const comment = await Comment.create({
    post: post._id,
    user: req.user._id,
    text: text.trim(),
  });
  const populated = await Comment.findById(comment._id).populate(
    "user",
    "username fullName profilePic"
  );
  res.status(201).json(populated);
});

export default router;
