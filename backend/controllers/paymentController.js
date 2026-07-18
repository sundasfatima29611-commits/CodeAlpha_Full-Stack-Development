const asyncHandler = require('../utils/asyncHandler');
const Order = require('../models/Order');
const { jazzCashSecureHash, easypaisaHashedRequest } = require('../utils/paymentHash');

function getFrontendBaseUrl() {
  const configured = (process.env.CLIENT_ORIGIN || '').split(',')[0].trim();
  return configured || 'http://localhost:8934';
}

async function loadPayableOrder(req, res) {
  const order = await Order.findById(req.body.orderId);
  if (!order) {
    res.status(404);
    throw new Error('Order not found');
  }
  if (order.user.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error('Not authorized to pay for this order');
  }
  if (order.isPaid) {
    res.status(400);
    throw new Error('Order is already paid');
  }
  return order;
}

// ---------- Stripe ----------

function getStripeClient() {
  if (!process.env.STRIPE_SECRET_KEY) {
    const err = new Error('Stripe is not configured (missing STRIPE_SECRET_KEY)');
    err.statusCode = 503;
    throw err;
  }
  // Lazily required so the app can boot without the key set at all.
  const Stripe = require('stripe');
  return new Stripe(process.env.STRIPE_SECRET_KEY);
}

// POST /api/payments/stripe/create-session  { orderId }
const createStripeSession = asyncHandler(async (req, res) => {
  const order = await loadPayableOrder(req, res);
  order.paymentProvider = 'stripe';
  await order.save();
  const stripe = getStripeClient();
  const baseUrl = getFrontendBaseUrl();

  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    payment_method_types: ['card'],
    line_items: order.orderItems.map((item) => ({
      quantity: item.quantity,
      price_data: {
        currency: 'usd',
        unit_amount: Math.round(item.price * 100),
        product_data: { name: item.name },
      },
    })),
    shipping_options:
      order.shippingPrice > 0
        ? [
            {
              shipping_rate_data: {
                type: 'fixed_amount',
                fixed_amount: { amount: Math.round(order.shippingPrice * 100), currency: 'usd' },
                display_name: 'Shipping',
              },
            },
          ]
        : undefined,
    metadata: { orderId: order._id.toString() },
    success_url: `${baseUrl}/checkout.html?orderId=${order._id}&provider=stripe&status=success&sessionId={CHECKOUT_SESSION_ID}`,
    cancel_url: `${baseUrl}/checkout.html?orderId=${order._id}&provider=stripe&status=cancelled`,
  });

  order.paymentProvider = 'stripe';
  order.paymentResult = { id: session.id, status: 'pending', updateTime: new Date().toISOString() };
  await order.save();

  res.json({ url: session.url });
});

function markOrderPaidFromStripeSession(order, session) {
  order.isPaid = true;
  order.paidAt = new Date();
  order.status = 'processing';
  order.paymentResult = {
    id: session.payment_intent || session.id,
    status: 'paid',
    updateTime: new Date().toISOString(),
    raw: session,
  };
}

// POST /api/payments/stripe/verify  { orderId, sessionId }
// A webhook needs a publicly reachable URL, which localhost isn't — this lets
// the browser confirm payment itself right after Stripe redirects back, by
// asking Stripe directly whether that session actually completed. Safe
// because it only ever trusts Stripe's own API response, never the URL.
const verifyStripeSession = asyncHandler(async (req, res) => {
  const { orderId, sessionId } = req.body;
  if (!orderId || !sessionId) {
    res.status(400);
    throw new Error('orderId and sessionId are required');
  }

  const order = await Order.findById(orderId);
  if (!order) {
    res.status(404);
    throw new Error('Order not found');
  }
  if (order.user.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error('Not authorized to verify this order');
  }

  if (order.isPaid) {
    return res.json(order);
  }

  const stripe = getStripeClient();
  let session;
  try {
    session = await stripe.checkout.sessions.retrieve(sessionId);
  } catch (err) {
    res.status(400);
    throw new Error('Invalid or expired Stripe session');
  }

  if (session.metadata?.orderId !== orderId) {
    res.status(400);
    throw new Error('Session does not match this order');
  }

  if (session.payment_status === 'paid') {
    markOrderPaidFromStripeSession(order, session);
    await order.save();
  }

  res.json(order);
});

