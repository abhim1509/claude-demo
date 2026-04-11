'use strict';

/**
 * Minimal project logger that prefixes output with level and timestamp.
 * Use this instead of console.log in all production paths.
 */
const logger = {
  /**
   * Log an informational message.
   * @param {string} message
   * @param {...any} args
   */
  info(message, ...args) {
    console.info(`[INFO]  ${new Date().toISOString()} — ${message}`, ...args);
  },

  /**
   * Log a warning message.
   * @param {string} message
   * @param {...any} args
   */
  warn(message, ...args) {
    console.warn(`[WARN]  ${new Date().toISOString()} — ${message}`, ...args);
  },

  /**
   * Log an error message.
   * @param {string} message
   * @param {...any} args
   */
  error(message, ...args) {
    console.error(`[ERROR] ${new Date().toISOString()} — ${message}`, ...args);
  },
};

module.exports = logger;
