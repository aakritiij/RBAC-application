import express from 'express';
import {
  registerUser,
  loginUser,
  logoutUser,
  getMe,
  refreshToken,
} from '../controllers/authController.js';
import { verifyToken, optionalAuth } from '../middleware/authMiddleware.js';
import { 
  registerValidation, 
  loginValidation 
} from '../middleware/validators.js';
import { authLimiter } from '../config/rateLimiter.js';

const router = express.Router();

// @route   POST /api/auth/register
router.post('/register', authLimiter, registerValidation, registerUser);

// @route   POST /api/auth/login
router.post('/login', authLimiter, loginValidation, loginUser);

// @route   POST /api/auth/logout
router.post('/logout', optionalAuth, logoutUser);

// @route   POST /api/auth/refresh
router.post('/refresh', refreshToken);

// @route   GET /api/auth/me
router.get('/me', verifyToken, getMe);

export default router;