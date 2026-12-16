import { Router } from 'express';
import {
  getAdmissions,
  getAdmissionById,
  createAdmission,
} from '../controllers/admissionController';
import { protect, authorize } from '../middleware/authMiddleware';

const router = Router();

router.use(protect);

router.get('/', getAdmissions);
router.get('/:id', getAdmissionById);
router.post('/', authorize('ADMIN', 'RECEPTION'), createAdmission);

export default router;