import express from 'express';
import { addReaction } from '../controllers/reactionController.js';
import auth from '../middleware/auth.js';
import asyncHandler from '../utils/asyncHandler.js';

const router = express.Router();

router.use(auth);

router.post('/:messageId/reactions', asyncHandler(addReaction));

export default router;