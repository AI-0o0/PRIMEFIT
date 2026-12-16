const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  category: { type: String, required: true, trim: true },
  description: { type: String, required: true, trim: true },
  price: { type: Number, required: true, min: 1, validate: Number.isSafeInteger },
  stock: { type: Number, required: true, min: 0, validate: Number.isSafeInteger },
  image: { type: String, required: true, trim: true, match: /^(assets\/|https?:\/\/)\S+$/ }
}, { timestamps: true });

module.exports = mongoose.model('Product', productSchema);
