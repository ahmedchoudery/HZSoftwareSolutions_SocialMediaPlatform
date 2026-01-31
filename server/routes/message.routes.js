import express from "express";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import { protect } from "../middleware/auth.middleware.js";

const router = express.Router();

// List my conversations
router.get("/conversations", protect, async (req, res) => {
  const convos = await Conversation.find({
    participants: req.user._id,
  })
    .populate("participants", "username fullName profilePic")
    .populate("lastMessage")
    .sort({ lastMessageAt: -1 })
    .lean();
  const list = convos.map((c) => {
    const other = c.participants.find(
      (p) => p._id.toString() !== req.user._id.toString()
    );
    const lastMsg = c.lastMessage;
    return {
      _id: c._id,
      other,
      lastMessage: lastMsg,
      lastMessageAt: c.lastMessageAt,
      unread: lastMsg
        ? !lastMsg.read && lastMsg.sender.toString() !== req.user._id.toString()
        : false,
    };
  });
  res.json(list);
});

// Start or get conversation with user
router.post("/conversations", protect, async (req, res) => {
  const { userId } = req.body;
  if (!userId) return res.status(400).json({ message: "userId required" });
  if (userId === req.user._id.toString()) {
    return res.status(400).json({ message: "Cannot message yourself" });
  }
  let convo = await Conversation.findOne({
    participants: { $all: [req.user._id, userId] },
  }).populate("participants", "username fullName profilePic");
  if (!convo) {
    convo = await Conversation.create({
      participants: [req.user._id, userId],
    });
    convo = await Conversation.findById(convo._id).populate(
      "participants",
      "username fullName profilePic"
    );
  }
  res.json(convo);
});

// Get messages of a conversation
router.get("/conversations/:id/messages", protect, async (req, res) => {
  const convo = await Conversation.findById(req.params.id);
  if (!convo) return res.status(404).json({ message: "Conversation not found" });
  if (!convo.participants.some((p) => p.toString() === req.user._id.toString())) {
    return res.status(403).json({ message: "Not authorized" });
  }
  const messages = await Message.find({ conversation: convo._id })
    .populate("sender", "username fullName profilePic")
    .sort({ createdAt: 1 })
    .lean();
  // Mark as read messages from other
  await Message.updateMany(
    {
      conversation: convo._id,
      sender: { $ne: req.user._id },
    },
    { read: true }
  );
  res.json(messages);
});

// Send message
router.post("/conversations/:id/messages", protect, async (req, res) => {
  const { text } = req.body;
  if (!text || !text.trim()) return res.status(400).json({ message: "Message text required" });
  const convo = await Conversation.findById(req.params.id);
  if (!convo) return res.status(404).json({ message: "Conversation not found" });
  if (!convo.participants.some((p) => p.toString() === req.user._id.toString())) {
    return res.status(403).json({ message: "Not authorized" });
  }
  const message = await Message.create({
    conversation: convo._id,
    sender: req.user._id,
    text: text.trim(),
  });
  convo.lastMessage = message._id;
  convo.lastMessageAt = new Date();
  await convo.save();
  const populated = await Message.findById(message._id).populate(
    "sender",
    "username fullName profilePic"
  );
  res.status(201).json(populated);
});

export default router;
