'use strict';

var CacheInterface = require('../CacheInterface');

/**
 * In-memory cache implementation using a Map.
 *
 * Suitable for single-process applications. Data is lost on restart.
 */
class MemoryCache extends CacheInterface {
  constructor() {
    super();
    this._store = new Map();
  }

  /**
   * @param {string} key
   * @returns {*|null}
   */
  get(key) {
    var entry = this._store.get(key);
    if (!entry) {
      return null;
    }
    if (entry.expiresAt !== null && Date.now() >= entry.expiresAt) {
      this._store.delete(key);
      return null;
    }
    return entry.value;
  }

  /**
   * @param {string} key
   * @param {*} value
   * @param {number} ttl TTL in seconds.
   */
  set(key, value, ttl) {
    var expiresAt = null;
    if (ttl && ttl > 0) {
      expiresAt = Date.now() + (ttl * 1000);
    }
    this._store.set(key, {
      value: value,
      expiresAt: expiresAt,
    });
  }

  /**
   * @param {string} key
   */
  delete(key) {
    this._store.delete(key);
  }

  /**
   * Remove all entries from the cache.
   */
  clear() {
    this._store.clear();
  }

  /**
   * Return the number of entries (including expired ones not yet pruned).
   *
   * @returns {number}
   */
  size() {
    return this._store.size;
  }
}

module.exports = MemoryCache;
