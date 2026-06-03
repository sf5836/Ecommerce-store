# TechNova Gadgets Store — Complete Documentation

---

## Project Overview

TechNova is a full-stack gadgets e-commerce store built with:
- Frontend: HTML, CSS, Vanilla JavaScript
- Backend:  Node.js + Express.js
- Database: MongoDB + Mongoose
- Auth:     JWT (JSON Web Tokens)
- Payments: Stripe

---

## Current Run Flow

The backend now serves the frontend directly, so the recommended way to run the project is:

1. Start MongoDB locally.
2. Run the backend from the `backend/` folder.
3. Open the app through `http://localhost:5000`.

Useful pages:
- Storefront: `http://localhost:5000/index.html`
- User login: `http://localhost:5000/login.html`
- User register: `http://localhost:5000/register.html`
- Admin login: `http://localhost:5000/admin-login.html`
- Admin dashboard: `http://localhost:5000/admin.html`

Backend scripts:

```bash
cd backend
npm install
npm run dev
```

If you prefer production mode:

```bash
cd backend
npm start
```

---

## Implemented Backend Modules

- `auth` for register, login, and current user lookup
- `products` for product listing and admin CRUD
- `cart` for guest or user cart management
- `orders` for authenticated order creation and status updates
- `reviews` for product review CRUD
- `newsletter` for subscriber signup and coupon delivery

---

## Frontend Sections — Completion Status

| #  | Section              | Status | Key Features                                   |
|----|----------------------|--------|------------------------------------------------|
| 01 | Navbar               | DONE   | Sticky, glass blur on scroll, hamburger menu   |
| 02 | Hero                 | DONE   | Video BG, overlay, particles, fade-up text     |
| 03 | Marquee Brands       | DONE   | Dual-row infinite scroll, pause on hover       |
| 04 | Featured Categories  | DONE   | 3D tilt cards, scroll reveal, color themes     |
| 05 | Featured Products    | DONE   | Swiper slider, filter tabs, wishlist, cart     |
| 06 | Deal of the Day      | DONE   | Countdown timer, stock bar, pulsing rings      |
| 07 | All Products Grid    | DONE   | Filter sidebar, sort, pagination, view toggle  |
| 08 | Why Choose Us        | DONE   | Count-up stats, icon cards, bar animations     |
| 09 | Testimonials         | DONE   | Swiper carousel, rating bars, verified badges  |
| 10 | Newsletter           | DONE   | Validation, loading state, confetti, coupon    |
| 11 | Footer               | DONE   | 5-col layout, socials, payments, back-to-top   |

---

## Full Project Folder Structure

technova/
├── frontend/                   (everything you built so far)
│   ├── index.html
│   ├── css/
│   │   └── style.css
│   ├── js/
│   │   └── main.js
│   ├── videos/
│   │   └── hero.mp4
│   └── images/
│       ├── hero-poster.jpg
│       ├── products/
│       └── categories/
│
└── backend/                    (build this now, step by step)
    ├── server.js               ← Entry point
    ├── .env                    ← Secret keys (never commit this)
    ├── .gitignore
    ├── package.json
    ├── config/
    │   └── db.js               ← MongoDB connection
    ├── models/
    │   ├── User.js
    │   ├── Product.js
    │   ├── Order.js
    │   ├── Cart.js
    │   ├── Review.js
    │   └── Newsletter.js
    ├── routes/
    │   ├── auth.js
    │   ├── products.js
    │   ├── cart.js
    │   ├── orders.js
    │   ├── reviews.js
    │   └── newsletter.js
    ├── controllers/
    │   ├── authController.js
    │   ├── productController.js
    │   ├── cartController.js
    │   ├── orderController.js
    │   ├── reviewController.js
    │   └── newsletterController.js
    └── middleware/
        ├── auth.js             ← JWT verification
        └── errorHandler.js

---

## BACKEND SETUP — Step by Step

---

### STEP 1 — Initialize the project

Open terminal inside your project root folder and run:

  mkdir backend
  cd backend
  npm init -y

Then install all required packages:

  npm install express mongoose dotenv bcryptjs jsonwebtoken
  npm install cors helmet morgan express-validator
  npm install stripe nodemailer
  npm install --save-dev nodemon

---

### STEP 2 — Create .env file

