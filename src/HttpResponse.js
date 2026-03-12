'use strict';

/**
 * Wrapper around an HTTP response providing convenience methods.
 */
class HttpResponse {
  /**
   * @param {number} statusCode HTTP status code.
   * @param {string} body Raw response body string.
   */
  constructor(statusCode, body) {
    this.statusCode = statusCode;
    this.body = body;
  }

  /**
   * Parse the body as JSON.
   *
   * @returns {Object}
   */
  json() {
    if (this._parsed === undefined) {
      this._parsed = JSON.parse(this.body);
    }
    return this._parsed;
  }

  /**
   * Whether the response indicates success (2xx).
   *
   * @returns {boolean}
   */
  isSuccess() {
    return this.statusCode >= 200 && this.statusCode <= 299;
  }

  /**
   * Whether the response indicates an unauthorized/forbidden error.
   *
   * @returns {boolean}
   */
  isUnauthorized() {
    return this.statusCode === 401 || this.statusCode === 403;
  }
}

module.exports = HttpResponse;
