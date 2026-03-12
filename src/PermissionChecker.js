'use strict';

var CheckResult = require('./models/CheckResult');
var ApiError = require('./exceptions/ApiError');
var UnpairedError = require('./exceptions/UnpairedError');

/**
 * Performs permission checks against the Allow2 Service API.
 *
 * Supports caching to reduce API calls and three activity input formats:
 *   1. Array of objects: [{ id: 1, log: true }, { id: 3, log: false }]
 *   2. Array of IDs: [1, 3]
 *   3. Object map: { 1: 1, 3: 1 }
 */
class PermissionChecker {
  /**
   * @param {import('./HttpClient')} httpClient HTTP client instance.
   * @param {string} serviceHost Allow2 service host (e.g., https://service.allow2.com).
   * @param {import('./CacheInterface')|null} cache Cache instance (optional).
   * @param {number} cacheTtl Default cache TTL in seconds.
   */
  constructor(httpClient, serviceHost, cache, cacheTtl) {
    this._httpClient = httpClient;
    this._serviceHost = serviceHost;
    this._cache = cache || null;
    this._cacheTtl = cacheTtl || 60;
  }

  /**
   * Perform a permission check.
   *
   * @param {string} accessToken Valid OAuth2 access token.
   * @param {string} userId The application's internal user ID (for caching).
   * @param {Array|Object} activities Activities to check (see class docs for formats).
   * @param {string} timezone IANA timezone string (e.g., "Australia/Brisbane").
   * @param {boolean} [log=true] Whether to log this check as usage.
   * @param {boolean} [useCache=true] Whether to use the cache.
   * @returns {Promise<CheckResult>}
   */
  async check(accessToken, userId, activities, timezone, log, useCache) {
    if (log === undefined || log === null) {
      log = true;
    }
    if (useCache === undefined || useCache === null) {
      useCache = true;
    }

    var normalized = PermissionChecker.normalizeActivities(activities, log);
    var cacheKey = this._buildCacheKey(userId, normalized);

    // Try cache first
    if (useCache && this._cache) {
      var cached = await this._cache.get(cacheKey);
      if (cached) {
        return CheckResult.fromApiResponse(cached);
      }
    }

    var response = await this._httpClient.post(
      this._serviceHost + '/serviceapi/check',
      {
        activities: normalized,
        timezone: timezone,
        log: log,
      },
      {
        'Authorization': 'Bearer ' + accessToken,
      }
    );

    if (response.isUnauthorized()) {
      throw new UnpairedError(userId);
    }

    if (!response.isSuccess()) {
      throw new ApiError(
        'Permission check failed',
        response.statusCode,
        this._safeJson(response)
      );
    }

    var body = response.json();

    // Cache the raw response
    if (useCache && this._cache) {
      await this._cache.set(cacheKey, body, this._cacheTtl);
    }

    return CheckResult.fromApiResponse(body);
  }

  /**
   * Convenience method: check and return a simple boolean.
   *
   * @param {string} accessToken Valid OAuth2 access token.
   * @param {string} userId The application's internal user ID.
   * @param {number[]} activityIds Array of activity IDs.
   * @param {string} timezone IANA timezone string.
   * @returns {Promise<boolean>}
   */
  async isAllowed(accessToken, userId, activityIds, timezone) {
    var result = await this.check(accessToken, userId, activityIds, timezone, true, true);
    return result.allowed;
  }

  /**
   * Invalidate cached results for a user and set of activities.
   *
   * @param {string} userId The application's internal user ID.
   * @param {Array|Object} activities Activities to invalidate.
   */
  async invalidateCache(userId, activities) {
    if (!this._cache) {
      return;
    }
    var normalized = PermissionChecker.normalizeActivities(activities, true);
    var cacheKey = this._buildCacheKey(userId, normalized);
    await this._cache.delete(cacheKey);
  }

  /**
   * Normalize activities into the canonical [{id, log}] format.
   *
   * Supports three input formats:
   *   1. [{ id: 1, log: true }, { id: 3, log: false }] — already normalized
   *   2. [1, 3] — array of IDs, all with given log value
   *   3. { 1: 1, 3: 1 } — object map, keys are IDs, values ignored
   *
   * @param {Array|Object} activities Input activities.
   * @param {boolean} [defaultLog=true] Default log value for formats 2 and 3.
   * @returns {Array<{id: number, log: boolean}>}
   */
  static normalizeActivities(activities, defaultLog) {
    if (defaultLog === undefined || defaultLog === null) {
      defaultLog = true;
    }

    // Format 1: array of objects with 'id' key
    if (Array.isArray(activities)) {
      if (activities.length === 0) {
        return [];
      }

      // Check if first element is an object with 'id'
      if (activities[0] !== null && typeof activities[0] === 'object' && activities[0].id !== undefined) {
        var result = [];
        for (var i = 0; i < activities.length; i++) {
          result.push({
            id: parseInt(activities[i].id, 10),
            log: activities[i].log !== undefined ? Boolean(activities[i].log) : defaultLog,
          });
        }
        return result;
      }

      // Format 2: array of IDs
      var result2 = [];
      for (var j = 0; j < activities.length; j++) {
        result2.push({
          id: parseInt(activities[j], 10),
          log: defaultLog,
        });
      }
      return result2;
    }

    // Format 3: object map { id: value }
    if (activities !== null && typeof activities === 'object') {
      var keys = Object.keys(activities);
      var result3 = [];
      for (var k = 0; k < keys.length; k++) {
        result3.push({
          id: parseInt(keys[k], 10),
          log: defaultLog,
        });
      }
      return result3;
    }

    return [];
  }

  /**
   * Build a cache key from user ID and normalized activities.
   *
   * @param {string} userId
   * @param {Array<{id: number}>} normalized
   * @returns {string}
   * @private
   */
  _buildCacheKey(userId, normalized) {
    var ids = [];
    for (var i = 0; i < normalized.length; i++) {
      ids.push(normalized[i].id);
    }
    ids.sort(function (a, b) { return a - b; });
    return 'allow2_check_' + userId + '_' + ids.join(',');
  }

  /**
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

module.exports = PermissionChecker;