// POST /api/payments/stripe/webhook  (raw body, no auth — verified by Stripe signature)
const stripeWebhook = asyncHandler(async (req, res) => {
  if (!process.env.STRIPE_WEBHOOK_SECRET || !process.env.STRIPE_SECRET_KEY) {
    return res.status(503).json({ message: 'Stripe is not configured' });
  }

  const Stripe = require('stripe');
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  const signature = req.headers['stripe-signature'];

  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, signature, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    return res.status(400).json({ message: `Webhook signature verification failed: ${err.message}` });
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    const orderId = session.metadata?.orderId;
    if (orderId) {
      const order = await Order.findById(orderId);
      if (order && !order.isPaid) {
        markOrderPaidFromStripeSession(order, session);
        await order.save();
      }
    }
  }

  res.json({ received: true });
});

// ---------- JazzCash ----------

// POST /api/payments/jazzcash/create-transaction  { orderId }
const createJazzCashTransaction = asyncHandler(async (req, res) => {
  if (!process.env.JAZZCASH_MERCHANT_ID || !process.env.JAZZCASH_PASSWORD || !process.env.JAZZCASH_INTEGRITY_SALT) {
    res.status(503);
    throw new Error('JazzCash is not configured (missing JAZZCASH_MERCHANT_ID/PASSWORD/INTEGRITY_SALT)');
  }

  const order = await loadPayableOrder(req, res);
  const baseUrl = getFrontendBaseUrl();

  const now = new Date();
  const expiry = new Date(now.getTime() + 60 * 60 * 1000); // 1 hour expiry
  const pad = (n) => String(n).padStart(2, '0');
  const formatDateTime = (d) =>
    `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;

  const txnRefNo = `T${Date.now()}`;

  const fields = {
    pp_Version: '1.1',
    pp_TxnType: 'MWALLET',
    pp_Language: 'EN',
    pp_MerchantID: process.env.JAZZCASH_MERCHANT_ID,
    pp_Password: process.env.JAZZCASH_PASSWORD,
    pp_TxnRefNo: txnRefNo,
    pp_Amount: String(Math.round(order.totalPrice * 100)), // JazzCash amounts are in paisas
    pp_TxnCurrency: 'PKR',
    pp_TxnDateTime: formatDateTime(now),
    pp_TxnExpiryDateTime: formatDateTime(expiry),
    pp_BillReference: order._id.toString(),
    pp_Description: `Trendora order ${order._id}`,
    pp_ReturnURL: process.env.JAZZCASH_RETURN_URL || `${baseUrl.replace('8934', '5001')}/api/payments/jazzcash/callback`,
  };

  fields.pp_SecureHash = jazzCashSecureHash(fields, process.env.JAZZCASH_INTEGRITY_SALT);

  order.paymentProvider = 'jazzcash';
  order.paymentResult = { id: txnRefNo, status: 'pending', updateTime: new Date().toISOString() };
  await order.save();

  const actionUrl =
    process.env.JAZZCASH_ENV === 'production'
      ? 'https://payments.jazzcash.com.pk/CustomerPortal/transactionmanagement/merchantform/'
      : 'https://sandbox.jazzcash.com.pk/CustomerPortal/transactionmanagement/merchantform/';

  res.json({ actionUrl, fields });
});

// POST /api/payments/jazzcash/callback  (JazzCash posts back here after payment)
const jazzCashCallback = asyncHandler(async (req, res) => {
  const baseUrl = getFrontendBaseUrl();
  const params = { ...req.body };
  const receivedHash = params.pp_SecureHash;
  delete params.pp_SecureHash;

  const expectedHash = jazzCashSecureHash(params, process.env.JAZZCASH_INTEGRITY_SALT || '');
  const order = await Order.findOne({ 'paymentResult.id': params.pp_TxnRefNo });

  if (!order || receivedHash !== expectedHash) {
    return res.redirect(
      `${baseUrl}/checkout.html?provider=jazzcash&status=failed${order ? `&orderId=${order._id}` : ''}`
    );
  }

  if (params.pp_ResponseCode === '000') {
    order.isPaid = true;
    order.paidAt = new Date();
    order.status = 'processing';
    order.paymentResult = {
      id: params.pp_TxnRefNo,
      status: 'paid',
      updateTime: new Date().toISOString(),
      raw: params,
    };
    await order.save();
    return res.redirect(`${baseUrl}/checkout.html?orderId=${order._id}&provider=jazzcash&status=success`);
  }

  order.paymentResult.status = 'failed';
  order.paymentResult.raw = params;
  await order.save();
  res.redirect(`${baseUrl}/checkout.html?orderId=${order._id}&provider=jazzcash&status=failed`);
});

// ---------- Easypaisa ----------

// POST /api/payments/easypaisa/create-transaction  { orderId }
const createEasypaisaTransaction = asyncHandler(async (req, res) => {
  if (!process.env.EASYPAISA_STORE_ID || !process.env.EASYPAISA_HASH_KEY) {
    res.status(503);
    throw new Error('Easypaisa is not configured (missing EASYPAISA_STORE_ID/HASH_KEY)');
  }

  const order = await loadPayableOrder(req, res);
  const baseUrl = getFrontendBaseUrl();

  const orderRefNum = `EP${Date.now()}`;
  const expiryDate = new Date(Date.now() + 60 * 60 * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  const formatExpiry = (d) =>
    `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;

  const fields = {
    storeId: process.env.EASYPAISA_STORE_ID,
    orderRefNum,
    amount: order.totalPrice.toFixed(2),
    postBackURL: process.env.EASYPAISA_RETURN_URL || `${baseUrl.replace('8934', '5001')}/api/payments/easypaisa/callback`,
    expiryDate: formatExpiry(expiryDate),
    autoRedirect: '1',
  };

  const merchantHashedReq = easypaisaHashedRequest(fields, process.env.EASYPAISA_HASH_KEY);

  order.paymentProvider = 'easypaisa';
  order.paymentResult = { id: orderRefNum, status: 'pending', updateTime: new Date().toISOString() };
  await order.save();

  const actionUrl =
    process.env.EASYPAISA_ENV === 'production'
      ? 'https://easypay.easypaisa.com.pk/easypay/Index.jsf'
      : 'https://easypaystg.easypaisa.com.pk/easypay/Index.jsf';

  res.json({ actionUrl, fields: { ...fields, merchantHashedReq } });
});

