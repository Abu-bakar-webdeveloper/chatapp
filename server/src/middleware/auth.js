import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import asyncHandler from '../utils/asyncHandler.js';

const auth = asyncHandler(async (req, res, next) => {
  // Get token from HTTP-only cookie
  const token = req.cookies.token;
  
  if (!token) {
    return res.status(401).json({ message: 'No token, authorization denied' });
  }

  // Verify token
  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  
  // Find user by ID from token
  const user = await User.findById(decoded.userId).select('-password');
  
  if (!user) {
    return res.status(401).json({ message: 'Token is not valid' });
  }

  // Add user to request object
  req.user = user;
  next();
});

export default auth;