'use strict';

const mongoose = require('mongoose');

/**
 * Schema for a generic Item resource.
 * Extend fields here to match your domain model.
 */
const itemSchema = new mongoose.Schema(
  {
    /** Human-readable name for the item. */
    name: {
      type: String,
      required: [true, 'name is required'],
      trim: true,
      maxlength: [100, 'name must be 100 characters or fewer'],
    },

    /** Optional description text. */
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'description must be 500 characters or fewer'],
    },

    /** Arbitrary numeric quantity (e.g. stock count, score). */
    quantity: {
      type: Number,
      default: 0,
      min: [0, 'quantity cannot be negative'],
    },

    /** Soft-delete flag — items are never hard-deleted by default. */
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true, // adds createdAt + updatedAt automatically
    versionKey: false,
  }
);

module.exports = mongoose.model('Item', itemSchema);
