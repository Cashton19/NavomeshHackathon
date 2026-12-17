import { Router } from 'express';
import mongoose from 'mongoose';
import { requireAuth } from '../middleware/authMiddleware.js';
import { Maintenance } from '../models/Maintenance.js';
import { Tree } from '../models/Tree.js';

const router = Router();
const VALID_ACTIVITIES = new Set(['watering', 'fertilization', 'pruning', 'pest-control']);

// Public global maintenance records for Dashboard aggregation
router.get('/', async (req, res, next) => {
  try {
    const records = await Maintenance.find({})
      .select('treeId treeSpecies activityType maintenanceDate status completed createdAt')
      .sort({ createdAt: -1 });
    return res.json(records);
  } catch (error) {
    return next(error);
  }
});

// User-scoped maintenance logs and scheduled bookings
router.get('/mine', requireAuth, async (req, res, next) => {
  try {
    const records = await Maintenance.find({ userId: req.user._id }).sort({ createdAt: -1 });
    return res.json({ records });
  } catch (error) {
    return next(error);
  }
});

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const treeId = String(req.body?.treeId || '').trim();
    const activityType = String(req.body?.activityType || '').trim();
    const maintenanceDate = String(req.body?.maintenanceDate || '').trim();
    const notes = String(req.body?.notes || '').trim();

    if (!mongoose.isValidObjectId(treeId)) {
      return res.status(400).json({ message: 'Valid treeId is required.' });
    }
    if (!VALID_ACTIVITIES.has(activityType)) {
      return res.status(400).json({ message: 'Invalid maintenance activity type.' });
    }
    if (!maintenanceDate) {
      return res.status(400).json({ message: 'Maintenance date is required.' });
    }

    const tree = await Tree.findOne({ _id: treeId, userId: req.user._id });
    if (!tree) {
      return res.status(404).json({ message: 'Tree not found for this account.' });
    }

    const record = await Maintenance.create({
      userId: req.user._id,
      treeId: tree._id,
      treeSpecies: tree.species,
      activityType,
      maintenanceDate,
      notes,
      status: 'completed',
      completed: true,
      paymentStatus: 'none',
      cancellable: false,
    });

    return res.status(201).json({ record });
  } catch (error) {
    return next(error);
  }
});

export default router;
