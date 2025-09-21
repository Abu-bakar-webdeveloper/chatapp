import asyncHandler from '../utils/asyncHandler.js';
import User from '../models/User.js';
import FriendRequest from '../models/FriendRequest.js';
import Chat from '../models/Chat.js';

// @desc    Get user's friends list
// @route   GET /api/friends
// @access  Private
const getFriends = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id)
    .populate('friends.user', 'name avatar email isOnline lastSeen');
  
  res.json({
    success: true,
    count: user.friends.length,
    data: user.friends
  });
});

// @desc    Remove a friend
// @route   DELETE /api/friends/:friendId
// @access  Private
const removeFriend = asyncHandler(async (req, res) => {
  const { friendId } = req.params;
  
  // Remove from current user's friends list
  await User.findByIdAndUpdate(
    req.user._id,
    { $pull: { friends: { user: friendId } } }
  );
  
  // Remove from friend's friends list
  await User.findByIdAndUpdate(
    friendId,
    { $pull: { friends: { user: req.user._id } } }
  );
  
  // Find and delete the chat between these users
  const chat = await Chat.findOne({
    isGroupChat: false,
    participants: { $all: [req.user._id, friendId] }
  });
  
  if (chat) {
    await Chat.findByIdAndDelete(chat._id);
  }
  
  res.json({
    success: true,
    message: 'Friend removed successfully'
  });
});

export { getFriends, removeFriend };