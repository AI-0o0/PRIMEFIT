const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema({
  name: { type: String, required: true },
  label: { type: String, required: true },
  image: { type: String, required: true },
  alt: { type: String, required: true },
  position: { type: Number, required: true }
});

module.exports = mongoose.model('Category', categorySchema);
