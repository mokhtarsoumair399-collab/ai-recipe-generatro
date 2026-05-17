import cors from 'cors';
import helmet from 'helmet';
import { env } from '../config/env.js';

const localDevOriginPattern = /^https?:\/\/(localhost|127\.0\.0\.1):\d+$/;

const isAllowedOrigin = (origin) => {
  if (!origin) return true;
  const normalizedOrigin = origin.replace(/\/$/, '');
  return env.clientUrls.includes(normalizedOrigin) || (!env.isProduction && localDevOriginPattern.test(normalizedOrigin));
};

export const securityMiddleware = [
  helmet(),
  cors({
    origin(origin, callback) {
      if (isAllowedOrigin(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`CORS blocked origin: ${origin}`));
      }
    },
    credentials: true
  })
];
