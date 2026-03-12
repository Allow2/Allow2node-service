'use strict';

/**
 * Result of creating a request (more time, day type change, or ban lift).
 */
class RequestResult {
  /**
   * @param {string} requestId The request ID for status polling.
   * @param {string} statusSecret The status secret for polling authentication.
   * @param {string} status The current status (pending, approved, denied).
   */
  constructor(requestId, statusSecret, status) {
    this.requestId = requestId;
    this.statusSecret = statusSecret;
    this.status = status;
  }

  /**
   * Create from API response.
   *
   * @param {Object} response Raw API response.
   * @returns {RequestResult}
   */
  static fromApiResponse(response) {
    return new RequestResult(
      String(response.requestId),
      String(response.statusSecret),
      String(response.status || 'pending')
    );
  }

  /**
   * @returns {boolean}
   */
  isPending() {
    return this.status === 'pending';
  }

  /**
   * @returns {boolean}
   */
  isApproved() {
    return this.status === 'approved';
  }

  /**
   * @returns {boolean}
   */
  isDenied() {
    return this.status === 'denied';
  }
}

module.exports = RequestResult;
