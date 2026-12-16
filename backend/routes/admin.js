const express = require('express');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const { requireRole, hashPassword } = require('../auth');

const router = express.Router();
const LOW_STOCK_THRESHOLD = 5;
const ORDER_STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];
const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

function clean(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return year + '-' + month + '-' + day;
}

function startOfToday() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

function recentOrderView(order) {
  return {
    id: String(order._id),
    fullName: order.fullName,
    email: order.email,
    phone: order.phone,
    city: order.city,
    totalPrice: order.totalPrice,
    status: order.status || 'pending',
    createdAt: order.createdAt,
    itemCount: order.items.reduce(function (sum, item) {
      return sum + (item.quantity || 0);
    }, 0)
  };
}

router.get('/stats', requireRole('admin', 'support'), async function (req, res) {
  const today = startOfToday();
  const chartStart = new Date(today);
  chartStart.setDate(chartStart.getDate() - 29);

  const [
    statusRows,
    ordersToday,
    recentOrders,
    windowOrders,
    totalProducts,
    registeredUsers,
    lowStock
  ] = await Promise.all([
    Order.aggregate([
      { $group: { _id: { $ifNull: ['$status', 'pending'] }, count: { $sum: 1 } } }
    ]),
    Order.countDocuments({ createdAt: { $gte: today } }),
    Order.find().sort({ createdAt: -1 }).limit(8),
    Order.find({ createdAt: { $gte: chartStart } }).select('createdAt totalPrice status'),
    Product.countDocuments(),
    User.countDocuments({ role: 'customer' }),
    Product.find({ stock: { $lte: LOW_STOCK_THRESHOLD } })
      .sort({ stock: 1, name: 1 })
      .limit(10)
      .select('name category price stock image')
  ]);

  const statusCounts = {};
  for (const status of ORDER_STATUSES) statusCounts[status] = 0;
  let totalOrders = 0;
  for (const row of statusRows) {
    statusCounts[row._id] = row.count;
    totalOrders += row.count;
  }

  const days = [];
  for (let index = 0; index < 30; index += 1) {
    const day = new Date(chartStart);
    day.setDate(chartStart.getDate() + index);
    days.push({ date: dateKey(day), orders: 0, revenue: 0 });
  }
  const byDate = new Map(days.map(function (day) { return [day.date, day]; }));
  for (const order of windowOrders) {
    const day = byDate.get(dateKey(order.createdAt));
    if (!day) continue;
    day.orders += 1;
    if ((order.status || 'pending') !== 'cancelled') {
      day.revenue += Number(order.totalPrice) || 0;
    }
  }

  const recent = recentOrders.map(recentOrderView);
  const common = {
    role: req.user.role,
    generatedAt: new Date().toISOString(),
    statusCounts,
    recentOrders: recent
  };

  // Support gets an orders-focused view. Aggregate revenue is not even queried
  // or included in the response payload.
  if (req.user.role === 'support') {
    return res.json({
      ...common,
      view: 'orders',
      kpis: {
        ordersToday,
        totalOrders,
        pendingOrders: statusCounts.pending || 0,
        deliveredOrders: statusCounts.delivered || 0
      },
      ordersChart: days.map(function (day) {
        return { date: day.date, orders: day.orders };
      })
    });
  }

  const revenueRows = await Order.aggregate([
    { $match: { status: { $ne: 'cancelled' } } },
    { $group: { _id: null, total: { $sum: '$totalPrice' } } }
  ]);
  const totalRevenue = Math.round(((revenueRows[0] && revenueRows[0].total) || 0) * 100) / 100;

  res.json({
    ...common,
    view: 'full',
    kpis: {
      totalRevenue,
      ordersToday,
      totalProducts,
      registeredUsers,
      totalOrders,
      pendingOrders: statusCounts.pending || 0
    },
    revenueChart: days.map(function (day) {
      return { date: day.date, revenue: Math.round(day.revenue * 100) / 100 };
    }),
    ordersChart: days.map(function (day) {
      return { date: day.date, orders: day.orders };
    }),
    lowStockThreshold: LOW_STOCK_THRESHOLD,
    lowStock: lowStock.map(function (product) {
      return {
        id: String(product._id),
        name: product.name,
        category: product.category,
        price: product.price,
        stock: product.stock,
        image: product.image
      };
    })
  });
});

// Users & Roles -------------------------------------------------------------

function adminUserView(user, orderCount) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive !== false,
    createdAt: user.createdAt,
    orderCount: orderCount == null ? 0 : orderCount
  };
}

async function userOrderCount(userId) {
  return Order.countDocuments({ user: userId });
}

