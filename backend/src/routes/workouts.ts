import { Router } from 'express';
import { protect } from '../middleware/auth';
import {
  getWorkouts, getMyWorkouts, getWorkout, createWorkout, updateWorkout, deleteWorkout, getWorkoutPlan
} from '../controllers/workoutController';

const router = Router();

router.use(protect);

router.get('/plan', getWorkoutPlan);
router.get('/my', getMyWorkouts);
router.get('/', getWorkouts);
router.get('/:id', getWorkout);
router.post('/', createWorkout);
router.put('/:id', updateWorkout);
router.delete('/:id', deleteWorkout);

export default router;
