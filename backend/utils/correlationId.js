import { v4 as uuidv4 } from 'uuid';

// Middleware to generate and attach correlation ID to each request
export const correlationIdMiddleware = (req, res, next) => {
  // Use existing correlation ID from header or generate new one
  const correlationId = req.headers['x-correlation-id'] || uuidv4();
  
  // Attach to request
  req.correlationId = correlationId;
  
  // Add to response headers
  res.setHeader('x-correlation-id', correlationId);
  
  next();
};

// Helper to get correlation ID from request
export const getCorrelationId = (req) => {
  return req.correlationId || 'unknown';
};