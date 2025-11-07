import User from '../models/User.js';
import AuditLog from '../models/AuditLog.js';
import { ROLES } from '../config/roles.js';
import { AppError } from '../middleware/errorHandler.js';
import { getCorrelationId } from '../utils/correlationId.js';
import logger from '../utils/logger.js';

// @desc    Get all users (Admin only)
// @route   GET /api/users
export const getUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 50, role, isActive } = req.query;
    
    let query = {};
    
    if (role) {
      query.role = role;
    }
    
    if (isActive !== undefined) {
      query.isActive = isActive === 'true';
    }
    
    const skip = (page - 1) * limit;
    
    const users = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await User.countDocuments(query);
    
    logger.info('Users fetched', {
      correlationId: getCorrelationId(req),
      userId: req.user._id,
      count: users.length,
    });
    
    res.json({
      success: true,
      data: users,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single user (Admin only)
// @route   GET /api/users/:id
export const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    
    if (!user) {
      throw new AppError('User not found', 404);
    }
    
    res.json({
      success: true,
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user role (Admin only)
// @route   PUT /api/users/:id/role
export const updateUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;
    const { id } = req.params;

    if (!Object.values(ROLES).includes(role)) {
      throw new AppError('Invalid role specified', 400);
    }

    const user = await User.findById(id);

    if (!user) {
      throw new AppError('User not found', 404);
    }
    
    // Prevent admin from changing their own role (optional safeguard)
    if (user._id.toString() === req.user._id.toString()) {
      throw new AppError('Cannot change your own role', 400);
    }
    
    const oldRole = user.role;
    user.role = role;
    await user.save();

    // Log audit trail
    await AuditLog.log({
      userId: req.user._id,
      action: 'ROLE_CHANGED',
      resourceType: 'User',
      resourceId: user._id,
      details: {
        targetUser: user.email,
        oldRole,
        newRole: role,
        changedBy: req.user.email,
      },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
      correlationId: getCorrelationId(req),
    });

    logger.info('User role updated', {
      correlationId: getCorrelationId(req),
      adminId: req.user._id,
      targetUserId: user._id,
      oldRole,
      newRole: role,
    });

    res.json({ 
      success: true,
      message: 'User role updated', 
      data: {
        _id: user._id,
        email: user.email,
        name: user.name,
        role: user.role,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle user active status (Admin only)
// @route   PUT /api/users/:id/status
export const toggleUserStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id);

    if (!user) {
      throw new AppError('User not found', 404);
    }
    
    // Prevent admin from deactivating themselves
    if (user._id.toString() === req.user._id.toString()) {
      throw new AppError('Cannot change your own status', 400);
    }
    
    user.isActive = !user.isActive;
    await user.save();

    // Log audit trail
    await AuditLog.log({
      userId: req.user._id,
      action: user.isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
      resourceType: 'User',
      resourceId: user._id,
      details: {
        targetUser: user.email,
        newStatus: user.isActive,
      },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
      correlationId: getCorrelationId(req),
    });

    logger.info('User status toggled', {
      correlationId: getCorrelationId(req),
      adminId: req.user._id,
      targetUserId: user._id,
      newStatus: user.isActive,
    });

    res.json({ 
      success: true,
      message: `User ${user.isActive ? 'activated' : 'deactivated'}`, 
      data: {
        _id: user._id,
        email: user.email,
        isActive: user.isActive,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get audit logs (Admin only)
// @route   GET /api/users/audit-logs
export const getAuditLogs = async (req, res, next) => {
  try {
    const { 
      page = 1, 
      limit = 50, 
      userId, 
      action, 
      startDate, 
      endDate 
    } = req.query;
    
    let query = {};
    
    if (userId) {
      query.userId = userId;
    }
    
    if (action) {
      query.action = action;
    }
    
    if (startDate || endDate) {
      query.timestamp = {};
      if (startDate) {
        query.timestamp.$gte = new Date(startDate);
      }
      if (endDate) {
        query.timestamp.$lte = new Date(endDate);
      }
    }
    
    const skip = (page - 1) * limit;
    
    const logs = await AuditLog.find(query)
      .populate('userId', 'email name')
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await AuditLog.countDocuments(query);
    
    res.json({
      success: true,
      data: logs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};