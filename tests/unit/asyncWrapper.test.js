'use strict';

/**
 * Unit tests for src/middleware/asyncWrapper.js.
 * Verifies that resolved handlers respond normally and
 * that rejected promises are forwarded to next(err).
 */

const asyncWrapper = require('../../src/middleware/asyncWrapper');

describe('asyncWrapper', () => {
  it('calls the wrapped handler with req, res, next and resolves successfully', async () => {
    const req  = {};
    const res  = { json: jest.fn() };
    const next = jest.fn();

    const handler = jest.fn().mockResolvedValue(undefined);
    const wrapped = asyncWrapper(handler);

    await wrapped(req, res, next);

    expect(handler).toHaveBeenCalledWith(req, res, next);
    expect(next).not.toHaveBeenCalled();
  });

  it('forwards a rejection to next(err)', async () => {
    const req  = {};
    const res  = {};
    const next = jest.fn();
    const boom = new Error('async boom');

    const handler = jest.fn().mockRejectedValue(boom);
    const wrapped = asyncWrapper(handler);

    await wrapped(req, res, next);

    expect(next).toHaveBeenCalledWith(boom);
  });

  it('returns a function with arity 3 (req, res, next)', () => {
    const wrapped = asyncWrapper(async () => {});
    expect(typeof wrapped).toBe('function');
    expect(wrapped.length).toBe(3);
  });
});
