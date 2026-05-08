'use strict';

/**
 * Unit tests for src/middleware/errorHandler.js.
 * All Mongoose constructors are used directly to create realistic error instances.
 */

jest.mock('../../src/utils/logger', () => ({
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
}));

const mongoose = require('mongoose');
const errorHandler = require('../../src/middleware/errorHandler');

/** Build a minimal mock Express res with chainable status/json. */
function mockRes() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json   = jest.fn().mockReturnValue(res);
  return res;
}

const noop = () => {};

afterEach(() => jest.clearAllMocks());

describe('errorHandler — ValidationError (422)', () => {
  it('returns 422 with validation detail messages', () => {
    // Build a real Mongoose ValidationError
    const schema = new mongoose.Schema({ name: { type: String, required: true } });
    const Model = mongoose.model('TestValidation422', schema);
    const doc = new Model({});
    const err = doc.validateSync(); // produces a ValidationError

    const res = mockRes();
    errorHandler(err, {}, res, noop);

    expect(res.status).toHaveBeenCalledWith(422);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ success: false, statusCode: 422, error: 'Validation failed', details: expect.any(Array) })
    );
  });
});

describe('errorHandler — duplicate key (409)', () => {
  it('returns 409 for error code 11000', () => {
    const err = new Error('duplicate key');
    err.code = 11000;

    const res = mockRes();
    errorHandler(err, {}, res, noop);

    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({ success: false, statusCode: 409, error: 'Duplicate key conflict' });
  });
});

describe('errorHandler — CastError / invalid ObjectId (400)', () => {
  it('returns 400 for ObjectId CastError', () => {
    const err = new mongoose.Error.CastError('ObjectId', 'bad-id', '_id');
    err.kind = 'ObjectId';

    const res = mockRes();
    errorHandler(err, {}, res, noop);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ success: false, statusCode: 400, error: 'Invalid id format' });
  });
});

describe('errorHandler — generic error (500)', () => {
  it('returns 500 for an unrecognised error', () => {
    const err = new Error('something unexpected');

    const res = mockRes();
    errorHandler(err, {}, res, noop);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ success: false, statusCode: 500, error: 'Internal server error' });
  });
});
