import express from 'express';
import { 
  getNotifications, 
  markAsRead, 
  markAllAsRead, 
  deleteNotification 
} from '../controllers/notificationController.js';
import auth from '../middleware/auth.js';
import asyncHandler from '../utils/asyncHandler.js';

const router = express.Router();

// All routes are protected
router.use(auth);

router.get('/', asyncHandler(getNotifications));
router.patch('/:id/read', asyncHandler(markAsRead));
router.patch('/read-all', asyncHandler(markAllAsRead));
router.delete('/:id', asyncHandler(deleteNotification));

export default router;