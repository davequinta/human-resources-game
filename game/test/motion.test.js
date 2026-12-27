'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { Motion } = require('../motion');
const { FoodPile, ROOM } = require('../food');

const FRAME = 1 / 60;
const calling = { scene: 'x', pose: 'listening', word: null, size: 0, level: 0, speaking: false, loudness: 0, eyes: 2, light: 1, hisSmile: 0 };

function run(motion, state, seconds, from = 0) {
    let t = from;
    for (; t < from + seconds; t += FRAME) motion.update(state, t, FRAME);
    return t;
}

test('he copies a smile late, one corner first', () => {
    const motion = new Motion();
    let t = run(motion, { ...calling, pose: 'copying' }, 2);
    t = run(motion, { ...calling, pose: 'copying', size: 80 }, 0.3, t);
    assert.ok(motion.v.corners[0] < 0.05);
    t = run(motion, { ...calling, pose: 'copying', size: 80 }, 0.15, t);
    assert.ok(motion.v.corners[0] > motion.v.corners[1] + 0.2);
});

test('with Danger he is too scared to copy it', () => {
    const motion = new Motion();
    run(motion, { ...calling, pose: 'copying', word: 'danger', size: 90, level: 3 }, 2);
    assert.ok(motion.v.corners[0] < 0.05);
    assert.ok(motion.v.fear > 0.8 && motion.v.shield > 0.9 && motion.v.doors > 0.9);
});

test('his copy is as big as the smile he sees', () => {
    const [small, big] = [40, 130].map((size) => {
        const motion = new Motion();
        run(motion, { ...calling, pose: 'copying', size }, 2);
        return motion.v.corners[0];
    });
    assert.ok(small > 0.3 && small < 0.5, String(small));
    assert.ok(big > 1.2, String(big));
});

test('his mouth is flat and he has no blush until he smiles', () => {
    const motion = new Motion();
    let t = run(motion, { ...calling, pose: 'waiting', size: 90 }, 2);
    assert.deepEqual(motion.v.corners.map((lift) => Math.round(lift * 100)), [0, 0]);
    assert.ok(motion.v.blush < 0.01);
    run(motion, { ...calling, pose: 'showing', hisSmile: 0.8 }, 2, t);
    assert.ok(motion.v.corners[0] > 0.7 && motion.v.blush > 0.4);
});

test('with six eyes he never blinks, and he puts four away', () => {
    const motion = new Motion();
    let t = run(motion, { ...calling, eyes: 6, light: 0, pose: 'counting' }, 3);
    let blinks = 0;
    for (let i = 0; i < 600; i++) { t = run(motion, { ...calling, eyes: 6, light: 0, pose: 'counting' }, FRAME, t); if (motion.v.blink > 0.1) blinks++; }
    assert.equal(blinks, 0);
    assert.ok(motion.v.extraEyes.every((open) => open > 0.9));
    t = run(motion, { ...calling, eyes: 3 }, 2, t);
    assert.equal(motion.v.extraEyes.filter((open) => open > 0.9).length, 1);
    run(motion, { ...calling, eyes: 2 }, 2, t);
    assert.ok(motion.v.extraEyes.every((open) => open < 0.02));
});

test('his mouth follows a recording, and still moves when the loudness is unknown', () => {
    const motion = new Motion();
    let t = run(motion, { ...calling, speaking: true, loudness: 1 }, 0.5);
    assert.ok(motion.v.talk > 0.8);
    t = run(motion, { ...calling, speaking: true, loudness: 0 }, 0.5, t);
    assert.ok(motion.v.talk < 0.1);
    let widest = 0;
    for (let i = 0; i < 60; i++) { t = run(motion, { ...calling, speaking: true, loudness: null }, FRAME, t); widest = Math.max(widest, motion.v.talk); }
    assert.ok(widest > 0.4);
});

test('reduced motion takes out the shaking and calms the floating', () => {
    const [normal, calm] = [new Motion(false), new Motion(true)];
    let [highest, highestCalm, shake] = [0, 0, 0];
    for (let t = 0; t < 10; t += FRAME) {
        for (const motion of [normal, calm]) motion.update({ ...calling, word: 'danger', level: 3 }, t, FRAME);
        highest = Math.max(highest, Math.abs(normal.v.bob));
        highestCalm = Math.max(highestCalm, Math.abs(calm.v.bob));
        shake = Math.max(shake, Math.abs(calm.v.shake));
    }
    assert.ok(highestCalm < highest / 2);
    assert.equal(shake, 0);
});

