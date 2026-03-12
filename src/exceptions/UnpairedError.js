'use strict';

var Allow2Error = require('./Allow2Error');

/**
 * Thrown when the service account is no longer linked (HTTP 401/403 from API).
 *
 * The integration should redirect the user through OAuth2 re-pairing.
 */
class UnpairedError extends Allow2Error {
  /**
   * @param {string} userId The application's user ID.
   * @param {string} [message='Service account is no longer linked. Re-pairing required.']
   * @param {Error} [cause] The underlying cause.
   */
  constructor(userId, message, cause) {
    super(
      message || 'Service account is no longer linked. Re-pairing required.',
      { userId: userId },
      cause
    );
    this.name = 'UnpairedError';
    this.userId = userId;
  }
}

module.exports = UnpairedError;
