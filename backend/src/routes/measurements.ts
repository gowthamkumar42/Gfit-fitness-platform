import { Router } from 'express';
import { addMeasurement, getMeasurements, deleteMeasurement } from '../controllers/measurementController';

const router = Router();

// Inline auth check matching the pattern of other routes
import { protect } from '../middleware/auth';

router.post('/', protect, addMeasurement);
router.get('/', protect, getMeasurements);
router.delete('/:id', protect, deleteMeasurement);

export default router;