// Admin and super_admin can view the directory; support is not allowed.
router.get('/users', requireRole('admin'), async function (req, res) {
  const users = await User.find()
    .sort({ createdAt: -1 })
    .select('name email role isActive createdAt');
  const ids = users.map(function (user) { return user._id; });
  const orderRows = ids.length
    ? await Order.aggregate([
        { $match: { user: { $in: ids } } },
        { $group: { _id: '$user', count: { $sum: 1 } } }
      ])
    : [];
  const counts = new Map(orderRows.map(function (row) {
    return [String(row._id), row.count];
  }));
  res.json(users.map(function (user) {
    return adminUserView(user, counts.get(String(user._id)) || 0);
  }));
});

// Creating staff accounts is super_admin only. It never changes the caller's
// session or sets an auth cookie for the new account.
router.post('/users', requireRole('super_admin'), async function (req, res) {
  const body = req.body || {};
  const name = clean(body.name);
  const email = clean(body.email).toLowerCase();
  const password = body.password;
  const role = clean(body.role);

  if (!name) return res.status(400).json({ error: 'Enter a full name.' });
  if (!EMAIL_PATTERN.test(email)) {
    return res.status(400).json({ error: 'Enter a valid email address.' });
  }
  if (!User.ROLES.includes(role)) {
    return res.status(400).json({ error: 'Choose a valid role: ' + User.ROLES.join(', ') + '.' });
  }
  if (typeof password !== 'string' || password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters.' });
  }
  if (Buffer.byteLength(password, 'utf8') > 72) {
    return res.status(400).json({ error: 'Password is too long.' });
  }
  if (await User.exists({ email })) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const user = await User.create({
    name,
    email,
    passwordHash: await hashPassword(password),
    role,
    isActive: true
  });
  res.status(201).json(adminUserView(user, 0));
});

router.put('/users/:id/role', requireRole('super_admin'), async function (req, res) {
  const body = req.body || {};
  const role = clean(body.role);
  if (!User.ROLES.includes(role)) {
    return res.status(400).json({ error: 'Choose a valid role: ' + User.ROLES.join(', ') + '.' });
  }
  if (!mongoose.isObjectIdOrHexString(req.params.id)) {
    return res.status(404).json({ error: 'User not found.' });
  }
  const target = await User.findById(req.params.id);
  if (!target) return res.status(404).json({ error: 'User not found.' });

  if (String(target._id) === String(req.user._id)) {
    if (role !== target.role) {
      let isLastSuperAdmin = false;
      if (target.role === 'super_admin' && target.isActive !== false) {
        const activeSuperAdmins = await User.countDocuments({
          role: 'super_admin',
          isActive: { $ne: false }
        });
        isLastSuperAdmin = activeSuperAdmins <= 1;
      }
      return res.status(400).json({
        error: isLastSuperAdmin
          ? 'You cannot demote the last remaining super_admin (your own account).'
          : 'You cannot change or demote your own role.'
      });
    }
    return res.json(adminUserView(target, await userOrderCount(target._id)));
  }

  if (target.role === 'super_admin' && role !== 'super_admin' && target.isActive !== false) {
    const activeSuperAdmins = await User.countDocuments({
      role: 'super_admin',
      isActive: { $ne: false }
    });
    if (activeSuperAdmins <= 1) {
      return res.status(400).json({ error: 'You cannot demote the last remaining super_admin.' });
    }
  }

  target.role = role;
  await target.save();
  res.json(adminUserView(target, await userOrderCount(target._id)));
});

router.put('/users/:id/active', requireRole('super_admin'), async function (req, res) {
  const body = req.body || {};
  let value = null;
  if (typeof body.isActive === 'boolean') value = body.isActive;
  else if (typeof body.active === 'boolean') value = body.active;
  if (value === null) {
    return res.status(400).json({ error: 'Send isActive as true or false.' });
  }
  if (!mongoose.isObjectIdOrHexString(req.params.id)) {
    return res.status(404).json({ error: 'User not found.' });
  }
  const target = await User.findById(req.params.id);
  if (!target) return res.status(404).json({ error: 'User not found.' });

  if (String(target._id) === String(req.user._id) && value === false) {
    let isLastSuperAdmin = false;
    if (target.role === 'super_admin' && target.isActive !== false) {
      const activeSuperAdmins = await User.countDocuments({
        role: 'super_admin',
        isActive: { $ne: false }
      });
      isLastSuperAdmin = activeSuperAdmins <= 1;
    }
    return res.status(400).json({
      error: isLastSuperAdmin
        ? 'You cannot disable the last remaining super_admin (your own account).'
        : 'You cannot disable your own account.'
    });
  }
  if (target.role === 'super_admin' && value === false && target.isActive !== false) {
    const activeSuperAdmins = await User.countDocuments({
      role: 'super_admin',
      isActive: { $ne: false }
    });
    if (activeSuperAdmins <= 1) {
      return res.status(400).json({ error: 'You cannot disable the last remaining super_admin.' });
    }
  }

  target.isActive = value;
  await target.save();
  res.json(adminUserView(target, await userOrderCount(target._id)));
});

module.exports = router;
module.exports.clean = clean;
