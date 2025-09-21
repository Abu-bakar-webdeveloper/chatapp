import express from 'express';
import { searchUsers, getUserProfile } from '../controllers/userController.js';
import auth from '../middleware/auth.js';
import asyncHandler from '../utils/asyncHandler.js';
import upload from '../middleware/upload.js';
import { uploadAvatar } from '../controllers/userController.js';

const router = express.Router();

// All routes are protected
router.use(auth);

router.get('/search', asyncHandler(searchUsers));
router.get('/:id', asyncHandler(getUserProfile));
router.post('/avatar', upload.single('avatar'), asyncHandler(uploadAvatar));

export default router;