'use strict';
// The call, top to bottom. `stage` does the talking, asking and measuring (call.js).

const PATIENCE_SECONDS = 8;
const BLINK_SECONDS = 6;
const COPY_SECONDS = 4;
const FREE_PLAY_SECONDS = 10;

async function play(stage) {
    let wasPatient = false;

    async function waitForSmile() {
        if (await stage.smile(PATIENCE_SECONDS)) return;
        if (!wasPatient) {
            wasPatient = true;
            await stage.say("Take your time. We've had practice waiting.");
        }
        if (await stage.smile(PATIENCE_SECONDS)) return;
        // Presage may not read every face, so nobody gets stuck here.
        await stage.showSmileButton();
        await stage.smile(Infinity);
    }

    // --- Six eyes in the dark ---

    await stage.scene('contact');
    await stage.pose('staring');
    await stage.eyes(6);
    await stage.light(0);
    await stage.rest(1.6);
    await stage.say('Hello? Is this Earth? ... Finally. Nineteen years. ... Somebody clicked on the free cruise.');
    await stage.light(0.3);
    await stage.say("We're parked behind your moon. We're deciding: say hello, or attack. ... It's close.");
    if (await stage.ask(['Why me?', 'Say hello!']) === 'Why me?') {
        await stage.say('You clicked. Nobody else did. ... So you speak for everyone.');
    } else {
        await stage.say("That's one vote. ... You speak for everyone.");
    }

    await stage.pose('counting');
    await stage.say("Hold still. I'm counting your eyes.");
    const blinked = await stage.blink(BLINK_SECONDS);
    await stage.refreshSeriousFace();
    await stage.pose('staring');
    if (blinked) {
        await stage.say('Hey. Hey. ... What was that? With your eyes. ... Is that a signal?');
        await stage.say('Let me try.');
        await stage.pose('blinking');
        await stage.rest(0.7);
        await stage.eyes(2);
        await stage.light(1);
        await stage.rest(0.8);
        await stage.pose('listening');
        await stage.rest(0.5);
        await stage.say('I seem to have lost some.');
    } else {
        await stage.say('Two. ... Is that all?');
        await stage.say("I'll put some away.");
        await stage.eyes(4);
        await stage.light(0.6);
        await stage.rest(0.6);
        await stage.eyes(2);
        await stage.light(1);
        await stage.pose('listening');
        await stage.rest(0.6);
    }
    await stage.say("You're a human? ... Good. We tried a potato first. More eyes. Never answered.");

    // --- His first smile ---

    await stage.scene('first smile');
    await stage.pose('waiting');
    await stage.needSeriousFace();
    await stage.say('Humans do a thing with the mouth. The corners go up. Could you show me?');
    await waitForSmile();
    await stage.pose('startled');
    await stage.eyes(3);
    await stage.rest(0.5);
    await stage.say('Oh. ... Is that a weapon?');
    await stage.eyes(2);
    await stage.pose('aside');
    await stage.say('Everybody act normal.');
    await stage.learnBigSmile();
    await stage.pose('listening');
    await stage.say('My turn.');
    await stage.pose('showing');
    await stage.rest(0.8);
    await stage.say('Do it with me.');
    await stage.pose('copying');
    await stage.rest(COPY_SECONDS);
    await stage.pose('showing');
    await stage.say("What does it mean? ... I'm telling everyone.");
    const word = (await stage.ask(['Danger', 'Hungry'])).toLowerCase();

    // --- Your word ---

    await stage.scene('your word');
    await stage.setWord(word);
    if (word === 'danger') {
        await stage.pose('startled');
        await stage.eyes(6);
        await stage.rest(0.5);
        await stage.say('I just threatened you.');
        // On before the joke, so a laugh raises the shields.
        await stage.reactions(true);
        await stage.rest(0.7);
        await stage.say('Was it a big threat?');
        await stage.eyes(2);
    } else {
        await stage.pose('puzzled');
        await stage.say('Oh.');
        await stage.reactions(true);
        await stage.rest(0.7);
        await stage.say("Apparently, I'm hungry.");
    }
    await stage.refreshSeriousFace();
    await stage.pose('copying');
    await stage.say('The crew wants to see yours.');
    await waitForSmile();
    await stage.rest(1.8);
    await stage.say(word === 'danger'
        ? 'Shields at maximum. ... Very clear. ... Please put it away.'
        : 'The kitchen has been notified. ... All seven kitchens, actually.');

    await stage.scene('free play');
    await stage.rest(FREE_PLAY_SECONDS);

    // --- What they decide ---

    await stage.scene('goodbye');
    await stage.reactions(false);
    await stage.pose('listening');
    await stage.say(word === 'danger'
        ? "We've decided not to attack. ... You're clearly armed."
        : "The attack is cancelled. ... Everyone's at lunch.");
    await stage.pose('smiling');
    await stage.rest(0.9);
    await stage.say(`Goodbye, human. ... ${word === 'danger' ? 'Danger to you, too.' : 'Stay hungry.'}`);
    await stage.rest(1.4);
}

module.exports = { play };
