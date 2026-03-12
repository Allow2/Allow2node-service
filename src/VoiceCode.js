'use strict';

var crypto = require('crypto');
var VoiceCodePair = require('./models/VoiceCodePair');
var requestTypeModule = require('./models/RequestType');
var voiceCodeForType = requestTypeModule.voiceCode;

/**
 * Offline voice code challenge-response generator and verifier.
 *
 * Uses HMAC-SHA256 for cryptographic verification.
 * Challenge format: T A MM NN (type, activity, 5-min increments, nonce)
 * Response: first 8 hex chars of HMAC-SHA256(secret, challenge + date), mod 1000000, zero-padded to 6 digits.
 */
class VoiceCode {
  /**
   * Generate a challenge-response pair.
   *
   * @param {string} secret The shared secret for this child/device.
   * @param {string} type Request type (RequestType.MORE_TIME, etc.).
   * @param {number} activityId The activity ID (0-99).
   * @param {number} [minutes=0] Minutes of extra time (rounded to 5-min blocks).
   * @param {string|null} [date=null] Date string override (YYYY-MM-DD) for testing. Defaults to today.
   * @returns {VoiceCodePair}
   */
  static generate(secret, type, activityId, minutes, date) {
    if (minutes === undefined || minutes === null) {
      minutes = 0;
    }

    var t = voiceCodeForType(type);
    var a = String(activityId).padStart(2, '0');
    var mm = String(Math.round(minutes / 5)).padStart(2, '0');
    var nn = String(Math.floor(Math.random() * 100)).padStart(2, '0');

    var challenge = t + ' ' + a + ' ' + mm + ' ' + nn;
    var response = VoiceCode._computeResponse(secret, challenge, date);

    return new VoiceCodePair(challenge, response);
  }

  /**
   * Verify a response against a challenge.
   *
   * @param {string} secret The shared secret.
   * @param {string} challenge The challenge string.
   * @param {string} response The response to verify.
   * @param {string|null} [date=null] Date string override for testing.
   * @returns {boolean} True if the response is valid.
   */
  static verify(secret, challenge, response, date) {
    var expected = VoiceCode._computeResponse(secret, challenge, date);

    // Use timing-safe comparison to prevent timing attacks
    var expectedBuf = Buffer.from(expected, 'utf8');
    var responseBuf = Buffer.from(String(response), 'utf8');

    if (expectedBuf.length !== responseBuf.length) {
      return false;
    }

    return crypto.timingSafeEqual(expectedBuf, responseBuf);
  }

  /**
   * Decode a challenge string into its component parts.
   *
   * @param {string} challenge The challenge string (e.g., "0 03 06 42").
   * @returns {{ type: number, activityId: number, fiveMinBlocks: number, nonce: number }}
   */
  static decodeChallenge(challenge) {
    var parts = challenge.split(' ');
    return {
      type: parseInt(parts[0], 10),
      activityId: parseInt(parts[1], 10),
      fiveMinBlocks: parseInt(parts[2], 10),
      nonce: parseInt(parts[3], 10),
    };
  }

  /**
   * Compute the HMAC-SHA256 response for a challenge.
   *
   * @param {string} secret Shared secret.
   * @param {string} challenge Challenge string.
   * @param {string|null} [date=null] Date override.
   * @returns {string} 6-digit zero-padded response code.
   * @private
   */
  static _computeResponse(secret, challenge, date) {
    if (!date) {
      var now = new Date();
      var y = now.getFullYear();
      var m = String(now.getMonth() + 1).padStart(2, '0');
      var d = String(now.getDate()).padStart(2, '0');
      date = y + '-' + m + '-' + d;
    }

    var message = challenge + date;
    var hmac = crypto.createHmac('sha256', secret).update(message).digest('hex');
    var hex8 = hmac.substring(0, 8);
    var numeric = parseInt(hex8, 16) % 1000000;

    return String(numeric).padStart(6, '0');
  }
}

module.exports = VoiceCode;
