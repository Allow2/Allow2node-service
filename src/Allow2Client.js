'use strict';

var HttpClient = require('./HttpClient');
var OAuth2Manager = require('./OAuth2Manager');
var PermissionChecker = require('./PermissionChecker');
var RequestManager = require('./RequestManager');
var VoiceCode = require('./VoiceCode');
var FeedbackManager = require('./FeedbackManager');
var MemoryCache = require('./cache/MemoryCache');
var UnpairedError = require('./exceptions/UnpairedError');

/**
 * Main facade for the Allow2 Parental Freedom Service SDK.
 *
 * Provides a unified interface for OAuth2 pairing, permission checking,
 * child requests, offline voice codes, and feedback.
 *
 * @example
 * var Allow2Client = require('allow2-service');
 * var MemoryTokenStorage = require('allow2-service/storage/MemoryTokenStorage');
 *
 * var client = new Allow2Client({
 *   clientId: 'your-client-id',
 *   clientSecret: 'your-client-secret',
 *   tokenStorage: new MemoryTokenStorage(),
 * });
 */
class Allow2Client {
  /**
   * @param {Object} options Configuration options.
   * @param {string} options.clientId OAuth2 client ID.
   * @param {string} options.clientSecret OAuth2 client secret.
   * @param {import('./TokenStorageInterface')} options.tokenStorage Per-user token storage.
   * @param {import('./CacheInterface')|null} [options.cache] Permission check cache (defaults to MemoryCache).
   * @param {import('./HttpClient')|null} [options.httpClient] Custom HTTP client (defaults to built-in).
   * @param {string} [options.apiHost='https://api.allow2.com'] Allow2 API host.
   * @param {string} [options.serviceHost='https://service.allow2.com'] Allow2 service host.
   * @param {number} [options.cacheTtl=60] Cache TTL in seconds.
   */
  constructor(options) {
    if (!options || !options.clientId || !options.clientSecret || !options.tokenStorage) {
      throw new Error('Allow2Client requires clientId, clientSecret, and tokenStorage');
    }

    this._clientId = options.clientId;
    this._clientSecret = options.clientSecret;
    this._tokenStorage = options.tokenStorage;
    this._apiHost = options.apiHost || 'https://api.allow2.com';
    this._serviceHost = options.serviceHost || 'https://service.allow2.com';
    this._cacheTtl = options.cacheTtl !== undefined ? options.cacheTtl : 60;

    this._httpClient = options.httpClient || new HttpClient();
    this._cache = options.cache !== undefined ? options.cache : new MemoryCache();

    this._oauth2 = new OAuth2Manager(
      this._clientId,
      this._clientSecret,
      this._tokenStorage,
      this._httpClient,
      this._apiHost
    );

    this._checker = new PermissionChecker(
      this._httpClient,
      this._serviceHost,
      this._cache,
      this._cacheTtl
    );

    this._requests = new RequestManager(
      this._httpClient,
      this._apiHost
    );

    this._feedback = new FeedbackManager(
      this._httpClient,
      this._apiHost
    );
  }

  // ---------------------------------------------------------------------------
  // OAuth2
  // ---------------------------------------------------------------------------

  /**
   * Build the OAuth2 authorization URL for a user.
   *
   * @param {string} userId The application's internal user ID.
   * @param {string} redirectUri Where to redirect after authorization.
   * @param {string} [state=''] CSRF state parameter.
   * @returns {string} The authorization URL.
   */
  getAuthorizeUrl(userId, redirectUri, state) {
    return this._oauth2.getAuthorizeUrl(userId, redirectUri, state);
  }

  /**
   * Exchange an authorization code for tokens.
   *
   * @param {string} userId The application's internal user ID.
   * @param {string} code Authorization code from callback.
   * @param {string} redirectUri Same redirect URI used in authorization.
   * @returns {Promise<import('./models/OAuthTokens')>}
   */
  async exchangeCode(userId, code, redirectUri) {
    return this._oauth2.exchangeCode(userId, code, redirectUri);
  }

