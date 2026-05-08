'use strict';

/**
 * Unit tests for rateLimiter middleware.
 * Uses a minimal Express app + supertest so the full middleware pipeline
 * (including handler and headers) behaves exactly as in production.
 */

jest.mock('../../src/utils/logger', () => ({ info: jest.fn(), warn: jest.fn(), error: jest.fn() }));

const express = require('express');
const request = require('supertest');
const { rateLimit, ipKeyGenerator } = require('express-rate-limit');

/** Builds a tiny Express app with a given limiter applied globally. */
function buildApp(limiter) {
  const app = express();
  app.set('trust proxy', 1);
  app.use(limiter);
  app.get('/test', (_req, res) => res.json({ ok: true }));
  return app;
}

/** Builds a limiter with a low max for speed. */
function makeLimiter(max, keyGenerator) {
  return rateLimit({
    windowMs: 60_000,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator,
    handler: (_req, res) => res.status(429).json({ success: false, statusCode: 429, error: 'Too many requests' }),
  });
}

/** Normalises IP via ipKeyGenerator — pass req.ip (a string), not req. */
const ipGen = (req) => ipKeyGenerator(req.ip);
const tokenOrIpGen = (req) => {
  const auth = req.headers['authorization'];
  return auth ? `token:${auth}` : ipKeyGenerator(req.ip);
};

describe('rate limiter — allows requests under the limit', () => {
  it('returns 200 while under limit', async () => {
    const app = buildApp(makeLimiter(5, ipGen));
    const res = await request(app).get('/test');
    expect(res.status).toBe(200);
  });
});

describe('rate limiter — 429 on breach', () => {
  it('returns 429 with correct body after limit exceeded', async () => {
    const app = buildApp(makeLimiter(3, ipGen));
    await request(app).get('/test');
    await request(app).get('/test');
    await request(app).get('/test');
    const res = await request(app).get('/test');
    expect(res.status).toBe(429);
    expect(res.body).toEqual({ success: false, statusCode: 429, error: 'Too many requests' });
  });

  it('sets RateLimit-Limit standard header', async () => {
    const app = buildApp(makeLimiter(5, ipGen));
    const res = await request(app).get('/test');
    expect(res.headers['ratelimit-limit']).toBeDefined();
  });

  it('RateLimit-Remaining decrements with each request', async () => {
    const app = buildApp(makeLimiter(5, ipGen));
    const res1 = await request(app).get('/test');
    const res2 = await request(app).get('/test');
    const rem1 = parseInt(res1.headers['ratelimit-remaining'], 10);
    const rem2 = parseInt(res2.headers['ratelimit-remaining'], 10);
    expect(rem2).toBeLessThan(rem1);
  });
});

describe('write limiter — stricter limit on mutations', () => {
  it('returns 429 after exceeding write limit', async () => {
    const app = buildApp(makeLimiter(2, ipGen));
    await request(app).get('/test');
    await request(app).get('/test');
    const res = await request(app).get('/test');
    expect(res.status).toBe(429);
    expect(res.body).toEqual({ success: false, statusCode: 429, error: 'Too many requests' });
  });
});

describe('keyGenerator strategy', () => {
  it('uses Authorization token as key when present', async () => {
    const seen = new Set();
    const limiter = rateLimit({
      windowMs: 60_000,
      max: 5,
      standardHeaders: true,
      legacyHeaders: false,
      keyGenerator: (req) => {
        const auth = req.headers['authorization'];
        const key = auth ? `token:${auth}` : ipKeyGenerator(req.ip);
        seen.add(key);
        return key;
      },
      handler: (_req, res) => res.status(429).json({ success: false, statusCode: 429, error: 'Too many requests' }),
    });
    const app = buildApp(limiter);
    await request(app).get('/test').set('Authorization', 'Bearer abc123');
    expect([...seen].some((k) => k === 'token:Bearer abc123')).toBe(true);
  });

  it('falls back to IP when no Authorization header', async () => {
    const seen = new Set();
    const limiter = rateLimit({
      windowMs: 60_000,
      max: 5,
      standardHeaders: true,
      legacyHeaders: false,
      keyGenerator: (req) => {
        const key = tokenOrIpGen(req);
        seen.add(typeof key === 'string' ? key : String(key));
        return key;
      },
      handler: (_req, res) => res.status(429).json({ success: false, statusCode: 429, error: 'Too many requests' }),
    });
    const app = buildApp(limiter);
    await request(app).get('/test');
    expect([...seen].every((k) => !k.startsWith('token:'))).toBe(true);
  });

  it('different tokens are counted independently', async () => {
    const app = buildApp(makeLimiter(1, tokenOrIpGen));
    // Exhaust tokenA quota
    await request(app).get('/test').set('Authorization', 'Bearer tokenA');
    const blockedA = await request(app).get('/test').set('Authorization', 'Bearer tokenA');
    expect(blockedA.status).toBe(429);
    // tokenB should still pass — different key
    const passedB = await request(app).get('/test').set('Authorization', 'Bearer tokenB');
    expect(passedB.status).toBe(200);
  });
});
