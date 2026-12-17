import { Router } from 'express';
import { extractBearerToken, requireAuth } from '../middleware/authMiddleware.js';
import { Session } from '../models/Session.js';
import { User } from '../models/User.js';
import {
  createSessionTokenPair,
  hashPassword,
  hashSessionToken,
  verifyPassword,
} from '../utils/security.js';

const router = Router();
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function formatUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
  };
}

async function issueSession(userId) {
  const { token, tokenHash, expiresAt } = createSessionTokenPair();
  await Session.create({ userId, tokenHash, expiresAt });
  return token;
}

router.post('/register', async (req, res, next) => {
  try {
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!name) {
      return res.status(400).json({ message: 'Full name is required.' });
    }
    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({ message: 'Please provide a valid email address.' });
    }
    if (password.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters long.' });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const passwordHash = await hashPassword(password);
    const user = await User.create({ name, email, passwordHash });
    const token = await issueSession(user._id);

    return res.status(201).json({
      token,
      user: formatUser(user),
    });
  } catch (error) {
    return next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!EMAIL_REGEX.test(email) || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const isValid = await verifyPassword(password, user.passwordHash);
    if (!isValid) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const token = await issueSession(user._id);
    return res.json({
      token,
      user: formatUser(user),
    });
  } catch (error) {
    return next(error);
  }
});

router.get('/me', requireAuth, (req, res) => {
  return res.json({ user: formatUser(req.user) });
});

router.post('/logout', async (req, res, next) => {
  try {
    const token = extractBearerToken(req);
    if (token) {
      await Session.deleteOne({ tokenHash: hashSessionToken(token) });
    }
    return res.json({ message: 'Signed out' });
  } catch (error) {
    return next(error);
  }
});

export default router;
