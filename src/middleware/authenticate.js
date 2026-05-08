'use strict';

const jwt = require('jsonwebtoken');
const errorResponse = require('../utils/errorResponse');

/**
 * JWT Bearer token authentication middleware.
 * Expects: Authorization: Bearer <token>
 * On success, attaches the decoded JWT payload to req.user and calls next().
 * On failure, responds with 401 without calling next().
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return errorResponse(res, 401, 'Authentication token required');
  }

  const token = authHeader.slice(7);

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    return next();
  } catch (err) {
    const message = err.name === 'TokenExpiredError' ? 'Token has expired' : 'Invalid token';
    return errorResponse(res, 401, message);
  }
}

module.exports = authenticate;
