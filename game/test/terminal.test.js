'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { typeLines, BREAK_IN, linesFor } = require('../terminal');

test('types line by line and ends with everything written', async () => {
    const shown = [];
    await typeLines(['ab', 'c'], (text) => shown.push(text), { wait: async () => {} });
    assert.equal(shown[0], '> a');
    assert.equal(shown.at(-1), '> ab\n> c');
});

test('skipping writes the rest at once', async () => {
    const shown = [];
    let turns = 0;
    await typeLines(BREAK_IN, (text) => shown.push(text), { wait: async () => { turns++; }, skipped: () => turns >= 3 });
    assert.ok(shown.length <= 5);
    assert.equal(shown.at(-1), BREAK_IN.map((line) => `> ${line}`).join('\n'));
});

test('tells the truth about the camera, step by step', () => {
    assert.deepEqual(linesFor({ connected: false, face: false }), ['connecting']);
    assert.deepEqual(linesFor({ connected: true, face: false }), ['connecting', 'connection established', 'looking for a face']);
    assert.equal(linesFor({ connected: true, face: true }).at(-1), 'found one');
});
