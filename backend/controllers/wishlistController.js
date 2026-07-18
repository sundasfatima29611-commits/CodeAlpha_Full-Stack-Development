const asyncHandler = require('../utils/asyncHandler');
const Wishlist = require('../models/Wishlist');
const Product = require('../models/Product');

async function getOrCreateWishlist(userId) {
  let wishlist = await Wishlist.findOne({ user: userId });
  if (!wishlist) wishlist = await Wishlist.create({ user: userId, products: [] });
  return wishlist;
}

// GET /api/wishlist
const getWishlist = asyncHandler(async (req, res) => {
  const wishlist = await getOrCreateWishlist(req.user._id);
  await wishlist.populate('products');
  res.json({ _id: wishlist._id, products: wishlist.products.filter(Boolean) });
});

// POST /api/wishlist  { slug }
const addToWishlist = asyncHandler(async (req, res) => {
  const { slug } = req.body;
  if (!slug) {
    res.status(400);
    throw new Error('slug is required');
  }

  const product = await Product.findOne({ slug });
  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }

  const wishlist = await getOrCreateWishlist(req.user._id);
  const alreadySaved = wishlist.products.some((p) => p.toString() === product._id.toString());
  if (!alreadySaved) {
    wishlist.products.push(product._id);
    await wishlist.save();
  }

  await wishlist.populate('products');
  res.status(201).json({ _id: wishlist._id, products: wishlist.products.filter(Boolean) });
});

// DELETE /api/wishlist/:slug
const removeFromWishlist = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug });
  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }

  const wishlist = await getOrCreateWishlist(req.user._id);
  wishlist.products = wishlist.products.filter((p) => p.toString() !== product._id.toString());
  await wishlist.save();
  await wishlist.populate('products');
  res.json({ _id: wishlist._id, products: wishlist.products.filter(Boolean) });
});

module.exports = { getWishlist, addToWishlist, removeFromWishlist };
