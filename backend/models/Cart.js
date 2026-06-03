const mongoose = require('mongoose');

const cartItemSchema = new mongoose.Schema({
  key: { type: String, required: true },
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
  name: { type: String, required: true },
  brand: { type: String, default: '' },
  category: { type: String, default: '' },
  image: { type: String, default: '' },
  price: { type: Number, required: true, default: 0 },
  quantity: { type: Number, default: 1, min: 1 }
}, { _id: false });

const cartSchema = new mongoose.Schema({
  cartKey: { type: String, required: true, unique: true, index: true },
  items: { type: [cartItemSchema], default: [] }
}, { timestamps: true });

module.exports = mongoose.model('Cart', cartSchema);
