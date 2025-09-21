import jwt from 'jsonwebtoken';
import User from '../models/User.js';

// Generate JWT Token
const generateToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

// Set token in HTTP-only cookie
const setTokenCookie = (res, token) => {
  res.cookie('token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
  });
};

// Clear token cookie
const clearTokenCookie = (res) => {
  res.clearCookie('token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  });
};

// Signup controller
const signup = async (req, res) => {
  const { name, email, password, city, interests } = req.body;

  // Check if user already exists
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return res.status(400).json({ message: 'User already exists with this email' });
  }

  // Create new user
  const user = new User({
    name,
    email,
    password,
    city: city || '',
    interests: interests || []
  });

  // Save user to database
  await user.save();

  // Generate token
  const token = generateToken(user._id);

  // Set token in HTTP-only cookie
  setTokenCookie(res, token);

  // Return user data (excluding password)
  res.status(201).json({
    message: 'User created successfully',
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      city: user.city,
      interests: user.interests,
      avatar: user.avatar
    }
  });
};

// Login controller
const login = async (req, res) => {
  const { email, password } = req.body;

  // Check if user exists
  const user = await User.findOne({ email });
  if (!user) {
    return res.status(400).json({ message: 'Invalid credentials' });
  }

  // Check password
  const isPasswordCorrect = await user.correctPassword(password, user.password);
  if (!isPasswordCorrect) {
    return res.status(400).json({ message: 'Invalid credentials' });
  }

  // Update user's online status
  user.isOnline = true;
  user.lastSeen = new Date();
  await user.save();

  // Generate token
  const token = generateToken(user._id);

  // Set token in HTTP-only cookie
  setTokenCookie(res, token);

  // Return user data (excluding password)
  res.json({
    message: 'Login successful',
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      city: user.city,
      interests: user.interests,
      avatar: user.avatar,
      isOnline: user.isOnline
    }
  });
};

// Get current user controller
const getCurrentUser = async (req, res) => {
  // User is already available from auth middleware
  res.json({
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      city: req.user.city,
      interests: req.user.interests,
      avatar: req.user.avatar,
      isOnline: req.user.isOnline,
      lastSeen: req.user.lastSeen
    }
  });
};

// Logout controller
const logout = async (req, res) => {
  // Update user's online status
  await User.findByIdAndUpdate(req.user._id, {
    isOnline: false,
    lastSeen: new Date()
  });

  // Clear the token cookie
  clearTokenCookie(res);

  res.json({ message: 'Logout successful' });
};

export { signup, login, getCurrentUser, logout };