import { Router } from 'express';
import { protect } from '../middleware/auth';
import { getProfile, updateProfile, updateFitnessProfile, getUserStats } from '../controllers/userController';

const router = Router();

router.use(protect);

router.get('/profile', getProfile);
router.put('/profile', updateProfile);
router.put('/fitness-profile', updateFitnessProfile);
router.get('/stats', getUserStats);

export default router;
