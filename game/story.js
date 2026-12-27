'use strict';
// The call, top to bottom. `stage` does the talking, asking and measuring (call.js).

async function requestSmile(stage, prompt) {
    stage.prompt(prompt);
    if (!await stage.smile(4)) {
        await stage.learnSmallSmile();
        await stage.showSmileButton();
        await stage.smile(Infinity);
    }
    stage.prompt('');
}

async function contact(stage) {
    await stage.scene('contact');
    await stage.pose('staring');
    await stage.eyes(6);
    await stage.light(0);
    await stage.rest(1);
    await stage.say('Hello? Is this Earth? ... Somebody clicked on the free cruise.');
    await stage.say("We're parked behind your moon. We're deciding: say hello, or attack.");
    await stage.pose('counting');
    await stage.watchEyes();
    await stage.say("Hold still. I'm counting your eyes.");
    // Nobody asks for a blink. He notices the one that slips out, or a wink held on purpose.
    const moved = await stage.blink(3);
    const count = await stage.countEyes();
    const eyes = count === 1 ? 1 : 2;
    const blinked = moved && eyes === 2;
    await stage.pose('listening');
    await stage.refreshSeriousFace();
    if (blinked) {
        await stage.say('Hey. Hey. ... Is that a signal?');
    } else {
        stage.prompt(count === 1 ? 'One eye open? I can do that.'
            : count === 2 ? 'Oh, just two eyes? Let me adjust.' : 'Six might be a bit much.');
        await stage.rest(1.65);
        stage.prompt('');
        await stage.say(count === 1 ? 'Let me try.' : "I'll put some away.");
    }
    await stage.pose('blinking');
    await stage.rest(0.52);
    await stage.eyes(eyes);
    await stage.pose('listening');
    await stage.rest(count === 1 ? 0.85 : 0.32);
    if (blinked) await stage.say('I seem to have lost some.');

    await stage.needSeriousFace();
    await stage.form('retro');
    await stage.scene('movie');
    stage.prompt('We watched your movies.');
    await stage.light(1);
    let surprised = await stage.watchMouth(1.65);
    if (!surprised) {
        await stage.pose('puzzled');
        stage.prompt('Is that really how you see us?');
        surprised = await stage.watchMouth(2.05);
    }
    stage.prompt('');

    if (surprised) await stage.learnBigSmile();
    await stage.scene('first smile');
    if (!surprised) {
        await stage.pose('waiting');
        surprised = await stage.chooseForm();
        if (!surprised) {
            await stage.pose('demonstrating');
            stage.prompt('Humans do this in movies.');
            await stage.rest(1.6);
            await requestSmile(stage, 'Can you copy me?');
        }
        await stage.learnBigSmile();
    }
    await stage.pose('startled');
    if (eyes === 2) await stage.eyes(3);
    if (surprised) {
        stage.prompt('Wait. What did you just do?');
        await stage.rest(1.35);
        stage.prompt('With your mouth.');
        await stage.rest(1.05);
        stage.prompt('');
    }
    await stage.say('Is that a weapon?');
    await stage.eyes(eyes);
    await stage.pose('aside');
    await stage.say('Everybody act normal.');
    await stage.pose('copying');
    stage.prompt('Do it again, then relax your mouth.');
    await stage.say('Do it with me.');
    await stage.rest(2.5);
    stage.prompt('');
    await stage.pose('showing');
    await stage.say('What does it mean?');
    return { word: (await stage.ask(['Danger', 'Hungry'])).toLowerCase(), eyes };
}

async function play(stage, replayWord = null, replayForm = 'orbit', replayEyes = 2) {
    const { word, eyes } = replayWord ? { word: replayWord, eyes: replayEyes } : await contact(stage);
    if (replayWord) {
        await stage.form(replayForm);
        await stage.scene('replay');
        await stage.light(1);
        await stage.eyes(eyes);
        await stage.pose('listening');
        await stage.needSeriousFace();
    }
    const danger = word === 'danger';
    await stage.scene('your word');
    await stage.setWord(word);
    await stage.reactions(true);
    if (!replayWord) {
        await stage.pose(danger ? 'startled' : 'puzzled');
        if (danger) await stage.eyes(6);
        await stage.say(danger ? 'I just threatened you.' : "Apparently, I'm hungry.");
        await stage.eyes(eyes);
    }
    await stage.refreshSeriousFace();
    await stage.pose('copying');
    await requestSmile(stage, danger ? 'Smile to raise his defenses.' : 'Smile to open the kitchen.');
    if (replayWord) await stage.learnBigSmile();
    if (danger) {
        if (stage.atMaximum()) await stage.say('Shields at maximum.');
        await stage.say('Please put it away.');
    } else {
        await stage.say('The kitchen has been notified.');
    }

    await stage.scene('challenge');
    const won = await stage.challenge(word);
    await stage.reactions(false);
    await stage.scene('goodbye');
    await stage.eyes(eyes);
    await stage.pose('listening');
    if (danger) {
        await stage.say(won ? "We've decided not to attack." : "You're clearly armed.");
    } else {
        if (!won) await stage.say('All seven kitchens, actually.');
        await stage.say(won ? 'The attack is cancelled.' : "Everyone's at lunch.");
    }
    await stage.pose('smiling');
    await stage.rest(0.45);
    await stage.say(danger ? 'Danger to you, too.' : 'Stay hungry.');
    await stage.rest(0.8);
}

module.exports = { play };
