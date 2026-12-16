import { Router } from 'express';
import {
  getConsultations,
  getConsultationByAppointment,
  saveConsultation,
} from '../controllers/consultationController';
import { protect, authorize } from '../middleware/authMiddleware';

const router = Router();

router.use(protect);

router.get('/', getConsultations);
router.get('/appointment/:appointmentId', getConsultationByAppointment);
router.post('/', authorize('ADMIN', 'DOCTOR'), saveConsultation);

export default router;