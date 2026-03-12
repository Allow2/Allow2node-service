'use strict';

var test = require('node:test');
var assert = require('node:assert');
var PermissionChecker = require('../src/PermissionChecker');

test('normalizeActivities handles array of objects format', function () {
  var input = [
    { id: 1, log: true },
    { id: 3, log: false },
  ];
  var result = PermissionChecker.normalizeActivities(input);

  assert.strictEqual(result.length, 2);
  assert.strictEqual(result[0].id, 1);
  assert.strictEqual(result[0].log, true);
  assert.strictEqual(result[1].id, 3);
  assert.strictEqual(result[1].log, false);
});

test('normalizeActivities handles array of IDs format', function () {
  var input = [1, 3, 8];
  var result = PermissionChecker.normalizeActivities(input, true);

  assert.strictEqual(result.length, 3);
  assert.strictEqual(result[0].id, 1);
  assert.strictEqual(result[0].log, true);
  assert.strictEqual(result[1].id, 3);
  assert.strictEqual(result[1].log, true);
  assert.strictEqual(result[2].id, 8);
  assert.strictEqual(result[2].log, true);
});

test('normalizeActivities handles array of IDs with log=false', function () {
  var input = [1, 3];
  var result = PermissionChecker.normalizeActivities(input, false);

  assert.strictEqual(result[0].log, false);
  assert.strictEqual(result[1].log, false);
});

test('normalizeActivities handles object map format', function () {
  var input = { 1: 1, 3: 1, 8: 1 };
  var result = PermissionChecker.normalizeActivities(input, true);

  assert.strictEqual(result.length, 3);

  var ids = result.map(function (a) { return a.id; }).sort(function (a, b) { return a - b; });
  assert.deepStrictEqual(ids, [1, 3, 8]);

  for (var i = 0; i < result.length; i++) {
    assert.strictEqual(result[i].log, true);
  }
});

test('normalizeActivities handles empty array', function () {
  var result = PermissionChecker.normalizeActivities([]);
  assert.strictEqual(result.length, 0);
});

test('normalizeActivities handles empty object', function () {
  var result = PermissionChecker.normalizeActivities({});
  assert.strictEqual(result.length, 0);
});

test('normalizeActivities defaults log to true', function () {
  var result = PermissionChecker.normalizeActivities([5]);
  assert.strictEqual(result[0].log, true);
});

test('normalizeActivities parses string IDs in object map', function () {
  var input = { '1': 1, '3': 1 };
  var result = PermissionChecker.normalizeActivities(input);

  assert.strictEqual(typeof result[0].id, 'number');
  assert.strictEqual(typeof result[1].id, 'number');
});

test('normalizeActivities handles objects without log field', function () {
  var input = [{ id: 7 }];
  var result = PermissionChecker.normalizeActivities(input, false);

  assert.strictEqual(result[0].id, 7);
  assert.strictEqual(result[0].log, false);
});
