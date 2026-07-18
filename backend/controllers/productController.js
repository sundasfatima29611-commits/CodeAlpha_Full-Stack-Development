const asyncHandler = require('../utils/asyncHandler');
const Product = require('../models/Product');

// GET /api/products?category=women&keyword=hoodie&featured=true&minPrice=20&maxPrice=200&minRating=4&sort=price-asc&page=1&limit=24
const getProducts = asyncHandler(async (req, res) => {
  const { category, keyword, featured, minPrice, maxPrice, minRating, sort } = req.query;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 48));

  const filter = {};
  if (category && category !== 'all') filter.category = category;
  if (featured === 'true') filter.featured = true;
  if (keyword) filter.$text = { $search: keyword };

  const minPriceNum = Number(minPrice);
  const maxPriceNum = Number(maxPrice);
  if (minPrice !== undefined && minPrice !== '' && Number.isFinite(minPriceNum)) {
    filter.price = { ...filter.price, $gte: minPriceNum };
  }
  if (maxPrice !== undefined && maxPrice !== '' && Number.isFinite(maxPriceNum)) {
    filter.price = { ...filter.price, $lte: maxPriceNum };
  }

  const minRatingNum = Number(minRating);
  if (minRating !== undefined && minRating !== '' && Number.isFinite(minRatingNum)) {
    filter.rating = { $gte: minRatingNum };
  }

  const sortMap = {
    'price-asc': { price: 1 },
    'price-desc': { price: -1 },
    newest: { createdAt: -1 },
    rating: { rating: -1 },
    featured: { featured: -1, createdAt: -1 },
  };
  const sortOrder = sortMap[sort] || { createdAt: -1 };

  const [products, total] = await Promise.all([
    Product.find(filter)
      .sort(sortOrder)
      .skip((page - 1) * limit)
      .limit(limit),
    Product.countDocuments(filter),
  ]);

  res.json({
    products,
    page,
    pages: Math.ceil(total / limit) || 1,
    total,
  });
});

// GET /api/products/:slug
const getProductBySlug = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug }).populate(
    'reviews.user',
    'name'
  );
  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }
  res.json(product);
});

// POST /api/products (admin)
const createProduct = asyncHandler(async (req, res) => {
  const { slug, name, description, price, category, image, featured, countInStock } = req.body;

  if (!slug || !name || !description || price == null || !category || !image) {
    res.status(400);
    throw new Error('slug, name, description, price, category, and image are required');
  }

  const product = await Product.create({
    slug,
    name,
    description,
    price,
    category,
    image,
    featured: Boolean(featured),
    countInStock: countInStock ?? 25,
  });

  res.status(201).json(product);
});

// PUT /api/products/:slug (admin)
const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug });
  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }

  const fields = ['name', 'description', 'price', 'category', 'image', 'featured', 'countInStock'];
  fields.forEach((field) => {
    if (req.body[field] !== undefined) product[field] = req.body[field];
  });

  const updated = await product.save();
  res.json(updated);
});

// DELETE /api/products/:slug (admin)
const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findOneAndDelete({ slug: req.params.slug });
  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }
  res.json({ message: 'Product removed' });
});

// POST /api/products/:slug/reviews (protected)
const createReview = asyncHandler(async (req, res) => {
  const { rating, comment } = req.body;
  if (!rating || !comment) {
    res.status(400);
    throw new Error('rating and comment are required');
  }

  const product = await Product.findOne({ slug: req.params.slug });
  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }

  const alreadyReviewed = product.reviews.some(
    (r) => r.user.toString() === req.user._id.toString()
  );
  if (alreadyReviewed) {
    res.status(400);
    throw new Error('You have already reviewed this product');
  }

  product.reviews.push({
    user: req.user._id,
    name: req.user.name,
    rating: Number(rating),
    comment,
  });

  product.numReviews = product.reviews.length;
  product.rating =
    product.reviews.reduce((sum, r) => sum + r.rating, 0) / product.reviews.length;

  await product.save();
  res.status(201).json({ message: 'Review added' });
});

module.exports = {
  getProducts,
  getProductBySlug,
  createProduct,
  updateProduct,
  deleteProduct,
  createReview,
};
