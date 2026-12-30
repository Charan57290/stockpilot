function getErrorResponse(error) {
  if (error.type === 'entity.parse.failed') {
    return { status: 400, message: 'Invalid JSON request body' };
  }
  if (error.type === 'entity.too.large') {
    return { status: 413, message: 'Request body is too large' };
  }

  if (error.code === 11000) {
    return { status: 409, message: 'A record with this value already exists' };
  }

  if (error.name === 'ValidationError') {
    return { status: 400, message: error.message };
  }

  if (error.name === 'CastError') {
    return { status: 400, message: 'Invalid resource identifier' };
  }

  const errorStatus = error.statusCode ?? error.status;
  const status = Number.isInteger(errorStatus)
    && errorStatus >= 400
    && errorStatus <= 599
    ? errorStatus
    : 500;

  if (status >= 500 && process.env.NODE_ENV === 'production') {
    return { status, message: 'Internal server error' };
  }

  return { status, message: error.message || 'Internal server error' };
}

function notFoundHandler(req, _res, next) {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
}

function errorHandler(error, _req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  const { status, message } = getErrorResponse(error);
  return res.status(status).json({ error: { message } });
}

module.exports = { errorHandler, getErrorResponse, notFoundHandler };
