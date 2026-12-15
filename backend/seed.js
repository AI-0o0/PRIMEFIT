const mongoose = require('mongoose');
const Category = require('./models/Category');
const Product = require('./models/Product');
const Order = require('./models/Order');
const User = require('./models/User');
const Settings = require('./models/Settings');
const DemoMeta = require('./models/DemoMeta');
const { hashPassword } = require('./auth');
const data = require('./data');

const uri = process.env.MONGO_URI;
if (!uri) {
  console.error('MONGO_URI is missing. Copy .env.example to .env and set it.');
  process.exit(1);
}

const SEED_DEMO = (process.env.SEED_DEMO || '').trim().toLowerCase();
const DEMO_EMAIL_PATTERN = /@demo\.primefit\.local$/i;
const DEMO_PASSWORD = 'DemoPass!2026';
const DEMO_META_ID = 'primefit-demo';

const DEMO_CUSTOMERS = [
  { name: 'Ahmed Hassan', email: 'ahmed.hassan@demo.primefit.local' },
  { name: 'Mona Ibrahim', email: 'mona.ibrahim@demo.primefit.local' },
  { name: 'Omar Mahmoud', email: 'omar.mahmoud@demo.primefit.local' },
  { name: 'Sara Adel', email: 'sara.adel@demo.primefit.local' },
  { name: 'Karim Mostafa', email: 'karim.mostafa@demo.primefit.local' },
  { name: 'Nourhan Samir', email: 'nourhan.samir@demo.primefit.local' },
  { name: 'Youssef Tarek', email: 'youssef.tarek@demo.primefit.local' },
  { name: 'Layla Fathy', email: 'layla.fathy@demo.primefit.local' }
];

const DEMO_STAFF = [
  { name: 'Demo Support', email: 'support@demo.primefit.local', role: 'support' },
  { name: 'Demo Admin', email: 'admin@demo.primefit.local', role: 'admin' }
];

const DEMO_GUEST_NAMES = [
  'Mostafa Kamel', 'Hana Sherif', 'Tamer Nabil', 'Rania Fouad',
  'Sherif Magdy', 'Dina Hany', 'Amr Salah', 'Farida Ali',
  'Hassan Nour', 'Salma Emad', 'Walid Fathy', 'Nada Ayman'
];

const DEMO_LOCATIONS = [
  { city: 'Cairo', address: '14 Nile Street, Maadi', phone: '01012345678' },
  { city: 'Alexandria', address: '22 Corniche Road, Sporting', phone: '01123456789' },
  { city: 'Giza', address: '8 Pyramids Street, Dokki', phone: '01234567890' },
  { city: 'Mansoura', address: '5 El Gomhoria Street', phone: '01545678901' },
  { city: 'Tanta', address: '17 El Bahr Street', phone: '01098765432' },
  { city: 'Aswan', address: '3 Corniche El Nil', phone: '01187654321' },
  { city: 'Luxor', address: '9 Station Street', phone: '01276543210' },
  { city: 'Port Said', address: '12 El Gomhoria Street', phone: '01565432109' },
  { city: 'Suez', address: '7 El Geish Street', phone: '01056789012' },
  { city: 'Ismailia', address: '11 Thawra Street', phone: '01167890123' },
  { city: 'Zagazig', address: '6 El Qawmia Street', phone: '01278901234' },
  { city: 'Damietta', address: '4 El Nile Street', phone: '01589012345' }
];

// 40 orders spread across the last 30 calendar days (a few days have more than
// one order and day 28 is a quiet gap, so the chart shows a realistic shape).
const DEMO_ORDER_DAY_OFFSETS = [
  0, 0, 0, 1, 1, 2, 3, 3, 4, 5, 5, 6, 7, 8, 8, 9, 10, 11, 11, 12,
  13, 14, 14, 15, 16, 17, 17, 18, 19, 20, 20, 21, 22, 23, 23, 24,
  25, 26, 27, 29
];

const DEMO_ORDER_STATUSES = [
  'pending', 'confirmed', 'pending', 'shipped', 'confirmed',
  'cancelled', 'delivered', 'confirmed', 'delivered', 'shipped',
  'delivered', 'delivered', 'cancelled', 'delivered', 'delivered',
  'delivered', 'delivered', 'confirmed', 'delivered', 'delivered',
  'delivered', 'delivered', 'delivered', 'delivered', 'delivered',
  'delivered', 'delivered', 'cancelled', 'delivered', 'delivered',
  'delivered', 'delivered', 'delivered', 'delivered', 'delivered',
  'delivered', 'delivered', 'delivered', 'delivered', 'delivered'
];

// A few existing catalog items are lowered into the low-stock alert range.
// The original stock and delta are stored in DemoMeta so cleanup can reverse
// only this adjustment without overwriting real stock changes made meanwhile.
const DEMO_LOW_STOCK_TARGETS = [
  { name: 'Home Training Set', stock: 4 },
  { name: 'Everyday Gym Bag', stock: 3 },
  { name: 'Hex Dumbbell Pair', stock: 2 }
];

