'use strict';

const { rateLimit, ipKeyGenerator } = require('express-rate-limit');

/**
 * Builds a rate limit handler that returns a consistent 429 JSON response.
 * @param {string} scope - Label for the limiter (used in error message context)
 */
const makeHandler = (scope) => (req, res) => {
  res.status(429).json({ message: 'Too many requests' });
};

/**
 * Key generator: uses Authorization token if present, falls back to IP.
 * Satisfies AC requirement: limit per IP AND per authenticated user/token.
 * @param {import('express').Request} req
 */
const keyGenerator = (req) => {
  const auth = req.headers['authorization'];
  if (auth) return `token:${auth}`;
  return ipKeyGenerator(req.ip);
};

/**
 * General limiter — applied to all public API routes.
 * 100 requests per 15 minutes per IP/token (industry-standard default).
 */
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator,
  handler: makeHandler('general'),
});

/**
 * Strict limiter — applied to write operations (POST, PUT, DELETE).
 * 20 requests per 15 minutes per IP/token.
 */
const writeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator,
  handler: makeHandler('write'),
});

module.exports = { generalLimiter, writeLimiter };
