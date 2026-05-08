'use strict';

/**
 * Sends a standardised error JSON response.
 * Shape: { success: false, statusCode, error, details? }
 *
 * @param {import('express').Response} res
 * @param {number} statusCode - HTTP status code
 * @param {string} message - Human-readable error message
 * @param {string[]} [details] - Optional validation detail messages
 */
function errorResponse(res, statusCode, message, details) {
  const body = { success: false, statusCode, error: message };
  if (details !== undefined) body.details = details;
  return res.status(statusCode).json(body);
}

module.exports = errorResponse;
