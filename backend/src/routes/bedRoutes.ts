import { Router } from 'express';
import {
  getBeds,
  createBed,
  updateBedStatus,
} from '../controllers/bedController';
import { protect, authorize } from '../middleware/authMiddleware';

const router = Router();

router.use(protect);

router.get('/', getBeds);
router.post('/', authorize('ADMIN'), createBed);
router.patch('/:id/status', authorize('ADMIN', 'RECEPTION'), updateBedStatus);

export default router;