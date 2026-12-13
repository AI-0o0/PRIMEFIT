const mongoose = require('mongoose');
const Category = require('./models/Category');
const Product = require('./models/Product');
const data = require('./data');

const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/primefit';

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
    console.log('Products:', await Product.countDocuments());
  } catch (error) {
    console.error('Seeding failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seed();
