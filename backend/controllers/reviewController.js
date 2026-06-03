const Review = require('../models/Review');
const Product = require('../models/Product');
const User = require('../models/User');

function canManageReview(review, user) {
  return user?.role === 'admin' || String(review.user) === String(user?._id || user?.id);
}

exports.getReviews = async (req, res) => {
  try {
    const productId = req.query.productId || req.params.productId;
    const query = productId ? { product: productId } : {};
    const reviews = await Review.find(query)
      .populate('user', 'name avatar role')
      .sort({ createdAt: -1 });

    res.json({ success: true, reviews });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createReview = async (req, res) => {
  try {
    const { productId, rating, comment, title } = req.body;
    if (!productId || !rating || !comment) {
      return res.status(400).json({ message: 'Product, rating and comment are required' });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const payload = {
      user: req.user.id,
      product: productId,
      rating: Number(rating),
      comment: String(comment).trim(),
      title: title || ''
    };

    const existing = await Review.findOne({ product: productId, user: req.user.id });
    let review;

    if (existing) {
      existing.rating = payload.rating;
      existing.comment = payload.comment;
      existing.title = payload.title;
      review = await existing.save();
    } else {
      review = await Review.create(payload);
    }

    await Product.findByIdAndUpdate(productId, { $set: { numReviews: await Review.countDocuments({ product: productId }) } });

    const populated = await Review.findById(review._id).populate('user', 'name avatar role');
    res.status(existing ? 200 : 201).json({ success: true, review: populated });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.updateReview = async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    const user = await User.findById(req.user.id).select('role');
    if (!canManageReview(review, { ...user?.toObject?.(), _id: req.user.id })) {
      return res.status(403).json({ message: 'Access denied' });
    }

    if (req.body.rating !== undefined) review.rating = Number(req.body.rating);
    if (req.body.comment !== undefined) review.comment = String(req.body.comment).trim();
    if (req.body.title !== undefined) review.title = req.body.title;

    await review.save();
    const populated = await Review.findById(review._id).populate('user', 'name avatar role');
    res.json({ success: true, review: populated });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.deleteReview = async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    const user = await User.findById(req.user.id).select('role');
    if (!canManageReview(review, { ...user?.toObject?.(), _id: req.user.id })) {
      return res.status(403).json({ message: 'Access denied' });
    }

    await review.deleteOne();
    await Product.findByIdAndUpdate(review.product, { $set: { numReviews: await Review.countDocuments({ product: review.product }) } });

    res.json({ success: true, message: 'Review deleted' });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};
