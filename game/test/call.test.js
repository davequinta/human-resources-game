'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { Call, HungUp } = require('../call');
const { SmileMeter } = require('../smile');
const { play } = require('../story');

const FRAME = 1 / 28;
const nextTurn = () => new Promise((resolve) => { setImmediate(resolve); });

/** Runs a call on a fake clock. `faceAt(state)` returns a smile size, or null for no face. */
function simulate({ faceAt, choose = (options) => options[0] }) {
    const view = {
        subtitles: [], buttons: [], cleared: 0,
        subtitle(text) { this.subtitles.push(text); },
        choices(options, pick) { this.buttons.push(options); if (options.length) pick(choose(options)); },
    };
    const voice = { say: async (line, onPart) => onPart(line), stop() { this.stopped = true; } };
    const meter = new SmileMeter();
    const call = new Call({ meter, view, voice });
    let t = 0;
    const step = async () => {
        t += FRAME;
        const size = faceAt(call, t);
        if (size !== null) meter.add({ width: 0.55 + 0.18 * size / 100, cornerLift: 0.01 + 0.09 * size / 100, happy: size > 30 ? 99 : 0 }, t);
        call.tick(t);
        await nextTurn();
    };
    return { call, view, voice, step, now: () => t };
}

async function finish(run, limitSeconds = 200) {
    let ended = null;
    play(run.call).then(() => { ended = 'done'; }, (err) => { ended = err; });
    while (!ended && run.now() < limitSeconds) await run.step();
    return ended;
}

test('a person who smiles when asked gets through and moves the ship to the top level', async () => {
    let highest = 0;
    const run = simulate({
        faceAt: (call, t) => {
            highest = Math.max(highest, call.state.level);
            return call.waitingForSmile || (call.state.scene === 'free play' && t % 4 < 1) ? 90 : 0;
        },
        choose: (options) => (options.includes('Danger') ? 'Danger' : options[0]),
    });
    assert.equal(await finish(run), 'done');
    assert.equal(run.call.state.word, 'danger');
    assert.equal(highest, 3);
    const { scenes } = run.call.notes;
    assert.equal(scenes['first smile'].smiles, 1);
    assert.equal(scenes['your word'].smiles, 1);
    assert.ok(scenes['free play'].smiles >= 3, String(scenes['free play'].smiles));
    assert.equal(run.call.notes.usedButton, false);
});

test('a person whose smile is never seen can finish with the button', async () => {
    const run = simulate({ faceAt: () => 0 });
    assert.equal(await finish(run), 'done');
    assert.equal(run.call.notes.usedButton, true);
    assert.equal(run.view.buttons.filter((options) => options.includes("I'm doing it.")).length, 2);
});

test('the ship stays still while the person is serious', async () => {
    let highest = 0;
    const run = simulate({
        faceAt: (call) => {
            if (call.state.scene === 'free play') highest = Math.max(highest, call.state.level);
            return call.waitingForSmile ? 90 : 0;
        },
    });
    await finish(run);
    assert.equal(highest, 0);
});

test('waits for a face instead of measuring nobody', async () => {
    const run = simulate({ faceAt: () => null });
    let ended = false;
    run.call.needSeriousFace().then(() => { ended = true; });
    while (run.now() < 30) await run.step();
    assert.equal(ended, false);
});

test('hanging up stops the story and the voice', async () => {
    const run = simulate({ faceAt: () => 0 });
    let ended = null;
    play(run.call).then(() => { ended = 'done'; }, (err) => { ended = err; });
    while (run.now() < 1) await run.step();
    run.call.hangUp();
    await nextTurn();
    assert.ok(ended instanceof HungUp);
    assert.equal(run.voice.stopped, true);
});

test('hanging up after the last step does not break anything', () => {
    const run = simulate({ faceAt: () => 0 });
    run.call.hangUp();
    run.call.hangUp();
});

test('hanging up does not wait for the voice to finish its line', async () => {
    const run = simulate({ faceAt: () => 0 });
    run.voice.say = () => new Promise(() => {});
    let ended = null;
    run.call.say('Hello?').catch((err) => { ended = err; });
    run.call.hangUp();
    await nextTurn();
    assert.ok(ended instanceof HungUp);
});

test('each scene starts without the last subtitle', async () => {
    const run = simulate({ faceAt: () => 0 });
    const said = run.call.say('Hello?');
    await run.step();
    await run.step();
    await said;
    assert.equal(run.view.subtitles.at(-1), 'Hello?');
    await run.call.scene('free play');
    assert.equal(run.view.subtitles.at(-1), '');
});

test('refreshing the serious face never waits, and keeps the old one if the person is smiling', async () => {
    let size = 0;
    const run = simulate({ faceAt: () => size });
    for (let i = 0; i < 40; i++) await run.step();
    run.call.meter.takeReference(run.now());
    const first = run.call.meter.reference;
    size = 90;
    for (let i = 0; i < 40; i++) await run.step();
    await run.call.refreshSeriousFace();
    assert.equal(run.call.meter.reference, first);
    size = 5;
    for (let i = 0; i < 60; i++) await run.step();
    await run.call.refreshSeriousFace();
    assert.notEqual(run.call.meter.reference, first);
});

test('needing a serious face does not wait when there is already one', async () => {
    const run = simulate({ faceAt: () => 0 });
    for (let i = 0; i < 40; i++) await run.step();
    run.call.meter.takeReference(run.now());
    const before = run.now();
    await run.call.needSeriousFace();
    assert.equal(run.now(), before);
});

test('notices a blink that comes while he waits, not an older one', async () => {
    const run = simulate({ faceAt: () => 0 });
    await run.step();
    run.call.noticeBlink();
    await run.step();
    let seen = null;
    run.call.blink(2).then((value) => { seen = value; });
    while (run.now() < 1) await run.step();
    assert.equal(seen, null);
    run.call.noticeBlink();
    await run.step();
    assert.equal(seen, true);
    run.call.blink(2).then((value) => { seen = value; });
    while (run.now() < 4) await run.step();
    assert.equal(seen, false);
});

test('his smile gets the size of the one he was shown', async () => {
    for (const [size, smallest, biggest] of [[45, 0.4, 0.55], [120, 1.1, 1.3]]) {
        const run = simulate({ faceAt: (call, t) => (t < 2 ? 0 : size) });
        for (let i = 0; i < 40; i++) await run.step();
        run.call.meter.takeReference(run.now());
        await run.call.scene('first smile');
        for (let i = 0; i < 60; i++) await run.step();
        await run.call.learnBigSmile();
        assert.ok(run.call.state.hisSmile > smallest && run.call.state.hisSmile < biggest, `${size}: ${run.call.state.hisSmile}`);
    }
});

test('speaks with two voices only while he has six eyes', async () => {
    const run = simulate({ faceAt: () => 0 });
    const voices = [];
    run.voice.say = async (line, onPart, twoVoices) => { voices.push(twoVoices); };
    for (const eyes of [6, 3, 2]) {
        await run.call.eyes(eyes);
        const said = run.call.say('Hello?');
        await run.step();
        await run.step();
        await said;
    }
    assert.deepEqual(voices, [true, false, false]);
});
