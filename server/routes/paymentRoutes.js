import { Router } from 'express';
import mongoose from 'mongoose';
import Stripe from 'stripe';
import { requireAuth } from '../middleware/authMiddleware.js';
import { Maintenance } from '../models/Maintenance.js';
import { Tree } from '../models/Tree.js';

const router = Router();
const VALID_ACTIVITIES = new Set(['watering', 'fertilization', 'pruning', 'pest-control']);

function getStripe() {
  if (!process.env.STRIPE_SECRET_KEY) return null;
  return new Stripe(process.env.STRIPE_SECRET_KEY);
}

router.post('/create-checkout-session', requireAuth, async (req, res, next) => {
  let record;
  try {
    const stripe = getStripe();
    if (!stripe) {
      return res.status(503).json({ message: 'Stripe Checkout is not configured (missing STRIPE_SECRET_KEY).' });
    }

    const treeId = String(req.body?.treeId || '').trim();
    const activityType = String(req.body?.activityType || '').trim();
    const maintenanceDate = String(req.body?.maintenanceDate || '').trim();
    const notes = String(req.body?.notes || '').trim();
    const amountCents = Number(req.body?.amountCents);

    if (!mongoose.isValidObjectId(treeId)) return res.status(400).json({ message: 'Valid treeId is required.' });
    if (!VALID_ACTIVITIES.has(activityType)) return res.status(400).json({ message: 'Invalid maintenance activity type.' });
    if (!maintenanceDate) return res.status(400).json({ message: 'Maintenance date is required.' });
    if (!Number.isSafeInteger(amountCents) || amountCents < 50 || amountCents > 1_000_000) {
      return res.status(400).json({ message: 'amountCents must be an integer between 50 and 1000000.' });
    }

    const tree = await Tree.findOne({ _id: treeId, userId: req.user._id });
    if (!tree) return res.status(404).json({ message: 'Tree not found for this account.' });
    const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/$/, '');

    record = await Maintenance.create({
      userId: req.user._id,
      treeId: tree._id,
      treeSpecies: tree.species,
      activityType,
      maintenanceDate,
      notes,
      status: 'scheduled',
      completed: false,
      paymentStatus: 'pending',
      cancellable: true,
      amountCents,
    });

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: [{
        quantity: 1,
        price_data: {
          currency: 'usd',
          unit_amount: amountCents,
          product_data: { name: `${activityType.replace('-', ' ')} maintenance`, description: `${tree.species} tree · ${maintenanceDate}` },
        },
      }],
      client_reference_id: String(req.user._id),
      metadata: { maintenanceId: String(record._id), userId: String(req.user._id) },
      success_url: `${clientUrl}/?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${clientUrl}/?checkout=cancelled`,
    });

    record.stripeSessionId = session.id;
    await record.save();
    return res.status(201).json({ url: session.url, sessionId: session.id });
  } catch (error) {
    if (record?._id) await Maintenance.deleteOne({ _id: record._id, paymentStatus: 'pending' }).catch(() => {});
    return next(error);
  }
});

router.get('/verify-session', requireAuth, async (req, res, next) => {
  try {
    const stripe = getStripe();
    if (!stripe) return res.status(503).json({ message: 'Stripe Checkout is not configured (missing STRIPE_SECRET_KEY).' });

    const sessionId = String(req.query.session_id || '').trim();
    if (!sessionId || !sessionId.startsWith('cs_')) return res.status(400).json({ message: 'A valid session_id is required.' });

    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (session.metadata?.userId !== String(req.user._id)) {
      return res.status(404).json({ message: 'Checkout session not found for this account.' });
    }

    const record = await Maintenance.findOne({
      _id: session.metadata.maintenanceId,
      userId: req.user._id,
      stripeSessionId: session.id,
    });
    if (!record) return res.status(404).json({ message: 'Maintenance payment record not found.' });

    if (session.payment_status === 'paid' && record.paymentStatus !== 'paid') {
      record.paymentStatus = 'paid';
      await record.save();
    }

    return res.json({
      verified: session.payment_status === 'paid',
      paymentStatus: record.paymentStatus,
      maintenanceId: record._id,
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
