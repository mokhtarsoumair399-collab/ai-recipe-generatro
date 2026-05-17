import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import RefreshToken from '../models/RefreshToken.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  clearRefreshCookieOptions,
  hashToken,
  refreshCookieOptions,
  signAccessToken,
  signRefreshToken
} from '../utils/tokens.js';

const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  preferences: user.preferences,
  createdAt: user.createdAt
});

const persistRefreshToken = async (userId, token) => {
  const decoded = jwt.verify(token, env.jwtRefreshSecret);
  await RefreshToken.create({
    user: userId,
    tokenHash: hashToken(token),
    expiresAt: new Date(decoded.exp * 1000)
  });
};

const sendSession = async (res, user, statusCode = 200) => {
  const accessToken = signAccessToken(user._id.toString());
  const refreshToken = signRefreshToken(user._id.toString());

  await persistRefreshToken(user._id, refreshToken);
  res.cookie('refreshToken', refreshToken, refreshCookieOptions);

  res.status(statusCode).json({
    user: publicUser(user),
    accessToken
  });
};

export const register = asyncHandler(async (req, res) => {
  const exists = await User.exists({ email: req.body.email });
  if (exists) {
    throw new ApiError(409, 'Email is already registered');
  }

  const user = await User.create(req.body);
  await sendSession(res, user, 201);
});

export const login = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select('+password');

  if (!user || !(await user.comparePassword(req.body.password))) {
    throw new ApiError(401, 'Invalid email or password');
  }

  await sendSession(res, user);
});

export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies.refreshToken;
  if (!token) {
    throw new ApiError(401, 'Refresh token missing');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwtRefreshSecret);
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  const stored = await RefreshToken.findOne({ tokenHash: hashToken(token), revokedAt: null });
  if (!stored) {
    throw new ApiError(401, 'Refresh token has been revoked');
  }

  stored.revokedAt = new Date();
  await stored.save();

  const user = await User.findById(decoded.sub);
  if (!user) {
    throw new ApiError(401, 'User no longer exists');
  }

  await sendSession(res, user);
});

export const logout = asyncHandler(async (req, res) => {
  const token = req.cookies.refreshToken;

  if (token) {
    await RefreshToken.updateOne({ tokenHash: hashToken(token) }, { revokedAt: new Date() });
  }

  res.cookie('refreshToken', '', clearRefreshCookieOptions);
  res.status(204).send();
});

export const me = asyncHandler(async (req, res) => {
  res.json({ user: publicUser(req.user) });
});

export const updatePreferences = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { preferences: req.body },
    { new: true, runValidators: true }
  );

  res.json({ user: publicUser(user) });
});
