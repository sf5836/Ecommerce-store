const Product = require('../models/Product');

// GET /api/products  — with filter, sort, pagination
exports.getProducts = async (req, res) => {
  try {
    const { category, brand, minPrice, maxPrice, sort, page = 1, limit = 12 } = req.query;
    const query = {};

    if (category) query.category = category;
    if (brand)    query.brand    = { $in: brand.split(',') };
    if (minPrice || maxPrice)
      query.price = { ...(minPrice && { $gte: Number(minPrice) }),
                      ...(maxPrice && { $lte: Number(maxPrice) }) };

    const sortMap = {
      'price-low':  { price:  1 },
      'price-high': { price: -1 },
      'rating':     { rating: -1 },
      'newest':     { createdAt: -1 },
    };
    const sortBy = sortMap[sort] || { isFeatured: -1 };

    const skip  = (Number(page) - 1) * Number(limit);
    const total = await Product.countDocuments(query);
    const products = await Product.find(query).sort(sortBy).skip(skip).limit(Number(limit));

    res.json({
      success: true,
      total,
      pages: Math.ceil(total / limit),
      page:  Number(page),
      products
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/products/featured
exports.getFeatured = async (req, res) => {
  try {
    const products = await Product.find({ isFeatured: true }).limit(8);
    res.json({ success: true, products });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/products/deal
exports.getDeal = async (req, res) => {
  try {
    const deal = await Product.findOne({ isDeal: true });
    res.json({ success: true, deal });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/products/:id
exports.getProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json({ success: true, product });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/products  (admin only)
exports.createProduct = async (req, res) => {
  try {
    const product = await Product.create(req.body);
    res.status(201).json({ success: true, product });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// PUT /api/products/:id  (admin only)
exports.updateProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ success: true, product });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

// DELETE /api/products/:id  (admin only)
exports.deleteProduct = async (req, res) => {
  try {
    await Product.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Product deleted' });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};
