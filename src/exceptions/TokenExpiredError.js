'use strict';

var Allow2Error = require('./Allow2Error');

/**
 * Thrown when the OAuth2 token refresh fails and no valid token is available.
 */
class TokenExpiredError extends Allow2Error {
  /**
   * @param {string} userId The application's user ID.
   * @param {string} [message='OAuth2 token refresh failed. Re-authorization required.']
   * @param {Error} [cause] The underlying cause.
   */
  constructor(userId, message, cause) {
    super(
      message || 'OAuth2 token refresh failed. Re-authorization required.',
      { userId: userId },
      cause
    );
    this.name = 'TokenExpiredError';
    this.userId = userId;
  }
}

module.exports = TokenExpiredError;
