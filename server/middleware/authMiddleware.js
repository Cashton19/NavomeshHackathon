import { Session } from '../models/Session.js';
import { User } from '../models/User.js';
import { hashSessionToken } from '../utils/security.js';

export function extractBearerToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token || null;
}

/**
 * Verify Bearer session token against MongoDB Session + User collections.
 */
export async function requireAuth(req, res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      return res.status(401).json({ message: 'Authentication required. Missing Bearer token.' });
    }

    const tokenHash = hashSessionToken(token);
    const session = await Session.findOne({
      tokenHash,
      expiresAt: { $gt: new Date() },
    });

    if (!session) {
      return res.status(401).json({ message: 'Session invalid or expired. Please sign in again.' });
    }

    const user = await User.findById(session.userId).select('-passwordHash');
    if (!user) {
      return res.status(401).json({ message: 'User account not found.' });
    }

    req.user = user;
    req.sessionTokenHash = tokenHash;
    return next();
  } catch (error) {
    return next(error);
  }
}
