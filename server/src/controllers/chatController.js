import asyncHandler from '../utils/asyncHandler.js';
import Chat from '../models/Chat.js';
import Message from '../models/Message.js';

// @desc    Get user's chats
// @route   GET /api/chats
// @access  Private
const getChats = asyncHandler(async (req, res) => {
  const chats = await Chat.find({
    participants: req.user._id
  })
  .populate('participants', 'name avatar isOnline lastSeen')
  .populate('lastMessage')
  .sort({ updatedAt: -1 });
  
  res.json({
    success: true,
    count: chats.length,
    data: chats
  });
});

// @desc    Get a specific chat
// @route   GET /api/chats/:chatId
// @access  Private
const getChat = asyncHandler(async (req, res) => {
  const chat = await Chat.findOne({
    _id: req.params.chatId,
    participants: req.user._id
  })
  .populate('participants', 'name avatar isOnline lastSeen')
  .populate('lastMessage');
  
  if (!chat) {
    return res.status(404).json({
      success: false,
      message: 'Chat not found'
    });
  }
  
  res.json({
    success: true,
    data: chat
  });
});

// @desc    Get messages for a chat
// @route   GET /api/chats/:chatId/messages
// @access  Private
const getChatMessages = asyncHandler(async (req, res) => {
  const { page = 1, limit = 50 } = req.query;
  
  const messages = await Message.find({
    chat: req.params.chatId
  })
  .populate('sender', 'name avatar')
  .sort({ createdAt: -1 })
  .limit(limit * 1)
  .skip((page - 1) * limit);
  
  res.json({
    success: true,
    count: messages.length,
    data: messages.reverse() // Return in chronological order
  });
});

export { getChats, getChat, getChatMessages };