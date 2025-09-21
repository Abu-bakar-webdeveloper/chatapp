import asyncHandler from '../utils/asyncHandler.js';
import User from '../models/User.js';
import FriendRequest from '../models/FriendRequest.js';
import Chat from '../models/Chat.js';
import Notification from '../models/Notifications.js';
import { sendNotificationToUser } from '../config/Socket.js';

// @desc    Send a friend request
// @route   POST /api/friends/request/:userId
// @access  Private
const sendFriendRequest = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  
  // Check if user exists
  const targetUser = await User.findById(userId);
  if (!targetUser) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }
  
  // Check if trying to send request to self
  if (userId === req.user._id.toString()) {
    return res.status(400).json({
      success: false,
      message: 'Cannot send friend request to yourself'
    });
  }
  
  // Check if a request already exists
  const existingRequest = await FriendRequest.findOne({
    $or: [
      { from: req.user._id, to: userId },
      { from: userId, to: req.user._id }
    ]
  });
  
  if (existingRequest) {
    return res.status(400).json({
      success: false,
      message: 'Friend request already exists'
    });
  }
  
  // Create new friend request
  const friendRequest = await FriendRequest.create({
    from: req.user._id,
    to: userId
  });
  
  // Create notification for the recipient
  const notification = await Notification.create({
    recipient: userId,
    sender: req.user._id,
    type: 'friend_request',
    title: 'New Friend Request',
    content: `${req.user.name} sent you a friend request`,
    relatedEntity: friendRequest._id,
    onModel: 'FriendRequest',
    metadata: {
      requestId: friendRequest._id
    }
  });
  
  await notification.populate('sender', 'name avatar');
  
  // Send real-time notification if the user is online
  sendNotificationToUser(userId, notification);
  
  // Populate the request with user data
  await friendRequest.populate('from', 'name avatar');
  await friendRequest.populate('to', 'name avatar');
  
  res.status(201).json({
    success: true,
    message: 'Friend request sent',
    data: friendRequest
  });
});

// @desc    Get pending friend requests
// @route   GET /api/friends/requests
// @access  Private
const getFriendRequests = asyncHandler(async (req, res) => {
  const requests = await FriendRequest.find({
    to: req.user._id,
    status: 'pending'
  })
  .populate('from', 'name avatar email city interests')
  .sort({ createdAt: -1 });
  
  res.json({
    success: true,
    count: requests.length,
    data: requests
  });
});

// @desc    Respond to a friend request
// @route   PATCH /api/friends/request/:requestId
// @access  Private
const respondToFriendRequest = asyncHandler(async (req, res) => {
  const { requestId } = req.params;
  const { status } = req.body;
  
  if (!['accepted', 'rejected'].includes(status)) {
    return res.status(400).json({
      success: false,
      message: 'Status must be either "accepted" or "rejected"'
    });
  }
  
  const friendRequest = await FriendRequest.findOne({
    _id: requestId,
    to: req.user._id
  }).populate('from', 'name avatar');
  
  if (!friendRequest) {
    return res.status(404).json({
      success: false,
      message: 'Friend request not found'
    });
  }
  
  if (friendRequest.status !== 'pending') {
    return res.status(400).json({
      success: false,
      message: 'Friend request has already been processed'
    });
  }
  
  friendRequest.status = status;
  await friendRequest.save();
  
  // If accepted, add each other as friends and create a chat
  if (status === 'accepted') {
    // Add to each other's friends list
    await User.findByIdAndUpdate(
      req.user._id,
      { $addToSet: { friends: { user: friendRequest.from._id } } }
    );
    
    await User.findByIdAndUpdate(
      friendRequest.from._id,
      { $addToSet: { friends: { user: req.user._id } } }
    );
    
    // Create a chat between the users
    const chat = await Chat.create({
      isGroupChat: false,
      participants: [req.user._id, friendRequest.from._id],
      chatName: `${req.user.name} and ${friendRequest.from.name}`
    });
    
    // Populate the chat with participant details
    await chat.populate('participants', 'name avatar');
    
    // Create notification for the sender
    const notification = await Notification.create({
      recipient: friendRequest.from,
      sender: req.user._id,
      type: 'friend_request_accepted',
      title: 'Friend Request Accepted',
      content: `${req.user.name} accepted your friend request`,
      relatedEntity: chat._id,
      onModel: 'Chat',
      metadata: {
        chatId: chat._id
      }
    });
    
    // Send real-time notification if the user is online
    sendNotificationToUser(friendRequest.from._id, notification);
    
    res.json({
      success: true,
      message: 'Friend request accepted',
      data: {
        friendRequest,
        chat
      }
    });
  } else {
    res.json({
      success: true,
      message: 'Friend request rejected',
      data: friendRequest
    });
  }
});

export { sendFriendRequest, getFriendRequests, respondToFriendRequest };