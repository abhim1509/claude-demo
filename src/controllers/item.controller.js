'use strict';

const Item = require('../models/item.model');
const logger = require('../utils/logger');
const errorResponse = require('../utils/errorResponse');

/**
 * Return a paginated list of active items.
 * Query params: page (default 1), limit (default 10).
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
async function getAll(req, res) {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    Item.find({ isActive: true }).skip(skip).limit(limit).lean(),
    Item.countDocuments({ isActive: true }),
  ]);

  res.json({ data: items, page, limit, total });
}

/**
 * Return a single item by its MongoDB _id.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
async function getOne(req, res) {
  const item = await Item.findOne({ _id: req.params.id, isActive: true }).lean();
  if (!item) {
    return errorResponse(res, 404, 'Item not found');
  }
  res.json({ data: item });
}

/**
 * Create and persist a new item.
 * Expects { name, description?, quantity? } in the request body.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
async function create(req, res) {
  const { name, description, quantity } = req.body;
  const item = await Item.create({ name, description, quantity });
  logger.info(`Item created: ${item._id}`);
  res.status(201).json({ data: item });
}

/**
 * Update an existing item by _id.
 * Only name, description, and quantity are updatable via this endpoint.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
async function update(req, res) {
  const { name, description, quantity } = req.body;

  // Build the patch object with only the fields that were provided.
  const patch = {};
  if (name !== undefined) patch.name = name;
  if (description !== undefined) patch.description = description;
  if (quantity !== undefined) patch.quantity = quantity;

  const item = await Item.findOneAndUpdate(
    { _id: req.params.id, isActive: true },
    { $set: patch },
    { new: true, runValidators: true }
  ).lean();

  if (!item) {
    return errorResponse(res, 404, 'Item not found');
  }

  logger.info(`Item updated: ${item._id}`);
  res.json({ data: item });
}

/**
 * Soft-delete an item by setting isActive to false.
 * Returns 204 No Content on success.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
async function remove(req, res) {
  const item = await Item.findOneAndUpdate(
    { _id: req.params.id, isActive: true },
    { $set: { isActive: false } },
    { new: true }
  );

  if (!item) {
    return errorResponse(res, 404, 'Item not found');
  }

  logger.info(`Item soft-deleted: ${item._id}`);
  res.status(204).send();
}

module.exports = { getAll, getOne, create, update, remove };
