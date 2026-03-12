'use strict';

/**
 * Value object representing an OAuth2 token set.
 */
class OAuthTokens {
  /**
   * @param {string} accessToken The OAuth2 access token.
   * @param {string} refreshToken The OAuth2 refresh token.
   * @param {number} expiresAt Unix timestamp when the access token expires.
   */
  constructor(accessToken, refreshToken, expiresAt) {
    this.accessToken = accessToken;
    this.refreshToken = refreshToken;
    this.expiresAt = expiresAt;
  }

  /**
   * Check whether the access token has expired or is about to expire.
   *
   * @param {number} [buffer=300] Seconds before actual expiry to consider "expired" (default 300 = 5 min).
   * @returns {boolean}
   */
  isExpired(buffer) {
    if (buffer === undefined || buffer === null) {
      buffer = 300;
    }
    var now = Math.floor(Date.now() / 1000);
    return now >= (this.expiresAt - buffer);
  }

  /**
   * Create from an API token response.
   *
   * @param {Object} response Raw API response with access_token, refresh_token, expires_in.
   * @returns {OAuthTokens}
   */
  static fromApiResponse(response) {
    var now = Math.floor(Date.now() / 1000);
    return new OAuthTokens(
      response.access_token,
      response.refresh_token,
      now + parseInt(response.expires_in, 10)
    );
  }

  /**
   * Serialize to a plain object for storage.
   *
   * @returns {Object}
   */
  toObject() {
    return {
      access_token: this.accessToken,
      refresh_token: this.refreshToken,
      expires_at: this.expiresAt,
    };
  }

  /**
   * Reconstitute from a stored object.
   *
   * @param {Object} data Stored token data.
   * @returns {OAuthTokens}
   */
  static fromObject(data) {
    return new OAuthTokens(
      data.access_token,
      data.refresh_token,
      parseInt(data.expires_at, 10)
    );
  }
}

module.exports = OAuthTokens;
