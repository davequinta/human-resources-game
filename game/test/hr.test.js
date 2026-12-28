'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { Call, dialogue, report, chapters } = require('../hr/story');
const { Reader } = require('../inspection/gestures');
const { landmarks } = require('../inspection/simulation');
const { Replay } = require('../hr/portraits');
const { checkpoint } = require('../hr/desktop');

function pilot(chapter = 1, data = {}, sim = true) {
    const g = new Call(chapter, data, sim);
    const reader = new Reader();
    let t = 0;
    function send(move, n) {
        for (let i = 0; i < n; i++) {
            t += 1 / 30;
            const points = move === 'lost' ? null : landmarks(move);
            g.sample(reader.read(points, move === 'smile' ? 99 : 0, t), t);
        }
    }
    send(null, 45);
    const gesture = (k) => {
        send(null, 10);
        send(k, 22);
        send(null, 10);
    };
    return { g, send, gesture };
}
test('dialogue waits and discoveries can be made in any order, redone and kept', () => {
    const { g, send, gesture } = pilot();
    send(null, 30 * 15);
    assert.equal(g.phase, 'dark');
    for (let i = 0; i < 25 && g.phase !== 'discover'; i++) {
        if (g.transitioning) send(null, 55);
        g.action();
    }
    assert.equal(g.phase, 'discover');
    gesture('open');
    assert.equal(g.pending, 'open');
    g.action(2);
    assert.deepEqual(g.data.body, {});
    for (const k of ['tilt', 'smile', 'close', 'open']) {
        gesture(k);
        assert.equal(g.phase, 'lesson');
        assert.equal(g.pending, k);
        g.action(1);
        g.action();
        if (k === 'tilt') {
            gesture(k);
            assert.equal(g.phase, 'discover');
        }
    }
    assert.equal(g.phase, 'mirror');
    assert.deepEqual(g.data.body, { tilt: true, smile: true, close: true, open: true });
    g.action(2);
    const wardrobe = new Set();
    for (let i = 0; i < 6; i++) {
        wardrobe.add(g.film);
        g.action();
    }
    assert.equal(wardrobe.size, 6);
    g.action(1);
    g.action(1);
    g.action(0);
    assert.equal(g.phase, 'lesson');
    g.action(0);
    g.action(0);
    assert.equal(g.data.body.smile, false);
    assert.equal(g.phase, 'mirror');
    g.action(0);
    assert.equal(g.phase, 'notes');
});
test('an interrupted gesture is never a completed lesson', () => {
    const { g, send } = pilot(2);
    send('close', 10);
    send('lost', 60);
    send('close', 25);
    assert.equal(g.phase, 'discover');
    send(null, 12);
    send('close', 22);
    assert.equal(g.pending, 'close');
});
test('score windows pause on loss, clear partial holds and reject premature smiles', () => {
    const { g, send } = pilot(4);
    g.go('joke');
    send(null, 73);
    send('smile', 9);
    const before = g.age;
    send('lost', 200);
    assert.equal(g.age, before);
    assert.equal(g.hold, 0);
    send(null, 10);
    send('smile', 20);
    assert.equal(g.data.joke, true);
    g.go('joke');
    send('smile', 85);
    assert.equal(g.data.early, true);
    assert.equal(g.data.joke, false);
    g.go('straight');
    send('lost', 300);
    assert.equal(g.phase, 'straight');
    send(null, 180);
    assert.equal(g.data.composed, true);
});
test('replay requires explicit permission, captures no data in checkpoints and clears its frames', () => {
    const { g, gesture } = pilot(3, {}, false);
    g.go('import');
    g.action(1);
    assert.equal(g.reference, false);
    assert.equal(g.phase, 'double');
    g.go('import');
    g.action(0);
    assert.equal(g.phase, 'record');
    gesture('smile');
    assert.equal(g.phase, 'double');
    const state = { checkpoints: {}, unlocked: [] };
    checkpoint(state, 4, g.data, (saved) => assert.deepEqual(saved.checkpoints[4], { body: {}, points: 0 }));
    assert.deepEqual(state.checkpoints[4], { body: {}, points: 0 });
    const frames = [{ width: 480 }, { width: 480 }];
    const clip = new Replay();
    clip.frames = frames;
    clip.clear();
    assert.equal(clip.frames.length, 0);
    assert.ok(frames.every((f) => f.width === 0));
});
test('replaying the interview keeps training decisions independent of saved data', () => {
    const a = { body: { smile: true }, points: 1, advice: 'listen' };
    const { g } = pilot(4, a);
    assert.equal(g.phase, 'welcome');
    assert.equal(g.reference, undefined);
    g.data.body.smile = false;
    assert.ok(a.body.smile);
    g.data.fault = 'open';
    g.go('repair');
    g.action(1);
    assert.equal(g.phase, 'restore');
});
for (const id of ['hired', 'rejected', 'manager', 'colleague', 'corporate', 'exposed', 'consultant']) {
    test('full story • ' + id, () => {
        const { g, send, gesture } = pilot();
        const seen = new Set();
        for (let n = 0; n < 120 && g.phase !== 'end'; n++) {
            seen.add(chapters[g.chapter]);
            const p = g.phase,
                bad = id === 'rejected';
            const [speaker, line, buttons] = dialogue(g);
            assert.ok(speaker && line);
            if (g.transitioning) send(null, 120);
            let i = 0;
            if (p === 'discover') {
                gesture(g.remaining[0]);
                continue;
            }
            if (p === 'release') {
                gesture('smile');
                continue;
            }
            if (p === 'photo') {
                if (!bad) send('smile', 24);
                send(null, 245);
                continue;
            }
            if (p === 'test') {
                gesture('tilt');
                continue;
            }
            if (p === 'joke') {
                send(null, 70);
                send(bad ? null : 'smile', 130);
                continue;
            }
            if (p === 'cue' && id === 'colleague') gesture('close');
            if (p === 'straight') {
                send(bad ? 'smile' : null, 170);
                continue;
            }
            if (
                p === 'lesson' &&
                ((id === 'colleague' && g.pending === 'close') ||
                    (['corporate', 'exposed'].includes(id) && g.pending === 'open'))
            )
                i = 1;
            if (['advice', 'excel'].includes(p) && bad) i = 1;
            if (p === 'repair' && ['corporate', 'exposed'].includes(id)) i = 2;
            if (p === 'pitch') i = id === 'consultant' ? 2 : ['manager', 'exposed'].includes(id) ? 1 : 0;
            assert.ok(buttons[i], p);
            g.action(i);
        }
        assert.equal(g.phase, 'end');
        assert.equal(seen.size, 4);
        const result = report(g.data);
        assert.equal(result.result, id);
        assert.ok(result.notes.every(Boolean));
        assert.ok(result.grades.every((n) => n >= 0 && n <= 100));
        const state = { checkpoints: {}, unlocked: [], rotation: 0 };
        checkpoint(state, 5, g.data, (saved) => assert.equal(saved.last, 5));
        assert.deepEqual(state.unlocked, [id]);
    });
}