test('the warning light never beats faster than about once per second', () => {
    const motion = new Motion();
    let beats = 0;
    let before = 0;
    for (let t = 0; t < 10; t += FRAME) {
        motion.update({ ...calling, word: 'danger', level: 3 }, t, FRAME);
        if (before < 0.5 && motion.v.alarm >= 0.5) beats++;
        before = motion.v.alarm;
    }
    assert.ok(beats >= 5 && beats <= 12, String(beats));
});

test('food stays inside the room, on the floor and outside the alien', () => {
    const pile = new FoodPile();
    for (let t = 0; t < 12; t += FRAME) pile.update(3, FRAME);
    assert.ok(pile.items.length > 40 && pile.items.length <= pile.max);
    for (const { x, y, z, r } of pile.items) {
        assert.ok([x, y, z].every(Number.isFinite));
        assert.ok(Math.abs(x) <= ROOM.halfWidth && z >= ROOM.back && z <= ROOM.front);
        assert.ok(y >= r - 0.01);
        assert.ok(y > 3.4 || Math.hypot(x, z) > ROOM.alienRadius * 0.8, `${x} ${z}`);
    }
});

test('the pilot demonstrates the shape without a measured or learned smile', () => {
    const motion = new Motion(false);
    run(motion, { ...calling, pose: 'demonstrating' }, 1);
    assert.ok(motion.v.corners.every(lift => lift > 0.5));
});

test('the first level brings exactly one ration', () => {
    const pile = new FoodPile();
    for (let t = 0; t < 3; t += FRAME) pile.update(1, FRAME);
    assert.equal(pile.items.length, 1);
});

test('he dives fast and peeks out slowly once the player releases', () => {
    const motion = new Motion();
    const danger = { ...calling, word: 'danger', scene: 'challenge' };
    let t = run(motion, { ...danger, level: 2 }, 0.3);
    assert.ok(motion.v.duck > 0.9);
    t = run(motion, danger, 0.3, t);
    assert.ok(motion.v.duck > 0.45);
    run(motion, danger, 2, t);
    assert.ok(motion.v.duck < 0.05);
});

test('the opening stays isolated from the cabin until the light cue', () => {
    for (const calm of [true, false]) {
        const motion = new Motion(calm);
        const opening = { ...calling, scene: 'contact', light: 0, eyes: 6 };
        motion.update(opening, 0, 0);
        assert.equal(motion.v.inDark, true);
        let t = run(motion, opening, 5);
        t = run(motion, { ...opening, pose: 'counting' }, 2, t);
        t = run(motion, { ...opening, pose: 'blinking' }, 0.6, t);
        assert.equal(motion.v.inDark, true);
        assert.ok(motion.v.blink > 0.97);
        const pair = { ...opening, eyes: 2, pose: 'listening' };
        t = run(motion, pair, 0.4, t);
        assert.equal(motion.v.extras, false);
        assert.equal(motion.v.inDark, true);
        const movie = { ...pair, scene: 'movie', light: 1 };
        t = run(motion, movie, 0.5, t);
        assert.equal(motion.v.inDark, false);
        assert.ok(motion.v.reveal > 0 && motion.v.reveal < 1);
        run(motion, movie, 1.5, t);
        assert.equal(motion.v.reveal, 0);
        motion.reset();
        motion.update({ ...calling, scene: 'replay' }, 0, 0);
        assert.equal(motion.v.inDark, false);
    }
});

test('with one central eye, the four spare ones come out and he still has one', () => {
    const motion = new Motion();
    let t = run(motion, { ...calling, eyes: 1, restEyes: 1 }, 1);
    assert.equal(motion.v.single, true);
    t = run(motion, { ...calling, eyes: 6, restEyes: 1 }, 2, t);
    assert.equal(motion.v.single, true);
    assert.ok(motion.v.extraEyes.every((open) => open > 0.9));
    run(motion, { ...calling, eyes: 6, restEyes: 2 }, 1, t);
    assert.equal(motion.v.single, false);
});

test('he taunts with a bigger smile than his own, even in Danger', () => {
    const motion = new Motion();
    run(motion, { ...calling, pose: 'taunting', word: 'danger', hisSmile: 0.5 }, 1);
    assert.ok(motion.v.corners[0] > 1.2, String(motion.v.corners[0]));
});
