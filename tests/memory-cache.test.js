'use strict';

var test = require('node:test');
var assert = require('node:assert');
var MemoryCache = require('../src/cache/MemoryCache');

test('MemoryCache.set and get stores and retrieves values', function () {
  var cache = new MemoryCache();
  cache.set('key1', { foo: 'bar' }, 60);

  var result = cache.get('key1');
  assert.deepStrictEqual(result, { foo: 'bar' });
});

test('MemoryCache.get returns null for missing key', function () {
  var cache = new MemoryCache();
  assert.strictEqual(cache.get('nonexistent'), null);
});

test('MemoryCache.delete removes entry', function () {
  var cache = new MemoryCache();
  cache.set('key1', 'value', 60);
  cache.delete('key1');

  assert.strictEqual(cache.get('key1'), null);
});

test('MemoryCache TTL expiry returns null for expired entries', function () {
  var cache = new MemoryCache();
  // Set with a very short TTL that we can simulate expiry for
  // We use a TTL of 0 which means "no expiry" per implementation,
  // so instead we directly manipulate for the test
  cache.set('key1', 'value', 1);

  // Access the internal store to simulate expiry
  var entry = cache._store.get('key1');
  entry.expiresAt = Date.now() - 1000; // Set to 1 second in the past

  assert.strictEqual(cache.get('key1'), null, 'Expired entry should return null');
});

test('MemoryCache entry without TTL never expires', function () {
  var cache = new MemoryCache();
  cache.set('key1', 'value', 0);

  // Internally expiresAt should be null
  var entry = cache._store.get('key1');
  assert.strictEqual(entry.expiresAt, null);

  // Should always be retrievable
  assert.strictEqual(cache.get('key1'), 'value');
});

test('MemoryCache.clear removes all entries', function () {
  var cache = new MemoryCache();
  cache.set('a', 1, 60);
  cache.set('b', 2, 60);
  cache.set('c', 3, 60);

  assert.strictEqual(cache.size(), 3);
  cache.clear();
  assert.strictEqual(cache.size(), 0);
  assert.strictEqual(cache.get('a'), null);
});

test('MemoryCache.size returns correct count', function () {
  var cache = new MemoryCache();
  assert.strictEqual(cache.size(), 0);

  cache.set('a', 1, 60);
  assert.strictEqual(cache.size(), 1);

  cache.set('b', 2, 60);
  assert.strictEqual(cache.size(), 2);
});

test('MemoryCache.set overwrites existing key', function () {
  var cache = new MemoryCache();
  cache.set('key', 'first', 60);
  cache.set('key', 'second', 60);

  assert.strictEqual(cache.get('key'), 'second');
  assert.strictEqual(cache.size(), 1);
});

test('MemoryCache stores complex objects', function () {
  var cache = new MemoryCache();
  var complex = {
    allowed: true,
    activities: [{ id: 1, name: 'Internet' }],
    nested: { deep: { value: 42 } },
  };
  cache.set('complex', complex, 60);

  var result = cache.get('complex');
  assert.deepStrictEqual(result, complex);
});

test('MemoryCache expired entry is removed from store on access', function () {
  var cache = new MemoryCache();
  cache.set('key1', 'value', 1);

  // Force expiry
  var entry = cache._store.get('key1');
  entry.expiresAt = Date.now() - 1;

  cache.get('key1'); // This should delete it
  assert.strictEqual(cache.size(), 0, 'Expired entry should be pruned on access');
});
