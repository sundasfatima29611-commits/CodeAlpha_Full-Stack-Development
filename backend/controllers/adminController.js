const asyncHandler = require('../utils/asyncHandler');
const Order = require('../models/Order');
const User = require('../models/User');
const Product = require('../models/Product');

// GET /api/admin/stats
const getStats = asyncHandler(async (req, res) => {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  thirtyDaysAgo.setHours(0, 0, 0, 0);

  const [
    revenueAgg,
    ordersByStatus,
    totalUsers,
    totalProducts,
    lowStockProducts,
    revenueByDay,
  ] = await Promise.all([
    Order.aggregate([
      { $match: { isPaid: true } },
      { $group: { _id: null, total: { $sum: '$totalPrice' }, count: { $sum: 1 } } },
    ]),
    Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    User.countDocuments(),
    Product.countDocuments(),
    Product.find({ countInStock: { $lt: 5 } })
      .select('name slug countInStock')
      .sort({ countInStock: 1 })
      .limit(10),
    Order.aggregate([
      { $match: { isPaid: true, paidAt: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$paidAt' } },
          total: { $sum: '$totalPrice' },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  const statusCounts = ordersByStatus.reduce((acc, row) => {
    acc[row._id] = row.count;
    return acc;
  }, {});

  res.json({
    revenue: revenueAgg[0]?.total || 0,
    paidOrders: revenueAgg[0]?.count || 0,
    totalOrders: Object.values(statusCounts).reduce((sum, n) => sum + n, 0),
    ordersByStatus: statusCounts,
    totalUsers,
    totalProducts,
    lowStockProducts,
    revenueByDay,
  });
});

// GET /api/admin/orders?page=1&limit=20
const getAllOrders = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));

  const [orders, total] = await Promise.all([
    Order.find({})
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Order.countDocuments(),
  ]);

  res.json({ orders, page, pages: Math.ceil(total / limit) || 1, total });
});

// PUT /api/admin/orders/:id/status  { status }
const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const validStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
  if (!validStatuses.includes(status)) {
    res.status(400);
    throw new Error(`status must be one of: ${validStatuses.join(', ')}`);
  }

  const order = await Order.findById(req.params.id);
  if (!order) {
    res.status(404);
    throw new Error('Order not found');
  }

  order.status = status;
  if (status === 'delivered') {
    order.isDelivered = true;
    order.deliveredAt = new Date();
  }

  const updated = await order.save();
  res.json(updated);
});

module.exports = { getStats, getAllOrders, updateOrderStatus };
