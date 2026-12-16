import { Router } from 'express';
import {
  loginUser,
  getCurrentUser,
  logoutUser,
  getAllUsers,
  createStaffUser,
  toggleUserStatus,
} from '../controllers/authController';
import { protect, authorize } from '../middleware/authMiddleware';

const router = Router();

router.post('/login', loginUser);
router.get('/me', protect, getCurrentUser);
router.post('/logout', protect, logoutUser);

// Admin-only user management routes
router.get('/users', protect, authorize('ADMIN'), getAllUsers);
router.post('/users', protect, authorize('ADMIN'), createStaffUser);
router.patch('/users/:id/status', protect, authorize('ADMIN'), toggleUserStatus);

export default router;