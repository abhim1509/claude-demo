'use strict';

const mongoose = require('mongoose');
const logger = require('../utils/logger');
const errorResponse = require('../utils/errorResponse');

/**
 * Central Express error-handling middleware.
 * Translates Mongoose and generic errors into consistent JSON responses.
 *
 * @param {Error} err
 * @param {import('express').Request} _req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} _next
 */
function errorHandler(err, _req, res, _next) {
  // Mongoose validation error → 422
  if (err instanceof mongoose.Error.ValidationError) {
    const messages = Object.values(err.errors).map((e) => e.message);
    return errorResponse(res, 422, 'Validation failed', messages);
  }

  // Duplicate key (unique index violation) → 409
  if (err.code === 11000) {
    return errorResponse(res, 409, 'Duplicate key conflict');
  }

  // Malformed ObjectId → 400
  if (err instanceof mongoose.Error.CastError && err.kind === 'ObjectId') {
    return errorResponse(res, 400, 'Invalid id format');
  }

  logger.error('Unhandled error', err);
  return errorResponse(res, 500, 'Internal server error');
}

module.exports = errorHandler;
