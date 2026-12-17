import { Router } from 'express';
import mongoose from 'mongoose';
import Stripe from 'stripe';
import { requireAuth } from '../middleware/authMiddleware.js';
import { Maintenance } from '../models/Maintenance.js';
import { Tree } from '../models/Tree.js';

const router = Router();
const SERVICE_PRICES_CENTS = Object.freeze({
  watering: 1000,
  fertilization: 1800,
  pruning: 2200,
  'pest-control': 2500,
});

function getStripe() {
  if (!process.env.STRIPE_SECRET_KEY) return null;
  return new Stripe(process.env.STRIPE_SECRET_KEY);
}

function clientReturnUrl(payment) {
  const url = new URL(process.env.CLIENT_URL || 'http://localhost:5173/NavomeshHackathon/');
  url.searchParams.set('tab', 'maintenance-tracking');
  url.searchParams.set('payment', payment);
  return url.toString();
}

async function markSessionPaid(session) {
  if (session.payment_status !== 'paid' || !session.metadata?.userId) return [];

  let maintenanceIds;
  try {
    maintenanceIds = JSON.parse(session.metadata.maintenanceIds || '[]');
  } catch {
    return [];
  }
  if (!Array.isArray(maintenanceIds) || maintenanceIds.some((id) => !mongoose.isValidObjectId(id))) return [];

  const records = await Maintenance.find({
    _id: { $in: maintenanceIds },
    userId: session.metadata.userId,
    stripeSessionId: session.id,
  });
  if (records.length !== maintenanceIds.length) return [];

  for (const record of records) {
    record.paymentStatus = 'paid';
    await record.save();
  }
  return records;
}

router.post('/create-checkout-session', requireAuth, async (req, res, next) => {
  let records = [];
  try {
    const stripe = getStripe();
    if (!stripe) {
      return res.status(503).json({ message: 'Stripe Checkout is not configured (missing STRIPE_SECRET_KEY).' });
    }

    const treeId = String(req.body?.treeId || '').trim();
    const activityTypes = Array.isArray(req.body?.activityTypes)
      ? [...new Set(req.body.activityTypes.map((type) => String(type).trim()))]
      : [];
    const maintenanceDate = String(req.body?.scheduledDate || '').trim();
    const notes = String(req.body?.notes || '').trim();

    if (!mongoose.isValidObjectId(treeId)) return res.status(400).json({ message: 'Valid treeId is required.' });
    if (activityTypes.length < 1 || activityTypes.length > Object.keys(SERVICE_PRICES_CENTS).length || activityTypes.some((type) => !SERVICE_PRICES_CENTS[type])) {
      return res.status(400).json({ message: 'Select one or more valid maintenance services.' });
    }
    if (!maintenanceDate) return res.status(400).json({ message: 'Scheduled date is required.' });

    const tree = await Tree.findOne({ _id: treeId, userId: req.user._id });
    if (!tree) return res.status(404).json({ message: 'Tree not found for this account.' });

    records = await Maintenance.create(activityTypes.map((activityType) => ({
      userId: req.user._id,
      treeId: tree._id,
      treeSpecies: tree.species,
      activityType,
      maintenanceDate,
      notes,
      status: 'scheduled',
      completed: false,
      paymentStatus: 'pending',
      cancellable: false,
      amountCents: SERVICE_PRICES_CENTS[activityType],
    })));

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: activityTypes.map((activityType) => ({
        quantity: 1,
        price_data: {
          currency: 'usd',
          unit_amount: SERVICE_PRICES_CENTS[activityType],
          product_data: { name: `${activityType.replace('-', ' ')} maintenance`, description: `${tree.species} tree · ${maintenanceDate}` },
        },
      })),
      client_reference_id: String(req.user._id),
      metadata: {
        userId: String(req.user._id),
        maintenanceIds: JSON.stringify(records.map((record) => String(record._id))),
      },
      success_url: `${(process.env.API_PUBLIC_URL || 'http://localhost:5000').replace(/\/$/, '')}/api/payments/return?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: clientReturnUrl('cancelled'),
    });

    await Maintenance.updateMany({ _id: { $in: records.map((record) => record._id) } }, { stripeSessionId: session.id });
    return res.status(201).json({ url: session.url, sessionId: session.id });
  } catch (error) {
    if (records.length) {
      await Maintenance.deleteMany({ _id: { $in: records.map((record) => record._id) }, paymentStatus: 'pending' }).catch(() => {});
    }
    return next(error);
  }
});

// Stripe redirects here after payment so the server can verify and persist the result before returning to the app.
router.get('/return', async (req, res, next) => {
  try {
    const stripe = getStripe();
    if (!stripe) return res.redirect(303, clientReturnUrl('verification-unavailable'));

    const sessionId = String(req.query.session_id || '').trim();
    if (!sessionId.startsWith('cs_')) return res.redirect(303, clientReturnUrl('verification-failed'));

    const session = await stripe.checkout.sessions.retrieve(sessionId);
    const records = await markSessionPaid(session);
    if (session.payment_status === 'paid' && records.length) {
      return res.redirect(303, clientReturnUrl('success'));
    }
    return res.redirect(303, clientReturnUrl('pending'));
  } catch (error) {
    return next(error);
  }
});

// Authenticated status lookup for clients that need to refresh payment state.
router.get('/verify-session', requireAuth, async (req, res, next) => {
  try {
    const stripe = getStripe();
    if (!stripe) return res.status(503).json({ message: 'Stripe Checkout is not configured (missing STRIPE_SECRET_KEY).' });

    const sessionId = String(req.query.session_id || '').trim();
    if (!sessionId.startsWith('cs_')) return res.status(400).json({ message: 'A valid session_id is required.' });

    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (session.metadata?.userId !== String(req.user._id)) {
      return res.status(404).json({ message: 'Checkout session not found for this account.' });
    }

    const records = await markSessionPaid(session);
    return res.json({
      verified: session.payment_status === 'paid' && records.length > 0,
      paymentStatus: session.payment_status,
      maintenanceIds: records.map((record) => record._id),
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
