import { Router } from 'express';
import { addNutritionLog, getNutritionLogs, deleteNutritionLog, searchFoods, getWeeklyNutrition, scanFoodImage } from '../controllers/nutritionController';
import { protect } from '../middleware/auth';

const router = Router();

router.use(protect);
router.post('/scan', scanFoodImage);
router.get('/foods', searchFoods);
router.get('/weekly', getWeeklyNutrition);
router.get('/', getNutritionLogs);
router.post('/', addNutritionLog);
router.delete('/:id', deleteNutritionLog);

export default router;
