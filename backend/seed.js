const mongoose = require('mongoose');
const Category = require('./models/Category');
const Product = require('./models/Product');
const User = require('./models/User');
const { hashPassword } = require('./auth');
const data = require('./data');

const uri = process.env.MONGO_URI;
if (!uri) {
  console.error('MONGO_URI is missing. Copy .env.example to .env and set it.');
  process.exit(1);
}

async function seed() {
  try {
    await mongoose.connect(uri);
    // Running seed again should not overwrite edits or duplicate products.
    if (await Category.countDocuments() === 0) {
      await Category.insertMany(data.categories);
    }
    if (await Product.countDocuments() === 0) {
      await Product.insertMany(data.products);
    }

    // Admin accounts are created here only; there is no public admin signup.
    const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD || '';
    if (adminEmail && adminPassword) {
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
        console.log('Admin already exists:', adminEmail);
      }
    } else {
      console.log('No admin created: set ADMIN_EMAIL and ADMIN_PASSWORD in .env to seed one.');
    }

    console.log('Products:', await Product.countDocuments());
  } catch (error) {
    console.error('Seeding failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seed();
