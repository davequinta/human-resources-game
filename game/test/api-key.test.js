'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { readApiKey, parseApiKey } = require('../api-key');

test('reads the key from .env', () => {
    assert.equal(parseApiKey('# note\nPRESAGE_API_KEY=abc123\nELEVENLABS_API_KEY=other\n'), 'abc123');
    assert.equal(parseApiKey('PRESAGE_API_KEY = "abc123" # mine'), 'abc123');
});

test('an empty key is missing, and never takes the next line', () => {
    assert.equal(parseApiKey('PRESAGE_API_KEY=\nELEVENLABS_API_KEY=other'), null);
    assert.equal(readApiKey('/does/not/exist'), null);
});
