import { Router } from 'express';
import {
  getAppointments,
  createAppointment,
  updateAppointmentStatus,
} from '../controllers/appointmentController';
import { protect, authorize } from '../middleware/authMiddleware';

const router = Router();

router.use(protect);

router.get('/', getAppointments);
router.post('/', authorize('ADMIN', 'RECEPTION'), createAppointment);
router.patch('/:id/status', authorize('ADMIN', 'RECEPTION', 'DOCTOR'), updateAppointmentStatus);

export default router;