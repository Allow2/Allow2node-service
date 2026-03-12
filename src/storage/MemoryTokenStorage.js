'use strict';

var TokenStorageInterface = require('../TokenStorageInterface');

/**
 * In-memory token storage using a Map.
 *
 * Suitable for testing and single-process applications.
 * Tokens are lost on process restart.
 */
class MemoryTokenStorage extends TokenStorageInterface {
  constructor() {
    super();
    this._store = new Map();
  }

  /**
   * @param {string} userId
   * @param {import('../models/OAuthTokens')} tokens
   */
  store(userId, tokens) {
    this._store.set(String(userId), tokens);
  }

  /**
   * @param {string} userId
   * @returns {import('../models/OAuthTokens')|null}
   */
  retrieve(userId) {
    var tokens = this._store.get(String(userId));
    return tokens || null;
  }

  /**
   * @param {string} userId
   */
  delete(userId) {
    this._store.delete(String(userId));
  }

  /**
   * @param {string} userId
   * @returns {boolean}
   */
  exists(userId) {
    return this._store.has(String(userId));
  }
}

module.exports = MemoryTokenStorage;