  /**
   * Check pairing status for a user.
   *
   * @param {string} userId The application's internal user ID.
   * @returns {Promise<Object>}
   */
  async checkPairingStatus(userId) {
    return this._oauth2.checkPairingStatus(userId);
  }

  /**
   * Unpair a user (delete stored tokens).
   *
   * @param {string} userId The application's internal user ID.
   * @returns {Promise<void>}
   */
  async unpair(userId) {
    return this._oauth2.unpair(userId);
  }

  /**
   * Check whether a user is paired (has stored tokens).
   *
   * @param {string} userId The application's internal user ID.
   * @returns {Promise<boolean>}
   */
  async isPaired(userId) {
    return this._oauth2.hasTokens(userId);
  }

  // ---------------------------------------------------------------------------
  // Permission Checking
  // ---------------------------------------------------------------------------

  /**
   * Check permissions for a user's activities.
   *
   * Automatically handles token refresh and unpair detection.
   *
   * @param {string} userId The application's internal user ID.
   * @param {Array|Object} activities Activities to check (multiple formats supported).
   * @param {string} timezone IANA timezone (e.g., "Australia/Brisbane").
   * @param {boolean} [log=true] Whether to log usage.
   * @param {boolean} [useCache=true] Whether to use the cache.
   * @returns {Promise<import('./models/CheckResult')>}
   * @throws {UnpairedError} If user is not paired.
   */
  async check(userId, activities, timezone, log, useCache) {
    var accessToken = await this._getAccessTokenOrThrow(userId);
    try {
      return await this._checker.check(accessToken, userId, activities, timezone, log, useCache);
    } catch (err) {
      if (err instanceof UnpairedError) {
        await this._tokenStorage.delete(String(userId));
      }
      throw err;
    }
  }

  /**
   * Simple boolean check: are these activities allowed?
   *
   * @param {string} userId The application's internal user ID.
   * @param {number[]} activityIds Activity IDs to check.
   * @param {string} timezone IANA timezone.
   * @returns {Promise<boolean>}
   */
  async isAllowed(userId, activityIds, timezone) {
    var accessToken = await this._getAccessTokenOrThrow(userId);
    try {
      return await this._checker.isAllowed(accessToken, userId, activityIds, timezone);
    } catch (err) {
      if (err instanceof UnpairedError) {
        await this._tokenStorage.delete(String(userId));
      }
      throw err;
    }
  }

  // ---------------------------------------------------------------------------
  // Requests
  // ---------------------------------------------------------------------------

  /**
   * Request more time for an activity.
   *
   * @param {string} userId The application's internal user ID.
   * @param {number} activityId Activity ID.
   * @param {number} minutes Extra minutes requested.
   * @returns {Promise<import('./models/RequestResult')>}
   */
  async requestMoreTime(userId, activityId, minutes) {
    var accessToken = await this._getAccessTokenOrThrow(userId);
    try {
      return await this._requests.requestMoreTime(accessToken, userId, activityId, minutes);
    } catch (err) {
      if (err instanceof UnpairedError) {
        await this._tokenStorage.delete(String(userId));
      }
      throw err;
    }
  }

  /**
   * Request a day type change.
   *
   * @param {string} userId The application's internal user ID.
   * @param {number} dayTypeId Desired day type ID.
   * @returns {Promise<import('./models/RequestResult')>}
   */
  async requestDayTypeChange(userId, dayTypeId) {
    var accessToken = await this._getAccessTokenOrThrow(userId);
    try {
      return await this._requests.requestDayTypeChange(accessToken, userId, dayTypeId);
    } catch (err) {
      if (err instanceof UnpairedError) {
        await this._tokenStorage.delete(String(userId));
      }
      throw err;
    }
  }

  /**
   * Request lifting a ban on an activity.
   *
   * @param {string} userId The application's internal user ID.
   * @param {number} activityId Banned activity ID.
   * @returns {Promise<import('./models/RequestResult')>}
   */
  async requestBanLift(userId, activityId) {
    var accessToken = await this._getAccessTokenOrThrow(userId);
    try {
      return await this._requests.requestBanLift(accessToken, userId, activityId);
    } catch (err) {
      if (err instanceof UnpairedError) {
        await this._tokenStorage.delete(String(userId));
      }
      throw err;
    }
  }

