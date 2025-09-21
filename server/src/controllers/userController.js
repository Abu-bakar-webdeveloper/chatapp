import asyncHandler from '../utils/asyncHandler.js';
import User from '../models/User.js';

// @desc    Search users by name, interests, or city
// @route   GET /api/users/search
// @access  Private
const searchUsers = asyncHandler(async (req, res) => {
  const { q, interest, city } = req.query;
  
  let query = {};
  
  // Build search query
  if (q) {
    query.$or = [
      { name: { $regex: q, $options: 'i' } },
      { email: { $regex: q, $options: 'i' } }
    ];
  }
  
  if (interest) {
    query.interests = { $in: [new RegExp(interest, 'i')] };
  }
  
  if (city) {
    query.city = { $regex: city, $options: 'i' };
  }
  
  // Exclude current user from results
  query._id = { $ne: req.user._id };
  
  const users = await User.find(query)
    .select('-password -__v')
    .limit(20);
  
  res.json({
    success: true,
    count: users.length,
    data: users
  });
});

// @desc    Get user profile by ID
// @route   GET /api/users/:id
// @access  Private
const getUserProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id)
    .select('-password -__v');
  
  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }
  
  res.json({
    success: true,
    data: user
  });
});


// Add to src/controllers/userController.js
const uploadAvatar = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: 'Please upload a file'
    });
  }

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { avatar: `/uploads/${req.file.filename}` },
    { new: true }
  ).select('-password');

  res.json({
    success: true,
    message: 'Avatar uploaded successfully',
    data: user
  });
});

export { searchUsers, getUserProfile, uploadAvatar };