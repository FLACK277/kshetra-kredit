const env = require('../config/env');

const notFoundHandler = (req, res) => {
  res.status(404).json({
    message: 'Route not found',
    path: req.originalUrl
  });
};

const errorHandler = (err, _req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = err.errors || undefined;

  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path || 'identifier'} format`;
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    const validationErrors = Object.values(err.errors || {}).map((e) => ({
      field: e.path,
      message: e.message
    }));
    message = validationErrors[0]?.message || 'Validation failed';
    errors = validationErrors;
  } else if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'resource';
    message = `${field.charAt(0).toUpperCase() + field.slice(1)} already exists`;
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Invalid or expired authentication token';
  } else if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    message = 'Invalid JSON request body';
  }

  if (statusCode >= 500 && env.NODE_ENV === 'production') {
    message = 'Internal server error';
  }

  if (statusCode >= 500 && env.NODE_ENV !== 'test') {
    console.error('Server error:', err);
  }

  res.status(statusCode).json({
    message,
    ...(errors ? { errors } : {}),
    ...(env.NODE_ENV === 'development' && statusCode >= 500 ? { stack: err.stack } : {})
  });
};

module.exports = {
  notFoundHandler,
  errorHandler
};
