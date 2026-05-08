'use strict';

/**
 * Security tests: verify auth guards on item endpoints.
 * Write routes (POST/PUT/DELETE) must reject unauthenticated requests with 401.
 * Read routes (GET) must remain publicly accessible (no 401).
 */

jest.mock('../../src/utils/db', () => ({ connectDB: jest.fn() }));
jest.mock('../../src/utils/logger', () => ({ info: jest.fn(), warn: jest.fn(), error: jest.fn() }));
jest.mock('../../src/models/item.model');

const request = require('supertest');
const express = require('express');
const Item = require('../../src/models/item.model');
const itemRoutes = require('../../src/routes/item.routes');
const errorHandler = require('../../src/middleware/errorHandler');

function buildApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/items', itemRoutes);
  app.use(errorHandler);
  return app;
}

beforeEach(() => {
  jest.clearAllMocks();
  // Wire up chainable mock so GET routes can execute past auth to controller
  const findChain = { skip: jest.fn(), limit: jest.fn(), lean: jest.fn().mockResolvedValue([]) };
  findChain.skip.mockReturnValue(findChain);
  findChain.limit.mockReturnValue(findChain);
  Item.find = jest.fn().mockReturnValue(findChain);
  Item.countDocuments = jest.fn().mockResolvedValue(0);
  Item.findOne = jest.fn().mockReturnValue({ lean: jest.fn().mockResolvedValue(null) });
});

const app = buildApp();

describe('Auth guard — write endpoints reject unauthenticated requests with 401', () => {
  it('POST /api/items returns 401 without auth token', async () => {
    const res = await request(app).post('/api/items').send({ name: 'Test' });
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

describe('Auth guard — read endpoints are publicly accessible (no 401)', () => {
  it('GET /api/items returns 200 without auth token', async () => {
    const res = await request(app).get('/api/items');
    expect(res.status).toBe(200);
  });

  it('GET /api/items/:id does not return 401 without auth token', async () => {
    const res = await request(app).get('/api/items/64a1b2c3d4e5f6a7b8c9d0e1');
    expect(res.status).not.toBe(401);
  });
});
