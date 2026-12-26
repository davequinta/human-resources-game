'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { Metrics, decodeMetrics } = require('@smartspectra/node-sdk/messages');
const { Writer } = require('protobufjs/minimal');
const { Readings, measureFace, longestLidClosure, highestHeld } = require('../readings');
const { decodeInsight } = require('../insight');
const { GUIDES, totalSeconds, stepAt } = require('../guide');
const { parseApiKey, readApiKey } = require('../api-key');

// Goes through the same binary format Presage uses, not hand-made objects.
const roundTrip = (metrics) => decodeMetrics(Metrics.encode(metrics).finish());
const micros = (seconds) => Math.round(seconds * 1e6);
const T = 1790000000;

function face({ width = 50, lift = 0, lids = 8, brows = 25, nose = 50 } = {}) {
    const p = Array.from({ length: 478 }, () => ({ x: 0, y: 0 }));
    p[33] = { x: 0, y: 0 };
    p[133] = { x: 30, y: 0 };
    p[362] = { x: 70, y: 0 };
    p[263] = { x: 100, y: 0 };
    for (const [top, bottom, x] of [[159, 145, 15], [386, 374, 85]]) {
        p[top] = { x, y: -lids / 2 };
        p[bottom] = { x, y: lids / 2 };
    }
    p[105] = { x: 15, y: -brows };
    p[334] = { x: 85, y: -brows };
    p[1] = { x: nose, y: 45 };
    p[13] = { x: 50, y: 78 };
    p[14] = { x: 50, y: 82 };
    p[61] = { x: 50 - width / 2, y: 80 - lift };
    p[291] = { x: 50 + width / 2, y: 80 - lift };
    return p;
}

test('reads scores and keeps the highest stable happy score', () => {
    const r = new Readings(0);
    const expression = (happy, neutral, stable = true) => roundTrip({ face: { expression: [{ stable, timestamp: micros(T), scores: [{ type: 5, confidence: happy }, { type: 6, confidence: neutral }] }] } });
    r.add(expression(82, 11), 1.5);
    assert.deepEqual([r.topExpression.name, Math.round(r.topExpression.score)], ['happy', 82]);
    r.add(expression(99, 1, false), 2);
    assert.equal(Math.round(r.ranges[5].max), 82);
    r.add(expression(5, 90), 3);
    assert.deepEqual([Math.round(r.ranges[5].min), r.ranges[5].count], [5, 2]);
    assert.equal(r.topExpression.name, 'neutral');
    assert.equal(r.firstSeen.expressions, 1.5);
});

test('counts a blink once and measures how long it lasted', () => {
    const r = new Readings(0);
    [0, 0, 1, 1, 1, 0, 0, 1, 0].forEach((closed, i) => {
        r.add(roundTrip({ face: { blinking: [{ detected: !!closed, stable: true, timestamp: micros(T + i * 0.1) }] } }), i * 0.1);
    });
    assert.equal(r.blinks, 2);
    assert.ok(Math.abs(r.longestClosure - 0.3) < 0.001, String(r.longestClosure));
    assert.equal(r.eyesClosed, false);
});

test('counts several blinks inside one payload', () => {
    const r = new Readings(0);
    const blinking = [1, 0, 1, 0].map((closed, i) => ({ detected: !!closed, stable: true, timestamp: micros(T + i * 0.05) }));
    r.add(roundTrip({ face: { blinking } }), 1);
    assert.equal(r.blinks, 2);
});

test('hides pulse and HRV while confidence is zero', () => {
    const r = new Readings(0);
    const cardio = (confidence) => roundTrip({ cardio: {
        pulseRate: [{ value: 74, confidence, stable: confidence >= 40, timestamp: micros(T) }],
        hrv: [{ rmssd: 41, confidence, stable: confidence >= 50, timestamp: micros(T) }],
    } });
    r.add(cardio(0), 5);
    assert.deepEqual([r.pulse, r.hrv], [null, null]);
    r.add(cardio(88), 13);
    assert.deepEqual([r.pulse.value, r.hrv.value, r.firstSeen.pulse], [74, 41, 13]);
});

