import { Router } from 'express';
import { getDashboardSummary } from '../controllers/dashboardController';
import { protect } from '../middleware/authMiddleware';

const router = Router();

router.use(protect);
router.get('/', getDashboardSummary);

export default router;