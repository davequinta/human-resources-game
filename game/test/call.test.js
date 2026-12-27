'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { Call, HungUp } = require('../call');
const { SmileMeter } = require('../smile');
const { play } = require('../story');

const FRAME = 1 / 28;
const nextTurn = () => new Promise((resolve) => { setImmediate(resolve); });

/** Runs a call on a fake clock. `faceAt(state)` returns a smile size, or null for no face. */
function simulate({ faceAt, choose = (options) => options[0], callNumber }) {
    const view = {
        subtitles: [], buttons: [], cleared: 0,
        subtitle(text) { this.subtitles.push(text); },
        choices(options, pick) { this.buttons.push(options); if (options.length) pick(choose(options)); },
    };
    const voice = { say: async (line, onPart) => onPart(line), stop() { this.stopped = true; } };
    const meter = new SmileMeter();
    const call = new Call({ meter, view, voice, callNumber });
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
            return call.waitingForSmile ? 90 : 0;
        },
        choose: (options) => (options.includes('Danger') ? 'Danger' : options[0]),
    });
    assert.equal(await finish(run), 'done');
    assert.equal(run.call.state.word, 'danger');
    assert.equal(highest, 3);
    const { scenes } = run.call.notes;
    assert.equal(scenes['first smile'].smiles, 1);
    assert.equal(scenes['your word'].smiles, 1);
    assert.equal(run.call.state.won, true);
    assert.equal(run.call.state.level, 0);
    assert.equal(run.call.notes.usedButton, false);
});

test('a person whose smile is never seen can finish with the button', async () => {
    const run = simulate({ faceAt: () => 0 });
    assert.equal(await finish(run), 'done');
    assert.equal(run.call.notes.usedButton, true);
    assert.ok(run.view.buttons.some(options => options.includes('Keep this one')));
    assert.ok(run.view.buttons.some(options => options.includes('Simulate the gesture')));
    assert.ok(run.view.buttons.some(options => options.includes('Simulate a smile')));
});

test('the ship stays still while the person is serious', async () => {
    let highest = 0;
    const run = simulate({
        faceAt: (call) => {
            if (call.state.round?.elapsed > 0.2) highest = Math.max(highest, call.state.level);
            return call.waitingForSmile ? 90 : 0;
        },
    });
    await finish(run);
    assert.equal(highest, 0);
});