test('a smile widens the mouth and lifts its corners at any distance', () => {
    const relaxed = measureFace(face());
    const smile = measureFace(face({ width: 70, lift: 8 }));
    assert.ok(smile.width > relaxed.width && smile.cornerLift > relaxed.cornerLift);
    const farther = measureFace(face({ width: 70, lift: 8 }).map((q) => ({ x: q.x / 2 + 300, y: q.y / 2 + 90 })));
    for (const key of ['width', 'open', 'cornerLift']) assert.ok(Math.abs(farther[key] - smile[key]) < 1e-9, key);
    assert.equal(measureFace([]), null);
    assert.equal(measureFace(Array.from({ length: 478 }, () => ({ x: 0, y: 0 }))), null);
});

test('measures eyelids, brows, head tilt and head turn', () => {
    const base = measureFace(face());
    assert.ok(measureFace(face({ lids: 1 })).eyeOpening < base.eyeOpening);
    assert.ok(measureFace(face({ brows: 32 })).browHeight > base.browHeight);
    assert.ok(Math.abs(base.turn) < 1e-9 && measureFace(face({ nose: 65 })).turn > 0.1);
    const angle = Math.PI / 9;
    const tilted = measureFace(face().map(({ x, y }) => ({ x: x * Math.cos(angle) - y * Math.sin(angle), y: x * Math.sin(angle) + y * Math.cos(angle) })));
    assert.ok(Math.abs(tilted.tilt - 20) < 1e-6, String(tilted.tilt));
    for (const key of ['eyeOpening', 'browHeight', 'cornerLift', 'turn']) assert.ok(Math.abs(tilted[key] - base[key]) < 1e-9, key);
});

const faceAt = (r, s, options) => r.add(roundTrip({ face: { landmarks: [{ value: face(options), stable: true, timestamp: micros(T + s) }] } }), s);

test('finds a one second closure and is not fooled by a big smile', () => {
    const r = new Readings(0);
    for (let i = 0; i < 300; i++) {
        const s = i / 30;
        if (s >= 2 && s < 3) faceAt(r, s, { lids: 4 });
        else if (s >= 5 && s < 8) faceAt(r, s, { lids: 3, width: 72 });
        else faceAt(r, s);
    }
    assert.ok(Math.abs(longestLidClosure(r.frames) - 1) < 0.05, String(longestLidClosure(r.frames)));
    assert.equal(longestLidClosure([]), 0);
});

test('a smile must be held to count', () => {
    const samples = (spike) => Array.from({ length: 60 }, (_, i) => ({ t: i / 30, v: i >= 20 && i < 20 + spike ? 50 : 5 }));
    assert.equal(highestHeld(samples(3), 0.4), 5);
    assert.equal(highestHeld(samples(15), 0.4), 50);
    assert.equal(highestHeld([], 0.4), null);
});

test('sizes each step against the big smile of the same person', () => {
    const r = new Readings(0);
    const faces = { serious: { width: 50 }, 'big smile': { width: 70, lift: 10 }, 'small smile': { width: 55, lift: 2.5 } };
    Object.entries(faces).forEach(([step, options], n) => {
        r.enterStep(step, n * 3);
        for (let i = 0; i < 90; i++) faceAt(r, n * 3 + i / 30, options);
    });
    assert.deepEqual(r.smileLines(), ['serious,0,0,0', 'big smile,100,100,100', 'small smile,25,25,25']);
});

test('checks each requested blink on its own', () => {
    const r = new Readings(0);
    for (let i = 0; i < 180; i++) {
        const s = i / 30;
        if (i === 30 || i === 90) r.addBeat(s);
        const closed = i >= 40 && i < 44;
        faceAt(r, s, { lids: closed ? 2 : 8 });
        r.add(roundTrip({ face: { blinking: [{ detected: closed, stable: true, timestamp: micros(T + s) }] } }), s);
    }
    assert.deepEqual(r.blinkLines(), ['1,25,yes', '2,100,no']);
});

test('keeps every wave, all HRV values and micromotion', () => {
    const r = new Readings(0);
    const sample = [{ value: 0.5, stable: true, timestamp: micros(T) }];
    r.add(roundTrip({
        cardio: { hrv: [{ rmssd: 41, sdnn: 52, meanNn: 810, baevsky: 93, confidence: 70, stable: true, timestamp: micros(T) }] },
        breathing: { upperTrace: sample, lowerTrace: sample },
        eda: { trace: sample },
        micromotion: { glutes: sample, knees: sample },
    }), 1);
    const text = r.summary(2);
    assert.match(text, /SDNN 52 ms, mean NN 810 ms, Baevsky 93\.0/);
    assert.match(text, /Waves received: chest, abdomen, eda, glutes, knees/);
});

