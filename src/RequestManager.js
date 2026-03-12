'use strict';

var RequestResult = require('./models/RequestResult');
var ApiError = require('./exceptions/ApiError');
var UnpairedError = require('./exceptions/UnpairedError');

/**
 * Manages child requests (more time, day type change, ban lift).
 *
 * Two-step flow:
 *   1. POST /request/tempToken to get a temporary token
 *   2. POST /request/createRequest to create the actual request
 *
 * Status polling:
 *   GET /request/{id}/status with X-Status-Secret header
 */
class RequestManager {
  /**
   * @param {import('./HttpClient')} httpClient HTTP client instance.
   * @param {string} apiHost Allow2 API host.
   */
  constructor(httpClient, apiHost) {
    this._httpClient = httpClient;
    this._apiHost = apiHost;
  }

  /**
   * Request more time for an activity.
   *
   * @param {string} accessToken Valid OAuth2 access token.
   * @param {string} userId The application's internal user ID.
   * @param {number} activityId Activity ID.
   * @param {number} minutes Minutes of extra time requested.
   * @returns {Promise<RequestResult>}
   */
  async requestMoreTime(accessToken, userId, activityId, minutes) {
    return this._createRequest(accessToken, userId, {
      type: 'extension',
      activityId: activityId,
      minutes: minutes,
    });
  }

  /**
   * Request a day type change.
   *
   * @param {string} accessToken Valid OAuth2 access token.
   * @param {string} userId The application's internal user ID.
   * @param {number} dayTypeId The desired day type ID.
   * @returns {Promise<RequestResult>}
   */
  async requestDayTypeChange(accessToken, userId, dayTypeId) {
    return this._createRequest(accessToken, userId, {
      type: 'daytype',
      dayTypeId: dayTypeId,
    });
  }

  /**
   * Request lifting a ban on an activity.
   *
   * @param {string} accessToken Valid OAuth2 access token.
   * @param {string} userId The application's internal user ID.
   * @param {number} activityId The banned activity ID.
   * @returns {Promise<RequestResult>}
   */
  async requestBanLift(accessToken, userId, activityId) {
    return this._createRequest(accessToken, userId, {
      type: 'banlift',
      activityId: activityId,
    });
  }

  /**
   * Check the status of a previously created request.
   *
   * @param {string} requestId The request ID.
   * @param {string} statusSecret The status secret from the original request.
   * @returns {Promise<Object>} The status response.
   */
  async getRequestStatus(requestId, statusSecret) {
    var response = await this._httpClient.get(
      this._apiHost + '/request/' + encodeURIComponent(requestId) + '/status',
      {
        'X-Status-Secret': statusSecret,
      }
    );

    if (!response.isSuccess()) {
      throw new ApiError(
        'Request status check failed',
        response.statusCode,
        this._safeJson(response)
      );
    }

    return response.json();
  }

  /**
   * Get a temporary token for the two-step request flow.
   *
   * @param {string} accessToken Valid OAuth2 access token.
   * @returns {Promise<string>} The temporary request token.
   */
  async getTempToken(accessToken) {
    var response = await this._httpClient.post(
      this._apiHost + '/request/tempToken',
      {},
      {
        'Authorization': 'Bearer ' + accessToken,
      }
    );

    if (response.isUnauthorized()) {
      throw new UnpairedError('unknown', 'Unauthorized when fetching request temp token');
    }

    if (!response.isSuccess()) {
      throw new ApiError(
        'Failed to get request temp token',
        response.statusCode,
        this._safeJson(response)
      );
    }

    var body = response.json();
    return body.token || body.tempToken;
  }

  /**
   * Internal: execute the two-step request creation flow.
   *
   * @param {string} accessToken Valid OAuth2 access token.
   * @param {string} userId The application's internal user ID.
   * @param {Object} params Request parameters (type + type-specific fields).
   * @returns {Promise<RequestResult>}
   * @private
   */
  async _createRequest(accessToken, userId, params) {
    // Step 1: get temporary token
    var tempToken = await this.getTempToken(accessToken);

    // Step 2: create the request
    var payload = Object.assign({}, params, {
      tempToken: tempToken,
    });

    var response = await this._httpClient.post(
      this._apiHost + '/request/createRequest',
      payload,
      {
        'Authorization': 'Bearer ' + accessToken,
      }
    );

    if (response.isUnauthorized()) {
      throw new UnpairedError(userId);
    }

    if (!response.isSuccess()) {
      throw new ApiError(
        'Request creation failed',
        response.statusCode,
        this._safeJson(response)
      );
    }

    return RequestResult.fromApiResponse(response.json());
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

module.exports = RequestManager;
