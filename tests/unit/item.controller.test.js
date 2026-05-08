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
  it('returns paginated items with default page/limit', async () => {
    const fakeItems = [{ _id: '1', name: 'Widget' }];
    Item.find.mockReturnValue({ skip: () => ({ limit: () => ({ lean: () => Promise.resolve(fakeItems) }) }) });
    Item.countDocuments.mockResolvedValue(1);

    const req = { query: {} };
    const res = mockRes();

    await ctrl.getAll(req, res);

    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ data: fakeItems, total: 1, page: 1, limit: 10 })
    );
  });

  it('clamps page to minimum of 1 and respects provided limit', async () => {
    const fakeItems = [];
    Item.find.mockReturnValue({ skip: () => ({ limit: () => ({ lean: () => Promise.resolve(fakeItems) }) }) });
    Item.countDocuments.mockResolvedValue(0);

    // page=0 should be clamped to 1; limit=5 should be respected
    const req = { query: { page: '0', limit: '5' } };
    const res = mockRes();

    await ctrl.getAll(req, res);

    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1, limit: 5, total: 0 })
    );
  });

  it('clamps limit to maximum of 100', async () => {
    const fakeItems = [];
    Item.find.mockReturnValue({ skip: () => ({ limit: () => ({ lean: () => Promise.resolve(fakeItems) }) }) });
    Item.countDocuments.mockResolvedValue(0);

    const req = { query: { page: '2', limit: '9999' } };
    const res = mockRes();

    await ctrl.getAll(req, res);

    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ page: 2, limit: 100 })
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
    expect(res.json).toHaveBeenCalledWith({ success: false, statusCode: 404, error: 'Item not found' });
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

  it('includes description and quantity in patch when provided', async () => {
    const updated = { _id: '1', name: 'New', description: 'A desc', quantity: 7 };
    Item.findOneAndUpdate.mockReturnValue({ lean: () => Promise.resolve(updated) });

    const req = { params: { id: '1' }, body: { name: 'New', description: 'A desc', quantity: 7 } };
    const res = mockRes();

    await ctrl.update(req, res);

    // Verify the patch included all three fields (implicit via successful response)
    expect(res.json).toHaveBeenCalledWith({ data: updated });
    const [[, patchArg]] = Item.findOneAndUpdate.mock.calls;
    expect(patchArg.$set).toMatchObject({ name: 'New', description: 'A desc', quantity: 7 });
  });

  it('omits undefined fields from patch', async () => {
    const updated = { _id: '1', quantity: 3 };
    Item.findOneAndUpdate.mockReturnValue({ lean: () => Promise.resolve(updated) });

    const req = { params: { id: '1' }, body: { quantity: 3 } };
    const res = mockRes();

    await ctrl.update(req, res);

    const [[, patchArg]] = Item.findOneAndUpdate.mock.calls;
    expect(patchArg.$set).not.toHaveProperty('name');
    expect(patchArg.$set).not.toHaveProperty('description');
    expect(patchArg.$set).toMatchObject({ quantity: 3 });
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
