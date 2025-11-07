import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import AuditLog from '../models/AuditLog.js';
import { roleHasPermission } from '../config/roles.js';
import { AppError } from './errorHandler.js';
import { logAuthorizationDenial } from './logger.js';
import { getCorrelationId } from '../utils/correlationId.js';
import logger from '../utils/logger.js';

// Middleware to verify JWT token from httpOnly cookie
export const verifyToken = async (req, res, next) => {
  try {
    const token = req.cookies.accessToken;
    
    if (!token) {
      throw new AppError('Not authorized, no token', 401);
    }
    
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    
    // Find user and attach to request
    req.user = await User.findById(decoded.userId).select('-password');
    
    if (!req.user) {
      throw new AppError('User not found', 401);
    }
    
    // Check if user is active
    if (!req.user.isActive) {
      throw new AppError('Account is deactivated', 403);
    }
    
    // Check if account is locked
    if (req.user.isLocked()) {
      throw new AppError('Account is temporarily locked due to multiple failed login attempts', 423);
    }
    
    next();
  } catch (error) {
    logger.error('Token verification error', {
      correlationId: getCorrelationId(req),
      error: error.message,
    });
    
    if (error.name === 'TokenExpiredError') {
      return next(new AppError('Token expired', 401));
    }
    
    if (error.name === 'JsonWebTokenError') {
      return next(new AppError('Invalid token', 401));
    }
    
    next(error);
  }
};

// Middleware factory to check for a specific permission
export const can = (permission) => {
  return async (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Not authorized', 401));
    }
    
    // Handle array of permissions (OR logic)
    if (Array.isArray(permission)) {
      const hasPermission = permission.some(perm => 
        roleHasPermission(req.user.role, perm)
      );
      if (hasPermission) {
        return next();
      }
    } else {
      // Single permission check
      if (roleHasPermission(req.user.role, permission)) {
        return next();
      }
    }
    
    // Log authorization denial
    logAuthorizationDenial(req, permission);
    
    // Log audit trail
    await AuditLog.log({
      userId: req.user._id,
      action: 'UNAUTHORIZED_ACCESS_ATTEMPT',
      resourceType: 'Auth',
      details: {
        requiredPermission: permission,
        userRole: req.user.role,
        url: req.url,
        method: req.method,
      },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
      correlationId: getCorrelationId(req),
    });
    
    return next(new AppError('Forbidden: You do not have the required permission', 403));
  };
};

// Specific middleware for Admin role
export const isAdmin = async (req, res, next) => {
  if (req.user && req.user.role === 'Admin') {
    return next();
  }
  
  logAuthorizationDenial(req, 'Admin role', 'Admin role required');
  
  await AuditLog.log({
    userId: req.user._id,
    action: 'UNAUTHORIZED_ACCESS_ATTEMPT',
    resourceType: 'Auth',
    details: {
      requiredRole: 'Admin',
      userRole: req.user.role,
      url: req.url,
      method: req.method,
    },
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
    correlationId: getCorrelationId(req),
  });
  
  return next(new AppError('Forbidden: Requires Admin role', 403));
};

// Optional authentication - doesn't fail if no token
export const optionalAuth = async (req, res, next) => {
  try {
    const token = req.cookies.accessToken;
    
    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
      req.user = await User.findById(decoded.userId).select('-password');
    }
  } catch (error) {
    // Silently fail for optional auth
    logger.debug('Optional auth failed', {
      correlationId: getCorrelationId(req),
      error: error.message,
    });
  }
  
  next();
};