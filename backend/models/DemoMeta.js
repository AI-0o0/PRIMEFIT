const mongoose = require('mongoose');

// Stores the low-stock adjustments made by the optional demo seed so that
// SEED_DEMO=clean can reverse them without touching real product stock edits.
const demoMetaSchema = new mongoose.Schema({
  _id: { type: String },
  lowStock: [{
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    name: String,
    originalStock: Number,
    demoStock: Number,
    delta: Number
  }]
}, { timestamps: true });

module.exports = mongoose.model('DemoMeta', demoMetaSchema);
