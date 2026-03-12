'use strict';

var HttpResponse = require('./HttpResponse');

var SDK_VERSION = '2.0.0';
var DEFAULT_TIMEOUT = 15000;

/**
 * Default HTTP client using Node.js native fetch (18+).
 *
 * Integrators can replace this with their own implementation
 * as long as it exposes the same post() and get() signatures.
 */
class HttpClient {
  /**
   * Perform an HTTP POST request.
   *
   * @param {string} url Full URL.
   * @param {Object} data Body payload (will be JSON-encoded).
   * @param {Object} [headers={}] Additional headers.
   * @returns {Promise<HttpResponse>}
   */
  async post(url, data, headers) {
    var controller = new AbortController();
    var timer = setTimeout(function () {
      controller.abort();
    }, DEFAULT_TIMEOUT);

    var mergedHeaders = Object.assign({
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'User-Agent': 'Allow2-Node-SDK/' + SDK_VERSION,
    }, headers || {});

    try {
      var res = await fetch(url, {
        method: 'POST',
        headers: mergedHeaders,
        body: JSON.stringify(data),
        signal: controller.signal,
      });
      var body = await res.text();
      return new HttpResponse(res.status, body);
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * Perform an HTTP GET request.
   *
   * @param {string} url Full URL.
   * @param {Object} [headers={}] Additional headers.
   * @returns {Promise<HttpResponse>}
   */
  async get(url, headers) {
    var controller = new AbortController();
    var timer = setTimeout(function () {
      controller.abort();
    }, DEFAULT_TIMEOUT);

    var mergedHeaders = Object.assign({
      'Accept': 'application/json',
      'User-Agent': 'Allow2-Node-SDK/' + SDK_VERSION,
    }, headers || {});

    try {
      var res = await fetch(url, {
        method: 'GET',
        headers: mergedHeaders,
        signal: controller.signal,
      });
      var body = await res.text();
      return new HttpResponse(res.status, body);
    } finally {
      clearTimeout(timer);
    }
  }
}

module.exports = HttpClient;
