'use strict';

/**
 * Security tests: verify that all CRUD endpoints reject unauthenticated requests.
 * These tests intentionally FAIL until auth middleware is implemented.
 * Correlates to: Security agent FAIL — OWASP A01 broken access control.
 */

jest.mock('../../src/utils/db', () => ({ connectDB: jest.fn() }));
jest.mock('../../src/utils/logger', () => ({ info: jest.fn(), warn: jest.fn(), error: jest.fn() }));
jest.mock('../../src/models/item.model');

const request = require('supertest');
const express = require('express');
const itemRoutes = require('../../src/routes/item.routes');
const errorHandler = require('../../src/middleware/errorHandler');

/** Build a minimal app identical to server.js but without DB connect. */
function buildApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/items', itemRoutes);
  app.use(errorHandler);
  return app;
}

const app = buildApp();

describe('Auth guard — all item endpoints must reject unauthenticated requests with 401', () => {
  it('GET /api/items returns 401 without auth token', async () => {
    const res = await request(app).get('/api/items');
    expect(res.status).toBe(401);
  });

  it('POST /api/items returns 401 without auth token', async () => {
    const res = await request(app).post('/api/items').send({ name: 'Test' });
    expect(res.status).toBe(401);
  });

  it('GET /api/items/:id returns 401 without auth token', async () => {
    const res = await request(app).get('/api/items/64a1b2c3d4e5f6a7b8c9d0e1');
    expect(res.status).toBe(401);
  });

  it('PUT /api/items/:id returns 401 without auth token', async () => {
    const res = await request(app).put('/api/items/64a1b2c3d4e5f6a7b8c9d0e1').send({ name: 'Updated' });
    expect(res.status).toBe(401);
  });

  it('DELETE /api/items/:id returns 401 without auth token', async () => {
    const res = await request(app).delete('/api/items/64a1b2c3d4e5f6a7b8c9d0e1');
    expect(res.status).toBe(401);
  });
});
