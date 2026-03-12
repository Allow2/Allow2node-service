'use strict';

var fs = require('fs');
var path = require('path');
var CacheInterface = require('../CacheInterface');

/**
 * File-based cache implementation.
 *
 * Each key is stored as a separate JSON file containing the value and
 * expiry timestamp. Suitable for multi-process or persistent caching.
 */
class FileCache extends CacheInterface {
  /**
   * @param {string} directory Path to the cache directory.
   */
  constructor(directory) {
    super();
    this._directory = directory;
    if (!fs.existsSync(this._directory)) {
      fs.mkdirSync(this._directory, { recursive: true });
    }
  }

  /**
   * @param {string} key
   * @returns {*|null}
   */
  get(key) {
    var filePath = this._keyPath(key);
    if (!fs.existsSync(filePath)) {
      return null;
    }

    try {
      var raw = fs.readFileSync(filePath, 'utf8');
      var entry = JSON.parse(raw);
      if (entry.expiresAt !== null && Date.now() >= entry.expiresAt) {
        this._safeUnlink(filePath);
        return null;
      }
      return entry.value;
    } catch (err) {
      // Corrupted file -- remove and return null
      this._safeUnlink(filePath);
      return null;
    }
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
    var filePath = this._keyPath(key);
    var data = JSON.stringify({
      value: value,
      expiresAt: expiresAt,
    });
    fs.writeFileSync(filePath, data, { mode: 0o600 });
  }

  /**
   * @param {string} key
   */
  delete(key) {
    var filePath = this._keyPath(key);
    this._safeUnlink(filePath);
  }

  /**
   * Convert a cache key to a safe filename.
   *
   * @param {string} key
   * @returns {string}
   * @private
   */
  _keyPath(key) {
    // Replace non-alphanumeric chars with underscores to avoid path issues
    var safe = key.replace(/[^a-zA-Z0-9_-]/g, '_');
    return path.join(this._directory, safe + '.json');
  }

  /**
   * Unlink a file without throwing if it does not exist.
   *
   * @param {string} filePath
   * @private
   */
  _safeUnlink(filePath) {
    try {
      fs.unlinkSync(filePath);
    } catch (err) {
      // Ignore if already gone
    }
  }
}

module.exports = FileCache;
