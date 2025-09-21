import express from 'express';
import { 
  signup, 
  login, 
  getCurrentUser, 
  logout 
} from '../controllers/authController.js';
import auth from '../middleware/auth.js';
import { validateSignup, validateLogin } from '../middleware/validation.js';
import asyncHandler from '../utils/asyncHandler.js';

const router = express.Router();

// @route   POST /api/auth/signup
// @desc    Register a new user
// @access  Public
router.post('/signup', validateSignup, asyncHandler(signup));

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post('/login', validateLogin, asyncHandler(login));

// @route   GET /api/auth/me
// @desc    Get current user
// @access  Private
router.get('/me', auth, asyncHandler(getCurrentUser));

// @route   POST /api/auth/logout
// @desc    Logout user
// @access  Private
router.post('/logout', auth, asyncHandler(logout));

export default router;