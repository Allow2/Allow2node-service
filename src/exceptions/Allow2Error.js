'use strict';

/**
 * Base error class for all Allow2 SDK errors.
 */
class Allow2Error extends Error {
  /**
   * @param {string} message Error message.
   * @param {Object} [context={}] Additional context about the error.
   * @param {Error} [cause] The underlying cause.
   */
  constructor(message, context, cause) {
    super(message);
    this.name = 'Allow2Error';
    this.context = context || {};
    if (cause) {
      this.cause = cause;
    }
  }
}

module.exports = Allow2Error;
