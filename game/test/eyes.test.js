'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { EyeReading } = require('../eyes');

function lids(left, right) {
    const points = [];
    for (const [a,b,c,d,gap] of [[33,133,159,145,left],[263,362,386,374,right]]) {
        points[a] = { x: 0, y: 0 };
        points[b] = { x: 1, y: 0 };
        points[c] = { x: 0.5, y: 0 };
        points[d] = { x: 0.5, y: gap };
    }
    return points;
}

test('both wink directions need sustained asymmetry and expire after signal loss', () => {
    for (const pair of [[0.15,0.31],[0.32,0.16]]) {
        const reading = new EyeReading();
        for (let i = 0; i <= 8; i++) reading.add(lids(...pair), i / 25);
        assert.equal(reading.read(0.32), null);
        reading.add(lids(...pair), 0.36);
        assert.equal(reading.read(0.36), 1);
        assert.equal(reading.read(1), null);
    }
});

test('a blink with staggered lids does not remove an eye', () => {
    const reading = new EyeReading();
    for (let i = 0; i <= 5; i++) reading.add(lids(0.32,0.31), i / 25);
    reading.add(lids(0.12,0.28), 0.24);
    reading.add(lids(0.12,0.12), 0.28);
    reading.add(lids(0.3,0.12), 0.32);
    assert.equal(reading.read(0.32), 2);
});

test('missing landmarks, closed eyes and intermittent frames do not imply a wink', () => {
    const reading = new EyeReading();
    for (const frame of [[], lids(0.1,0.1), lids(0.3,0.1)]) {
        for (let i = 0; i <= 5; i++) reading.add(frame, i * 0.3);
        assert.equal(reading.read(1.5), null);
    }
});
