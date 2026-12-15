const Product = require('./models/Product');

// Shared by staff status changes and customer self-cancellation. If any stock
// update or the order save fails, already-restored quantities are rolled back.
async function cancelOrderAndRestoreStock(order) {
  const restored = [];
  try {
    for (const item of order.items) {
      await Product.updateOne({ _id: item.product }, { $inc: { stock: item.quantity } });
      restored.push(item);
    }
    order.status = 'cancelled';
    await order.save();
    return order;
  } catch (error) {
    for (const item of restored) {
      await Product.updateOne({ _id: item.product }, { $inc: { stock: -item.quantity } });
    }
    throw error;
  }
}

module.exports = { cancelOrderAndRestoreStock };
