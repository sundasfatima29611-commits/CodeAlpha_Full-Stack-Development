const express = require('express');
const { protect, admin } = require('../middleware/authMiddleware');
const {
  getProducts,
  getProductBySlug,
  createProduct,
  updateProduct,
  deleteProduct,
  createReview,
} = require('../controllers/productController');

const router = express.Router();

router.get('/', getProducts);
router.post('/', protect, admin, createProduct);
router.get('/:slug', getProductBySlug);
router.put('/:slug', protect, admin, updateProduct);
router.delete('/:slug', protect, admin, deleteProduct);
router.post('/:slug/reviews', protect, createReview);

module.exports = router;