  /**
   * Check the status of a pending request.
   *
   * @param {string} requestId The request ID.
   * @param {string} statusSecret The status secret.
   * @returns {Promise<Object>}
   */
  async getRequestStatus(requestId, statusSecret) {
    return this._requests.getRequestStatus(requestId, statusSecret);
  }

  /**
   * Get a temporary request token for the two-step flow.
   *
   * @param {string} userId The application's internal user ID.
   * @returns {Promise<string>}
   */
  async getRequestToken(userId) {
    var accessToken = await this._getAccessTokenOrThrow(userId);
    return this._requests.getTempToken(accessToken);
  }

  // ---------------------------------------------------------------------------
  // Voice Codes (Offline)
  // ---------------------------------------------------------------------------

  /**
   * Generate an offline voice code challenge-response pair.
   *
   * @param {string} secret Shared secret for the child/device.
   * @param {string} type Request type (use RequestType constants).
   * @param {number} activityId Activity ID.
   * @param {number} [minutes=0] Minutes of extra time.
   * @param {string|null} [date=null] Date override for testing (YYYY-MM-DD).
   * @returns {import('./models/VoiceCodePair')}
   */
  generateVoiceChallenge(secret, type, activityId, minutes, date) {
    return VoiceCode.generate(secret, type, activityId, minutes, date);
  }

  /**
   * Verify an offline voice code response.
   *
   * @param {string} secret Shared secret.
   * @param {string} challenge The challenge string.
   * @param {string} response The response to verify.
   * @param {string|null} [date=null] Date override for testing.
   * @returns {boolean}
   */
  verifyVoiceResponse(secret, challenge, response, date) {
    return VoiceCode.verify(secret, challenge, response, date);
  }

  // ---------------------------------------------------------------------------
  // Feedback
  // ---------------------------------------------------------------------------

  /**
   * Submit feedback.
   *
   * @param {string} userId The application's internal user ID.
   * @param {string} category Feedback category.
   * @param {string} message Feedback message.
   * @returns {Promise<Object>}
   */
  async submitFeedback(userId, category, message) {
    var accessToken = await this._getAccessTokenOrThrow(userId);
    try {
      return await this._feedback.submit(accessToken, userId, category, message);
    } catch (err) {
      if (err instanceof UnpairedError) {
        await this._tokenStorage.delete(String(userId));
      }
      throw err;
    }
  }

  /**
   * Load feedback discussions.
   *
   * @param {string} userId The application's internal user ID.
   * @returns {Promise<Object>}
   */
  async loadFeedback(userId) {
    var accessToken = await this._getAccessTokenOrThrow(userId);
    try {
      return await this._feedback.load(accessToken, userId);
    } catch (err) {
      if (err instanceof UnpairedError) {
        await this._tokenStorage.delete(String(userId));
      }
      throw err;
    }
  }

  /**
   * Reply to a feedback discussion.
   *
   * @param {string} userId The application's internal user ID.
   * @param {string} discussionId Discussion ID.
   * @param {string} message Reply message.
   * @returns {Promise<Object>}
   */
  async replyToFeedback(userId, discussionId, message) {
    var accessToken = await this._getAccessTokenOrThrow(userId);
    try {
      return await this._feedback.reply(accessToken, userId, discussionId, message);
    } catch (err) {
      if (err instanceof UnpairedError) {
        await this._tokenStorage.delete(String(userId));
      }
      throw err;
    }
  }

  // ---------------------------------------------------------------------------
  // Internal
  // ---------------------------------------------------------------------------

  /**
   * Get a valid access token or throw UnpairedError.
   *
   * @param {string} userId
   * @returns {Promise<string>}
   * @private
   */
  async _getAccessTokenOrThrow(userId) {
    try {
      return await this._oauth2.getAccessToken(userId);
    } catch (err) {
      if (err instanceof UnpairedError) {
        await this._tokenStorage.delete(String(userId));
      }
      throw err;
    }
  }
}

module.exports = Allow2Client;
