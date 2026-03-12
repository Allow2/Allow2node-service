'use strict';

/**
 * A challenge-response pair for offline voice code approval.
 *
 * The challenge is displayed to the child, who reads it to the parent.
 * The parent's Allow2 app computes the response; the child enters it.
 */
class VoiceCodePair {
  /**
   * @param {string} challenge The challenge code to display.
   * @param {string} expectedResponse The expected response from the parent.
   */
  constructor(challenge, expectedResponse) {
    this.challenge = challenge;
    this.expectedResponse = expectedResponse;
  }
}

module.exports = VoiceCodePair;
