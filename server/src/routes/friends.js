import express from 'express';
import { 
  sendFriendRequest, 
  getFriendRequests, 
  respondToFriendRequest 
} from '../controllers/friendRequestController.js';
import { getFriends, removeFriend } from '../controllers/friendController.js';
import auth from '../middleware/auth.js';
import asyncHandler from '../utils/asyncHandler.js';

const router = express.Router();

// All routes are protected
router.use(auth);

router.post('/request/:userId', asyncHandler(sendFriendRequest));
router.get('/requests', asyncHandler(getFriendRequests));
router.patch('/request/:requestId', asyncHandler(respondToFriendRequest));
router.get('/', asyncHandler(getFriends));
router.delete('/:friendId', asyncHandler(removeFriend));

export default router;