'use strict';

var test = require('node:test');
var assert = require('node:assert');
var CheckResult = require('../src/models/CheckResult');

var SAMPLE_RESPONSE = {
  allowed: true,
  activities: [
    { id: 1, activity: 'Internet', allowed: true, remaining: 3600, banned: false, timeblock: true },
    { id: 3, activity: 'Gaming', allowed: false, remaining: 0, banned: true, timeblock: true },
    { id: 8, activity: 'Screen Time', allowed: true, remaining: 7200, banned: false, timeblock: true },
  ],
  dayType: { id: 1, name: 'School Day' },
  tomorrowDayType: { id: 2, name: 'Weekend' },
};

test('CheckResult.fromApiResponse parses activities correctly', function () {
  var result = CheckResult.fromApiResponse(SAMPLE_RESPONSE);

  assert.strictEqual(result.activities.length, 3);
  assert.strictEqual(result.activities[0].id, 1);
  assert.strictEqual(result.activities[0].name, 'Internet');
  assert.strictEqual(result.activities[0].allowed, true);
  assert.strictEqual(result.activities[0].remaining, 3600);
  assert.strictEqual(result.activities[1].id, 3);
  assert.strictEqual(result.activities[1].banned, true);
  assert.strictEqual(result.activities[1].allowed, false);
});

test('CheckResult.fromApiResponse parses day types', function () {
  var result = CheckResult.fromApiResponse(SAMPLE_RESPONSE);

  assert.ok(result.todayDayType !== null);
  assert.strictEqual(result.todayDayType.id, 1);
  assert.strictEqual(result.todayDayType.name, 'School Day');

  assert.ok(result.tomorrowDayType !== null);
  assert.strictEqual(result.tomorrowDayType.id, 2);
  assert.strictEqual(result.tomorrowDayType.name, 'Weekend');
});

test('CheckResult.fromApiResponse uses explicit allowed flag from server', function () {
  var result = CheckResult.fromApiResponse(SAMPLE_RESPONSE);
  assert.strictEqual(result.allowed, true);
});

test('CheckResult.fromApiResponse computes allowed from activities when not explicit', function () {
  var response = {
    activities: [
      { id: 1, activity: 'Internet', allowed: true, remaining: 100 },
      { id: 3, activity: 'Gaming', allowed: false, remaining: 0 },
    ],
  };
  var result = CheckResult.fromApiResponse(response);
  assert.strictEqual(result.allowed, false, 'Should be false when any activity is not allowed');
});

test('CheckResult.fromApiResponse handles all-allowed activities', function () {
  var response = {
    activities: [
      { id: 1, activity: 'Internet', allowed: true, remaining: 100 },
      { id: 3, activity: 'Gaming', allowed: true, remaining: 200 },
    ],
  };
  var result = CheckResult.fromApiResponse(response);
  assert.strictEqual(result.allowed, true, 'Should be true when all activities are allowed');
});

test('CheckResult.getActivity returns correct activity', function () {
  var result = CheckResult.fromApiResponse(SAMPLE_RESPONSE);

  var gaming = result.getActivity(3);
  assert.ok(gaming !== null);
  assert.strictEqual(gaming.id, 3);
  assert.strictEqual(gaming.name, 'Gaming');
});

test('CheckResult.getActivity returns null for missing ID', function () {
  var result = CheckResult.fromApiResponse(SAMPLE_RESPONSE);
  assert.strictEqual(result.getActivity(999), null);
});

test('CheckResult.isActivityAllowed checks specific activity', function () {
  var result = CheckResult.fromApiResponse(SAMPLE_RESPONSE);
  assert.strictEqual(result.isActivityAllowed(1), true);
  assert.strictEqual(result.isActivityAllowed(3), false);
  assert.strictEqual(result.isActivityAllowed(999), false);
});

test('CheckResult.getRemainingSeconds returns correct value', function () {
  var result = CheckResult.fromApiResponse(SAMPLE_RESPONSE);
  assert.strictEqual(result.getRemainingSeconds(1), 3600);
  assert.strictEqual(result.getRemainingSeconds(3), 0);
  assert.strictEqual(result.getRemainingSeconds(999), 0);
});

test('CheckResult.fromApiResponse handles alternate key names', function () {
  var response = {
    activities: [
      { id: 1, name: 'Internet', allowed: true, remaining: 100, timeBlockAllowed: false },
    ],
    today: { id: 5, name: 'Holiday' },
    tomorrow: { id: 1, name: 'School Day' },
  };
  var result = CheckResult.fromApiResponse(response);

  assert.strictEqual(result.activities[0].name, 'Internet');
  assert.strictEqual(result.activities[0].timeBlockAllowed, false);
  assert.strictEqual(result.todayDayType.id, 5);
  assert.strictEqual(result.tomorrowDayType.id, 1);
});

test('CheckResult.fromApiResponse handles empty response', function () {
  var result = CheckResult.fromApiResponse({});
  assert.strictEqual(result.activities.length, 0);
  assert.strictEqual(result.todayDayType, null);
  assert.strictEqual(result.tomorrowDayType, null);
  assert.strictEqual(result.allowed, true);
});

test('CheckResult preserves raw response', function () {
  var result = CheckResult.fromApiResponse(SAMPLE_RESPONSE);
  assert.deepStrictEqual(result.raw, SAMPLE_RESPONSE);
});
