'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { Inspection, matches, LABELS } = require('../inspection/story');
const { Reader, features } = require('../inspection/gestures');
const { landmarks } = require('../inspection/simulation');

function gameAt30Hz() {
    const game = new Inspection();
    const reader = new Reader();
    let frame = 0;
    function hold(move, seconds) {
        for (let i = 0; i < Math.round(seconds*30); i++) {
            const time = ++frame / 30;
            const input = move === 'lost' ? null : landmarks(move);
            const reading = reader.read(input, move === 'smile' ? 99 : 0, time);
            game.sample(reading,time);
        }
    }
    function until(phase, limit = 30) {
        for (let i=0; i<limit*30 && game.phase !== phase; i++) hold(null,1/30);
        assert.equal(game.phase,phase);
    }
    function move(gesture) {
        hold(null,0.35);
        hold(gesture,0.7);
        hold(null,0.3);
    }
    until('teach');
    return {game,move,hold,until};
}

test('all four synthetic poses use the landmark detector and invalid faces are absent', () => {
    for (const gesture of Object.keys(LABELS)) {
        const r = new Reader();
        for (let i=0;i<40;i++) r.read(landmarks(null),0,i/30);
        let result;
        for (let i=40;i<60;i++) result = r.read(landmarks(gesture),0,i/30);
        assert.equal(result.gesture,gesture);
        assert.equal(r.read(null,0,3),null);
    }
    const broken = landmarks('close');
    broken[145] = undefined;
    assert.equal(features(broken),null);
    assert.equal(features([]),null);
});

test('a blink is too short, a held pose counts once, and recording can be corrected', () => {
    const {game,hold,move} = gameAt30Hz();
    hold(null,0.5);
    hold('close',0.2);
    hold(null,0.35);
    hold('tilt',2);
    assert.deepEqual(game.sequence,['tilt']);
    game.action('keep');
    assert.equal(game.phase,'teach');
    move('smile');
    move('close');
    assert.equal(game.phase,'review');
    game.action('reset');
    assert.deepEqual(game.sequence,[]);
    assert.equal(game.grin,0);
    move('open');
    move('tilt');
    game.action('keep');
    assert.equal(game.phase,'grin');
});

test('the opening imitates a blink late, and still proceeds without one', () => {
    const g = new Inspection();
    const face = {size:0, gesture:null};
    for (let i=0;i<120;i++) g.sample({...face,blink:i===90},i/30);
    assert.equal(g.phase,'contact');
    assert.equal(g.blinkAt,3.55);
    g.sample(face,4.18);
    assert.equal(g.presentation().pose,'blinking');
    assert.equal(gameAt30Hz().game.phase,'teach');
});

test('order and length matter, including repeated gestures', () => {
    assert.ok(matches(['tilt','open','tilt'],['tilt','open','tilt']));
    assert.ok(!matches(['tilt','open'],['open','tilt']));
    assert.ok(!matches(['tilt','open'],['tilt']));
    assert.ok(!matches(['tilt','open'],['tilt','open','open']));
});

function rehearse() {
    const run = gameAt30Hz();
    const {game,move,hold,until} = run;
    const target = ['close','tilt','smile'];
    for (const gesture of target) move(gesture);
    assert.deepEqual(game.sequence,target);
    game.action('keep');
    until('practice');
    move('open');
    assert.equal(game.attempt.length,0);
    assert.match(game.notice,/Try/);
    for (const gesture of target) {
        hold(null,0.4);
        hold(gesture,0.6);
        assert.ok(game.echo);
        assert.equal(game.performance(),null);
        hold(null,0.45);
        assert.equal(game.performance(),gesture);
        hold(null,1);
    }
    until('steal');
    assert.deepEqual(game.forgery,['close','open','tilt','smile']);
    until('memory');
    assert.deepEqual(game.attempt,[]);
    return run;
}

test('tracking loss freezes recall and cannot complete a partial gesture or a vote', () => {
    const {game,move,hold,until} = rehearse();
    hold(null,0.4);
    hold('close',0.3);
    const age = game.age;
    hold('lost',5);
    assert.equal(game.age,age);
    hold('close',0.3);
    assert.deepEqual(game.attempt,[]);
    move('close');
    until('record');
    assert.equal(game.matched,false);
    until('vote');
    hold('smile',0.3);
    const voteAge = game.age;
    hold('lost',8);
    assert.equal(game.age,voteAge);
    assert.equal(game.hold,0);
    until('end');
    assert.equal(game.result,'neither');
});

for (const [correct,yes,result] of [[true,false,'home'],[true,true,'both'],[false,true,'alien'],[false,false,'neither']]) {
    test('complete inspection through ' + result, () => {
        const {game,move,hold,until} = rehearse();
        const attempt = correct ? game.sequence : ['tilt','close','smile'];
        for (const gesture of attempt) move(gesture);
        assert.equal(game.matched,correct);
        assert.equal(game.phase,'record');
        until('vote');
        if (yes) hold('smile',0.8);
        until('end');
        assert.equal(game.result,result);
    });
}
