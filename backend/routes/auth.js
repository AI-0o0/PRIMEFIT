const express = require('express');
const { rateLimit } = require('express-rate-limit');
const User = require('../models/User');
const {
  hashPassword,
  verifyPassword,
  signToken,
  setAuthCookie,
  clearAuthCookie,
  publicUser,
  optionalAuth
} = require('../auth');

const router = express.Router();
const EMAIL = /^\S+@\S+\.\S+$/;

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts. Please try again later.' }
});

function clean(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function passwordProblem(password) {
  if (typeof password !== 'string' || password.length < 8) {
    return 'Password must be at least 8 characters.';
  }
  if (Buffer.byteLength(password, 'utf8') > 72) {
    return 'Password is too long.';
  }
  return '';
}

router.post('/signup', authLimiter, async function (req, res) {
  const body = req.body || {};
  const name = clean(body.name);
  const email = clean(body.email).toLowerCase();
  const password = body.password;

  if (!name) return res.status(400).json({ error: 'Enter your full name.' });
  if (!EMAIL.test(email)) {
    return res.status(400).json({ error: 'Enter a valid email address.' });
  }
  const problem = passwordProblem(password);
  if (problem) return res.status(400).json({ error: problem });

  if (await User.exists({ email })) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  // The role is always customer; a role sent by the client is ignored.
  const user = await User.create({
    name,
    email,
    passwordHash: await hashPassword(password),
    role: 'customer'
  });

  setAuthCookie(res, signToken(user));
  res.status(201).json({ user: publicUser(user) });
});

router.post('/login', authLimiter, async function (req, res) {
  const body = req.body || {};
  const email = clean(body.email).toLowerCase();
  const password = body.password;

  const user = EMAIL.test(email) && typeof password === 'string'
    ? await User.findOne({ email }).select('+passwordHash')
    : null;

  if (!user || !await verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }
  if (user.isActive === false) {
    return res.status(403).json({ error: 'This account has been disabled.' });
  }

  setAuthCookie(res, signToken(user));
  res.json({ user: publicUser(user) });
});

router.post('/logout', function (req, res) {
  clearAuthCookie(res);
  res.json({ ok: true });
});

router.get('/me', optionalAuth, function (req, res) {
  res.json({ user: req.user ? publicUser(req.user) : null });
});

module.exports = router;