function demoOrderDate(now, dayOffset, index) {
  const date = new Date(now);
  date.setDate(date.getDate() - dayOffset);
  date.setHours(9 + (index % 12), (index * 7) % 60, 0, 0);
  // Today's demo orders must never be in the future if the seed runs early.
  if (date > now) date.setTime(now.getTime() - 15 * 60 * 1000);
  return date;
}

function buildDemoOrderRecords(products, customers, now) {
  const customerByEmail = new Map(customers.map(function (user) {
    return [user.email.toLowerCase(), user];
  }));

  return DEMO_ORDER_DAY_OFFSETS.map(function (dayOffset, index) {
    const itemCount = 1 + (index % 3);
    const items = [];
    const seen = new Set();
    for (let itemIndex = 0; itemIndex < itemCount; itemIndex += 1) {
      const product = products[(index * 5 + itemIndex * 4 + Math.floor(index / 3)) % products.length];
      const productId = String(product._id);
      if (seen.has(productId)) continue;
      seen.add(productId);
      items.push({
        product: product._id,
        name: product.name,
        price: product.price,
        quantity: 1 + ((index + itemIndex) % 3)
      });
    }
    const totalPrice = items.reduce(function (sum, item) {
      return sum + item.price * item.quantity;
    }, 0);

    const isGuest = index % 10 >= 7;
    let fullName;
    let email;
    let user;
    if (isGuest) {
      const guestNumber = Math.floor(index / 10) * 3 + (index % 10 - 7) + 1;
      fullName = DEMO_GUEST_NAMES[guestNumber - 1];
      email = 'guest' + guestNumber + '@demo.primefit.local';
    } else {
      const account = DEMO_CUSTOMERS[index % DEMO_CUSTOMERS.length];
      const customer = customerByEmail.get(account.email);
      fullName = customer.name;
      email = customer.email;
      user = customer._id;
    }

    const location = DEMO_LOCATIONS[index % DEMO_LOCATIONS.length];
    const phone = location.phone.slice(0, -2) + String((index * 7) % 100).padStart(2, '0');
    const createdAt = demoOrderDate(now, dayOffset, index);

    return {
      demo: true,
      demoKey: 'primefit-demo-order-' + String(index + 1).padStart(2, '0'),
      fullName,
      email,
      phone,
      city: location.city,
      address: location.address,
      paymentMethod: 'Cash on delivery',
      items,
      user,
      totalPrice,
      status: DEMO_ORDER_STATUSES[index],
      createdAt,
      updatedAt: createdAt
    };
  });
}

async function seedDemoUsers() {
  const accounts = DEMO_CUSTOMERS.map(function (account) {
    return { ...account, role: 'customer' };
  }).concat(DEMO_STAFF);

  let passwordHash = null;
  let created = 0;
  for (const account of accounts) {
    const existing = await User.findOne({ email: account.email });
    if (existing) continue;
    if (!passwordHash) passwordHash = await hashPassword(DEMO_PASSWORD);
    await User.create({
      name: account.name,
      email: account.email,
      passwordHash,
      role: account.role,
      isActive: true
    });
    created += 1;
  }
  console.log('Demo users created:', created, '(existing demo users left untouched)');
}

async function seedDemoOrders() {
  const products = await Product.find().sort({ _id: 1 });
  if (!products.length) {
    throw new Error('Cannot seed demo orders without products.');
  }
  const customerEmails = DEMO_CUSTOMERS.map(function (account) { return account.email; });
  const customers = await User.find({ email: { $in: customerEmails } }).sort({ email: 1 });
  if (customers.length !== DEMO_CUSTOMERS.length) {
    throw new Error('Demo customer accounts are incomplete.');
  }

  const records = buildDemoOrderRecords(products, customers, new Date());
  const operations = records.map(function (record) {
    const validationError = new Order(record).validateSync();
    if (validationError) throw validationError;
    const raw = new Order(record).toObject();
    return {
      updateOne: {
        filter: { demoKey: raw.demoKey },
        update: { $setOnInsert: raw },
        upsert: true
      }
    };
  });

  // Upserts keyed by demoKey make repeated SEED_DEMO=true runs idempotent and
  // preserve any status edits made to existing demo orders. Historical demo
  // orders are inserted directly and never decrement current product stock.
  const result = await Order.collection.bulkWrite(operations, { ordered: false });
  console.log('Demo orders:', records.length, '(' + (result.upsertedCount || 0) + ' new, historical stock untouched)');
}

