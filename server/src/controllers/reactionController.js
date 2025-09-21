import asyncHandler from '../utils/asyncHandler.js';
import Message from '../models/Message.js';
import Notification from '../models/Notification.js';
import { sendNotificationToUser } from '../config/Socket.js';

// @desc    Add reaction to a message
// @route   POST /api/messages/:messageId/reactions
// @access  Private
const addReaction = asyncHandler(async (req, res) => {
  const { messageId } = req.params;
  const { emoji } = req.body;

  const message = await Message.findById(messageId);
  
  if (!message) {
    return res.status(404).json({
      success: false,
      message: 'Message not found'
    });
  }

  // Check if user already reacted with this emoji
  const existingReaction = message.reactions.find(
    reaction => reaction.user.toString() === req.user._id.toString() && 
               reaction.emoji === emoji
  );

  if (existingReaction) {
    // Remove the reaction if it already exists
    message.reactions = message.reactions.filter(
      reaction => !(reaction.user.toString() === req.user._id.toString() && 
                   reaction.emoji === emoji)
    );
  } else {
    // Add new reaction
    message.reactions.push({
      user: req.user._id,
      emoji
    });

    // Create notification for message sender (if it's not the current user)
    if (message.sender.toString() !== req.user._id.toString()) {
      const notification = await Notification.create({
        recipient: message.sender,
        sender: req.user._id,
        type: 'reaction',
        title: 'New Reaction',
        content: `${req.user.name} reacted to your message with ${emoji}`,
        relatedEntity: message._id,
        onModel: 'Message',
        metadata: {
          chatId: message.chat
        }
      });

      sendNotificationToUser(message.sender.toString(), notification);
    }
  }

  await message.save();
  await message.populate('reactions.user', 'name avatar');

  res.json({
    success: true,
    data: message.reactions
  });
});

export { addReaction };