'use strict';

const mongoose = require('mongoose');
const logger = require('../utils/logger');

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
    return res.status(422).json({ error: 'Validation failed', details: messages });
  }

  // Duplicate key (unique index violation) → 409
  if (err.code === 11000) {
    return res.status(409).json({ error: 'Duplicate key conflict' });
  }

  // Malformed ObjectId → 400
  if (err instanceof mongoose.Error.CastError && err.kind === 'ObjectId') {
    return res.status(400).json({ error: 'Invalid id format' });
  }

  logger.error('Unhandled error', err);
  res.status(500).json({ error: 'Internal server error' });
}

module.exports = errorHandler;
