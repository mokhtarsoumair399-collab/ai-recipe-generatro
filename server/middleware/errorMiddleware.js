import { ZodError } from 'zod';
import { ApiError } from '../utils/ApiError.js';

export const notFound = (req, _res, next) => {
  next(new ApiError(404, `Route not found: ${req.originalUrl}`));
};

export const errorHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    return res.status(400).json({
      message: 'Validation failed',
      errors: err.errors.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message
      }))
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid resource id' });
  }

  if (err.name === 'ValidationError') {
    return res.status(400).json({
      message: 'Database validation failed',
      errors: Object.values(err.errors).map((issue) => ({
        path: issue.path,
        message: issue.message
      }))
    });
  }

  if (err.code === 11000) {
    return res.status(409).json({ message: 'Resource already exists' });
  }

  const statusCode = err.statusCode || 500;
  const payload = {
    message: statusCode === 500 ? 'Internal server error' : err.message
  };

  if (err.details) {
    payload.details = err.details;
  }

  if (process.env.NODE_ENV !== 'production' && statusCode === 500) {
    payload.stack = err.stack;
  }

  res.status(statusCode).json(payload);
};
