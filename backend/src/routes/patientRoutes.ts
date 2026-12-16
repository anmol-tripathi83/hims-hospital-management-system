import { Router } from 'express';
import {
  getPatients,
  getPatientById,
  createPatient,
  updatePatient,
} from '../controllers/patientController';
import { protect, authorize } from '../middleware/authMiddleware';

const router = Router();

router.use(protect);

router.get('/', getPatients);
router.get('/:id', getPatientById);
router.post('/', authorize('ADMIN', 'RECEPTION'), createPatient);
router.put('/:id', authorize('ADMIN', 'RECEPTION'), updatePatient);

export default router;