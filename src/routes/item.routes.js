'use strict';

const { Router } = require('express');
const ctrl = require('../controllers/item.controller');
const wrap = require('../middleware/asyncWrapper');
const { writeLimiter } = require('../middleware/rateLimiter');

const router = Router();

/**
 * GET  /api/items        — list all active items (paginated)
 * POST /api/items        — create a new item
 * GET  /api/items/:id    — get one item by id
 * PUT  /api/items/:id    — replace updatable fields on an item
 * DELETE /api/items/:id  — soft-delete an item
 */
router.get('/',        wrap(ctrl.getAll));
router.post('/',       writeLimiter, wrap(ctrl.create));
router.get('/:id',     wrap(ctrl.getOne));
router.put('/:id',     writeLimiter, wrap(ctrl.update));
router.delete('/:id',  writeLimiter, wrap(ctrl.remove));

module.exports = router;