test('first contact holds the opening, shows three film looks and keeps a chosen form', () => {
    const { g, send } = pilot();
    g.action();
    assert.equal(g.phase, 'dark');
    send(null, 110);
    for (let step = 0; step < 20 && g.phase !== 'film'; step++) {
        if (g.transitioning) send(null, 60);
        g.action();
        assert.notEqual(g.phase, 'discover');
    }
    const first = g.reel;
    for (const k of first) {
        assert.equal(g.film, k);
        g.action();
        assert.equal(g.film, k);
        send(null, 30);
        g.action();
    }
    assert.equal(g.phase, 'pick');
    g.action(3);
    assert.equal(new Set([...first, ...g.reel]).size, 6);
    for (let i = 0; i < 3; i++) {
        send(null, 35);
        g.action();
    }
    g.action(1);
    assert.equal(g.data.look, 'agent');
    assert.equal(g.phase, 'eyes');
});
test('the self preview follows deliberate closure, idle blinks belong to the cast', () => {
    const { act } = require('../hr/acting');
    const pose = { time: 2.89, role: 'self' };
    assert.equal(act(null, pose).blink, 0);
    assert.equal(act(null, { ...pose, move: 'close' }).shut, 1);
    assert.ok(act(null, { ...pose, role: 'candidate' }).blink > 0.9);
    assert.equal(act(null, { ...pose, role: 'candidate', calm: true }).blink, 0);
    for (const angle of [-0.5, 0.5])
        assert.equal(Math.sign(act(null, { ...pose, move: 'tilt', angle }).lean), Math.sign(angle));
    const neutral = act(null, pose);
    const lifting = act(neutral, { ...pose, time: pose.time + 0.025, move: 'smile' });
    assert.ok(lifting.smile > 0 && lifting.smile < 1);
});
test('Robin checks the file and recoils only during the costume failure', () => {
    const { act } = require('../hr/acting');
    const react = (phase, age, overrides) => act(null, { role: 'robin', time: 8, phase, age, ...overrides });
    assert.equal(react('welcome', 0.3).down, 1);
    assert.equal(react('welcome', 1.2).down, 0);
    assert.equal(react('fault', 0.34).recoil, 1);
    assert.ok(react('fault', 1.2).recoil < 0.01);
    assert.equal(react('fault', 0.34, { role: 'candidate' }).recoil, 0);
    assert.equal(react('fault', 0.34, { calm: true }).recoil, 0);
});
test('secondary eyelids follow the reveal clock and stay still in reduced motion', () => {
    const { act } = require('../hr/acting');
    const wink = (age, calm = false, secret = true) =>
        act(null, { time: 12, age, role: 'robin', secret, calm }).sideBlink;
    assert.equal(wink(0), 0);
    assert.equal(wink(0.6), 1);
    assert.equal(wink(0.6, false, false), 0);
    assert.equal(wink(0, true), wink(0.6, true));
});
test('a blink answers the opening once and Zek confirms it', () => {
    const { g, send } = pilot();
    const blink = () => g.sample({ ...g.reading, blink: true }, g.last + 0.001);
    blink();
    send(null, 120);
    assert.equal(g.phase, 'dark');
    blink();
    assert.equal(g.phase, 'mute');
    assert.match(dialogue(g)[1], /You blinked/);
    blink();
    assert.equal(g.phase, 'mute');
});
test('eyelids can answer without a blink event, tracking loss cannot', () => {
    const { g, send } = pilot();
    send(null, 120);
    send('close', 3);
    send('lost', 1);
    send(null, 3);
    assert.equal(g.phase, 'dark');
    send('close', 3);
    send(null, 1);
    assert.equal(g.phase, 'mute');
    assert.match(dialogue(g)[1], /You blinked/);
});
test('auto dialogue stops at decisions and can be paused for reading', () => {
    const { g, send } = pilot();
    send(null, 120);
    g.action();
    g.manual = true;
    send(null, 420);
    assert.equal(g.phase, 'mute');
    g.manual = false;
    send(null, 900);
    assert.equal(g.phase, 'rate');
    g.go('brief');
    send(null, 600);
    assert.equal(g.phase, 'brief');
});
test('the badge requires a smile and a release, with no progress while tracking is missing', () => {
    const { g, send } = pilot(4);
    g.go('photo');
    send('smile', 7);
    const before = g.age;
    send('lost', 120);
    assert.equal(g.age, before);
    send('smile', 8);
    assert.ok(!g.copied);
    send('smile', 20);
    assert.equal(g.glitch, 'smile');
    send(null, 16);
    assert.equal(g.ready, true);
    send('smile', 240);
    assert.equal(g.data.photo, 'slipped');
    assert.equal(report(g.data).result, 'rejected');
});
test('first choices and no gestures cannot get the job', () => {
    const { g, send } = pilot();
    let clicks = 0;
    for (let i = 0; i < 600 && g.phase !== 'end'; i++) {
        if (
            g.transitioning ||
            g.autoDelay ||
            g.duration ||
            (['discover', 'release', 'test'].includes(g.phase) && g.age < 3)
        )
            send(null, 15);
        else {
            g.action();
            clicks++;
        }
    }
    assert.equal(g.phase, 'end');
    assert.ok(clicks <= 26, clicks);
    assert.equal(g.data.photo, 'missing');
    assert.equal(report(g.data).result, 'rejected');
});
test('a successful manual repair rescues two missed cues only with a clean badge', () => {
    const { g, gesture, send } = pilot(4, { fault: 'open', joke: false, composed: false });
    g.go('repair');
    g.action(1);
    gesture('open');
    assert.equal(g.data.restored, true);
    g.go('photo');
    send('smile', 20);
    send(null, 230);
    assert.equal(g.data.photo, 'held');
    assert.equal(report(g.data).result, 'hired');
    assert.equal(report({ ...g.data, restored: false }).result, 'rejected');
});
test('a tilt can choose a film early without spending the next lesson', () => {
    const { g, send, gesture } = pilot();
    g.go('film');
    const look = g.film;
    send(null, 30);
    gesture('tilt');
    assert.equal(g.data.look, look);
    assert.equal(g.phase, 'eyes');
    assert.equal(g.remaining.length, 4);
});
test('one retake clears the previous shot and waits for another smile', () => {
    const { g, send } = pilot(4);
    g.go('photo');
    send(null, 270);
    assert.equal(g.data.photo, 'missing');
    g.action();
    assert.equal(g.phase, 'proof');
    g.action(1);
    assert.equal(g.phase, 'photo');
    assert.equal(g.copied, false);
    assert.equal(g.data.photo, undefined);
    send('smile', 270);
    assert.equal(g.data.photo, 'slipped');
    g.action();
    assert.equal(g.phase, 'wink');
});
test('a blink at the flash and a stray smile sample do not spoil a settled badge', () => {
    const { g, send } = pilot(4);
    g.go('photo');
    send('smile', 25);
    send(null, 210);
    send('smile', 1);
    assert.ok(g.ready);
    send('close', 7);
    assert.equal(g.data.photo, 'held');
});
test('a brief blink during the interview does not select the spare eyes', () => {
    const { g, send } = pilot(4, { body: { close: true } });
    g.go('cue');
    send('close', 4);
    assert.equal(g.trigger, undefined);
    send('lost', 10);
    send('close', 12);
    assert.equal(g.trigger, undefined);
    send('close', 10);
    assert.equal(g.trigger, 'close');
});
