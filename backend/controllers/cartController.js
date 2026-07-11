const asyncHandler = require('../utils/asyncHandler');
const Cart = require('../models/Cart');
const Product = require('../models/Product');

async function getOrCreateCart(userId) {
  let cart = await Cart.findOne({ user: userId });
  if (!cart) cart = await Cart.create({ user: userId, items: [] });
  return cart;
}

function serializeCart(cart) {
  const items = cart.items
    .filter((item) => item.product) // drop items whose product was deleted
    .map((item) => ({
      product: item.product,
      quantity: item.quantity,
      lineTotal: Number((item.product.price * item.quantity).toFixed(2)),
    }));

  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);

  return { _id: cart._id, items, subtotal: Number(subtotal.toFixed(2)) };
}

// GET /api/cart
const getCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);
  await cart.populate('items.product');
  res.json(serializeCart(cart));
});

// POST /api/cart  { slug, quantity }
const addToCart = asyncHandler(async (req, res) => {
  const { slug, quantity = 1 } = req.body;
  if (!slug) {
    res.status(400);
    throw new Error('slug is required');
  }
  if (quantity < 1) {
    res.status(400);
    throw new Error('quantity must be at least 1');
  }

  const product = await Product.findOne({ slug });
  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }

  const cart = await getOrCreateCart(req.user._id);
  const existing = cart.items.find((item) => item.product.toString() === product._id.toString());

  if (existing) {
    existing.quantity += quantity;
  } else {
    cart.items.push({ product: product._id, quantity });
  }

  await cart.save();
  await cart.populate('items.product');
  res.status(201).json(serializeCart(cart));
});

// PUT /api/cart/:slug  { quantity }
const updateCartItem = asyncHandler(async (req, res) => {
  const { quantity } = req.body;
  if (!quantity || quantity < 1) {
    res.status(400);
    throw new Error('quantity must be at least 1 (use DELETE to remove an item)');
  }

  const product = await Product.findOne({ slug: req.params.slug });
  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }

  const cart = await getOrCreateCart(req.user._id);
  const item = cart.items.find((i) => i.product.toString() === product._id.toString());
  if (!item) {
    res.status(404);
    throw new Error('Item not in cart');
  }

  item.quantity = quantity;
  await cart.save();
  await cart.populate('items.product');
  res.json(serializeCart(cart));
});

// DELETE /api/cart/:slug
const removeFromCart = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug });
  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }

  const cart = await getOrCreateCart(req.user._id);
  cart.items = cart.items.filter((i) => i.product.toString() !== product._id.toString());
  await cart.save();
  await cart.populate('items.product');
  res.json(serializeCart(cart));
});

// DELETE /api/cart
const clearCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);
  cart.items = [];
  await cart.save();
  res.json(serializeCart(cart));
});

module.exports = { getCart, addToCart, updateCartItem, removeFromCart, clearCart };
