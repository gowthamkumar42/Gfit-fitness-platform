import { Router } from 'express';
import { protect } from '../middleware/auth';
import {
  logWorkout, getWorkoutLogs, deleteWorkoutLog,
  logWeight, getWeightLogs, deleteWeightLog, getAnalytics
} from '../controllers/logController';

const router = Router();

router.use(protect);

router.post('/workout', logWorkout);
router.get('/workout', getWorkoutLogs);
router.delete('/workout/:id', deleteWorkoutLog);

router.post('/weight', logWeight);
router.get('/weight', getWeightLogs);
router.delete('/weight/:id', deleteWeightLog);

router.get('/analytics', getAnalytics);

export default router;
