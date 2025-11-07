import Post from '../models/Post.js';
import AuditLog from '../models/AuditLog.js';
import { ROLES } from '../config/roles.js';
import { AppError } from '../middleware/errorHandler.js';
import { getCorrelationId } from '../utils/correlationId.js';
import logger from '../utils/logger.js';

// @desc    Get all posts with role-based filtering
// @route   GET /api/posts
export const getPosts = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 10, search } = req.query;
    
    let query = {};
    
    // Role-based data scoping
    if (req.user.role === ROLES.Editor) {
      // Editors can only see their own posts
      query.authorId = req.user._id;
    }
    // Admin and Viewer can see all published posts
    else if (req.user.role === ROLES.Viewer) {
      query.status = 'published';
    }
    
    // Apply filters
    if (status && req.user.role === ROLES.Admin) {
      query.status = status;
    }
    
    // Text search
    if (search) {
      query.$text = { $search: search };
    }
    
    // Pagination
    const skip = (page - 1) * limit;
    
    const posts = await Post.find(query)
      .populate('authorId', 'email name')
      .populate('lastEditedBy', 'email name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await Post.countDocuments(query);
    
    logger.info('Posts fetched', {
      correlationId: getCorrelationId(req),
      userId: req.user._id,
      count: posts.length,
      total,
    });
    
    res.json({
      success: true,
      data: posts,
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

// @desc    Get single post by ID
// @route   GET /api/posts/:id
export const getPostById = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id)
      .populate('authorId', 'email name')
      .populate('lastEditedBy', 'email name');
    
    if (!post) {
      throw new AppError('Post not found', 404);
    }
    
    // Check access rights
    if (req.user.role === ROLES.Editor) {
      if (post.authorId._id.toString() !== req.user._id.toString()) {
        throw new AppError('Forbidden: You can only view your own posts', 403);
      }
    }
    
    if (req.user.role === ROLES.Viewer && post.status !== 'published') {
      throw new AppError('Post not available', 404);
    }
    
    res.json({
      success: true,
      data: post,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new post
// @route   POST /api/posts
export const createPost = async (req, res, next) => {
  try {
    const { title, content, tags, status } = req.body;
    
    const post = new Post({
      title,
      content,
      tags,
      status: status || 'published',
      authorId: req.user._id,
    });
    
    const createdPost = await post.save();
    const populatedPost = await Post.findById(createdPost._id)
      .populate('authorId', 'email name');
    
    // Log audit trail
    await AuditLog.log({
      userId: req.user._id,
      action: 'POST_CREATED',
      resourceType: 'Post',
      resourceId: createdPost._id,
      details: {
        title: createdPost.title,
      },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
      correlationId: getCorrelationId(req),
    });
    
    logger.info('Post created', {
      correlationId: getCorrelationId(req),
      userId: req.user._id,
      postId: createdPost._id,
    });
    
    res.status(201).json({
      success: true,
      data: populatedPost,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a post
// @route   PUT /api/posts/:id
export const updatePost = async (req, res, next) => {
  try {
    const { title, content, tags, status } = req.body;
    const postId = req.params.id;
    
    const post = await Post.findById(postId);
    
    if (!post) {
      throw new AppError('Post not found', 404);
    }
    
    // Ownership check for Editors
    if (req.user.role === ROLES.Editor) {
      if (post.authorId.toString() !== req.user._id.toString()) {
        throw new AppError('Forbidden: You can only edit your own posts', 403);
      }
    }
    
    // Store old values for audit
    const oldValues = {
      title: post.title,
      content: post.content,
      status: post.status,
    };
    
    // Update fields
    if (title !== undefined) post.title = title;
    if (content !== undefined) post.content = content;
    if (tags !== undefined) post.tags = tags;
    if (status !== undefined) post.status = status;
    
    post.lastEditedBy = req.user._id;
    post.lastEditedAt = new Date();
    
    const updatedPost = await post.save();
    const populatedPost = await Post.findById(updatedPost._id)
      .populate('authorId', 'email name')
      .populate('lastEditedBy', 'email name');
    
    // Log audit trail
    await AuditLog.log({
      userId: req.user._id,
      action: 'POST_UPDATED',
      resourceType: 'Post',
      resourceId: post._id,
      details: {
        oldValues,
        newValues: {
          title: post.title,
          content: post.content,
          status: post.status,
        },
      },
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
      correlationId: getCorrelationId(req),
    });
    
    logger.info('Post updated', {
      correlationId: getCorrelationId(req),
      userId: req.user._id,
      postId: post._id,
    });
    
    res.json({
      success: true,
      data: populatedPost,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a post
// @route   DELETE /api/posts/:id
export const deletePost = async (req, res, next) => {
  try {
    const postId = req.params.id;
    
    const post = await Post.findById(postId);
    
    if (!post) {
      throw new AppError('Post not found', 404);
    }
    
    // Ownership check for Editors
    if (req.user.role === ROLES.Editor) {
      if (post.authorId.toString() !== req.user._id.toString()) {
        throw new AppError('Forbidden: You can only delete your own posts', 403);
      }
    }
    
    // Store post data for audit before deletion
    const postData = {
      title: post.title,
      authorId: post.authorId,
    };
    
    await post.deleteOne();
    
    // Log audit trail
    await AuditLog.log({
      userId: req.user._id,
      action: 'POST_DELETED',
      resourceType: 'Post',
      resourceId: postId,
      details: postData,
      ipAddress: req.ip,
      userAgent: req.get('user-agent'),
      correlationId: getCorrelationId(req),
    });
    
    logger.info('Post deleted', {
      correlationId: getCorrelationId(req),
      userId: req.user._id,
      postId,
    });
    
    res.json({ 
      success: true,
      message: 'Post removed', 
      data: { _id: postId }
    });
  } catch (error) {
    next(error);
  }
};