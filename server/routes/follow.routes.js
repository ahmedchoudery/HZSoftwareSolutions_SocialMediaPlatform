import express from "express";
import Follow from "../models/Follow.js";
import User from "../models/User.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

// Follow / send follow request
router.post("/:userId", protect, async (req, res) => {
  const targetId = req.params.userId;
  if (targetId === req.user._id.toString()) {
    return res.status(400).json({ message: "Cannot follow yourself" });
  }
  const target = await User.findById(targetId);
  if (!target) return res.status(404).json({ message: "User not found" });
  let follow = await Follow.findOne({
    follower: req.user._id,
    following: targetId,
  });
  if (follow) {
    if (follow.status === "accepted") {
      return res.status(400).json({ message: "Already following" });
    }
    return res.json({ follow, message: "Request already pending" });
  }
  const status = target.isPrivate ? "pending" : "accepted";
  follow = await Follow.create({
    follower: req.user._id,
    following: targetId,
    status,
  });
  const populated = await Follow.findById(follow._id)
    .populate("follower", "username fullName profilePic")
    .populate("following", "username fullName profilePic");
  res.status(201).json(populated);
});

// Unfollow / cancel request
router.delete("/:userId", protect, async (req, res) => {
  const follow = await Follow.findOne({
    follower: req.user._id,
    following: req.params.userId,
  });
  if (follow) await follow.deleteOne();
  res.json({ message: "Unfollowed" });
});

// Pending follow requests (for current user - people who want to follow me)
router.get("/requests", protect, async (req, res) => {
  const list = await Follow.find({
    following: req.user._id,
    status: "pending",
  })
    .populate("follower", "username fullName profilePic")
    .sort({ createdAt: -1 })
    .lean();
  res.json(list);
});

// Accept follow request
router.put("/requests/:requestId/accept", protect, async (req, res) => {
  const follow = await Follow.findById(req.params.requestId);
  if (!follow) return res.status(404).json({ message: "Request not found" });
  if (follow.following.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: "Not authorized" });
  }
  follow.status = "accepted";
  await follow.save();
  const populated = await Follow.findById(follow._id)
    .populate("follower", "username fullName profilePic")
    .populate("following", "username fullName profilePic");
  res.json(populated);
});

// Reject follow request
router.delete("/requests/:requestId", protect, async (req, res) => {
  const follow = await Follow.findById(req.params.requestId);
  if (!follow) return res.status(404).json({ message: "Request not found" });
  if (follow.following.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: "Not authorized" });
  }
  await follow.deleteOne();
  res.json({ message: "Request rejected" });
});

// Followers list
router.get("/:userId/followers", protect, async (req, res) => {
  const list = await Follow.find({
    following: req.params.userId,
    status: "accepted",
  })
    .populate("follower", "username fullName profilePic")
    .sort({ createdAt: -1 })
    .lean();
  res.json(list);
});

// Following list
router.get("/:userId/following", protect, async (req, res) => {
  const list = await Follow.find({
    follower: req.params.userId,
    status: "accepted",
  })
    .populate("following", "username fullName profilePic")
    .sort({ createdAt: -1 })
    .lean();
  res.json(list);
});

export default router;
