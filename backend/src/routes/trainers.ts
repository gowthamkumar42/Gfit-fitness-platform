import { Router } from 'express';
import { protect } from '../middleware/auth';
import {
  getTrainers,
  hireTrainer,
  releaseTrainer,
  getTrainerClients,
  getDirectMessages,
  sendDirectMessage,
  updateTrainerProfile,
} from '../controllers/trainerController';

const router = Router();

router.use(protect);

router.get('/', getTrainers);
router.put('/profile', updateTrainerProfile);
router.post('/hire', hireTrainer);
router.post('/release', releaseTrainer);
router.get('/clients', getTrainerClients);
router.get('/messages/:trainerClientId', getDirectMessages);
router.post('/messages/:trainerClientId', sendDirectMessage);

export default router;
