const express = require('express');
const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const { requireRole } = require('../auth');

const router = express.Router();
const LOW_STOCK_THRESHOLD = 5;
const ORDER_STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];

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

module.exports = router;
module.exports.clean = clean;
