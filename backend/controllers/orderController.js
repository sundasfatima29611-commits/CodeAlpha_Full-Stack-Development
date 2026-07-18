const asyncHandler = require('../utils/asyncHandler');
const Cart = require('../models/Cart');
const Order = require('../models/Order');
const { sendOrderConfirmationEmail } = require('../utils/mailer');

const FREE_SHIPPING_THRESHOLD = 100;
const FLAT_SHIPPING = 8;

// POST /api/orders  { shippingAddress, paymentMethod }
// Builds the order from the user's current cart, then clears the cart.
const createOrder = asyncHandler(async (req, res) => {
  const { shippingAddress, paymentMethod } = req.body;

  if (!shippingAddress || !shippingAddress.fullName || !shippingAddress.line1) {
    res.status(400);
    throw new Error('A valid shippingAddress is required');
  }

  const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
  if (!cart || cart.items.length === 0) {
    res.status(400);
    throw new Error('Your cart is empty');
  }

  const orderItems = cart.items
    .filter((item) => item.product)
    .map((item) => ({
      product: item.product._id,
      name: item.product.name,
      image: item.product.image,
      price: item.product.price,
      quantity: item.quantity,
    }));

  const itemsPrice = Number(
    orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0).toFixed(2)
  );
  const shippingPrice = itemsPrice >= FREE_SHIPPING_THRESHOLD ? 0 : FLAT_SHIPPING;
  const totalPrice = Number((itemsPrice + shippingPrice).toFixed(2));

  const order = await Order.create({
    user: req.user._id,
    orderItems,
    shippingAddress,
    paymentMethod: paymentMethod || 'Cash on Delivery',
    itemsPrice,
    shippingPrice,
    totalPrice,
  });

  cart.items = [];
  await cart.save();

  // Fire-and-forget — sendOrderConfirmationEmail swallows its own errors, so
  // a slow or misconfigured mail server never delays or breaks checkout.
  sendOrderConfirmationEmail(req.user, order);

  res.status(201).json(order);
});

// GET /api/orders/myorders
const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json(orders);
});

// GET /api/orders/:id
const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) {
    res.status(404);
    throw new Error('Order not found');
  }
  if (order.user.toString() !== req.user._id.toString() && !req.user.isAdmin) {
    res.status(403);
    throw new Error('Not authorized to view this order');
  }
  res.json(order);
});

// PUT /api/orders/:id/pay
// No real payment gateway is wired up — this just marks the order paid so the
// checkout flow has somewhere to land. Do not treat this as processing money.
const markOrderPaid = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) {
    res.status(404);
    throw new Error('Order not found');
  }
  if (order.user.toString() !== req.user._id.toString() && !req.user.isAdmin) {
    res.status(403);
    throw new Error('Not authorized to update this order');
  }

  order.isPaid = true;
  order.paidAt = new Date();
  order.status = 'processing';
  const updated = await order.save();
  res.json(updated);
});

module.exports = { createOrder, getMyOrders, getOrderById, markOrderPaid };
