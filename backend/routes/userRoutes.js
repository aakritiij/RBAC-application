import express from 'express';
import {
  getUsers,
  getUserById,
  updateUserRole,
  toggleUserStatus,
  getAuditLogs,
} from '../controllers/userController.js';
import { verifyToken, isAdmin } from '../middleware/authMiddleware.js';
import { updateRoleValidation, paginationValidation } from '../middleware/validators.js';

const router = express.Router();

// Apply verifyToken and isAdmin middleware to all routes
router.use(verifyToken, isAdmin);

// @route   GET /api/users
// @desc    Get all users with pagination
router.get('/', paginationValidation, getUsers);

// @route   GET /api/users/audit-logs
// @desc    Get audit logs
router.get('/audit-logs', paginationValidation, getAuditLogs);

// @route   GET /api/users/:id
// @desc    Get single user
router.get('/:id', getUserById);

// @route   PUT /api/users/:id/role
// @desc    Update user role
router.put('/:id/role', updateRoleValidation, updateUserRole);

// @route   PUT /api/users/:id/status
// @desc    Toggle user active status
router.put('/:id/status', toggleUserStatus);

export default router;