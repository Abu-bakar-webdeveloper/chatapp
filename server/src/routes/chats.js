import express from 'express';
import { getChats, getChat, getChatMessages } from '../controllers/chatController.js';
import auth from '../middleware/auth.js';
import asyncHandler from '../utils/asyncHandler.js';

const router = express.Router();

// All routes are protected
router.use(auth);

router.get('/', asyncHandler(getChats));
router.get('/:chatId', asyncHandler(getChat));
router.get('/:chatId/messages', asyncHandler(getChatMessages));

export default router;