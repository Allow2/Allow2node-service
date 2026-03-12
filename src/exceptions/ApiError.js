'use strict';

var Allow2Error = require('./Allow2Error');

/**
 * Thrown when an Allow2 API call fails with an unexpected error.
 */
class ApiError extends Allow2Error {
  /**
   * @param {string} message Error message.
   * @param {number} httpStatusCode The HTTP status code from the response.
   * @param {Object|null} [responseBody=null] The decoded response body, if available.
   * @param {Error} [cause] The underlying cause.
   */
  constructor(message, httpStatusCode, responseBody, cause) {
    super(message, {
      httpStatusCode: httpStatusCode,
      responseBody: responseBody || null,
    }, cause);
    this.name = 'ApiError';
    this.httpStatusCode = httpStatusCode;
    this.responseBody = responseBody || null;
  }
}

module.exports = ApiError;
