import { Router } from 'express';
import {
  getDischarges,
  getDischargePreview,
  createDischarge,
} from '../controllers/dischargeController';
import { protect, authorize } from '../middleware/authMiddleware';

const router = Router();

router.use(protect);

router.get('/', getDischarges);
router.get('/preview/:admissionId', getDischargePreview);
router.post('/', authorize('ADMIN', 'RECEPTION', 'DOCTOR'), createDischarge);

export default router;