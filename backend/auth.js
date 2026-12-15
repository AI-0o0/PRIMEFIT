const crypto = require('crypto');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('./models/User');

const COOKIE_NAME = 'primefit_token';
const TOKEN_DAYS = 7;
const BCRYPT_ROUNDS = 12;
const ROLES = ['customer', 'support', 'admin', 'super_admin'];

let ephemeralSecret = null;

// Dev fallback: keep working without JWT_SECRET, but make it clear that
// login sessions will not survive a server restart.
function ensureJwtSecret() {
  const configured = process.env.JWT_SECRET;
  if (configured && configured.trim()) return configured.trim();
  if (!ephemeralSecret) {
    ephemeralSecret = crypto.randomBytes(32).toString('hex');
    console.warn(
      'Warning: JWT_SECRET is missing. Using an ephemeral random secret for this session; ' +
      'sessions will reset on every server restart. Set JWT_SECRET in .env for stable sessions ' +
      '(and always in production).'
    );
  }
  return ephemeralSecret;
}

function secretKey() {
  return ensureJwtSecret();
}

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: TOKEN_DAYS * 24 * 60 * 60 * 1000,
    path: '/'
  };
}

function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

function verifyPassword(password, passwordHash) {
  return bcrypt.compare(password, passwordHash);
}

function signToken(user) {
  return jwt.sign({ sub: String(user._id), role: user.role }, secretKey(), {
    expiresIn: TOKEN_DAYS + 'd'
  });
}

function setAuthCookie(res, token) {
  res.cookie(COOKIE_NAME, token, cookieOptions());
}

function clearAuthCookie(res) {
  const options = cookieOptions();
  delete options.maxAge;
  res.clearCookie(COOKIE_NAME, options);
}

function publicUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    phone: user.phone || '',
    address: user.address || '',
    city: user.city || '',
    role: user.role,
    isActive: user.isActive !== false
  };
}

// Return the logged-in user from the httpOnly cookie, or null.
async function userFromRequest(req) {
  const token = req.cookies && req.cookies[COOKIE_NAME];
  if (!token) return null;
  let payload;
  try {
    payload = jwt.verify(token, secretKey());
  } catch (error) {
    return null;
  }
  if (!payload || !payload.sub || !mongoose.isObjectIdOrHexString(payload.sub)) {
    return null;
  }
  const user = await User.findById(payload.sub);
  // Disabled accounts lose access immediately, including existing cookies.
  if (!user || user.isActive === false) return null;
  return user;
}

async function optionalAuth(req, res, next) {
  try {
    req.user = await userFromRequest(req);
  } catch (error) {
    req.user = null;
  }
  next();
}

// Make requireAuth / requireRole usable even without optionalAuth running first.
async function loadUser(req) {
  if (req.user === undefined) {
    try {
      req.user = await userFromRequest(req);
    } catch (error) {
      req.user = null;
    }
  }
  return req.user;
}

async function requireAuth(req, res, next) {
  const user = await loadUser(req);
  if (!user) return res.status(401).json({ error: 'Please log in.' });
  next();
}

function requireRole(...roles) {
  return async function (req, res, next) {
    const user = await loadUser(req);
    if (!user) return res.status(401).json({ error: 'Please log in.' });
    // The super admin always passes every role check.
    if (user.role !== 'super_admin' && !roles.includes(user.role)) {
      return res.status(403).json({ error: 'You do not have permission to do that.' });
    }
    next();
  };
}

// Staff access (both admin tiers). Kept for the product/order route comments.
const requireAdmin = requireRole('super_admin', 'admin');

module.exports = {
  COOKIE_NAME,
  ROLES,
  ensureJwtSecret,
  hashPassword,
  verifyPassword,
  signToken,
  setAuthCookie,
  clearAuthCookie,
  publicUser,
  optionalAuth,
  requireAuth,
  requireRole,
  requireAdmin
};
