'use strict';

/**
 * Interface for permission check caching.
 *
 * Implementations store cached check results keyed by a string key.
 * All methods may be synchronous or return promises (the SDK awaits all calls).
 *
 * @interface
 */
class CacheInterface {
  /**
   * Retrieve a cached value, or null/undefined if not found or expired.
   *
   * @param {string} key Cache key.
   * @returns {*|null|Promise<*|null>}
   */
  get(key) {
    throw new Error('CacheInterface.get() must be implemented');
  }

  /**
   * Store a value with an optional TTL in seconds.
   *
   * @param {string} key Cache key.
   * @param {*} value Value to cache.
   * @param {number} ttl Time-to-live in seconds.
   * @returns {void|Promise<void>}
   */
  set(key, value, ttl) {
    throw new Error('CacheInterface.set() must be implemented');
  }

  /**
   * Remove a cached value.
   *
   * @param {string} key Cache key.
   * @returns {void|Promise<void>}
   */
  delete(key) {
    throw new Error('CacheInterface.delete() must be implemented');
  }
}

module.exports = CacheInterface;
