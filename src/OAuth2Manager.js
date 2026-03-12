'use strict';

var OAuthTokens = require('./models/OAuthTokens');
var ApiError = require('./exceptions/ApiError');
var TokenExpiredError = require('./exceptions/TokenExpiredError');
var UnpairedError = require('./exceptions/UnpairedError');

/** Seconds before actual expiry to trigger a refresh. */
var REFRESH_BUFFER = 300;

/**
 * Manages OAuth2 authorization, token exchange, refresh, and pairing status.
 */
class OAuth2Manager {
  /**
   * @param {string} clientId Application client ID.
   * @param {string} clientSecret Application client secret.
   * @param {import('./TokenStorageInterface')} tokenStorage Per-user token storage.
   * @param {import('./HttpClient')} httpClient HTTP client instance.
   * @param {string} apiHost Allow2 API host (e.g., https://api.allow2.com).
   */
  constructor(clientId, clientSecret, tokenStorage, httpClient, apiHost) {
    this._clientId = clientId;
    this._clientSecret = clientSecret;
    this._tokenStorage = tokenStorage;
    this._httpClient = httpClient;
    this._apiHost = apiHost;
  }

  /**
   * Build the OAuth2 authorization URL for a user.
   *
   * @param {string} userId The application's internal user ID.
   * @param {string} redirectUri The OAuth2 redirect URI.
   * @param {string} [state=''] Optional opaque state for CSRF protection.
   * @returns {string} The full authorization URL.
   */
  getAuthorizeUrl(userId, redirectUri, state) {
    var params = [
      'response_type=code',
      'client_id=' + encodeURIComponent(this._clientId),
      'redirect_uri=' + encodeURIComponent(redirectUri),
      'state=' + encodeURIComponent(state || ''),
    ];
    return this._apiHost + '/oauth2/authorize?' + params.join('&');
  }

  /**
   * Exchange an authorization code for tokens and store them.
   *
   * @param {string} userId The application's internal user ID.
   * @param {string} code The authorization code from the callback.
   * @param {string} redirectUri The same redirect URI used in authorization.
   * @returns {Promise<OAuthTokens>}
   */
  async exchangeCode(userId, code, redirectUri) {
    var response = await this._httpClient.post(
      this._apiHost + '/oauth2/token',
      {
        grant_type: 'authorization_code',
        client_id: this._clientId,
        client_secret: this._clientSecret,
        code: code,
        redirect_uri: redirectUri,
      }
    );

    if (!response.isSuccess()) {
      throw new ApiError(
        'OAuth2 token exchange failed',
        response.statusCode,
        this._safeJson(response)
      );
    }

    var tokens = OAuthTokens.fromApiResponse(response.json());
    await this._tokenStorage.store(String(userId), tokens);
    return tokens;
  }

  /**
   * Get a valid access token for a user, refreshing if needed.
   *
   * @param {string} userId The application's internal user ID.
   * @returns {Promise<string>} A valid access token.
   * @throws {UnpairedError} If no tokens are stored for this user.
   * @throws {TokenExpiredError} If refresh fails.
   */
  async getAccessToken(userId) {
    var tokens = await this._tokenStorage.retrieve(String(userId));
    if (!tokens) {
      throw new UnpairedError(userId);
    }

    if (tokens.isExpired(REFRESH_BUFFER)) {
      tokens = await this.refreshTokens(userId, tokens);
    }

    return tokens.accessToken;
  }

  /**
   * Refresh OAuth2 tokens and store the new set.
   *
   * @param {string} userId The application's internal user ID.
   * @param {OAuthTokens} tokens The current (expired) tokens.
   * @returns {Promise<OAuthTokens>} The new tokens.
   * @throws {TokenExpiredError} If the refresh fails.
   */
  async refreshTokens(userId, tokens) {
    var response = await this._httpClient.post(
      this._apiHost + '/oauth2/token',
      {
        grant_type: 'refresh_token',
        client_id: this._clientId,
        client_secret: this._clientSecret,
        refresh_token: tokens.refreshToken,
      }
    );

    if (response.isUnauthorized()) {
      await this._tokenStorage.delete(String(userId));
      throw new TokenExpiredError(userId);
    }

    if (!response.isSuccess()) {
      throw new TokenExpiredError(
        userId,
        'Token refresh failed with HTTP ' + response.statusCode
      );
    }

    var newTokens = OAuthTokens.fromApiResponse(response.json());
    await this._tokenStorage.store(String(userId), newTokens);
    return newTokens;
  }

  /**
   * Check the pairing status for a user.
   *
   * @param {string} userId The application's internal user ID.
   * @returns {Promise<Object>} The pairing status response from the API.
   * @throws {UnpairedError} If no tokens exist.
   */
  async checkPairingStatus(userId) {
    var accessToken = await this.getAccessToken(userId);
    var response = await this._httpClient.get(
      this._apiHost + '/oauth2/checkStatus',
      {
        'Authorization': 'Bearer ' + accessToken,
      }
    );

    if (response.isUnauthorized()) {
      await this._tokenStorage.delete(String(userId));
      throw new UnpairedError(userId);
    }

    if (!response.isSuccess()) {
      throw new ApiError(
        'Pairing status check failed',
        response.statusCode,
        this._safeJson(response)
      );
    }

    return response.json();
  }

  /**
   * Unpair a user by deleting their stored tokens.
   *
   * @param {string} userId The application's internal user ID.
   * @returns {Promise<void>}
   */
  async unpair(userId) {
    await this._tokenStorage.delete(String(userId));
  }

  /**
   * Check whether a user has stored tokens.
   *
   * @param {string} userId The application's internal user ID.
   * @returns {Promise<boolean>}
   */
  async hasTokens(userId) {
    return await this._tokenStorage.exists(String(userId));
  }

  /**
   * Safely parse JSON from a response, returning null on failure.
   *
   * @param {import('./HttpResponse')} response
   * @returns {Object|null}
   * @private
   */
  _safeJson(response) {
    try {
      return response.json();
    } catch (err) {
      return null;
    }
  }
}

module.exports = OAuth2Manager;
