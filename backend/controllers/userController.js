const asyncHandler = require('../utils/asyncHandler');
const User = require('../models/User');

// GET /api/users/profile
const getProfile = asyncHandler(async (req, res) => {
  res.json(req.user);
});

// PUT /api/users/profile
const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  if (req.body.name) user.name = req.body.name;
  if (req.body.email) user.email = req.body.email.toLowerCase();
  if (req.body.password) {
    if (req.body.password.length < 6) {
      res.status(400);
      throw new Error('Password must be at least 6 characters');
    }
    user.password = req.body.password;
  }

  const updated = await user.save();
  res.json({
    _id: updated._id,
    name: updated.name,
    email: updated.email,
    isAdmin: updated.isAdmin,
  });
});

// GET /api/users/addresses
const listAddresses = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  res.json(user.addresses);
});

// POST /api/users/addresses
const addAddress = asyncHandler(async (req, res) => {
  const { fullName, line1, line2, city, state, postalCode, country, phone, label } = req.body;

  if (!fullName || !line1 || !city || !postalCode || !country) {
    res.status(400);
    throw new Error('fullName, line1, city, postalCode, and country are required');
  }

  const user = await User.findById(req.user._id);
  user.addresses.push({ fullName, line1, line2, city, state, postalCode, country, phone, label });
  await user.save();
  res.status(201).json(user.addresses);
});

// DELETE /api/users/addresses/:addressId
const deleteAddress = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  user.addresses = user.addresses.filter((a) => a._id.toString() !== req.params.addressId);
  await user.save();
  res.json(user.addresses);
});

module.exports = { getProfile, updateProfile, listAddresses, addAddress, deleteAddress };
