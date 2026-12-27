'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { Effects, FILES } = require('../effects');

test('all cues have local Ogg files and credits', () => {
    const dir = path.join(__dirname, '../sounds');
    const credits = fs.readFileSync(path.join(dir, 'CREDITS.md'), 'utf8');
    for (const name of Object.values(FILES)) {
        const bytes = fs.readFileSync(path.join(dir, name + '.ogg'));
        assert.equal(bytes.toString('ascii', 0, 4), 'OggS');
        assert.ok(credits.includes(name));
    }
});

function rig() {
    const effects = new Effects();
    const cues = [];
    const volumes = [];
    effects.audio = { currentTime: 0 };
    effects.bus = { gain: { setTargetAtTime: v => volumes.push(v), cancelScheduledValues() {} } };
    effects.active = new Set();
    effects.play = key => cues.push(key);
    effects.sweep = () => {};
    const update = (state, t, impacts = 0, speaking = false) => effects.update({
        tracking: true, level: 0, eyes: 2, scene: 'challenge', ...state,
    }, t, impacts, speaking);
    return { cues, volumes, effects, update };
}

test('doors and shields sound on transitions, and the cabin stops on hangup', () => {
    const { update, cues, volumes, effects } = rig();
    const state = { word: 'danger', level: 3 };
    update({}, 0);
    update(state, 1, 0, true);
    update(state, 1.1, 0, true);
    update({ ...state, level: 0 }, 2);
    assert.deepEqual(cues, ['cabin', 'glitch', 'shut', 'shield', 'open']);
    assert.deepEqual(volumes, [1, 0.36, 1]);
    let stopped = false;
    effects.active.add({ stop() { stopped = true; } });
    effects.update(null, 3);
    assert.ok(stopped);
    assert.equal(effects.last, null);
});

test('food impacts are limited and each new tray and ending sounds once', () => {
    const { update, cues } = rig();
    update({ word: 'hungry' }, 0);
    const tray = { word: 'hungry', round: { count: 1 } };
    update(tray, 1, 8);
    update(tray, 1.01, 6);
    update({ scene: 'goodbye', won: true }, 2);
    update({ scene: 'goodbye', won: true }, 3);
    assert.equal(cues.filter(x => ['drop', 'bounce'].includes(x)).length, 1);
    assert.deepEqual(cues.slice(-2), ['tray', 'clear']);
});