Create backend/.env and paste:

  PORT=5000
  MONGO_URI=mongodb://localhost:27017/technova
  JWT_SECRET=your_super_secret_jwt_key_change_this_123
  JWT_EXPIRE=30d
  STRIPE_SECRET_KEY=sk_test_your_stripe_key_here
  FRONTEND_URL=http://127.0.0.1:5500
  EMAIL_HOST=smtp.gmail.com
  EMAIL_PORT=587
  EMAIL_USER=your@gmail.com
  EMAIL_PASS=your_gmail_app_password

Never commit .env to GitHub. Create backend/.gitignore:

  node_modules/
  .env

---

### STEP 3 — Update package.json scripts

Open backend/package.json and add to "scripts":

  "scripts": {
    "start":   "node server.js",
    "dev":     "nodemon server.js"
  }

---

### STEP 4 — config/db.js

Create backend/config/db.js:

  const mongoose = require('mongoose');

  const connectDB = async () => {
    try {
      const conn = await mongoose.connect(process.env.MONGO_URI);
      console.log('MongoDB Connected: ' + conn.connection.host);
    } catch (error) {
      console.error('DB Error: ' + error.message);
      process.exit(1);
    }
  };

  module.exports = connectDB;

---

### STEP 5 — server.js (Entry Point)

Create backend/server.js:

  const express    = require('express');
  const dotenv     = require('dotenv');
  const cors       = require('cors');
  const helmet     = require('helmet');
  const morgan     = require('morgan');
  const connectDB  = require('./config/db');

  dotenv.config();
  connectDB();

  const app = express();

  // Middleware
  app.use(helmet());
  app.use(morgan('dev'));
  app.use(cors({ origin: process.env.FRONTEND_URL, credentials: true }));
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Routes
  app.use('/api/auth',       require('./routes/auth'));
  app.use('/api/products',   require('./routes/products'));
  app.use('/api/cart',       require('./routes/cart'));
  app.use('/api/orders',     require('./routes/orders'));
  app.use('/api/reviews',    require('./routes/reviews'));
  app.use('/api/newsletter', require('./routes/newsletter'));

  // Health check
  app.get('/', (req, res) => res.json({ message: 'TechNova API running' }));

  // Error handler
  app.use(require('./middleware/errorHandler'));

  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log('Server running on port ' + PORT));

---

### STEP 6 — middleware/auth.js (JWT Middleware)

Create backend/middleware/auth.js:

  const jwt = require('jsonwebtoken');

  module.exports = (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ message: 'No token, access denied' });
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = decoded;
      next();
    } catch {
      res.status(401).json({ message: 'Token invalid or expired' });
    }
  };

---

### STEP 7 — middleware/errorHandler.js

Create backend/middleware/errorHandler.js:

  module.exports = (err, req, res, next) => {
    console.error(err.stack);
    res.status(err.statusCode || 500).json({
      success: false,
      message: err.message || 'Server Error'
    });
  };

---

## BACKEND SECTION 1 — AUTH (Register / Login)

Frontend connection: Navbar "Sign In" button

---

