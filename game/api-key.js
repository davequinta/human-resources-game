'use strict';
// The iPhone app and this one read the key from the same file, which git ignores.
const fs = require('fs');
const path = require('path');

const KEY_FILE = path.join(__dirname, '..', 'prueba-presage', 'Config', 'Secrets.xcconfig');
const PLACEHOLDER = 'PEGA_TU_KEY_AQUI';

function parseApiKey(text) {
    for (const line of text.split(/\r?\n/)) {
        const match = line.replace(/\/\/.*$/, '').match(/^\s*PRESAGE_API_KEY\s*=\s*(.*?)\s*$/);
        if (match && match[1] && match[1] !== PLACEHOLDER) return match[1];
    }
    return null;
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