async function applyDemoLowStock() {
  const existingMeta = await DemoMeta.findById(DEMO_META_ID);
  if (existingMeta) {
    console.log('Demo low stock already applied:', existingMeta.lowStock.length, 'products (unchanged)');
    return;
  }

  const products = await Product.find().sort({ _id: 1 });
  const selected = [];

  for (const target of DEMO_LOW_STOCK_TARGETS) {
    const product = products.find(function (item) {
      return item.name === target.name &&
        item.stock > target.stock &&
        !selected.some(function (entry) { return String(entry.product._id) === String(item._id); });
    });
    if (product) selected.push({ product, targetStock: target.stock });
  }

  if (selected.length < DEMO_LOW_STOCK_TARGETS.length) {
    for (const product of products) {
      if (selected.length >= DEMO_LOW_STOCK_TARGETS.length) break;
      if (selected.some(function (entry) { return String(entry.product._id) === String(product._id); })) continue;
      const targetStock = DEMO_LOW_STOCK_TARGETS[selected.length].stock;
      if (product.stock > targetStock) selected.push({ product, targetStock });
    }
  }

  const adjustments = [];
  for (const entry of selected) {
    const originalStock = entry.product.stock;
    const delta = entry.targetStock - originalStock;
    await Product.updateOne({ _id: entry.product._id }, { $set: { stock: entry.targetStock } });
    adjustments.push({
      product: entry.product._id,
      name: entry.product.name,
      originalStock,
      demoStock: entry.targetStock,
      delta
    });
    console.log('Demo low stock:', entry.product.name, originalStock, '->', entry.targetStock);
  }

  await DemoMeta.create({ _id: DEMO_META_ID, lowStock: adjustments });
  console.log('Demo low stock applied:', adjustments.length, 'products');
}

async function seedDemoData() {
  console.log('Seeding optional demo data (SEED_DEMO=true)...');
  await seedDemoUsers();
  await seedDemoOrders();
  await applyDemoLowStock();
  console.log('Demo data ready. Clean it with: SEED_DEMO=clean npm run seed');
}

async function cleanDemoData() {
  const meta = await DemoMeta.findById(DEMO_META_ID);
  const adjustments = meta ? meta.lowStock : [];
  let restoredProducts = 0;
  for (const adjustment of adjustments) {
    const result = await Product.updateOne(
      { _id: adjustment.product },
      { $inc: { stock: -(Number(adjustment.delta) || 0) } }
    );
    if (result.matchedCount) restoredProducts += 1;
  }
  if (meta) await DemoMeta.deleteOne({ _id: DEMO_META_ID });

  const deletedUsers = await User.deleteMany({ email: DEMO_EMAIL_PATTERN });
  const deletedOrders = await Order.deleteMany({
    $or: [
      { demo: true },
      { demoKey: { $exists: true, $ne: null } }
    ]
  });

  console.log('Demo cleanup complete.');
  console.log('Removed demo users:', deletedUsers.deletedCount);
  console.log('Removed demo orders:', deletedOrders.deletedCount);
  console.log('Restored low-stock products:', restoredProducts, adjustments.length
    ? '(' + adjustments.map(function (item) { return item.name; }).join(', ') + ')'
    : '');
}

async function seed() {
  try {
    await mongoose.connect(uri);

    if (SEED_DEMO === 'clean') {
      await cleanDemoData();
      return;
    }

    // Running seed again should not overwrite edits or duplicate products.
    if (await Category.countDocuments() === 0) {
      await Category.insertMany(data.categories);
    }
    if (await Product.countDocuments() === 0) {
      await Product.insertMany(data.products);
    }
    // Store settings are created once; later seed runs keep admin-edited values.
    if (await Settings.countDocuments() === 0) {
      await Settings.create({ ...data.settings });
      console.log('Store settings created from landing defaults.');
    } else {
      console.log('Store settings already exist (left unchanged).');
    }

    // Admin accounts are created here only; there is no public admin signup.
    // Without env overrides, seed the local development default super_admin.
    const DEV_ADMIN_EMAIL = 'admin@primefit.com';
    const DEV_ADMIN_PASSWORD = 'PrimeFitAdmin!2026';
    const envAdminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const envAdminPassword = process.env.ADMIN_PASSWORD || '';
    const adminEmail = envAdminEmail || DEV_ADMIN_EMAIL;
    const adminPassword = envAdminPassword || DEV_ADMIN_PASSWORD;
    if (!envAdminEmail || !envAdminPassword) {
      console.warn(
        'Admin dev defaults in use: ' + DEV_ADMIN_EMAIL + ' / ' + DEV_ADMIN_PASSWORD +
        '. Change ADMIN_EMAIL and ADMIN_PASSWORD in .env before production.'
      );
    }
    const existing = await User.findOne({ email: adminEmail });
    if (!existing) {
      await User.create({
        name: process.env.ADMIN_NAME || 'PrimeFit Admin',
        email: adminEmail,
        passwordHash: await hashPassword(adminPassword),
        role: 'super_admin',
        isActive: true
      });
      console.log('Super admin created:', adminEmail);
    } else if (existing.role !== 'super_admin') {
      // Bootstrap seed account is the top role. Do not overwrite its password silently.
      existing.role = 'super_admin';
      await existing.save();
      console.log('Existing account promoted to super_admin:', adminEmail, '(password unchanged)');
    } else {
      console.log('Admin already exists:', adminEmail, '(password unchanged)');
    }

    console.log('Products:', await Product.countDocuments());

    if (SEED_DEMO === 'true') {
      await seedDemoData();
    }
  } catch (error) {
    console.error('Seeding failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seed();
