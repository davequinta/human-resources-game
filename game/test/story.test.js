'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { play } = require('../story');

/** A stage that answers at once and writes down everything the story does. */
function fakeStage({ answers = [], smiles = [], blinks = true } = {}) {
    const log = [];
    const next = (list, fallback) => (list.length ? list.shift() : fallback);
    const stage = {
        log,
        lines: () => log.filter(([name]) => name === 'say').map(([, text]) => text).join('\n'),
        names: () => log.map(([name]) => name),
        /** Where something happens in the story: a line that contains `text`, or a call with that argument. */
        at: (name, text) => log.findIndex(([n, arg]) => n === name && (text === undefined || String(arg).includes(text))),
    };
    for (const name of ['say', 'scene', 'pose', 'eyes', 'light', 'setWord', 'reactions', 'needSeriousFace', 'refreshSeriousFace', 'learnBigSmile', 'rest', 'showSmileButton']) {
        stage[name] = async (...args) => { log.push([name, ...args]); };
    }
    stage.ask = async (options) => { log.push(['ask', ...options]); return next(answers, options[0]); };
    stage.smile = async (seconds) => { log.push(['smile', seconds]); return next(smiles, true); };
    stage.blink = async (seconds) => { log.push(['blink', seconds]); return blinks; };
    return stage;
}

test('says what is at stake, and answers why you', async () => {
    const why = fakeStage();
    await play(why);
    assert.match(why.lines(), /clicked on the free cruise[^]*say hello, or attack[^]*You clicked\. Nobody else did\. \.\.\. So you speak for everyone\./);
    const hello = fakeStage({ answers: ['Say hello!'] });
    await play(hello);
    assert.match(hello.lines(), /That's one vote\. \.\.\. You speak for everyone\./);
    assert.doesNotMatch(hello.lines(), /Nobody else did/);
});

test('mentions the blink only if there was one, and loses four eyes copying it', async () => {
    const stage = fakeStage();
    await play(stage);
    assert.match(stage.lines(), /Is that a signal\?\nLet me try\.\nI seem to have lost some\./);
    assert.doesNotMatch(stage.lines(), /put some away/);
    assert.ok(stage.at('say', 'Let me try') < stage.at('eyes', '2'));
    assert.ok(stage.at('eyes', '2') < stage.at('say', 'lost some'));
});

test('without a blink he puts the eyes away himself, and never claims he saw one', async () => {
    const stage = fakeStage({ blinks: false });
    await play(stage);
    assert.match(stage.lines(), /Two\. \.\.\. Is that all\?/);
    assert.match(stage.lines(), /I'll put some away\./);
    assert.doesNotMatch(stage.lines(), /With your eyes|signal|lost some/);
    assert.ok(stage.at('eyes', '2') > 0);
});

test('he never smiles before the player does', async () => {
    const stage = fakeStage();
    await play(stage);
    const smile = stage.names().indexOf('smile');
    const smiling = stage.log.findIndex(([name, pose]) => name === 'pose' && ['copying', 'showing', 'smiling'].includes(pose));
    assert.ok(smiling > smile);
    assert.ok(stage.at('say', 'Is that a weapon?') > smile);
});

test('copies the smile live for a while before asking what it means', async () => {
    const stage = fakeStage();
    await play(stage);
    const copying = stage.at('pose', 'copying');
    assert.ok(stage.at('learnBigSmile') < copying);
    assert.deepEqual(stage.log[copying + 1], ['rest', 4]);
    assert.ok(copying < stage.at('say', 'What does it mean?'));
});

test('the word decides what he says, and Danger is always a threat', async () => {
    const danger = fakeStage({ answers: ['Why me?', 'Danger'] });
    await play(danger);
    assert.ok(danger.at('setWord', 'danger') > 0);
    assert.match(danger.lines(), /I just threatened you\.\nWas it a big threat\?[^]*Please put it away\.[^]*clearly armed\.[^]*Danger to you, too\./);
    assert.doesNotMatch(danger.lines(), /warning/i);
    const hungry = fakeStage({ answers: ['Why me?', 'Hungry'] });
    await play(hungry);
    assert.match(hungry.lines(), /Apparently, I'm hungry\.[^]*All seven kitchens, actually\.[^]*at lunch\.[^]*Stay hungry\./);
});

test('the ship reacts from the moment there is a word, in time for a laugh', async () => {
    const stage = fakeStage();
    await play(stage);
    const on = stage.at('reactions', 'true');
    assert.ok(on > stage.at('setWord') && on < stage.at('say', 'Was it a big threat?'));
    assert.ok(stage.at('reactions', 'false') < stage.at('say', "We've decided"));
});

test('has a serious face to compare with before the first smile, and never waits for one after', async () => {
    const stage = fakeStage();
    await play(stage);
    assert.equal(stage.names().filter((name) => name === 'needSeriousFace').length, 1);
    assert.ok(stage.at('needSeriousFace') < stage.at('smile'));
});

test('someone who does not smile gets patience, said once, and then a button', async () => {
    const stage = fakeStage({ smiles: [false, false, true, false, false, true] });
    await play(stage);
    assert.equal(stage.lines().match(/We've had practice waiting\./g).length, 1);
    assert.equal(stage.names().filter((name) => name === 'showSmileButton').length, 2);
    assert.match(stage.lines(), /Goodbye, human\./);
});

test('gives 10 quiet seconds of free play, then smiles by himself to say goodbye', async () => {
    const stage = fakeStage();
    await play(stage);
    assert.deepEqual(stage.log[stage.at('scene', 'free play') + 1], ['rest', 10]);
    const goodbye = stage.at('say', 'Goodbye, human.');
    assert.ok(stage.at('pose', 'smiling') < goodbye && stage.at('pose', 'smiling') > stage.at('scene', 'free play'));
});