test('the summary has one row per second', () => {
    const r = new Readings(100);
    const at = (s, happy) => r.add(roundTrip({ face: {
        expression: [{ stable: true, timestamp: micros(T + s), scores: [{ type: 5, confidence: happy }] }],
        landmarks: [{ value: face(), stable: true, timestamp: micros(T + s) }],
    } }), 100 + s);
    at(0.2, 10);
    at(0.8, 20);
    at(1.5, 90);
    const rows = r.summary(102).split('\n').slice(-2);
    assert.match(rows[0], /^0,15,happy,0\.50,/);
    assert.match(rows[1], /^1,90,happy,/);
    assert.equal(rows[0].split(',').length, 13);
});

test('both guides go through every step and then end', () => {
    for (const steps of Object.values(GUIDES)) {
        const seen = [];
        for (let t = 0; t < totalSeconds(steps); t += 0.5) {
            const { name } = stepAt(steps, t);
            if (name && seen.at(-1) !== name) seen.push(name);
        }
        assert.deepEqual(seen, steps.map((step) => step.name));
        assert.equal(stepAt(steps, totalSeconds(steps)), null);
    }
});

test('the guide gives time to read, beeps for blinks and asks for the watch', () => {
    const reading = stepAt(GUIDES.game, 11);
    assert.deepEqual([reading.name, reading.title, reading.text, reading.left], [null, 'Get ready', 'Big smile. Hold it.', 3]);
    const blinkKeys = new Set();
    for (let t = 0; t < 60; t += 0.1) {
        const step = stepAt(GUIDES.game, t);
        if (step.name === 'blinks') blinkKeys.add(step.key);
    }
    assert.equal(blinkKeys.size, 5);
    assert.match(stepAt(GUIDES.signals, 31).text, /pulse on your watch \(second 30\)/);
    assert.equal(stepAt(GUIDES.signals, 36).text, GUIDES.signals[0].text);
});

test('averages each guided step without its first second', () => {
    const r = new Readings(0);
    [['still', 50], ['still', 4], ['still', 6], ['big smile', 5], ['big smile', 90]].forEach(([step, happy], s) => {
        r.step = step;
        r.add(roundTrip({ face: { expression: [{ stable: true, timestamp: micros(T + s), scores: [{ type: 5, confidence: happy }] }] } }), s + 0.5);
    });
    assert.deepEqual(r.stepLines().map((line) => line.split(',').slice(0, 2)), [['still', '5'], ['big smile', '90']]);
});

test('reads the language model reply', () => {
    const reply = (field, text) => Writer.create().uint32(8).int32(7).uint32((2 << 3) | 2).string('2026').uint32((field << 3) | 2).string(text).uint32(40).int32(0).finish();
    assert.equal(decodeInsight(reply(3, 'Pulse looks steady.')), 'Pulse looks steady.');
    assert.equal(decodeInsight(reply(4, 'busy')), 'Error: busy');
    assert.equal(decodeInsight(new Uint8Array()), '');
});

test('waves only keep the last 10 seconds', () => {
    const r = new Readings(0);
    for (let i = 0; i < 600; i++) {
        r.add(roundTrip({ cardio: { arterialPressureTrace: [{ value: i, confidence: 90, stable: true, timestamp: micros(T + i / 30) }] } }), i / 30);
    }
    assert.ok(r.waves.pulse.length > 290 && r.waves.pulse.length <= 301, String(r.waves.pulse.length));
});

test('survives empty payloads and the summary says what is missing', () => {
    const r = new Readings(0);
    r.add(roundTrip({}), 1);
    r.endedAt = 10;
    assert.match(r.summary(99), /Duration: 10\.0 s/);
    assert.match(r.summary(99), /Pulse: no data/);
});

test('reads the key from .env or the xcconfig file', () => {
    assert.equal(parseApiKey('// note\nPRESAGE_API_KEY = abc123 // mine\n'), 'abc123');
    assert.equal(parseApiKey('PRESAGE_API_KEY = PASTE_YOUR_KEY_HERE'), null);
    assert.equal(parseApiKey('PRESAGE_API_KEY ='), null);
    assert.equal(readApiKey(['/does/not/exist']), null);
});
