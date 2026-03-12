'use strict';

var ApiError = require('./exceptions/ApiError');
var UnpairedError = require('./exceptions/UnpairedError');

/**
 * Manages feedback submission, loading, and replies.
 */
class FeedbackManager {
  /**
   * @param {import('./HttpClient')} httpClient HTTP client instance.
   * @param {string} apiHost Allow2 API host.
   */
  constructor(httpClient, apiHost) {
    this._httpClient = httpClient;
    this._apiHost = apiHost;
  }

  /**
   * Submit new feedback.
   *
   * @param {string} accessToken Valid OAuth2 access token.
   * @param {string} userId The application's internal user ID.
   * @param {string} category Feedback category (see FeedbackCategory).
   * @param {string} message Feedback message body.
   * @returns {Promise<Object>} The API response.
   */
  async submit(accessToken, userId, category, message) {
    var response = await this._httpClient.post(
      this._apiHost + '/feedback/submit',
      {
        category: category,
        message: message,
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
        'Feedback submission failed',
        response.statusCode,
        this._safeJson(response)
      );
    }

    return response.json();
  }

  /**
   * Load existing feedback/discussions for a user.
   *
   * @param {string} accessToken Valid OAuth2 access token.
   * @param {string} userId The application's internal user ID.
   * @returns {Promise<Object>} The feedback list from the API.
   */
  async load(accessToken, userId) {
    var response = await this._httpClient.get(
      this._apiHost + '/feedback/load',
      {
        'Authorization': 'Bearer ' + accessToken,
      }
    );

    if (response.isUnauthorized()) {
      throw new UnpairedError(userId);
    }

    if (!response.isSuccess()) {
      throw new ApiError(
        'Feedback load failed',
        response.statusCode,
        this._safeJson(response)
      );
    }

    return response.json();
  }

  /**
   * Reply to an existing feedback discussion.
   *
   * @param {string} accessToken Valid OAuth2 access token.
   * @param {string} userId The application's internal user ID.
   * @param {string} discussionId The feedback discussion ID.
   * @param {string} message Reply message body.
   * @returns {Promise<Object>} The API response.
   */
  async reply(accessToken, userId, discussionId, message) {
    var response = await this._httpClient.post(
      this._apiHost + '/feedback/' + encodeURIComponent(discussionId) + '/reply',
      {
        message: message,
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
        'Feedback reply failed',
        response.statusCode,
        this._safeJson(response)
      );
    }

    return response.json();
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

module.exports = FeedbackManager;
