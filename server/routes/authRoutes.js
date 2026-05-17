import express from 'express';
import {
  login,
  logout,
  me,
  refresh,
  register,
  updatePreferences
} from '../controllers/authController.js';
import { authLimiter } from '../middleware/rateLimiters.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import { loginSchema, registerSchema, updatePreferencesSchema } from '../utils/validators.js';

const router = express.Router();

router.post('/register', authLimiter, validate(registerSchema), register);
router.post('/login', authLimiter, validate(loginSchema), login);
router.post('/refresh', refresh);
router.post('/logout', logout);
router.get('/me', protect, me);
router.put('/preferences', protect, validate(updatePreferencesSchema), updatePreferences);

export default router;
