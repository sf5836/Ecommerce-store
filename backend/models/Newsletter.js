const mongoose = require('mongoose');

const newsletterSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  name: { type: String, default: '' },
  status: { type: String, enum: ['subscribed', 'unsubscribed'], default: 'subscribed' },
  couponCode: { type: String, default: 'NOVA15' },
  source: { type: String, default: 'homepage' },
  lastSentAt: { type: Date }
}, { timestamps: true });

module.exports = mongoose.model('Newsletter', newsletterSchema);
