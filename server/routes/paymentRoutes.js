import { Router } from 'express';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

/**
 * Placeholder Stripe Checkout endpoint until STRIPE_SECRET_KEY is configured in server/.env.
 */
router.post('/create-checkout-session', requireAuth, (req, res) => {
  if (!process.env.STRIPE_SECRET_KEY) {
    return res.status(503).json({
      message: 'Stripe Checkout is not configured yet (missing STRIPE_SECRET_KEY in server/.env).',
    });
  }

  return res.status(503).json({
    message: 'Stripe SDK integration pending.',
  });
});

export default router;
