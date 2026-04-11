'use strict';

/**
 * Wraps an async route handler so that any rejected promise is forwarded
 * to Express's next(err) error pipeline instead of causing an unhandled rejection.
 *
 * @param {Function} fn - Async Express route handler
 * @returns {Function} Wrapped handler
 */
function asyncWrapper(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

module.exports = asyncWrapper;
