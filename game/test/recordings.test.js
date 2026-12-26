'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { readRecording } = require('../read-recording');
const { allParts, clipName, DIRECTIONS, scriptFor } = require('../recordings');

test('finds every line of the story, whatever the player answers', async () => {
    const parts = await allParts();
    for (const expected of ['Is this Earth', 'potato', 'free cruise', 'Nobody else did', "That's one vote", 'With your eyes', 'put some away', 'Everybody act normal', 'practice waiting', 'Shields at maximum', 'seven kitchens', 'Danger to you', 'Stay hungry']) {
        assert.ok(parts.some((part) => part.includes(expected)), expected);
    }
    assert.equal(new Set(parts).size, parts.length);
    assert.ok(parts.every((part) => !part.includes('...')));
});

test('each part gets its own safe file name', async () => {
    const names = (await allParts()).map(clipName);
    assert.equal(new Set(names).size, names.length);
    assert.ok(names.every((name) => /^[a-z0-9-]+\.mp3$/.test(name)), names.join());
});

test('every acting direction belongs to a line that still exists', async () => {
    const parts = await allParts();
    for (const part of Object.keys(DIRECTIONS)) assert.ok(parts.includes(part), part);
    assert.equal(scriptFor('Everybody act normal.'), '[whispers] Everybody act normal.');
});

test('reads the recording of the chosen voice, and nothing outside its folder', async (t) => {
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'clips-'));
    t.after(() => fs.rmSync(folder, { recursive: true }));
    assert.equal(await readRecording('two.mp3', false, folder), null);
    for (const [name, sound] of [['abc', 'one voice'], ['abc-second-throat', 'two voices']]) {
        fs.mkdirSync(path.join(folder, name));
        fs.writeFileSync(path.join(folder, name, 'two.mp3'), sound);
    }
    fs.writeFileSync(path.join(folder, 'voice.json'), '{"voiceId":"abc"}');
    assert.equal(String(await readRecording('two.mp3', false, folder)), 'one voice');
    assert.equal(String(await readRecording('two.mp3', true, folder)), 'two voices');
    assert.equal(await readRecording('one.mp3', false, folder), null);
    assert.equal(await readRecording('../voice.json', false, folder), null);
});
