const Cart = require('../models/Cart');
const Order = require('../models/Order');
const User = require('../models/User');

function normalizeAddress(body = {}) {
  return {
    fullName: body.fullName || body.name || '',
    email: body.email || '',
    phone: body.phone || '',
    address: body.address || '',
    city: body.city || '',
    state: body.state || '',
    postalCode: body.postalCode || '',
    country: body.country || ''
  };
}

function normalizeItems(items = []) {
  return items.map((item) => ({
    key: item.key || item.productId || item.name,
    product: item.product || item.productId || null,
    name: item.name || 'Product',
    brand: item.brand || '',
    image: item.image || '',
    price: Number(item.price || 0),
    quantity: Math.max(1, Number(item.quantity || 1))
  }));
}

function calculateTotals(items, shipping = 0, tax = 0) {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const total = subtotal + Number(shipping || 0) + Number(tax || 0);
  return {
    subtotal: Number(subtotal.toFixed(2)),
    shipping: Number(Number(shipping || 0).toFixed(2)),
    tax: Number(Number(tax || 0).toFixed(2)),
    total: Number(total.toFixed(2))
  };
}

exports.getOrders = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('role');
    const query = user?.role === 'admin' ? {} : { user: req.user.id };
    const orders = await Order.find(query).sort({ createdAt: -1 });
    res.json({ success: true, orders });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const user = await User.findById(req.user.id).select('role');
    const isOwner = order.user && String(order.user) === String(req.user.id);
    if (user?.role !== 'admin' && !isOwner) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json({ success: true, order });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createOrder = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('name email role');
    const cartKey = req.body.cartKey || `user:${req.user.id}`;

    let items = normalizeItems(req.body.items || []);
    if (!items.length) {
      const cart = await Cart.findOne({ cartKey });
      items = normalizeItems(cart?.items || []);
    }

    if (!items.length) {
      return res.status(400).json({ message: 'Order items are required' });
    }

    const shippingAddress = normalizeAddress(req.body.shippingAddress || req.body);
    const totals = calculateTotals(items, req.body.shipping, req.body.tax);

    const order = await Order.create({
      user: user?._id || req.user.id,
      cartKey,
      customerName: req.body.customerName || user?.name || shippingAddress.fullName,
      customerEmail: req.body.customerEmail || user?.email || shippingAddress.email,
      items,
      shippingAddress,
      paymentMethod: req.body.paymentMethod || 'cash',
      status: 'pending',
      subtotal: totals.subtotal,
      shipping: totals.shipping,
      tax: totals.tax,
      total: totals.total,
      notes: req.body.notes || ''
    });

    await Cart.findOneAndUpdate({ cartKey }, { $set: { items: [] } });

    res.status(201).json({ success: true, order });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const allowed = ['pending', 'processing', 'paid', 'shipped', 'delivered', 'cancelled'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ message: 'Invalid order status' });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    order.status = status;
    await order.save();

    res.json({ success: true, order });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};
