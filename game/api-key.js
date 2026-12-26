'use strict';
// Reads the Presage key from .env, or from the file the iPhone app uses. Git ignores both.
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const KEY_FILES = [path.join(ROOT, '.env'), path.join(ROOT, 'iphone-probe', 'Config', 'Secrets.xcconfig')];
const PLACEHOLDERS = ['PASTE_YOUR_KEY_HERE', 'PEGA_TU_KEY_AQUI'];

function parseApiKey(text) {
    const [, key] = text.match(/^[ \t]*PRESAGE_API_KEY[ \t]*=[ \t]*["']?([^"'\s]+)/m) || [];
    return !key || PLACEHOLDERS.includes(key) ? null : key;
}

function readApiKey(files = KEY_FILES) {
    for (const file of files) {
        try {
            const key = parseApiKey(fs.readFileSync(file, 'utf8'));
            if (key) return key;
        } catch (err) {
            if (err.code !== 'ENOENT') throw err;
        }
    }
    return null;
}

module.exports = { readApiKey, parseApiKey };