test('waits for a face instead of measuring nobody', async () => {
    const run = simulate({ faceAt: () => null });
    const check = assert.rejects(run.call.needSeriousFace(), /Face lost/);
    while (run.now() < 16) await run.step();
    await check;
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

test('notices a blink from the moment he starts watching, not an older one', async () => {
    const run = simulate({ faceAt: () => 0 });
    await run.step();
    run.call.noticeBlink();
    await run.step();
    let seen = null;
    await run.call.watchEyes();
    run.call.blink(2).then((value) => { seen = value; });
    while (run.now() < 1) await run.step();
    assert.equal(seen, null);
    run.call.noticeBlink();
    await run.step();
    assert.equal(seen, true);
    await run.call.watchEyes();
    run.call.noticeBlink(); // while he is still talking
    await run.step();
    seen = null;
    run.call.blink(2).then((value) => { seen = value; });
    await run.step();
    assert.equal(seen, true);
    await run.call.watchEyes();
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

test('Danger stays shielded after a sustained smile', async () => {
    const run = simulate({ faceAt: call => call.waitingForSmile || call.state.round ? 90 : 0 });
    assert.equal(await finish(run), 'done');
    assert.equal(run.call.state.won, false);
    assert.equal(run.call.state.level, 3);
});

test('Hungry requires three separate smiles', async () => {
    for (const separate of [false, true]) {
        const run = simulate({
            choose: options => options.at(-1),
            faceAt: call => {
                const t = call.state.round?.elapsed || 0;
                return call.waitingForSmile || (t > 0.6 && (!separate || t % 1.5 > 0.6)) ? 90 : 0;
            },
        });
        assert.equal(await finish(run), 'done');
        assert.equal(run.call.state.won, separate);
    }
});

test('losing sight of the face pauses both challenge clocks', async () => {
    let size = 0;
    const run = simulate({ faceAt: () => size });
    for (let i = 0; i < 30; i++) await run.step();
    await run.call.needSeriousFace();
    const result = run.call.challenge('danger');
    for (let i = 0; i < 28; i++) await run.step();
    size = null;
    for (let i = 0; i < 20; i++) await run.step();
    const paused = { ...run.call.state.round };
    for (let i = 0; i < 120; i++) await run.step();
    assert.deepEqual(run.call.state.round, paused);
    size = 0;
    for (let i = 0; i < 90; i++) await run.step();
    assert.equal(await result, true);
});

test('a smile held across the choice must be released and repeated', async () => {
    let size = 0;
    const run = simulate({ faceAt: () => size });
    const advance = async () => { for (let i = 0; i < 28; i++) await run.step(); };
    await advance();
    await run.call.needSeriousFace();
    await run.call.setWord('danger');
    await run.call.reactions(true);
    size = 90;
    await advance();
    run.call.prompt('Smile again.');
    const waiting = run.call.smile(4);
    await advance();
    assert.equal(run.call.waitingForSmile, true);
    assert.equal(run.call.state.prompt, 'Relax your mouth first.');
    size = 0;
    await advance();
    assert.equal(run.call.state.prompt, 'Smile again.');
    size = 90;
    await advance();
    assert.equal(await waiting, true);
});

test('fresh relaxed samples cycle forms, a smile keeps the current one through the ending', async () => {
    for (const [callNumber, target] of [[0, 'orbit'], [0, 'slime'], [0, 'visitor'], [1, 'beacon'], [1, 'hive'], [1, 'retro']]) {
        const run = simulate({
            callNumber,
            faceAt: call => (call.choosingForm || call.waitingForSmile) && call.state.form === target ? 90 : 0,
        });
        run.view.choices = (options, pick) => { if (options.includes('Danger')) pick('Danger'); };
        assert.equal(await finish(run, 65), 'done');
        assert.equal(run.call.state.form, target);
        assert.equal(run.call.notes.usedButton, false);
    }
});

test('lost samples and a rising smile both pause the next transformation', async () => {
    const run = simulate({ faceAt: () => 0 });
    const { call } = run;
    call.form('orbit');
    call.formElapsed = 1.99;
    call.formSample = 0;
    for (let i = 0; i < 50; i++) {
        await run.step();
        call.state.tracking = i > 20;
        call.state.size = i > 20 ? 50 : 0;
        call.cycleForm();
    }
    assert.equal(call.state.form, 'orbit');
    await run.step();
    call.state.tracking = true;
    call.state.size = 0;
    call.cycleForm();
    assert.equal(call.state.form, 'slime');
});

test('a global blink followed by a held wink steers a complete call to one eye', async () => {
    let started, message;
    const run = simulate({
        faceAt(call, t) {
            if (call.state.pose === 'counting') {
                if (!started) {
                    started = t;
                    call.noticeBlink();
                }
                const points = [];
                for (const [a,b,c,d,gap] of [[33,133,159,145,0.14],[263,362,386,374,0.32]]) {
                    points[a] = { x: 0, y: 0 };
                    points[b] = { x: 1, y: 0 };
                    points[c] = { x: 0.5, y: 0 };
                    points[d] = { x: 0.5, y: gap };
                }
                call.eyeReading.add(points, t);
            }
            if (call.state.prompt?.startsWith('One eye')) {
                message = call.state.prompt;
                assert.equal(call.state.eyes, 6);
            }
            return call.waitingForSmile ? 90 : 0;
        },
    });
    assert.equal(await finish(run), 'done');
    assert.equal(message, 'One eye open? I can do that.');
    assert.equal(run.call.state.eyes, 1);
    assert.equal(run.call.state.restEyes, 1);
});

async function startFitting(before) {
    const run = simulate({ faceAt: () => 0 });
    for (let i = 0; i < 40; i++) await run.step();
    const { call } = run;
    await call.needSeriousFace();
    await call.scene('first smile');
    call.noticeBlink(); // left over from the opening
    if (before) await holdEyes(run, before, 1);
    run.view.choices = (options, pick) => {
        if (options.length) Object.assign(run, { offered: options, pick });
    };
    run.fitting = call.chooseForm();
    await run.step();
    return run;
}

/** Feeds eyelids for `seconds`: 'left' keeps that eye closed, 'both' keeps both open, 'closed' none. */
async function holdEyes({ call, step, now }, gesture, seconds) {
    const [left, right] = { left: [0.12, 0.32], both: [0.32, 0.32], closed: [0.1, 0.1] }[gesture];
    const points = [];
    for (const [a, b, c, d, gap] of [[33, 133, 159, 145, left], [263, 362, 386, 374, right]]) {
        points[a] = { x: 0, y: 0 };
        points[b] = { x: 1, y: 0 };
        points[c] = { x: 0.5, y: 0 };
        points[d] = { x: 0.5, y: gap };
    }
    for (const end = now() + seconds; now() < end;) {
        call.eyeReading.add(points, now());
        await step();
    }
}

test('a held wink keeps the shape he is wearing, even if it was about to change', async () => {
    const run = await startFitting();
    await holdEyes(run, 'both', 1.75);
    assert.equal(run.call.state.form, 'orbit');
    await holdEyes(run, 'left', 0.5);
    assert.equal(await run.fitting, false);
    assert.equal(run.call.state.form, 'orbit');
    assert.equal(run.call.state.prompt, '');
});

test('ordinary blinks, even two in a row, neither pick a shape nor hold it back', async () => {
    const run = await startFitting();
    const { call } = run;
    const seen = new Set();
    const start = run.now();
    while (call.choosingForm && run.now() - start < 30) {
        seen.add(call.state.form);
        for (const [gesture, seconds] of [['both', 0.5], ['closed', 0.12], ['both', 0.3], ['closed', 0.12]]) {
            if (gesture === 'closed') call.noticeBlink();
            await holdEyes(run, gesture, seconds);
        }
        if (call.choosingForm) assert.equal(call.state.prompt, 'Hold a wink to keep this one.');
    }
    assert.equal(await run.fitting, false);
    assert.deepEqual([...seen], ['orbit', 'slime', 'visitor']);
    assert.equal(call.state.form, 'orbit');
    assert.ok(run.now() - start < 8, `${run.now() - start} s`);
});

test('eyes that always look uneven do not pick the first shape', async () => {
    const run = await startFitting('left');
    await holdEyes(run, 'left', 3);
    assert.equal(run.call.choosingForm, true);
    assert.equal(run.call.state.form, 'slime');
});

test('the button to keep a shape is there from the start', async () => {
    const run = await startFitting();
    assert.deepEqual(run.offered, ['Keep this one']);
    run.pick();
    await run.step();
    assert.equal(await run.fitting, false);
    assert.equal(run.call.state.form, 'orbit');
});

test('a mouth gesture during the saucer reveal interrupts before the first disguise', async () => {
    let interrupted = false;
    const run = simulate({ faceAt: call => {
        if (call.state.prompt === 'With your mouth.') interrupted = true;
        return call.state.scene === 'movie' || call.waitingForSmile ? 90 : 0;
    } });
    assert.equal(await finish(run), 'done');
    assert.equal(interrupted, true);
    assert.equal(run.call.state.form, 'retro');
    assert.ok(!run.view.buttons.some(options => options.includes('Keep this one')));
});

test('each call tries on three shapes, and calling back shows the other three', async () => {
    const shown = [];
    for (const callNumber of [0, 1, 2]) {
        const run = simulate({ faceAt: call => (call.waitingForSmile ? 90 : 0), callNumber });
        const seen = new Set();
        const { form } = run.call;
        run.call.form = function (name) { if (this.choosingForm) seen.add(name); return form.call(this, name); };
        run.view.choices = (options, pick) => { if (options.includes('Danger')) pick('Danger'); };
        assert.equal(await finish(run), 'done');
        shown.push([...seen]);
    }
    assert.deepEqual(shown.map(({ length }) => length), [3, 3, 3]);
    assert.equal(new Set([...shown[0], ...shown[1]]).size, 6);
    assert.deepEqual(shown[2], shown[0]);
});

test('a wink held while he is still talking counts once he stops', async () => {
    const run = simulate({ faceAt: () => 0 });
    await run.call.watchEyes();
    await holdEyes(run, 'left', 0.5);
    await holdEyes(run, 'both', 1.5);
    let result = null;
    run.call.blink(3).then(() => run.call.countEyes()).then((count) => { result = count; });
    await run.step();
    await run.step();
    assert.equal(result, 1);
});

test('uneven eyes with one unclear reading still do not pick a shape', async () => {
    const run = await startFitting('left');
    await holdEyes(run, 'left', 0.5);
    run.call.eyeReading.add([], run.now());
    await run.step();
    await holdEyes(run, 'left', 1);
    assert.equal(run.call.choosingForm, true);
});

test('readings too slow to play with end the round instead of freezing it', async () => {
    const run = simulate({ faceAt: (call, t) => (!call.state.round || Math.floor(t / FRAME) % 12 === 0 ? 0 : null) });
    for (let i = 0; i < 40; i++) await run.step();
    await run.call.needSeriousFace();
    let ended = null;
    run.call.challenge('danger').catch((err) => { ended = err; });
    while (!ended && run.now() < 25) await run.step();
    assert.match(String(ended), /too slowly/);
});

test('someone who only smiles a little can still win Hungry, without the button', async () => {
    for (const size of [24, 35]) {
        const run = simulate({
            callNumber: 0,
            faceAt: call => {
                const t = call.state.round?.elapsed || 0;
                return call.waitingForSmile || (t > 0.6 && t % 1.5 > 0.6) ? size : 0;
            },
        });
        run.view.choices = (options, pick) => { if (options.includes('Hungry')) pick('Hungry'); };
        assert.equal(await finish(run), 'done');
        assert.equal(run.call.state.won, true, `${size}%`);
        assert.equal(run.call.notes.usedButton, false);
    }
});

test('a serious face is never taken for a small smile', async () => {
    const run = simulate({ faceAt: (call, t) => 6 + 5 * Math.sin(t * 5) });
    for (let i = 0; i < 40; i++) await run.step();
    await run.call.needSeriousFace();
    const waiting = run.call.smile(4);
    for (let i = 0; i < 130; i++) await run.step();
    assert.equal(await waiting, false);
    await run.call.learnSmallSmile();
    assert.equal(run.call.meter.scale, 1);
});

test('in Danger he dares to smile just before the player wins', async () => {
    let taunted = false, early = false;
    const run = simulate({ faceAt: (call) => {
        const { round, pose } = call.state;
        if (round && pose === 'taunting') { taunted = true; early ||= round.progress < 0.55; }
        return call.waitingForSmile ? 90 : 0;
    } });
    run.view.choices = (options, pick) => { if (options.includes('Danger')) pick('Danger'); };
    assert.equal(await finish(run), 'done');
    assert.equal(run.call.state.won, true);
    assert.equal(taunted, true);
    assert.equal(early, false);
    assert.notEqual(run.call.state.pose, 'taunting');
});
