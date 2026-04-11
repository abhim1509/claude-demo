'use strict';

/**
 * Unit tests for item.controller.js.
 * Mongoose model calls are mocked so no real DB connection is needed.
 */

jest.mock('../../src/models/item.model');
jest.mock('../../src/utils/logger', () => ({ info: jest.fn(), warn: jest.fn(), error: jest.fn() }));

const Item = require('../../src/models/item.model');
const ctrl = require('../../src/controllers/item.controller');

/** Helper to build mock Express req/res pairs. */
function mockRes() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json   = jest.fn().mockReturnValue(res);
  res.send   = jest.fn().mockReturnValue(res);
  return res;
}

afterEach(() => jest.clearAllMocks());

// ─── getAll ───────────────────────────────────────────────────────────────────

describe('getAll', () => {
  it('returns paginated items', async () => {
    const fakeItems = [{ _id: '1', name: 'Widget' }];
    Item.find.mockReturnValue({ skip: () => ({ limit: () => ({ lean: () => Promise.resolve(fakeItems) }) }) });
    Item.countDocuments.mockResolvedValue(1);

    const req = { query: {} };
    const res = mockRes();

    await ctrl.getAll(req, res);

    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ data: fakeItems, total: 1 })
    );
  });
});

// ─── getOne ───────────────────────────────────────────────────────────────────

describe('getOne', () => {
  it('returns 404 when item not found', async () => {
    Item.findOne.mockReturnValue({ lean: () => Promise.resolve(null) });

    const req = { params: { id: 'nonexistent' } };
    const res = mockRes();

    await ctrl.getOne(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ error: 'Item not found' });
  });

  it('returns the item when found', async () => {
    const fakeItem = { _id: '1', name: 'Widget' };
    Item.findOne.mockReturnValue({ lean: () => Promise.resolve(fakeItem) });

    const req = { params: { id: '1' } };
    const res = mockRes();

    await ctrl.getOne(req, res);

    expect(res.json).toHaveBeenCalledWith({ data: fakeItem });
  });
});

// ─── create ───────────────────────────────────────────────────────────────────

describe('create', () => {
  it('creates an item and returns 201', async () => {
    const fakeItem = { _id: '1', name: 'Widget', quantity: 5 };
    Item.create.mockResolvedValue(fakeItem);

    const req = { body: { name: 'Widget', quantity: 5 } };
    const res = mockRes();

    await ctrl.create(req, res);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({ data: fakeItem });
  });
});

// ─── update ───────────────────────────────────────────────────────────────────

describe('update', () => {
  it('returns 404 when item not found', async () => {
    Item.findOneAndUpdate.mockReturnValue({ lean: () => Promise.resolve(null) });

    const req = { params: { id: '1' }, body: { name: 'New' } };
    const res = mockRes();

    await ctrl.update(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
  });

  it('returns the updated item', async () => {
    const updated = { _id: '1', name: 'New' };
    Item.findOneAndUpdate.mockReturnValue({ lean: () => Promise.resolve(updated) });

    const req = { params: { id: '1' }, body: { name: 'New' } };
    const res = mockRes();

    await ctrl.update(req, res);

    expect(res.json).toHaveBeenCalledWith({ data: updated });
  });
});

// ─── remove ───────────────────────────────────────────────────────────────────

describe('remove', () => {
  it('returns 404 when item not found', async () => {
    Item.findOneAndUpdate.mockResolvedValue(null);

    const req = { params: { id: '1' } };
    const res = mockRes();

    await ctrl.remove(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
  });

  it('returns 204 on successful soft-delete', async () => {
    Item.findOneAndUpdate.mockResolvedValue({ _id: '1' });

    const req = { params: { id: '1' } };
    const res = mockRes();

    await ctrl.remove(req, res);

    expect(res.status).toHaveBeenCalledWith(204);
    expect(res.send).toHaveBeenCalled();
  });
});
