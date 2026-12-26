'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { readApiKey, parseApiKey } = require('../api-key');

test('reads the key from .env and from the iPhone app settings', () => {
    assert.equal(parseApiKey('# note\nPRESAGE_API_KEY=abc123\nELEVENLABS_API_KEY=other\n'), 'abc123');
    assert.equal(parseApiKey('PRESAGE_API_KEY="abc123" # mine'), 'abc123');
    assert.equal(parseApiKey('// note\nPRESAGE_API_KEY = abc123 // mine\n'), 'abc123');
});

test('an empty key is missing, and never takes the next line', () => {
    assert.equal(parseApiKey('PRESAGE_API_KEY=\nELEVENLABS_API_KEY=other'), null);
    assert.equal(parseApiKey('PRESAGE_API_KEY = PASTE_YOUR_KEY_HERE'), null);
});

test('uses the first file that has a key', () => {
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'api-key-'));
    const [empty, full] = ['empty', 'full'].map((name) => path.join(folder, name));
    fs.writeFileSync(empty, 'PRESAGE_API_KEY=\n');
    fs.writeFileSync(full, 'PRESAGE_API_KEY=abc123\n');
    assert.equal(readApiKey([path.join(folder, 'missing'), empty, full]), 'abc123');
    assert.equal(readApiKey([path.join(folder, 'missing'), empty]), null);
    fs.rmSync(folder, { recursive: true });
});
