'use strict';

var test = require('node:test');
var assert = require('node:assert');
var crypto = require('crypto');
var VoiceCode = require('../src/VoiceCode');
var RequestType = require('../src/models/RequestType').RequestType;

test('VoiceCode.generate returns a VoiceCodePair with correct challenge format', function () {
  var pair = VoiceCode.generate('testsecret', RequestType.MORE_TIME, 3, 30, '2026-01-15');

  // Challenge format: T A MM NN
  var parts = pair.challenge.split(' ');
  assert.strictEqual(parts.length, 4, 'Challenge should have 4 space-separated parts');
  assert.strictEqual(parts[0], '0', 'Type for MORE_TIME should be 0');
  assert.strictEqual(parts[1], '03', 'Activity 3 should be zero-padded to 03');
  assert.strictEqual(parts[2], '06', '30 minutes / 5 = 6 five-min blocks');
  assert.strictEqual(parts[3].length, 2, 'Nonce should be 2 digits');

  // Response should be a 6-digit string
  assert.strictEqual(pair.expectedResponse.length, 6, 'Response should be 6 digits');
  assert.ok(/^\d{6}$/.test(pair.expectedResponse), 'Response should be all digits');
});

test('VoiceCode.generate uses correct type codes for each request type', function () {
  var moreTime = VoiceCode.generate('secret', RequestType.MORE_TIME, 1, 0, '2026-01-15');
  assert.strictEqual(moreTime.challenge.split(' ')[0], '0');

  var dayType = VoiceCode.generate('secret', RequestType.DAY_TYPE_CHANGE, 1, 0, '2026-01-15');
  assert.strictEqual(dayType.challenge.split(' ')[0], '1');

  var banLift = VoiceCode.generate('secret', RequestType.BAN_LIFT, 1, 0, '2026-01-15');
  assert.strictEqual(banLift.challenge.split(' ')[0], '2');
});

test('VoiceCode.verify returns true for correct response', function () {
  var secret = 'my-device-secret';
  var date = '2026-03-01';
  var pair = VoiceCode.generate(secret, RequestType.MORE_TIME, 5, 15, date);

  var valid = VoiceCode.verify(secret, pair.challenge, pair.expectedResponse, date);
  assert.strictEqual(valid, true, 'Should verify correctly with matching response');
});

test('VoiceCode.verify returns false for incorrect response', function () {
  var secret = 'my-device-secret';
  var date = '2026-03-01';
  var pair = VoiceCode.generate(secret, RequestType.MORE_TIME, 5, 15, date);

  var invalid = VoiceCode.verify(secret, pair.challenge, '000000', date);
  // Only fails if the expected response is not '000000' -- extremely unlikely
  if (pair.expectedResponse !== '000000') {
    assert.strictEqual(invalid, false, 'Should reject wrong response');
  }
});

test('VoiceCode.verify returns false for wrong secret', function () {
  var date = '2026-06-15';
  var pair = VoiceCode.generate('correct-secret', RequestType.BAN_LIFT, 3, 0, date);

  var invalid = VoiceCode.verify('wrong-secret', pair.challenge, pair.expectedResponse, date);
  assert.strictEqual(invalid, false, 'Should reject response computed with wrong secret');
});

test('VoiceCode.verify returns false for wrong date', function () {
  var secret = 'shared-secret';
  var pair = VoiceCode.generate(secret, RequestType.DAY_TYPE_CHANGE, 1, 0, '2026-01-01');

  var invalid = VoiceCode.verify(secret, pair.challenge, pair.expectedResponse, '2026-01-02');
  assert.strictEqual(invalid, false, 'Should reject response for different date');
});

test('VoiceCode.decodeChallenge parses parts correctly', function () {
  var decoded = VoiceCode.decodeChallenge('1 03 06 42');
  assert.strictEqual(decoded.type, 1);
  assert.strictEqual(decoded.activityId, 3);
  assert.strictEqual(decoded.fiveMinBlocks, 6);
  assert.strictEqual(decoded.nonce, 42);
});

test('VoiceCode response is deterministic for same inputs', function () {
  var secret = 'deterministic-test';
  var challenge = '0 01 02 33';
  var date = '2026-07-04';

  // Compute expected HMAC manually
  var message = challenge + date;
  var hmac = crypto.createHmac('sha256', secret).update(message).digest('hex');
  var hex8 = hmac.substring(0, 8);
  var numeric = parseInt(hex8, 16) % 1000000;
  var expected = String(numeric).padStart(6, '0');

  var valid = VoiceCode.verify(secret, challenge, expected, date);
  assert.strictEqual(valid, true, 'Manually computed HMAC should match');
});
