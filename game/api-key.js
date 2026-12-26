'use strict';
// Reads the Presage key from .env, which git ignores.
const fs = require('fs');
const path = require('path');

const KEY_FILE = path.join(__dirname, '..', '.env');

function parseApiKey(text) {
    const [, key] = text.match(/^[ \t]*PRESAGE_API_KEY[ \t]*=[ \t]*["']?([^"'\s]+)/m) || [];
    return key || null;
}

function readApiKey(file = KEY_FILE) {
    try {
        return parseApiKey(fs.readFileSync(file, 'utf8'));
    } catch (err) {
        if (err.code === 'ENOENT') return null;
        throw err;
    }
}

module.exports = { readApiKey, parseApiKey };
