import User from '../models/User.js';
import AuditLog from '../models/AuditLog.js';
import jwt from 'jsonwebtoken';
import { AppError } from '../middleware/errorHandler.js';
import { getCorrelationId } from '../utils/correlationId.js';
import logger from '../utils/logger.js';

// Helper to generate tokens
const generateToken = (res, userId, userRole) => {
  const accessToken = jwt.sign(
    { userId, role: userRole }, 
    process.env.JWT_ACCESS_SECRET, 
    { expiresIn: '15m' }
  );
  
  const refreshToken = jwt.sign(
    { userId }, 
    process.env.JWT_REFRESH_SECRET, 
    { expiresIn: '7d' }
  );

  // Set accessToken in httpOnly cookie
  res.cookie('accessToken', accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV !== 'development',
    sameSite: 'strict',
    maxAge: 15 * 60 * 1000, // 15 minutes
  });

  // Set refreshToken in httpOnly cookie
  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV !== 'development',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });
};

// @desc    Register a new user
// @route   POST /api/auth/register
export const registerUser = async (req, res, next) => {
  try {
    const { email, password, role, name } = req.body;

    const userExists = await User.findOne({ email });
    if (userExists) {
      throw new AppError('User already exists', 400);
    }

    const user = await User.create({
      email,
      password,
      name,
      role: role || 'Viewer', // Default to Viewer if not provided
    });

    // Log audit trail
    await AuditLog.log({
      userId: user._id,
      action: 'USER_REGISTER',
      resourceType: 'User',
      resourceId: user._id,
      details: {
        email: user.email,
        role: user.role,
      },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
      correlationId: getCorrelationId(req),
    });

    logger.info('User registered', {
      correlationId: getCorrelationId(req),
      userId: user._id,
      email: user.email,
      role: user.role,
    });

    generateToken(res, user._id, user.role);
    
    res.status(201).json({
      success: true,
      data: {
        _id: user._id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Auth user & get token (Login)
// @route   POST /api/auth/login
export const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');

    if (!user) {
      throw new AppError('Invalid email or password', 401);
    }

    // Check if account is locked
    if (user.isLocked()) {
      throw new AppError('Account is temporarily locked due to multiple failed login attempts. Please try again later.', 423);
    }

    // Check if account is active
    if (!user.isActive) {
      throw new AppError('Account is deactivated', 403);
    }

    const isMatch = await user.matchPassword(password);
    
    if (!isMatch) {
      // Increment failed login attempts
      await user.incLoginAttempts();
      
      logger.warn('Failed login attempt', {
        correlationId: getCorrelationId(req),
        email,
        ip: req.ip,
      });
      
      throw new AppError('Invalid email or password', 401);
    }

    // Reset failed login attempts on successful login
    await user.resetLoginAttempts();

    // Log audit trail
    await AuditLog.log({
      userId: user._id,
      action: 'USER_LOGIN',
      resourceType: 'Auth',
      details: {
        email: user.email,
      },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
      correlationId: getCorrelationId(req),
    });

    logger.info('User logged in', {
      correlationId: getCorrelationId(req),
      userId: user._id,
      email: user.email,
    });

    generateToken(res, user._id, user.role);
    
    res.json({
      success: true,
      data: {
        _id: user._id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Logout user
// @route   POST /api/auth/logout
export const logoutUser = async (req, res, next) => {
  try {
    // Log audit trail if user is authenticated
    if (req.user) {
      await AuditLog.log({
        userId: req.user._id,
        action: 'USER_LOGOUT',
        resourceType: 'Auth',
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
        correlationId: getCorrelationId(req),
      });

      logger.info('User logged out', {
        correlationId: getCorrelationId(req),
        userId: req.user._id,
      });
    }

    res.cookie('accessToken', '', {
      httpOnly: true,
      expires: new Date(0),
    });
    res.cookie('refreshToken', '', {
      httpOnly: true,
      expires: new Date(0),
    });
    
    res.status(200).json({ 
      success: true,
      message: 'Logged out successfully' 
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
export const getMe = (req, res) => {
  res.json({
    success: true,
    data: {
      _id: req.user._id,
      email: req.user.email,
      name: req.user.name,
      role: req.user.role,
    },
  });
};

// @desc    Refresh token
// @route   POST /api/auth/refresh
export const refreshToken = async (req, res, next) => {
  try {
    const token = req.cookies.refreshToken;
    
    if (!token) {
      throw new AppError('No refresh token', 401);
    }

    const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
    const user = await User.findById(decoded.userId);

    if (!user) {
      throw new AppError('User not found', 401);
    }

    if (!user.isActive) {
      throw new AppError('Account is deactivated', 403);
    }

    // Issue a new access token
    const accessToken = jwt.sign(
      { userId: user._id, role: user.role }, 
      process.env.JWT_ACCESS_SECRET, 
      { expiresIn: '15m' }
    );
    
    res.cookie('accessToken', accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV !== 'development',
      sameSite: 'strict',
      maxAge: 15 * 60 * 1000,
    });
    
    logger.info('Token refreshed', {
      correlationId: getCorrelationId(req),
      userId: user._id,
    });

    res.json({
      success: true,
      data: {
        _id: user._id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });
  } catch (error) {
    if (error.name === 'TokenExpiredError' || error.name === 'JsonWebTokenError') {
      return next(new AppError('Invalid refresh token', 401));
    }
    next(error);
  }
};