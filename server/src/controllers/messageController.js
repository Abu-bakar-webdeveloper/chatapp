import asyncHandler from '../utils/asyncHandler.js';
import Message from '../models/Message.js';
import Chat from '../models/Chat.js';
import Notification from '../models/Notifications.js';
import { sendNotificationToUser } from '../config/Socket.js';

// @desc    Send a message
// @route   POST /api/messages
// @access  Private
const sendMessage = asyncHandler(async (req, res) => {
  const { chatId, content, messageType = 'text', fileUrl = '' } = req.body;
  
  // Check if user is a participant in the chat
  const chat = await Chat.findOne({
    _id: chatId,
    participants: req.user._id
  });
  
  if (!chat) {
    return res.status(404).json({
      success: false,
      message: 'Chat not found or you are not a participant'
    });
  }
  
  // Create the message
  const message = await Message.create({
    sender: req.user._id,
    content,
    chat: chatId,
    messageType,
    fileUrl
  });
  
  // Populate the message with sender info
  await message.populate('sender', 'name avatar');
  
  // Update the chat's last message
  chat.lastMessage = message._id;
  await chat.save();
  
  // Create notifications for other participants
  const otherParticipants = chat.participants.filter(
    participant => participant.toString() !== req.user._id.toString()
  );
  
  for (const participantId of otherParticipants) {
    const notification = await Notification.create({
      recipient: participantId,
      sender: req.user._id,
      type: 'message',
      title: 'New Message',
      content: `${req.user.name} sent you a message`,
      relatedEntity: message._id,
      onModel: 'Message',
      metadata: {
        chatId: chatId
      }
    });
    
    // Send real-time notification if the user is online
    sendNotificationToUser(participantId, notification);
  }
  
  // Emit the message via Socket.io
  const io = req.app.get('io');
  io.to(chatId).emit('receive_message', message);
  
  res.status(201).json({
    success: true,
    data: message
  });
});

// @desc    Get messages for a chat
// @route   GET /api/messages/:chatId
// @access  Private
const getMessages = asyncHandler(async (req, res) => {
  const { chatId } = req.params;
  const { page = 1, limit = 50 } = req.query;
  
  // Check if user is a participant in the chat
  const chat = await Chat.findOne({
    _id: chatId,
    participants: req.user._id
  });
  
  if (!chat) {
    return res.status(404).json({
      success: false,
      message: 'Chat not found or you are not a participant'
    });
  }
  
  const messages = await Message.find({ chat: chatId })
    .populate('sender', 'name avatar')
    .sort({ createdAt: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);
  
  // Mark messages as read for the current user
  await Message.updateMany(
    { 
      chat: chatId, 
      'readBy.user': { $ne: req.user._id } 
    },
    { 
      $push: { 
        readBy: { 
          user: req.user._id, 
          readAt: new Date() 
        } 
      } 
    }
  );
  
  res.json({
    success: true,
    count: messages.length,
    data: messages.reverse() // Return in chronological order
  });
});

// Add these functions to your messageController.js

// @desc    Edit a message
// @route   PUT /api/messages/:messageId
// @access  Private
const editMessage = asyncHandler(async (req, res) => {
  const { messageId } = req.params;
  const { content } = req.body;

  const message = await Message.findOne({
    _id: messageId,
    sender: req.user._id
  });

  if (!message) {
    return res.status(404).json({
      success: false,
      message: 'Message not found or you are not the sender'
    });
  }

  message.content = content;
  message.isEdited = true;
  message.editedAt = new Date();
  await message.save();

  await message.populate('sender', 'name avatar');

  // Emit the updated message via Socket.io
  const io = req.app.get('io');
  io.to(message.chat.toString()).emit('message_updated', message);

  res.json({
    success: true,
    data: message
  });
});

// @desc    Delete a message
// @route   DELETE /api/messages/:messageId
// @access  Private
const deleteMessage = asyncHandler(async (req, res) => {
  const message = await Message.findOne({
    _id: req.params.messageId,
    sender: req.user._id
  });

  if (!message) {
    return res.status(404).json({
      success: false,
      message: 'Message not found or you are not the sender'
    });
  }

  await Message.findByIdAndDelete(req.params.messageId);

  // Emit the deleted message ID via Socket.io
  const io = req.app.get('io');
  io.to(message.chat.toString()).emit('message_deleted', {
    messageId: message._id,
    chatId: message.chat
  });

  res.json({
    success: true,
    message: 'Message deleted successfully'
  });
});

// Add to src/controllers/messageController.js

// @desc    Mark messages as read
// @route   POST /api/messages/:chatId/read
// @access  Private
const markMessagesAsRead = asyncHandler(async (req, res) => {
  const { chatId } = req.params;

  // Mark all unread messages in this chat as read
  await Message.updateMany(
    {
      chat: chatId,
      sender: { $ne: req.user._id },
      'readBy.user': { $ne: req.user._id }
    },
    {
      $push: {
        readBy: {
          user: req.user._id,
          readAt: new Date()
        }
      }
    }
  );

  // Emit read receipt via Socket.io
  const io = req.app.get('io');
  io.to(chatId).emit('messages_read', {
    chatId,
    userId: req.user._id,
    timestamp: new Date()
  });

  res.json({
    success: true,
    message: 'Messages marked as read'
  });
});

// Don't forget to export these new functions
export { sendMessage, getMessages, editMessage, deleteMessage, markMessagesAsRead };