const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const config = require('../config/env');
const User = require('../models/User');
const OrganizerProfile = require('../models/OrganizerProfile');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const signToken = (userId) =>
  jwt.sign({ id: userId }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });

const register = asyncHandler(async (req, res) => {
  const { name, email, phone, password, role, organizationName, city, interests } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const assignedRole = role === 'organizer' ? 'organizer' : 'user';

  const user = await User.create({
    name,
    email,
    phone,
    password,
    role: assignedRole,
    city: city || 'Mumbai',
    interests: Array.isArray(interests) && interests.length ? interests : undefined,
  });

  let organizerProfile = null;
  if (assignedRole === 'organizer') {
    organizerProfile = await OrganizerProfile.create({
      user: user._id,
      organizationName: organizationName || `${name} Curations`,
      city: user.city,
    });
  }

  const token = signToken(user._id);

  res.status(201).json({
    success: true,
    message: 'Welcome to EventSphere.',
    token,
    user,
    organizerProfile,
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Account is deactivated. Contact support.');
  }

  const organizerProfile =
    user.role === 'organizer' ? await OrganizerProfile.findOne({ user: user._id }) : null;

  const token = signToken(user._id);
  const safeUser = user.toJSON();

  res.json({
    success: true,
    message: 'Signed in successfully.',
    token,
    user: safeUser,
    organizerProfile,
  });
});

const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() });

  if (!user) {
    // Do not leak account existence in production, return friendly message
    return res.json({
      success: true,
      message: 'If an account matches this email, a reset code has been dispatched.',
    });
  }

  const rawCode = Math.floor(100000 + Math.random() * 900000).toString();
  const hashedToken = crypto.createHash('sha256').update(rawCode).digest('hex');

  user.resetPasswordToken = hashedToken;
  user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
  await user.save({ validateBeforeSave: false });

  res.json({
    success: true,
    message: 'A 6-digit password reset code has been generated.',
    ...(config.nodeEnv !== 'production'
      ? {
          devResetCode: rawCode,
          devNotice: 'Email delivery is not configured in development; use devResetCode to reset.',
        }
      : {}),
  });
});

const resetPassword = asyncHandler(async (req, res) => {
  const { email, token, newPassword } = req.body;

  const hashedToken = crypto.createHash('sha256').update(String(token)).digest('hex');
  const user = await User.findOne({
    email: email.toLowerCase(),
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: new Date() },
  }).select('+password');

  if (!user) {
    throw new ApiError(400, 'Reset code is invalid or has expired.');
  }

  user.password = newPassword;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  const authToken = signToken(user._id);

  res.json({
    success: true,
    message: 'Password updated successfully.',
    token: authToken,
    user: user.toJSON(),
  });
});

const getMe = asyncHandler(async (req, res) => {
  const organizerProfile =
    req.user.role === 'organizer'
      ? await OrganizerProfile.findOne({ user: req.user._id })
      : null;

  res.json({
    success: true,
    user: req.user,
    organizerProfile,
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const allowedFields = ['name', 'phone', 'city', 'interests', 'notificationPreferences', 'avatar'];
  const updates = {};

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  }

  if (req.file) {
    updates.avatar = `/uploads/${req.file.filename}`;
  }

  const user = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  });

  res.json({
    success: true,
    message: 'Profile updated.',
    user,
  });
});

const becomeOrganizer = asyncHandler(async (req, res) => {
  const { organizationName, tagline, bio, city, website } = req.body;

  const user = await User.findById(req.user._id);
  if (user.role !== 'organizer') {
    user.role = 'organizer';
    await user.save({ validateBeforeSave: false });
  }

  let profile = await OrganizerProfile.findOne({ user: user._id });
  if (profile) {
    profile.organizationName = organizationName || profile.organizationName;
    if (tagline !== undefined) profile.tagline = tagline;
    if (bio !== undefined) profile.bio = bio;
    if (city !== undefined) profile.city = city;
    if (website !== undefined) profile.website = website;
    await profile.save();
  } else {
    profile = await OrganizerProfile.create({
      user: user._id,
      organizationName: organizationName || `${user.name} Curations`,
      tagline: tagline || 'Curators of Distinguished Experiences',
      bio: bio || '',
      city: city || user.city || 'Mumbai',
      website: website || '',
    });
  }

  res.json({
    success: true,
    message: 'Organizer profile activated.',
    user,
    organizerProfile: profile,
  });
});

module.exports = {
  register,
  login,
  forgotPassword,
  resetPassword,
  getMe,
  updateProfile,
  becomeOrganizer,
};
