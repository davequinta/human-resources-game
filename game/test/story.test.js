'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { play } = require('../story');

/** A stage that answers at once and writes down everything the story does. */
function fakeStage({ answers = [], smiles = [], eyeCount = 2, blinks = true, won = true, maximum = false } = {}) {
    const log = [];
    const next = (list, fallback) => (list.length ? list.shift() : fallback);
    const stage = {
        log,
        lines: () => log.filter(([name]) => name === 'say').map(([, text]) => text).join('\n'),
        names: () => log.map(([name]) => name),
        /** Where something happens in the story: a line that contains `text`, or a call with that argument. */
        at: (name, text) => log.findIndex(([n, arg]) => n === name && (text === undefined || String(arg).includes(text))),
    };
    for (const name of ['watchMouth', 'watchEyes', 'learnSmallSmile', 'chooseForm', 'prompt', 'say', 'scene', 'pose', 'eyes', 'light', 'form', 'setWord', 'reactions', 'needSeriousFace', 'refreshSeriousFace', 'learnBigSmile', 'rest', 'showSmileButton']) {
        stage[name] = async (...args) => { log.push([name, ...args]); };
    }
    stage.ask = async (options) => { log.push(['ask', ...options]); return next(answers, options[0]); };
    stage.smile = async (seconds) => { log.push(['smile', seconds]); return next(smiles, true); };
    stage.countEyes = async () => eyeCount;
    stage.blink = async (seconds) => { log.push(['blink', seconds]); return blinks; };
    stage.atMaximum = () => maximum;
    stage.challenge = async (word) => { log.push(['challenge', word]); return won; };
    return stage;
}

test('the only question picks the rule after the first smile', async () => {
    const stage = fakeStage();
    await play(stage);
    assert.match(stage.lines(), /say hello, or attack/);
    assert.deepEqual(stage.log.filter(([name]) => name === 'ask'), [['ask', 'Danger', 'Hungry']]);
    assert.ok(stage.at('ask') > stage.at('smile'));
});

test('says why he called this player before the threat', async () => {
    const stage = fakeStage();
    await play(stage);
    assert.match(stage.lines(), /Is this Earth\? \.\.\. Somebody clicked on the free cruise\.\n[^]*say hello, or attack/);
});

test('notices a blink nobody asked for, and loses four eyes copying it', async () => {
    const stage = fakeStage();
    await play(stage);
    assert.ok(stage.at('watchEyes') >= 0 && stage.at('watchEyes') < stage.at('say', 'counting your eyes'));
    assert.ok(stage.at('say', 'counting your eyes') < stage.at('blink'));
    assert.ok(!stage.log.some(([name, text]) => name === 'prompt' && /blink|wink/i.test(text)));
    assert.match(stage.lines(), /Hey\. Hey\. \.\.\. Is that a signal\?\nI seem to have lost some\./);
    assert.doesNotMatch(stage.lines(), /put some away/);
    assert.ok(stage.at('say', 'signal') < stage.at('eyes', '2'));
    assert.ok(stage.at('eyes', '2') < stage.at('say', 'lost some'));
});

