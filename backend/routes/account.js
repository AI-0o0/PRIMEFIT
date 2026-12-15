const express = require('express');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const User = require('../models/User');
const {
  requireAuth,
  publicUser,
  hashPassword,
  verifyPassword
} = require('../auth');
const { cancelOrderAndRestoreStock } = require('../orderStock');

const router = express.Router();
const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;
const PROFILE_FIELDS = ['name', 'phone', 'address', 'city'];
const PROFILE_LIMITS = { name: 80, phone: 30, address: 200, city: 80 };
const CANCELLABLE_STATUSES = ['pending', 'confirmed'];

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

// Every order query is scoped by the authenticated cookie user. No user id is
// accepted from the client, so guests and other customers' orders stay hidden.
router.get('/orders', requireAuth, async function (req, res) {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json(orders);
});

router.put('/orders/:id/cancel', requireAuth, async function (req, res) {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) {
    return res.status(404).json({ error: 'Order not found.' });
  }
  // Ownership is part of the lookup: another user's order is indistinguishable
  // from a missing order and therefore returns the same 404.
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  if (!CANCELLABLE_STATUSES.includes(order.status || 'pending')) {
    return res.status(409).json({
      error: 'Only pending or confirmed orders can be cancelled.'
    });
  }
  await cancelOrderAndRestoreStock(order);
  res.json(order);
});

router.put('/profile', requireAuth, async function (req, res) {
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return res.status(400).json({ error: 'Profile data is required.' });
  }
  const allowed = [...PROFILE_FIELDS, 'email', 'currentPassword'];
  const unknown = Object.keys(body).filter(function (key) { return !allowed.includes(key); });
  if (unknown.length) {
    return res.status(400).json({ error: 'Unknown profile field: ' + unknown.join(', ') + '.' });
  }

  const providedFields = PROFILE_FIELDS.filter(function (field) {
    return Object.prototype.hasOwnProperty.call(body, field);
  });
  const emailProvided = Object.prototype.hasOwnProperty.call(body, 'email');
  if (!providedFields.length && !emailProvided) {
    return res.status(400).json({ error: 'Profile data is required.' });
  }

  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!user) return res.status(404).json({ error: 'Account not found.' });

  for (const field of providedFields) {
    if (typeof body[field] !== 'string') {
      return res.status(400).json({ error: field + ' must be text.' });
    }
    const value = body[field].trim();
    if (field === 'name' && !value) {
      return res.status(400).json({ error: 'Enter your full name.' });
    }
    if (value.length > PROFILE_LIMITS[field]) {
      return res.status(400).json({
        error: field + ' must be ' + PROFILE_LIMITS[field] + ' characters or fewer.'
      });
    }
    user[field] = value;
  }

  if (emailProvided) {
    if (typeof body.email !== 'string') {
      return res.status(400).json({ error: 'Enter a valid email address.' });
    }
    const email = clean(body.email).toLowerCase();
    if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
      return res.status(400).json({ error: 'Enter a valid email address.' });
    }
    if (email !== user.email) {
      if (typeof body.currentPassword !== 'string' || !body.currentPassword) {
        return res.status(400).json({
          error: 'Enter your current password to change your email.'
        });
      }
      if (!await verifyPassword(body.currentPassword, user.passwordHash)) {
        return res.status(401).json({ error: 'Current password is incorrect.' });
      }
      if (await User.exists({ email, _id: { $ne: user._id } })) {
        return res.status(409).json({ error: 'An account with this email already exists.' });
      }
      user.email = email;
    }
  }

  await user.save();
  res.json({ user: publicUser(user) });
});

router.put('/password', requireAuth, async function (req, res) {
  const body = req.body || {};
  const currentPassword = body.currentPassword;
  const newPassword = body.newPassword;
  const confirmPassword = body.confirmPassword;

  if (typeof currentPassword !== 'string' || !currentPassword) {
    return res.status(400).json({ error: 'Enter your current password.' });
  }
  const problem = passwordProblem(newPassword);
  if (problem) return res.status(400).json({ error: problem });
  if (newPassword !== confirmPassword) {
    return res.status(400).json({ error: 'New passwords do not match.' });
  }

  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!user) return res.status(404).json({ error: 'Account not found.' });
  if (!await verifyPassword(currentPassword, user.passwordHash)) {
    return res.status(401).json({ error: 'Current password is incorrect.' });
  }

  user.passwordHash = await hashPassword(newPassword);
  await user.save();
  // The existing JWT remains valid, so the current session stays logged in.
  res.json({ user: publicUser(user) });
});

module.exports = router;
