'use strict';

/**
 * Types of requests a child can make.
 *
 * Enum-like constants with string values matching the API.
 */
var RequestType = {
  MORE_TIME: 'extension',
  DAY_TYPE_CHANGE: 'daytype',
  BAN_LIFT: 'banlift',
};

/**
 * Get the numeric voice code for a request type.
 *
 * T field in the T A MM NN format.
 *
 * @param {string} type One of RequestType values.
 * @returns {number} 0, 1, or 2.
 */
function voiceCode(type) {
  switch (type) {
    case RequestType.MORE_TIME:
      return 0;
    case RequestType.DAY_TYPE_CHANGE:
      return 1;
    case RequestType.BAN_LIFT:
      return 2;
    default:
      throw new Error('Unknown request type: ' + type);
  }
}

module.exports = {
  RequestType: RequestType,
  voiceCode: voiceCode,
};
