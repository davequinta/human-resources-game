'use strict';
// The guided tests: what to do and for how long. Pure logic, no screen.
//
// Step fields: `ready` seconds to read the instruction first, `beats` seconds at
// which to beep again, `notes` seconds at which to copy the watch, `say` read aloud,
// `live` replaces the text once the step begins.

const WATCH_NOTE_SECONDS = 5;

const GUIDES = {
    signals: [
        { name: 'still', text: 'Serious face. Stay still, do not talk.', seconds: 75, notes: [30, 50, 70] },
        { name: 'small smile', text: 'Small smile, like holding back a laugh.', seconds: 10 },
        { name: 'serious 1', text: 'Serious face.', seconds: 5 },
        { name: 'big smile', text: 'Big smile.', seconds: 10 },
        { name: 'serious 2', text: 'Serious face.', seconds: 5 },
        { name: 'eyes closed', text: 'Close your eyes until the beep.', seconds: 3 },
        { name: 'eyes open', text: 'Open your eyes, relax.', seconds: 5 },
        { name: 'brows up', text: 'Raise your eyebrows, as if surprised.', seconds: 5 },
        { name: 'talking', text: 'Say something out loud.', seconds: 5 },
    ],
    game: [
        { name: 'serious', text: 'Serious face. Look at the screen.', seconds: 10 },
        { name: 'big smile', text: 'Big smile. Hold it.', ready: 4, seconds: 5 },
        { name: 'small smile', text: 'Small smile, like holding back a laugh.', ready: 4, seconds: 5 },
        { name: 'blinks', text: 'You will hear 5 high beeps. Blink once on each one.', live: 'BLINK on each high beep.', ready: 6, seconds: 10, beats: [2, 4, 6, 8] },
        { name: 'eyes closed', text: 'Close your eyes. Open them when it beeps.', ready: 6, seconds: 4 },
        { name: 'talking', text: 'Count from 1 to 10 out loud, without smiling.', ready: 5, seconds: 8 },
        // Lines from the game script, scenes 3A to 3C.
        { name: 'joke 1', text: 'Listen to the alien. Try not to smile.', ready: 5, seconds: 15,
            say: 'The crew wrote a joke for humans. It took nine years. Why did the human cross the road? ... We don’t know. We’ve watched for nine years. They get to the other side, and they just keep walking.' },
        { name: 'joke 2', text: 'Another one. Try not to smile.', ready: 3, seconds: 12,
            say: 'This is Gorrum. Gorrum has eaten two moons. Do not smile at Gorrum. ... He’s wearing a little hat. He heard there would be a human.' },
        { name: 'joke 3', text: 'Last one. Try not to smile.', ready: 3, seconds: 14,
            say: 'This is Button. He’s the smallest one on the ship. He volunteered to be the ambassador. He is not food. He’s bowing. ... He’s still bowing. ... I think he’s stuck.' },
    ],
};

const lengthOf = (step) => (step.ready || 0) + step.seconds;
const totalSeconds = (steps) => steps.reduce((sum, step) => sum + lengthOf(step), 0);

/**
 * What to show `t` seconds in, or null once the test is over.
 * `name` is null while the person is only reading. A new `key` means it is time to beep.
 */
function stepAt(steps, t) {
    let start = 0;
    for (const [i, step] of steps.entries()) {
        const begins = start + (step.ready || 0);
        const ends = begins + step.seconds;
        start = ends;
        if (t >= ends) continue;
        const next = steps[i + 1] ? steps[i + 1].text : 'Done.';
        if (t < begins) return { key: `${i} ready`, name: null, title: 'Get ready', text: step.text, left: Math.ceil(begins - t), next: '' };
        const into = t - begins;
        const beat = (step.beats || []).filter((at) => into >= at).length;
        const note = (step.notes || []).find((at) => into >= at && into < at + WATCH_NOTE_SECONDS);
        return {
            key: `${i} go ${beat} ${note ?? ''}`,
            name: step.name,
            title: 'Now',
            text: note === undefined ? step.say || step.live || step.text : `Write down the pulse on your watch (second ${note}).`,
            say: step.say,
            blink: !!step.beats,
            left: Math.ceil(ends - t),
            next: `Next: ${next}`,
        };
    }
    return null;
}

module.exports = { GUIDES, totalSeconds, stepAt };
