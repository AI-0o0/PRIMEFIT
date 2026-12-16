const mongoose = require('mongoose');

const ROLES = ['customer', 'support', 'admin', 'super_admin'];

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    match: /^\S+@\S+\.\S+$/
  },
  passwordHash: { type: String, required: true, select: false },
  phone: { type: String, trim: true, maxlength: 30, default: '' },
  address: { type: String, trim: true, maxlength: 200, default: '' },
  city: { type: String, trim: true, maxlength: 80, default: '' },
  role: { type: String, enum: ROLES, default: 'customer', required: true },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

const User = mongoose.model('User', userSchema);
User.ROLES = ROLES;
module.exports = User;
