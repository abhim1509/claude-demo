'use strict';

const { Router } = require('express');
const ctrl = require('../controllers/item.controller');
const wrap = require('../middleware/asyncWrapper');
const { writeLimiter } = require('../middleware/rateLimiter');
const authenticate = require('../middleware/authenticate');

const router = Router();

/**
 * GET  /api/items        — list all active items (paginated)        [public]
 * POST /api/items        — create a new item                        [authenticated]
 * GET  /api/items/:id    — get one item by id                       [public]
 * PUT  /api/items/:id    — replace updatable fields on an item      [authenticated]
 * DELETE /api/items/:id  — soft-delete an item                      [authenticated]
 */
router.get('/',        wrap(ctrl.getAll));
router.post('/',       authenticate, writeLimiter, wrap(ctrl.create));
router.get('/:id',     wrap(ctrl.getOne));
router.put('/:id',     authenticate, writeLimiter, wrap(ctrl.update));
router.delete('/:id',  authenticate, writeLimiter, wrap(ctrl.remove));

module.exports = router;