// POST /api/payments/easypaisa/callback  (Easypaisa posts back here after payment)
const easypaisaCallback = asyncHandler(async (req, res) => {
  const baseUrl = getFrontendBaseUrl();
  const { orderRefNum, status } = req.body;

  const order = await Order.findOne({ 'paymentResult.id': orderRefNum });
  if (!order) {
    return res.redirect(`${baseUrl}/checkout.html?provider=easypaisa&status=failed`);
  }

  if (String(status).toUpperCase() === '0000' || String(status).toUpperCase() === 'SUCCESS') {
    order.isPaid = true;
    order.paidAt = new Date();
    order.status = 'processing';
    order.paymentResult = {
      id: orderRefNum,
      status: 'paid',
      updateTime: new Date().toISOString(),
      raw: req.body,
    };
    await order.save();
    return res.redirect(`${baseUrl}/checkout.html?orderId=${order._id}&provider=easypaisa&status=success`);
  }

  order.paymentResult.status = 'failed';
  order.paymentResult.raw = req.body;
  await order.save();
  res.redirect(`${baseUrl}/checkout.html?orderId=${order._id}&provider=easypaisa&status=failed`);
});

module.exports = {
  createStripeSession,
  verifyStripeSession,
  stripeWebhook,
  createJazzCashTransaction,
  jazzCashCallback,
  createEasypaisaTransaction,
  easypaisaCallback,
};
