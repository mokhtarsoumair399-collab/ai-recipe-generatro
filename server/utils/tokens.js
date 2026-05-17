import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const signAccessToken = (userId) =>
  jwt.sign({ sub: userId }, env.jwtAccessSecret, { expiresIn: env.accessTokenExpiresIn });

export const signRefreshToken = (userId) =>
  jwt.sign({ sub: userId, tokenId: crypto.randomUUID() }, env.jwtRefreshSecret, {
    expiresIn: env.refreshTokenExpiresIn
  });

export const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

export const refreshCookieOptions = {
  httpOnly: true,
  secure: env.isProduction,
  sameSite: env.isProduction ? 'none' : 'lax',
  path: '/api/auth',
  maxAge: 7 * 24 * 60 * 60 * 1000
};

export const clearRefreshCookieOptions = {
  ...refreshCookieOptions,
  maxAge: 0
};
