import logger from '../utils/logger.js';
import { getCorrelationId } from '../utils/correlationId.js';

// Request logging middleware
export const requestLogger = (req, res, next) => {
  const start = Date.now();
  const correlationId = getCorrelationId(req);
  
  // Log request
  logger.info('Incoming request', {
    correlationId,
    method: req.method,
    url: req.url,
    ip: req.ip,
    userAgent: req.get('user-agent'),
    userId: req.user?._id,
  });
  
  // Log response when finished
  res.on('finish', () => {
    const duration = Date.now() - start;
    const logLevel = res.statusCode >= 400 ? 'warn' : 'info';
    
    logger[logLevel]('Request completed', {
      correlationId,
      method: req.method,
      url: req.url,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      userId: req.user?._id,
    });
  });
  
  next();
};

// Authorization denial logger
export const logAuthorizationDenial = (req, permission, reason = 'Insufficient permissions') => {
  logger.warn('Authorization denied', {
    correlationId: getCorrelationId(req),
    userId: req.user?._id,
    userRole: req.user?.role,
    permission,
    reason,
    url: req.url,
    method: req.method,
    ip: req.ip,
  });
};