'use strict';

const mongoose = require('mongoose');
const logger = require('./logger');

/**
 * Connect to MongoDB using the URI from environment variables.
 * Exits the process on failure so the app never starts in a broken state.
 * @returns {Promise<void>}
 */
async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    logger.error('MONGODB_URI is not set. Add it to your .env file.');
    process.exit(1);
  }

  await mongoose.connect(uri);
  logger.info(`MongoDB connected: ${mongoose.connection.host}`);
}

module.exports = { connectDB };