### Model — models/User.js

  const mongoose = require('mongoose');
  const bcrypt   = require('bcryptjs');

  const userSchema = new mongoose.Schema({
    name:      { type: String, required: true, trim: true },
    email:     { type: String, required: true, unique: true, lowercase: true },
    password:  { type: String, required: true, minlength: 6 },
    role:      { type: String, enum: ['user', 'admin'], default: 'user' },
    wishlist:  [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
    avatar:    { type: String, default: '' },
  }, { timestamps: true });

  // Hash password before save
  userSchema.pre('save', async function (next) {
    if (!this.isModified('password')) return next();
    this.password = await bcrypt.hash(this.password, 12);
    next();
  });

  // Compare password
  userSchema.methods.matchPassword = async function (entered) {
    return await bcrypt.compare(entered, this.password);
  };

  module.exports = mongoose.model('User', userSchema);

---

### Controller — controllers/authController.js

  const User = require('../models/User');
  const jwt  = require('jsonwebtoken');

  const generateToken = (id) =>
    jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE });

  // POST /api/auth/register
  exports.register = async (req, res) => {
    try {
      const { name, email, password } = req.body;
      if (!name || !email || !password)
        return res.status(400).json({ message: 'All fields required' });

      const exists = await User.findOne({ email });
      if (exists) return res.status(400).json({ message: 'Email already registered' });

      const user = await User.create({ name, email, password });
      res.status(201).json({
        success: true,
        token: generateToken(user._id),
        user: { id: user._id, name: user.name, email: user.email, role: user.role }
      });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  };

  // POST /api/auth/login
  exports.login = async (req, res) => {
    try {
      const { email, password } = req.body;
      const user = await User.findOne({ email });
      if (!user || !(await user.matchPassword(password)))
        return res.status(401).json({ message: 'Invalid email or password' });

      res.json({
        success: true,
        token: generateToken(user._id),
        user: { id: user._id, name: user.name, email: user.email, role: user.role }
      });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  };

  // GET /api/auth/me  (protected)
  exports.getMe = async (req, res) => {
    try {
      const user = await User.findById(req.user.id).select('-password');
      res.json({ success: true, user });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  };

---

### Route — routes/auth.js

  const router = require('express').Router();
  const auth   = require('../middleware/auth');
  const { register, login, getMe } = require('../controllers/authController');

  router.post('/register', register);
  router.post('/login',    login);
  router.get('/me',        auth, getMe);

  module.exports = router;

---

### Frontend JS — connect Sign In button

Add this inside js/main.js (in your frontend):

  // ---- Auth: Login form submit ----
  // Call this when user submits the login form
  async function loginUser(email, password) {
    const res  = await fetch('http://localhost:5000/api/auth/login', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (data.token) {
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      // Update navbar: show user name, hide Sign In
    }
    return data;
  }

  async function registerUser(name, email, password) {
    const res  = await fetch('http://localhost:5000/api/auth/register', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ name, email, password })
    });
    return await res.json();
  }

---

## BACKEND SECTION 2 — PRODUCTS

Frontend connection: Sections 05, 06, 07 — product cards

---

### Model — models/Product.js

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

  // Index for fast search + filter
  productSchema.index({ category: 1, brand: 1, price: 1 });

  module.exports = mongoose.model('Product', productSchema);

---

### Controller — controllers/productController.js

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

---

### Route — routes/products.js

  const router = require('express').Router();
  const auth   = require('../middleware/auth');
  const {
    getProducts, getFeatured, getDeal,
    getProduct, createProduct, updateProduct, deleteProduct
  } = require('../controllers/productController');

  router.get('/',          getProducts);
  router.get('/featured',  getFeatured);
  router.get('/deal',      getDeal);
  router.get('/:id',       getProduct);
  router.post('/',         auth, createProduct);
  router.put('/:id',       auth, updateProduct);
  router.delete('/:id',    auth, deleteProduct);

  module.exports = router;

---

### Frontend JS — Load real products into Section 07

Replace static cards with API data. Add to js/main.js:

  // ---- Load products from API into All Products grid ----
  async function loadProducts(filters = {}) {
    const params = new URLSearchParams(filters).toString();
    const res    = await fetch('http://localhost:5000/api/products?' + params);
    const data   = await res.json();
    renderProductCards(data.products);
    document.getElementById('resultsCount').textContent =
      'Showing ' + data.products.length + ' products';
  }

  function renderProductCards(products) {
    const grid = document.getElementById('allProdGrid');
    if (!grid) return;
    grid.innerHTML = products.map(p => `
      <div class="prod-card ap-card" data-cat="${p.category}"
           data-brand="${p.brand.toLowerCase()}"
           data-price="${p.price}" data-rating="${Math.floor(p.rating)}">
        ${p.badge ? '<div class="prod-badge badge-hot">' + p.badge + '</div>' : ''}
        <div class="prod-image-wrap">
          <img src="${p.images[0] || 'images/placeholder.png'}"
               alt="${p.name}" class="prod-img" />
        </div>
        <div class="prod-info">
          <span class="prod-brand">${p.brand}</span>
          <h3 class="prod-name">${p.name}</h3>
          <div class="prod-rating">
            <span class="stars">${'★'.repeat(Math.floor(p.rating))}${'☆'.repeat(5 - Math.floor(p.rating))}</span>
            <span class="rating-count">(${p.numReviews})</span>
          </div>
          <div class="prod-footer">
            <div class="prod-price">
              <span class="price-current">$${p.price}</span>
              ${p.oldPrice ? '<span class="price-old">$' + p.oldPrice + '</span>' : ''}
            </div>
            <button class="btn-add-cart" onclick="addToCart('${p._id}')">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
                stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"
                width="17" height="17">
                <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/>
                <line x1="3" y1="6" x2="21" y2="6"/>
                <path d="M16 10a4 4 0 0 1-8 0"/>
              </svg>
            </button>
          </div>
        </div>
      </div>
    `).join('');
  }

  // Load on page start
  loadProducts();

---

## BACKEND SECTION 3 — CART

Frontend connection: Section 05 & 07 "Add to Cart" button + Navbar cart badge

---

### Model — models/Cart.js

  const mongoose = require('mongoose');

  const cartSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    items: [{
      product:  { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
      quantity: { type: Number, default: 1, min: 1 },
      price:    { type: Number }
    }],
    totalPrice: { type: Number, default: 0 }
  }, { timestamps: true });

  module.exports = mongoose.model('Cart', cartSchema);

