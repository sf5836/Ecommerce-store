const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name:        { type: String, required: true, trim: true },
  brand:       { type: String, required: true },
  category:    { type: String, required: true,
                 enum: ['smartphones','laptops','audio','cameras','wearables','gaming'] },
  price:       { type: Number, required: true },
  oldPrice:    { type: Number },
  discount:    { type: Number, default: 0 },
  stock:       { type: Number, required: true, default: 0 },
  description: { type: String },
  specs:       [{ key: String, value: String }],
  images:      [String],
  badge:       { type: String, enum: ['Hot','New','Sale',''], default: '' },
  rating:      { type: Number, default: 0 },
  numReviews:  { type: Number, default: 0 },
  isFeatured:  { type: Boolean, default: false },
  isDeal:      { type: Boolean, default: false },
}, { timestamps: true });

productSchema.index({ category: 1, brand: 1, price: 1 });

module.exports = mongoose.model('Product', productSchema);
