'use strict';

var fs = require('fs');
var path = require('path');
var TokenStorageInterface = require('../TokenStorageInterface');
var OAuthTokens = require('../models/OAuthTokens');

/**
 * File-based token storage.
 *
 * Stores each user's tokens as a JSON file in a directory.
 * Files are created with restrictive permissions (0600).
 */
class FileTokenStorage extends TokenStorageInterface {
  /**
   * @param {string} directory Path to the storage directory.
   */
  constructor(directory) {
    super();
    this._directory = directory;
    if (!fs.existsSync(this._directory)) {
      fs.mkdirSync(this._directory, { recursive: true });
    }
  }

  /**
   * @param {string} userId
   * @param {import('../models/OAuthTokens')} tokens
   */
  store(userId, tokens) {
    var filePath = this._userPath(userId);
    var data = JSON.stringify(tokens.toObject());
    fs.writeFileSync(filePath, data, { mode: 0o600 });
  }

  /**
   * @param {string} userId
   * @returns {import('../models/OAuthTokens')|null}
   */
  retrieve(userId) {
    var filePath = this._userPath(userId);
    if (!fs.existsSync(filePath)) {
      return null;
    }
    try {
      var raw = fs.readFileSync(filePath, 'utf8');
      var data = JSON.parse(raw);
      return OAuthTokens.fromObject(data);
    } catch (err) {
      return null;
    }
  }

  /**
   * @param {string} userId
   */
  delete(userId) {
    var filePath = this._userPath(userId);
    try {
      fs.unlinkSync(filePath);
    } catch (err) {
      // Ignore if already gone
    }
  }

  /**
   * @param {string} userId
   * @returns {boolean}
   */
  exists(userId) {
    return fs.existsSync(this._userPath(userId));
  }

  /**
   * @param {string} userId
   * @returns {string}
   * @private
   */
  _userPath(userId) {
    var safe = String(userId).replace(/[^a-zA-Z0-9_-]/g, '_');
    return path.join(this._directory, safe + '.json');
  }
}

module.exports = FileTokenStorage;