---

### Controller — controllers/cartController.js

  const Cart    = require('../models/Cart');
  const Product = require('../models/Product');

  // GET /api/cart
  exports.getCart = async (req, res) => {
    try {
      const cart = await Cart.findOne({ user: req.user.id }).populate('items.product');
      res.json({ success: true, cart: cart || { items: [], totalPrice: 0 } });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  };

  // POST /api/cart/add
  exports.addToCart = async (req, res) => {
    try {
      const { productId, quantity = 1 } = req.body;
      const product = await Product.findById(productId);
      if (!product) return res.status(404).json({ message: 'Product not found' });

      let cart = await Cart.findOne({ user: req.user.id });
      if (!cart) cart = new Cart({ user: req.user.id, items: [] });

      const existing = cart.items.find(i => i.product.toString() === productId);
      if (existing) {
        existing.quantity += quantity;
      } else {
        cart.items.push({ product: productId, quantity, price: product.price });
      }

      // Recalculate total
      cart.totalPrice = cart.items.reduce((sum, i) => sum + i.price * i.quantity, 0);
      await cart.save();

      res.json({ success: true, cart });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  };

  // PUT /api/cart/update
  exports.updateCartItem = async (req, res) => {
    try {
      const { productId, quantity } = req.body;
      const cart = await Cart.findOne({ user: req.user.id });
      if (!cart) return res.status(404).json({ message: 'Cart not found' });

      const item = cart.items.find(i => i.product.toString() === productId);
      if (!item) return res.status(404).json({ message: 'Item not in cart' });

      if (quantity <= 0) {
        cart.items = cart.items.filter(i => i.product.toString() !== productId);
      } else {
        item.quantity = quantity;
      }

      cart.totalPrice = cart.items.reduce((sum, i) => sum + i.price * i.quantity, 0);
      await cart.save();
      res.json({ success: true, cart });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  };

  // DELETE /api/cart/remove/:productId
  exports.removeFromCart = async (req, res) => {
    try {
      const cart = await Cart.findOne({ user: req.user.id });
      cart.items  = cart.items.filter(i => i.product.toString() !== req.params.productId);
      cart.totalPrice = cart.items.reduce((sum, i) => sum + i.price * i.quantity, 0);
      await cart.save();
      res.json({ success: true, cart });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  };

  // DELETE /api/cart/clear
  exports.clearCart = async (req, res) => {
    try {
      await Cart.findOneAndDelete({ user: req.user.id });
      res.json({ success: true, message: 'Cart cleared' });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  };

---

### Route — routes/cart.js

  const router = require('express').Router();
  const auth   = require('../middleware/auth');
  const {
    getCart, addToCart, updateCartItem, removeFromCart, clearCart
  } = require('../controllers/cartController');

  router.use(auth); // all cart routes require login

  router.get('/',                  getCart);
  router.post('/add',              addToCart);
  router.put('/update',            updateCartItem);
  router.delete('/remove/:productId', removeFromCart);
  router.delete('/clear',          clearCart);

  module.exports = router;

---

### Frontend JS — Wire up Add to Cart buttons

Add to js/main.js:

  // ---- Cart: Add to cart ----
  async function addToCart(productId) {
    const token = localStorage.getItem('token');
    if (!token) {
      alert('Please sign in to add items to cart');
      return;
    }
    const res  = await fetch('http://localhost:5000/api/cart/add', {
      method:  'POST',
      headers: {
        'Content-Type':  'application/json',
        'Authorization': 'Bearer ' + token
      },
      body: JSON.stringify({ productId, quantity: 1 })
    });
    const data = await res.json();
    if (data.success) {
      // Update cart badge in navbar
      const badge = document.querySelector('.cart-badge');
      if (badge) badge.textContent = data.cart.items.length;
    }
  }

---

## BACKEND SECTION 4 — ORDERS + STRIPE PAYMENT

Frontend connection: Checkout page (build this as pages/checkout.html)

---

### Model — models/Order.js

  const mongoose = require('mongoose');

  const orderSchema = new mongoose.Schema({
    user:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    items: [{
      product:  { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
      name:     String,
      image:    String,
      price:    Number,
      quantity: Number
    }],
    shippingAddress: {
      fullName: String,
      address:  String,
      city:     String,
      country:  String,
      phone:    String
    },
    paymentMethod:  { type: String, default: 'stripe' },
    paymentId:      { type: String },
    isPaid:         { type: Boolean, default: false },
    paidAt:         Date,
    isDelivered:    { type: Boolean, default: false },
    deliveredAt:    Date,
    status:         { type: String,
                      enum: ['pending','processing','shipped','delivered','cancelled'],
                      default: 'pending' },
    itemsPrice:     Number,
    shippingPrice:  Number,
    totalPrice:     Number,
  }, { timestamps: true });

  module.exports = mongoose.model('Order', orderSchema);

---

### Controller — controllers/orderController.js

  const Order   = require('../models/Order');
  const Cart    = require('../models/Cart');
  const stripe  = require('stripe')(process.env.STRIPE_SECRET_KEY);

  // POST /api/orders/create-payment-intent
  exports.createPaymentIntent = async (req, res) => {
    try {
      const { amount } = req.body; // amount in dollars
      const paymentIntent = await stripe.paymentIntents.create({
        amount:   Math.round(amount * 100), // Stripe needs cents
        currency: 'usd',
        metadata: { userId: req.user.id }
      });
      res.json({ success: true, clientSecret: paymentIntent.client_secret });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  };

  // POST /api/orders  — place order after payment
  exports.placeOrder = async (req, res) => {
    try {
      const { shippingAddress, paymentId, items, totalPrice } = req.body;

      const order = await Order.create({
        user: req.user.id,
        items,
        shippingAddress,
        paymentId,
        isPaid:       true,
        paidAt:       new Date(),
        itemsPrice:   totalPrice,
        shippingPrice: totalPrice > 50 ? 0 : 9.99,
        totalPrice:   totalPrice > 50 ? totalPrice : totalPrice + 9.99
      });

      // Clear cart after order placed
      await Cart.findOneAndDelete({ user: req.user.id });

      res.status(201).json({ success: true, order });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  };

  // GET /api/orders/my  — logged in user orders
  exports.getMyOrders = async (req, res) => {
    try {
      const orders = await Order.find({ user: req.user.id }).sort({ createdAt: -1 });
      res.json({ success: true, orders });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  };

  // GET /api/orders/:id
  exports.getOrder = async (req, res) => {
    try {
      const order = await Order.findById(req.params.id).populate('user', 'name email');
      if (!order) return res.status(404).json({ message: 'Order not found' });
      res.json({ success: true, order });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  };

---

### Route — routes/orders.js

  const router = require('express').Router();
  const auth   = require('../middleware/auth');
  const {
    createPaymentIntent, placeOrder, getMyOrders, getOrder
  } = require('../controllers/orderController');

  router.use(auth);

  router.post('/create-payment-intent', createPaymentIntent);
  router.post('/',                      placeOrder);
  router.get('/my',                     getMyOrders);
  router.get('/:id',                    getOrder);

  module.exports = router;

---

## BACKEND SECTION 5 — REVIEWS

Frontend connection: Section 09 Testimonials — load real reviews

---

### Model — models/Review.js

  const mongoose = require('mongoose');

  const reviewSchema = new mongoose.Schema({
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    user:    { type: mongoose.Schema.Types.ObjectId, ref: 'User',    required: true },
    rating:  { type: Number, required: true, min: 1, max: 5 },
    title:   { type: String, required: true },
    comment: { type: String, required: true },
  }, { timestamps: true });

  // One review per user per product
  reviewSchema.index({ product: 1, user: 1 }, { unique: true });

  // Auto-update product rating after review save
  reviewSchema.statics.updateProductRating = async function (productId) {
    const stats = await this.aggregate([
      { $match: { product: productId } },
      { $group: { _id: '$product', avgRating: { $avg: '$rating' }, count: { $sum: 1 } } }
    ]);
    await mongoose.model('Product').findByIdAndUpdate(productId, {
      rating:     stats[0]?.avgRating || 0,
      numReviews: stats[0]?.count     || 0
    });
  };

  reviewSchema.post('save', function () {
    this.constructor.updateProductRating(this.product);
  });

  module.exports = mongoose.model('Review', reviewSchema);

---

### Controller — controllers/reviewController.js

  const Review  = require('../models/Review');
  const Product = require('../models/Product');

  // GET /api/reviews/:productId
  exports.getReviews = async (req, res) => {
    try {
      const reviews = await Review.find({ product: req.params.productId })
        .populate('user', 'name avatar').sort({ createdAt: -1 });
      res.json({ success: true, reviews });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  };

  // POST /api/reviews/:productId
  exports.addReview = async (req, res) => {
    try {
      const { rating, title, comment } = req.body;
      const exists = await Review.findOne({
        product: req.params.productId, user: req.user.id
      });
      if (exists) return res.status(400).json({ message: 'You already reviewed this product' });

      const review = await Review.create({
        product: req.params.productId,
        user:    req.user.id,
        rating, title, comment
      });
      res.status(201).json({ success: true, review });
    } catch (err) {
      res.status(400).json({ message: err.message });
    }
  };

  // DELETE /api/reviews/:id
  exports.deleteReview = async (req, res) => {
    try {
      await Review.findByIdAndDelete(req.params.id);
      res.json({ success: true, message: 'Review deleted' });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  };

---

### Route — routes/reviews.js

  const router = require('express').Router();
  const auth   = require('../middleware/auth');
  const { getReviews, addReview, deleteReview } = require('../controllers/reviewController');

  router.get('/:productId',    getReviews);
  router.post('/:productId',   auth, addReview);
  router.delete('/:id',        auth, deleteReview);

  module.exports = router;

---

## BACKEND SECTION 6 — NEWSLETTER

Frontend connection: Section 10 Newsletter form submit

---

### Model — models/Newsletter.js

  const mongoose = require('mongoose');

  const newsletterSchema = new mongoose.Schema({
    name:        { type: String, required: true },
    email:       { type: String, required: true, unique: true, lowercase: true },
    couponUsed:  { type: Boolean, default: false },
    subscribedAt:{ type: Date, default: Date.now }
  });

  module.exports = mongoose.model('Newsletter', newsletterSchema);

---

### Controller — controllers/newsletterController.js

  const Newsletter = require('../models/Newsletter');
  const nodemailer = require('nodemailer');

  const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
  });

  // POST /api/newsletter/subscribe
  exports.subscribe = async (req, res) => {
    try {
      const { name, email } = req.body;
      if (!name || !email)
        return res.status(400).json({ message: 'Name and email required' });

      const exists = await Newsletter.findOne({ email });
      if (exists) return res.status(400).json({ message: 'Email already subscribed' });

      await Newsletter.create({ name, email });

      // Send welcome email with coupon
      await transporter.sendMail({
        from:    '"TechNova" <' + process.env.EMAIL_USER + '>',
        to:      email,
        subject: '🎉 Your 15% Discount Code — TechNova',
        html: `
          <div style="font-family:sans-serif;max-width:500px;margin:0 auto;">
            <h2 style="color:#00e5ff;">Welcome to TechNova, ${name}!</h2>
            <p>Here is your exclusive 15% off coupon code:</p>
            <div style="background:#111;border:2px dashed #00e5ff;padding:20px;
                        text-align:center;border-radius:8px;margin:20px 0;">
              <span style="font-size:2rem;font-weight:bold;
                           color:#00e5ff;letter-spacing:8px;">NOVA15</span>
            </div>
            <p>Use this code at checkout to get 15% off your first order.</p>
            <p style="color:#888;">Valid for 30 days. One use per customer.</p>
          </div>
        `
      });

      res.status(201).json({ success: true, message: 'Subscribed! Check your email.' });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  };

  // GET /api/newsletter/list  (admin only)
  exports.getSubscribers = async (req, res) => {
    try {
      const subscribers = await Newsletter.find().sort({ subscribedAt: -1 });
      res.json({ success: true, count: subscribers.length, subscribers });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  };

---

### Route — routes/newsletter.js

  const router = require('express').Router();
  const auth   = require('../middleware/auth');
  const { subscribe, getSubscribers } = require('../controllers/newsletterController');

  router.post('/subscribe', subscribe);
  router.get('/list',       auth, getSubscribers);

  module.exports = router;

---

### Frontend JS — Connect newsletter form to real API

Replace the setTimeout in Section 10 JS with this real fetch call.
Find in js/main.js:

  // Simulate API call (replace with real Node.js fetch later)
  setTimeout(() => {

Replace that entire setTimeout block with:

  fetch('http://localhost:5000/api/newsletter/subscribe', {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ name: nameVal, email: emailVal })
  })
  .then(r => r.json())
  .then(data => {
    if (data.success) {
      if (nlFormInner) nlFormInner.style.display = 'none';
      if (nlSuccess)   nlSuccess.style.display   = 'block';
      launchConfetti();
    } else {
      if (nlError) nlError.textContent = data.message;
      nlSubmit.disabled = false;
      if (nlBtnText)  nlBtnText.style.display  = 'inline';
      if (nlBtnArrow) nlBtnArrow.style.display = 'inline';
      if (nlLoader)   nlLoader.style.display   = 'none';
    }
  })
  .catch(() => {
    if (nlError) nlError.textContent = 'Server error. Please try again.';
    nlSubmit.disabled = false;
  });

---

## Complete API Reference

  Method  Endpoint                            Auth      Description
  ------  ----------------------------------  --------  ---------------------------
  POST    /api/auth/register                  Public    Register new user
  POST    /api/auth/login                     Public    Login, get JWT token
  GET     /api/auth/me                        Required  Get logged-in user profile

  GET     /api/products                       Public    Get all products (filter/sort)
  GET     /api/products/featured              Public    Get featured products
  GET     /api/products/deal                  Public    Get deal of the day
  GET     /api/products/:id                   Public    Get single product
  POST    /api/products                       Required  Create product (admin)
  PUT     /api/products/:id                   Required  Update product (admin)
  DELETE  /api/products/:id                   Required  Delete product (admin)

  GET     /api/cart                           Required  Get user cart
  POST    /api/cart/add                       Required  Add item to cart
  PUT     /api/cart/update                    Required  Update item quantity
  DELETE  /api/cart/remove/:productId         Required  Remove item from cart
  DELETE  /api/cart/clear                     Required  Clear entire cart

  POST    /api/orders/create-payment-intent   Required  Create Stripe payment
  POST    /api/orders                         Required  Place order
  GET     /api/orders/my                      Required  Get my orders
  GET     /api/orders/:id                     Required  Get single order

  GET     /api/reviews/:productId             Public    Get product reviews
  POST    /api/reviews/:productId             Required  Add review
  DELETE  /api/reviews/:id                    Required  Delete review

  POST    /api/newsletter/subscribe           Public    Subscribe with email
  GET     /api/newsletter/list                Required  Get all subscribers (admin)

---

## How to Run Everything Together

Terminal 1 — Start MongoDB (if local):
  mongod

Terminal 2 — Start backend:
  cd backend
  npm run dev
  (runs on http://localhost:5000)

Terminal 3 — Start frontend:
  Open index.html with Live Server in VS Code
  (runs on http://127.0.0.1:5500)

Test the API using Postman or Thunder Client (VS Code extension).

---

## Deployment

Frontend → Vercel
  1. Push frontend folder to GitHub
  2. Go to vercel.com → New Project → Import repo
  3. Deploy with zero config

Backend → Railway or Render (free)
  1. Push backend folder to GitHub
  2. Go to railway.app → New Project → Deploy from GitHub
  3. Add all .env variables in the Railway dashboard
  4. Update FRONTEND_URL in .env to your Vercel URL

Database → MongoDB Atlas (free cloud)
  1. Go to mongodb.com/atlas → Create free cluster
  2. Get connection string
  3. Replace MONGO_URI in .env with Atlas string

---

## Next Steps After Backend

1. Build pages/login.html    — login + register form
2. Build pages/cart.html     — cart items + checkout
3. Build pages/orders.html   — order history
4. Build pages/product.html  — single product detail page
5. Add admin dashboard       — manage products, orders, users