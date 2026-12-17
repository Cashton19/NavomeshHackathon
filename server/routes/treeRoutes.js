import { Router } from 'express';
import mongoose from 'mongoose';
import { requireAuth } from '../middleware/authMiddleware.js';
import { Tree } from '../models/Tree.js';

const router = Router();
const VALID_STATUSES = new Set(['alive', 'needs-care', 'dead']);

// Public global tree records for Dashboard aggregation
router.get('/', async (req, res, next) => {
  try {
    const trees = await Tree.find({})
      .select('species plantedDate locationName coordinates status description createdAt')
      .sort({ createdAt: -1 });
    return res.json(trees);
  } catch (error) {
    return next(error);
  }
});

// User-scoped trees for Register, Maintenance, Location, and Tree Details
router.get('/mine', requireAuth, async (req, res, next) => {
  try {
    const trees = await Tree.find({ userId: req.user._id }).sort({ createdAt: -1 });
    return res.json({ trees });
  } catch (error) {
    return next(error);
  }
});

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const species = String(req.body?.species || '').trim();
    const plantedDate = String(req.body?.plantedDate || '').trim();
    const locationName = String(req.body?.locationName || '').trim();
    const status = String(req.body?.status || 'alive').trim();
    const description = String(req.body?.description || '').trim();
    const lat = Number(req.body?.coordinates?.lat);
    const lng = Number(req.body?.coordinates?.lng);

    if (!species || !plantedDate || !locationName) {
      return res.status(400).json({ message: 'Species, planted date, and planting location are required.' });
    }
    if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
      return res.status(400).json({ message: 'Valid latitude (-90..90) and longitude (-180..180) are required.' });
    }
    if (!VALID_STATUSES.has(status)) {
      return res.status(400).json({ message: 'Invalid tree status.' });
    }

    const tree = await Tree.create({
      userId: req.user._id,
      species,
      plantedDate,
      locationName,
      coordinates: { lat, lng },
      status,
      description,
    });

    return res.status(201).json({ tree });
  } catch (error) {
    return next(error);
  }
});

router.patch('/:id', requireAuth, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid tree ID.' });
    }

    const status = String(req.body?.status || '').trim();
    if (!VALID_STATUSES.has(status)) {
      return res.status(400).json({ message: 'Status must be alive, needs-care, or dead.' });
    }

    const tree = await Tree.findOneAndUpdate(
      { _id: id, userId: req.user._id },
      { status },
      { new: true }
    );

    if (!tree) {
      return res.status(404).json({ message: 'Tree not found for this account.' });
    }

    return res.json({ tree });
  } catch (error) {
    return next(error);
  }
});

export default router;
