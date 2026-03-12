'use strict';

/**
 * Interface for per-user OAuth2 token persistence.
 *
 * Implementations store tokens keyed by the application's internal user ID.
 * The user ID is an opaque string from the integrating application -- not
 * an Allow2 user ID.
 *
 * All methods are synchronous by default. Async implementations should
 * return promises (the SDK awaits all storage calls).
 *
 * @interface
 */
class TokenStorageInterface {
  /**
   * Store tokens for a user.
   *
   * @param {string} userId
   * @param {import('./models/OAuthTokens')} tokens
   * @returns {void|Promise<void>}
   */
  store(userId, tokens) {
    throw new Error('TokenStorageInterface.store() must be implemented');
  }

  /**
   * Retrieve tokens for a user, or null if none stored.
   *
   * @param {string} userId
   * @returns {import('./models/OAuthTokens')|null|Promise<import('./models/OAuthTokens')|null>}
   */
  retrieve(userId) {
    throw new Error('TokenStorageInterface.retrieve() must be implemented');
  }

  /**
   * Delete tokens for a user (e.g., on unpair).
   *
   * @param {string} userId
   * @returns {void|Promise<void>}
   */
  delete(userId) {
    throw new Error('TokenStorageInterface.delete() must be implemented');
  }

  /**
   * Check whether tokens exist for a user.
   *
   * @param {string} userId
   * @returns {boolean|Promise<boolean>}
   */
  exists(userId) {
    throw new Error('TokenStorageInterface.exists() must be implemented');
  }
}

module.exports = TokenStorageInterface;