test('without a blink he puts the eyes away himself, and never claims he saw one', async () => {
    const stage = fakeStage({ blinks: false });
    await play(stage);
    assert.match(stage.lines(), /I'll put some away\./);
    assert.doesNotMatch(stage.lines(), /With your eyes|signal|lost some/);
    assert.ok(stage.at('eyes', '2') > 0);
});

test('after a silent selection he demonstrates the gesture before asking for a copy', async () => {
    const stage = fakeStage();
    await play(stage);
    const smile = stage.names().indexOf('smile');
    const smiling = stage.log.findIndex(([name, pose]) => name === 'pose' && ['copying', 'showing', 'smiling'].includes(pose));
    assert.ok(stage.at('pose', 'demonstrating') > stage.at('chooseForm'));
    assert.ok(stage.at('pose', 'demonstrating') < smile);
    assert.ok(smiling > smile);
    assert.ok(stage.at('say', 'Is that a weapon?') > smile);
});

test('copies the smile live for a while before asking what it means', async () => {
    const stage = fakeStage();
    await play(stage);
    const copying = stage.at('pose', 'copying');
    assert.ok(stage.at('learnBigSmile') < copying);
    assert.ok(stage.at('rest', '2.5') > copying);
    assert.ok(copying < stage.at('say', 'What does it mean?'));
});

test('the word decides what he says, and Danger is always a threat', async () => {
    const danger = fakeStage({ answers: ['Danger'], won: false });
    await play(danger);
    assert.ok(danger.at('setWord', 'danger') > 0);
    assert.match(danger.lines(), /I just threatened you\.[^]*Please put it away\.[^]*clearly armed\.[^]*Danger to you, too\./);
    assert.doesNotMatch(danger.lines(), /warning/i);
    const hungry = fakeStage({ answers: ['Hungry'], won: false });
    await play(hungry);
    assert.match(hungry.lines(), /Apparently, I'm hungry\.[^]*All seven kitchens, actually\.[^]*at lunch\.[^]*Stay hungry\./);
});

test('the ship reacts from the moment there is a word, in time for a laugh', async () => {
    const stage = fakeStage();
    await play(stage);
    const on = stage.at('reactions', 'true');
    assert.ok(on > stage.at('setWord') && on < stage.at('say', 'I just threatened'));
    assert.ok(stage.at('reactions', 'false') < stage.at('say', "We've decided"));
});

test('has a serious face to compare with before the first smile, and never waits for one after', async () => {
    const stage = fakeStage();
    await play(stage);
    assert.equal(stage.names().filter((name) => name === 'needSeriousFace').length, 1);
    assert.ok(stage.at('needSeriousFace') < stage.at('smile'));
});

test('offers a simulated smile after four seconds at either prompt', async () => {
    const stage = fakeStage({ smiles: [false, true, false, true] });
    await play(stage);
    assert.equal(stage.names().filter((name) => name === 'showSmileButton').length, 2);
    assert.deepEqual(stage.log.filter(([n]) => n === 'smile').map(([, t]) => t), [4, Infinity, 4, Infinity]);
});

test('announces maximum only with the shield up', async () => {
    for (const maximum of [true, false]) {
        const stage = fakeStage({ maximum });
        await play(stage);
        assert.equal(stage.lines().includes('Shields at maximum.'), maximum);
        assert.ok(stage.at('challenge', 'danger') < stage.at('pose', 'smiling'));
    }
});

test('retry skips the intro but measures a fresh reference', async () => {
    const stage = fakeStage();
    await play(stage, 'hungry');
    assert.equal(stage.at('ask'), -1);
    assert.ok(stage.at('needSeriousFace') < stage.at('smile'));
    assert.ok(stage.at('challenge', 'hungry') > stage.at('smile'));
    assert.match(stage.lines(), /attack is cancelled/);
});

test('the two remaining eyes carry the movie joke into the lit cabin on both paths', async () => {
    for (const blinks of [true, false]) {
        const stage = fakeStage({ blinks });
        await play(stage);
        const moments = [
            stage.at('eyes', '2'), stage.at('prompt', 'We watched your movies.'),
            stage.at('light', '1'), stage.at('prompt', 'Is that really how you see us?'),
            stage.at('scene', 'first smile'),
        ];
        assert.ok(moments.every((at, i) => at >= 0 && (!i || at > moments[i - 1])));
        assert.doesNotMatch(stage.lines(), /movies/);
    }
});

test('the movie disguise gives way to violet, and retry keeps the chosen shape', async () => {
    const first = fakeStage();
    await play(first);
    assert.ok(first.at('form', 'retro') < first.at('prompt', 'We watched'));
    assert.ok(first.at('prompt', 'Is that really') < first.at('chooseForm'));
    assert.ok(first.at('chooseForm') < first.at('smile'));
    const retry = fakeStage();
    await play(retry, 'hungry', 'slime');
    assert.deepEqual(retry.log.filter(([action]) => action === 'form'), [['form', 'slime']]);
});

test('he announces the observed gesture before adjusting, then keeps it on retry', async () => {
    for (const [eyeCount, line] of [[1, 'One eye open'], [2, 'just two eyes'], [null, 'Six might']]) {
        const stage = fakeStage({ eyeCount, blinks: eyeCount === 1 });
        await play(stage);
        const count = eyeCount || 2;
        assert.ok(stage.at('prompt', line) > stage.at('blink'));
        assert.ok(stage.at('eyes', count) > stage.at('prompt', line));
        assert.equal(stage.log.filter(([name]) => name === 'eyes').at(-1)[1], count);
        const retry = fakeStage();
        await play(retry, 'hungry', 'visitor', count);
        assert.equal(retry.log.find(([name]) => name === 'eyes')[1], count);
    }
});

test('an unsolicited smile interrupts the movie or the fitting without a demonstration', async () => {
    for (const event of ['watchMouth', 'chooseForm']) {
        const stage = fakeStage();
        stage[event] = async () => true;
        await play(stage);
        assert.equal(stage.at('pose', 'demonstrating'), -1);
        assert.ok(stage.at('prompt', 'Wait. What') >= 0);
        assert.ok(stage.at('prompt', 'With your mouth') < stage.at('say', 'Is that a weapon?'));
        assert.ok(stage.at('smile') > stage.at('ask'));
        assert.equal(stage.log.slice(0, stage.at('ask')).some(([, text]) => /\bsmile\b/i.test(text) && text !== 'first smile'), false);
    }
});
