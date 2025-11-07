import logger from '../utils/logger.js';
import { getCorrelationId } from '../utils/correlationId.js';

// Custom error class
export class AppError extends Error {
  constructor(message, statusCode, isOperational = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }
}

// Not found middleware
export const notFound = (req, res, next) => {
  const error = new AppError(`Not Found - ${req.originalUrl}`, 404);
  next(error);
};

// Global error handler
export const errorHandler = (err, req, res, next) => {
  const correlationId = getCorrelationId(req);
  
  let error = { ...err };
  error.message = err.message;
  error.statusCode = err.statusCode || 500;
  
  // Mongoose bad ObjectId
  if (err.name === 'CastError') {
    error = new AppError('Resource not found', 404);
  }
  
  // Mongoose duplicate key
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern)[0];
    error = new AppError(`${field} already exists`, 400);
  }
  
  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map(val => val.message);
    error = new AppError(messages.join(', '), 400);
  }
  
  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    error = new AppError('Invalid token', 401);
  }
  
  if (err.name === 'TokenExpiredError') {
    error = new AppError('Token expired', 401);
  }
  
  // Log error
  if (error.statusCode >= 500) {
    logger.error('Server error', {
      correlationId,
      error: error.message,
      stack: err.stack,
      url: req.url,
      method: req.method,
      userId: req.user?._id,
    });
  } else {
    logger.warn('Client error', {
      correlationId,
      error: error.message,
      statusCode: error.statusCode,
      url: req.url,
      method: req.method,
      userId: req.user?._id,
    });
  }
  
  // Send response
  res.status(error.statusCode).json({
    success: false,
    message: error.message,
    correlationId,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

export default { AppError, notFound, errorHandler };