import express from 'express';
import { verifyToken, can } from '../middleware/authMiddleware.js';
import {
  getPosts,
  getPostById,
  createPost,
  updatePost,
  deletePost,
} from '../controllers/postController.js';
import {
  createPostValidation,
  updatePostValidation,
  postIdValidation,
  paginationValidation,
} from '../middleware/validators.js';
import { createPostLimiter } from '../config/rateLimiter.js';

const router = express.Router();

// @route   GET /api/posts
router.get(
  '/', 
  verifyToken, 
  can('posts:read'), 
  paginationValidation,
  getPosts
);

// @route   GET /api/posts/:id
router.get(
  '/:id', 
  verifyToken, 
  can('posts:read'), 
  postIdValidation,
  getPostById
);

// @route   POST /api/posts
router.post(
  '/', 
  verifyToken, 
  can('posts:create'),
  createPostLimiter,
  createPostValidation,
  createPost
);

// @route   PUT /api/posts/:id
router.put(
  '/:id', 
  verifyToken, 
  can(['posts:update', 'posts:update_own']),
  updatePostValidation,
  updatePost
);

// @route   DELETE /api/posts/:id
router.delete(
  '/:id', 
  verifyToken, 
  can(['posts:delete', 'posts:delete_own']),
  postIdValidation,
  deletePost
);

export default router;