import { Router } from 'express';
import { protect } from '../middleware/auth';
import {
  createCheckoutSession, handleWebhook, getSubscriptionStatus, createPortalSession
} from '../controllers/stripeController';

const router = Router();

// Webhook — no auth, raw body
router.post('/webhook', handleWebhook);

// Protected routes
router.use(protect);
router.post('/checkout', createCheckoutSession);
router.get('/status', getSubscriptionStatus);
router.post('/portal', createPortalSession);

export default router;
