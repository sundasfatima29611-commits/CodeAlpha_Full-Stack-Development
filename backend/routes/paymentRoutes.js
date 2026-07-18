const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const {
  createStripeSession,
  verifyStripeSession,
  createJazzCashTransaction,
  jazzCashCallback,
  createEasypaisaTransaction,
  easypaisaCallback,
} = require('../controllers/paymentController');

const router = express.Router();

// Session/transaction creation requires a logged-in user (paying for their own order).
router.post('/stripe/create-session', protect, createStripeSession);
router.post('/stripe/verify', protect, verifyStripeSession);
router.post('/jazzcash/create-transaction', protect, createJazzCashTransaction);
router.post('/easypaisa/create-transaction', protect, createEasypaisaTransaction);

// Provider callbacks are hit directly by JazzCash/Easypaisa's servers/browser
// redirects, not by our own frontend — no auth token available, so these stay
// public and rely on the request's own signature/hash for verification.
router.post('/jazzcash/callback', jazzCashCallback);
router.post('/easypaisa/callback', easypaisaCallback);

module.exports = router;
