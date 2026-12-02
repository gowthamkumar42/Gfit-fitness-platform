import { Router } from 'express';
import { protect } from '../middleware/auth';
import { chat } from '../controllers/chatController';

const router = Router();

router.use(protect);
router.post('/', chat);

export default router;
