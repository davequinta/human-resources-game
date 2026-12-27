'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { webPage } = require('../build-web');
const { SimulatedFace } = require('../web/simulated-face');
const { SmileMeter } = require('../smile');
const { EyeReading } = require('../eyes');

const page = webPage(fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'));

test('the browser page says it is simulated and promises nothing about a camera', () => {
    assert.match(page, /Simulated version/);
    assert.match(page, /never uses your camera/);
    assert.doesNotMatch(page, /camera turns on|with Presage SmartSpectra/);
});

test('holding and letting go reads as a big smile and a serious face', () => {
    const face = new SimulatedFace();
    const meter = new SmileMeter();
    let t = 0;
    const hold = (gestures, seconds) => {
        for (const end = t + seconds; t < end; t += 1 / 30) meter.add(face.next(gestures).mouth, t);
        return meter.sizeAt(t - 1 / 30);
    };
    hold({}, 1.5);
    assert.equal(meter.takeReference(t - 1 / 30), true);
    assert.ok(hold({ smile: true }, 1) > 80);
    assert.ok(hold({}, 1) < 5);
});

test('holding the wink closes one eye, a blink closes both', () => {
    const face = new SimulatedFace();
    const eyes = new EyeReading();
    for (let t = 0; t < 0.5; t += 1 / 30) eyes.add(face.next({ wink: true }).eyelids, t);
    assert.equal(eyes.read(0.5), 1);
    eyes.add(face.next({ blink: true }).eyelids, 0.6);
    assert.equal(eyes.oneClosed(0.6), false);
});
