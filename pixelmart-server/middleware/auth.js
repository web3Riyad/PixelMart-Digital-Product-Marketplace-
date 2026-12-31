import { ObjectId } from 'mongodb';
import { getDb } from '../config/db.js';

function extractToken(req) {
  // 1. Authorization: Bearer <token>
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }

  // 2. Fallback: Better Auth session cookie
  const cookieHeader = req.headers.cookie;
  if (cookieHeader) {
    const cookies = cookieHeader.split(';');
    for (const part of cookies) {
      const [rawKey, ...rest] = part.trim().split('=');
      if (
        rawKey === 'better-auth.session_token' ||
        rawKey === '__Secure-better-auth.session_token'
      ) {
        const value = decodeURIComponent(rest.join('='));
        // Signed Better Auth cookie is "<token>.<hmac_signature>"
        return value.split('.')[0];
      }
    }
  }

  return null;
}

/**
 * Verifies the Better Auth session token against MongoDB `session` & `user` collections.
 * Attaches verified user identity & role to `req.user`.
 */
export async function verifyToken(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      return res.status(401).json({
        error: 'Unauthorized: missing authentication token.',
      });
    }

    const db = await getDb();
    const session = await db.collection('session').findOne({ token });
    if (!session) {
      return res.status(401).json({
        error: 'Unauthorized: invalid session token.',
      });
    }

    const expiresAt = session.expiresAt ? new Date(session.expiresAt) : null;
    if (expiresAt && expiresAt.getTime() < Date.now()) {
      return res.status(401).json({
        error: 'Unauthorized: session has expired. Please log in again.',
      });
    }

    const userFilter = ObjectId.isValid(session.userId)
      ? { $or: [{ _id: session.userId }, { _id: new ObjectId(session.userId) }] }
      : { _id: session.userId };

    const user = await db.collection('user').findOne(userFilter);
    if (!user) {
      return res.status(401).json({
        error: 'Unauthorized: user account not found.',
      });
    }

    if (user.accountStatus === 'blocked') {
      return res.status(403).json({
        error: 'Forbidden: your account has been blocked by an administrator.',
      });
    }

    req.user = {
      id: user._id.toString(),
      name: user.name || '',
      email: String(user.email || '').toLowerCase(),
      role: user.role || 'buyer',
      accountStatus: user.accountStatus || 'active',
    };

    return next();
  } catch (err) {
    console.error('Auth middleware error:', err);
    return res.status(500).json({ error: 'Authentication verification failed.' });
  }
}

export function verifyBuyer(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Unauthorized: login required.' });
  }
  if (req.user.role !== 'buyer' && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden: Buyer access required.' });
  }
  return next();
}

export function verifySeller(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Unauthorized: login required.' });
  }
  if (req.user.role !== 'seller' && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden: approved Seller access required.' });
  }
  return next();
}

export function verifyAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Unauthorized: login required.' });
  }
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden: Administrator access required.' });
  }
  return next();
}
