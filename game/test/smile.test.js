'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { SmileMeter, measureMouth, levelFor } = require('../smile');

const FRAME = 1 / 28;

/** Feeds a steady face for `seconds` and returns the time it ended. Sizes are shares of the default big smile. */
function hold(meter, from, seconds, size, happy = size > 30 ? 99 : 0) {
    let t = from;
    for (; t < from + seconds; t += FRAME) {
        meter.add({ width: 0.55 + 0.18 * size / 100, cornerLift: 0.01 + 0.09 * size / 100, happy }, t);
    }
    return t;
}

function readyMeter() {
    const meter = new SmileMeter();
    const t = hold(meter, 0, 1.5, 0);
    assert.equal(meter.takeReference(t), true);
    return { meter, t };
}

function landmarks({ width = 50, lift = 0, scale = 1, angle = 0 } = {}) {
    const p = Array.from({ length: 478 }, () => ({ x: 0, y: 0 }));
    const put = (i, x, y) => {
        p[i] = { x: scale * (x * Math.cos(angle) - y * Math.sin(angle)), y: scale * (x * Math.sin(angle) + y * Math.cos(angle)) };
    };
    put(33, 0, 0);
    put(263, 100, 0);
    put(13, 50, 78);
    put(14, 50, 82);
    put(61, 50 - width / 2, 80 - lift);
    put(291, 50 + width / 2, 80 - lift);
    return p;
}

test('measures the mouth the same way when the face is closer or tilted', () => {
    for (const face of [landmarks({ width: 60, lift: 8 }), landmarks({ width: 60, lift: 8, scale: 3 }), landmarks({ width: 60, lift: 8, angle: 0.3 })]) {
        const mouth = measureMouth(face);
        assert.ok(Math.abs(mouth.width - 0.6) < 1e-9, String(mouth.width));
        assert.ok(Math.abs(mouth.cornerLift - 0.08) < 1e-9, String(mouth.cornerLift));
    }
});

test('returns nothing without a full face', () => {
    assert.equal(measureMouth([]), null);
    assert.equal(measureMouth(undefined), null);
});

test('has no size before it knows the serious face', () => {
    const meter = new SmileMeter();
    const t = hold(meter, 0, 1, 80);
    assert.equal(meter.sizeAt(t), null);
});

test('measures the smile from the serious face', () => {
    const { meter, t } = readyMeter();
    const end = hold(meter, t, 0.5, 60);
    assert.ok(Math.abs(meter.sizeAt(end) - 60) < 1, String(meter.sizeAt(end)));
});

test('does not take a smile as the serious face', () => {
    const meter = new SmileMeter();
    const t = hold(meter, 0, 2, 80);
    assert.equal(meter.takeReference(t), false);
});

test('waits for the mouth to come back before taking a new serious face', () => {
    const { meter, t } = readyMeter();
    // Presage can score a small smile as low as 2, so the mouth has to agree.
    const small = hold(meter, t, 1.5, 40, 2);
    assert.equal(meter.takeReference(small), false);
    assert.equal(meter.takeReference(hold(meter, small, 1.5, 8)), true);
});

test('does not take a moving mouth as the serious face', () => {
    const meter = new SmileMeter();
    let t = 0;
    for (; t < 2; t += FRAME) meter.add({ width: 0.55 + 0.05 * Math.sin(t * 12), cornerLift: 0.01, happy: 0 }, t);
    assert.equal(meter.takeReference(t), false);
});

test('can settle for the most serious moment it saw', () => {
    const meter = new SmileMeter();
    const t = hold(meter, hold(meter, 0, 2, 0), 2, 70);
    assert.equal(meter.takeBestReference(t), true);
    assert.ok(meter.sizeAt(t) > 55, String(meter.sizeAt(t)));
});

test('cannot settle for a face it never saw', () => {
    assert.equal(new SmileMeter().takeBestReference(3), false);
});

test('counts a smile only after it is held', () => {
    const { meter, t } = readyMeter();
    const early = hold(meter, t, 0.3, 60);
    assert.equal(meter.isSmilingAt(early), false);
    assert.equal(meter.isSmilingAt(hold(meter, early, 0.4, 60)), true);
});

test('ignores one bad frame', () => {
    const { meter, t } = readyMeter();
    const end = hold(meter, t, FRAME / 2, 100);
    assert.ok(meter.sizeAt(end) < 5);
});

test('has no size once the face is gone', () => {
    const { meter, t } = readyMeter();
    const end = hold(meter, t, 1, 60);
    assert.equal(meter.sizeAt(end + 1), null);
    assert.equal(meter.isSmilingAt(end + 1), false);
    assert.equal(meter.seesFaceAt(end + 1), false);
});

test('a smile does not count as held across a gap without a face', () => {
    const { meter, t } = readyMeter();
    const end = hold(meter, t, 0.3, 60);
    assert.equal(meter.isSmilingAt(hold(meter, end + 2, 0.25, 60)), false);
});

test('learns how big this person smiles, within limits', () => {
    const { meter, t } = readyMeter();
    const end = hold(meter, t, 1, 80);
    meter.learnBigSmile(80);
    assert.ok(Math.abs(meter.sizeAt(end) - 100) < 1, String(meter.sizeAt(end)));
    meter.learnBigSmile(10);
    assert.ok(Math.abs(meter.sizeAt(end) - 80 / 0.7) < 1, String(meter.sizeAt(end)));
});

test('turns the size into a level that does not flicker at the edge', () => {
    assert.deepEqual([0, 19, 20, 40, 75, 120].map((size) => levelFor(size, 0)), [0, 0, 1, 2, 3, 3]);
    assert.equal(levelFor(35, 2), 2);
    assert.equal(levelFor(31, 2), 1);
    assert.equal(levelFor(null, 3), 0);
});

test('a stale sample cannot complete the hold', () => {
    const { meter, t } = readyMeter();
    const end = hold(meter, t, 0.35, 90);
    assert.equal(meter.isSmilingAt(end + 0.18), false);
});
