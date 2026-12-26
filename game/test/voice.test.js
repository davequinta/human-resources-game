'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { Voice, splitPauses, longestExpected } = require('../voice');

test('splits a line at its pauses', () => {
    assert.deepEqual(splitPauses('Shields at maximum. ... Thank you.'), ['Shields at maximum.', 'Thank you.']);
    assert.deepEqual(splitPauses('Two.'), ['Two.']);
});

test('allows more time for longer lines, in case the voice never says it finished', () => {
    assert.ok(longestExpected('Two.') >= 2);
    assert.ok(longestExpected('We have been calling for nineteen years.') > longestExpected('Two.'));
});

test('plays the recording when there is one, and the Mac voice only when there is not', async () => {
    const spoken = [];
    const player = { play: async (text, twoVoices) => { spoken.push(['recording', text, twoVoices]); return text !== 'Two.'; }, stop() {}, loudness: 0.4 };
    const voice = new Voice(player);
    voice.speakWithMac = async (text) => { spoken.push(['mac', text]); };
    await voice.speak('One.', true);
    await voice.speak('Two.', false);
    assert.deepEqual(spoken, [['recording', 'One.', true], ['recording', 'Two.', false], ['mac', 'Two.']]);
});

test('knows how loud a recording is, and says so when it cannot know', async () => {
    let finish;
    const player = { play: () => new Promise((resolve) => { finish = resolve; }), stop() {}, loudness: 0.4 };
    const voice = new Voice(player);
    voice.speakWithMac = async () => {};
    assert.equal(voice.loudness, 0);
    const speaking = voice.speak('One.');
    assert.equal(voice.loudness, 0.4);
    finish(true);
    await speaking;
    assert.equal(voice.loudness, 0);
    voice.speakWithMac = async () => { assert.equal(voice.loudness, null); };
    const quiet = voice.speak('Two.');
    finish(false);
    await quiet;
});
