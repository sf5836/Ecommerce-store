const Cart = require('../models/Cart');
const Product = require('../models/Product');

function getCartKey(req) {
  return req.body.cartKey || req.query.cartKey || req.headers['x-cart-key'];
}

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function toCartItem(item) {
  const quantity = Math.max(1, Number(item.quantity || 1));
  const price = Number(item.price || 0);

  return {
    key: item.key,
    product: item.product || null,
    name: item.name,
    brand: item.brand || '',
    category: item.category || '',
    image: item.image || '',
    price,
    quantity,
    lineTotal: Number((price * quantity).toFixed(2))
  };
}

function formatCart(cart) {
  const items = (cart?.items || []).map(toCartItem);
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);

  return {
    cartKey: cart?.cartKey || '',
    items,
    itemCount,
    subtotal: Number(subtotal.toFixed(2))
  };
}

async function getOrCreateCart(cartKey) {
  let cart = await Cart.findOne({ cartKey });
  if (!cart) {
    cart = await Cart.create({ cartKey, items: [] });
  }
  return cart;
}

exports.getCart = async (req, res) => {
  try {
    const cartKey = getCartKey(req);
    if (!cartKey) {
      return res.status(400).json({ message: 'cartKey is required' });
    }

    const cart = await Cart.findOne({ cartKey });
    res.json({ success: true, cart: formatCart(cart) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.addToCart = async (req, res) => {
  try {
    const cartKey = getCartKey(req);
    if (!cartKey) {
      return res.status(400).json({ message: 'cartKey is required' });
    }

    const quantity = Math.max(1, Number(req.body.quantity || 1));
    const productId = req.body.productId;
    let snapshot = {
      key: req.body.key,
      name: req.body.name,
      brand: req.body.brand,
      category: req.body.category,
      image: req.body.image,
      price: Number(req.body.price || 0),
      product: productId || null
    };

    if (productId) {
      const product = await Product.findById(productId);
      if (!product) {
        return res.status(404).json({ message: 'Product not found' });
      }
      snapshot = {
        key: product._id.toString(),
        product: product._id,
        name: product.name,
        brand: product.brand,
        category: product.category,
        image: Array.isArray(product.images) ? (product.images[0] || '') : '',
        price: Number(product.price || 0)
      };
    }

    if (!snapshot.name) {
      return res.status(400).json({ message: 'Product name is required' });
    }

    snapshot.key = snapshot.key || productId || slugify(`${snapshot.brand}-${snapshot.name}-${snapshot.category}`);

    const cart = await getOrCreateCart(cartKey);
    const existing = cart.items.find((item) => item.key === snapshot.key);

    if (existing) {
      existing.quantity += quantity;
      if (snapshot.product) existing.product = snapshot.product;
      existing.name = snapshot.name;
      existing.brand = snapshot.brand || existing.brand;
      existing.category = snapshot.category || existing.category;
      existing.image = snapshot.image || existing.image;
      existing.price = snapshot.price || existing.price;
    } else {
      cart.items.push({ ...snapshot, quantity });
    }

    await cart.save();
    res.status(200).json({ success: true, cart: formatCart(cart) });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.updateCartItem = async (req, res) => {
  try {
    const cartKey = getCartKey(req);
    if (!cartKey) {
      return res.status(400).json({ message: 'cartKey is required' });
    }

    const itemKey = req.body.key || req.body.productId || req.body.itemKey;
    const quantity = Math.max(0, Number(req.body.quantity || 0));
    if (!itemKey) {
      return res.status(400).json({ message: 'Item key is required' });
    }

    const cart = await Cart.findOne({ cartKey });
    if (!cart) {
      return res.status(404).json({ message: 'Cart not found' });
    }

    const item = cart.items.find((entry) => entry.key === itemKey);
    if (!item) {
      return res.status(404).json({ message: 'Item not found in cart' });
    }

    if (quantity <= 0) {
      cart.items = cart.items.filter((entry) => entry.key !== itemKey);
    } else {
      item.quantity = quantity;
    }

    await cart.save();
    res.json({ success: true, cart: formatCart(cart) });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.removeFromCart = async (req, res) => {
  try {
    const cartKey = getCartKey(req);
    if (!cartKey) {
      return res.status(400).json({ message: 'cartKey is required' });
    }

    const itemKey = req.params.itemKey;
    const cart = await Cart.findOne({ cartKey });
    if (!cart) {
      return res.status(404).json({ message: 'Cart not found' });
    }

    cart.items = cart.items.filter((item) => item.key !== itemKey);
    await cart.save();

    res.json({ success: true, cart: formatCart(cart) });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.clearCart = async (req, res) => {
  try {
    const cartKey = getCartKey(req);
    if (!cartKey) {
      return res.status(400).json({ message: 'cartKey is required' });
    }

    const cart = await Cart.findOneAndUpdate(
      { cartKey },
      { $set: { items: [] } },
      { new: true, upsert: true }
    );

    res.json({ success: true, cart: formatCart(cart) });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};
