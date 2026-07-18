const express = require('express');
const { protect, admin } = require('../middleware/authMiddleware');
const { getStats, getAllOrders, updateOrderStatus } = require('../controllers/adminController');

const router = express.Router();

router.use(protect, admin);

router.get('/stats', getStats);
router.get('/orders', getAllOrders);
router.put('/orders/:id/status', updateOrderStatus);

module.exports = router;
