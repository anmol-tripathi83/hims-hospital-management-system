import { Router } from 'express';
import {
  getBills,
  getBillById,
  createBill,
  addBillItem,
  recordPayment,
} from '../controllers/billingController';
import { protect, authorize } from '../middleware/authMiddleware';

const router = Router();

router.use(protect);

router.get('/', getBills);
router.get('/:id', getBillById);
router.post('/', authorize('ADMIN', 'RECEPTION'), createBill);
router.post('/:id/items', authorize('ADMIN', 'RECEPTION'), addBillItem);
router.post('/:id/payments', authorize('ADMIN', 'RECEPTION'), recordPayment);

export default router;