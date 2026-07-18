const asyncHandler = require('../utils/asyncHandler');
const generateToken = require('../utils/generateToken');
const User = require('../models/User');
const { sendWelcomeEmail } = require('../utils/mailer');

function toAuthResponse(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    isAdmin: user.isAdmin,
    token: generateToken(user._id),
  };
}

// The ONLY path to isAdmin: true. No registration or profile-update field
// can ever set it directly — a user is promoted solely by owning the exact
// mailbox the developer configured in ADMIN_EMAIL (like designating the
// store owner/first admin account in Shopify or WordPress). Leave
// ADMIN_EMAIL unset in production once the real admin account exists, so a
// later email change elsewhere can't accidentally mint a new admin.
async function promoteConfiguredAdmin(user) {
  const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  if (adminEmail && !user.isAdmin && user.email === adminEmail) {
    user.isAdmin = true;
    await user.save();
  }
  return user;
}

// POST /api/auth/register
const registerUser = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    res.status(400);
    throw new Error('Name, email, and password are required');
  }
  if (password.length < 6) {
    res.status(400);
    throw new Error('Password must be at least 6 characters');
  }

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    res.status(400);
    throw new Error('An account with that email already exists');
  }

  let user = await User.create({ name, email, password });
  user = await promoteConfiguredAdmin(user);

  // Fire-and-forget — sendWelcomeEmail swallows its own errors, so a slow or
  // misconfigured mail server never delays or breaks registration.
  sendWelcomeEmail(user);

  res.status(201).json(toAuthResponse(user));
});

// POST /api/auth/login
const loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400);
    throw new Error('Email and password are required');
  }

  let user = await User.findOne({ email: email.toLowerCase() });
  if (!user || !(await user.matchPassword(password))) {
    res.status(401);
    throw new Error('Invalid email or password');
  }

  user = await promoteConfiguredAdmin(user);
  res.json(toAuthResponse(user));
});

module.exports = { registerUser, loginUser };
