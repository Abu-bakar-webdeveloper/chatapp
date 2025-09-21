import express from 'express';
import { sendMessage, getMessages, editMessage, deleteMessage, markMessagesAsRead } from '../controllers/messageController.js';
import auth from '../middleware/auth.js';
import asyncHandler from '../utils/asyncHandler.js';

const router = express.Router();

// All routes are protected
router.use(auth);

router.post('/', asyncHandler(sendMessage));
router.get('/:chatId', asyncHandler(getMessages));
router.put('/:messageId', asyncHandler(editMessage));
router.delete('/:messageId', asyncHandler(deleteMessage));
router.post('/:chatId/read', asyncHandler(markMessagesAsRead));

export default router;