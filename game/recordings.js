'use strict';
// Which lines need a recording, what each file is called and how each line is acted.
const { play } = require('./story');
const { splitPauses } = require('./voice');

// Eleven v4 reads these as acting directions, not as words.
const DIRECTIONS = {
    'Hello? Is this Earth?': '[curious]',
    'Somebody clicked on the free cruise.': '[surprised]',
    'Hey. Hey.': '[surprised]',
    'Is that a signal?': '[curious]',
    'I seem to have lost some.': '[nervous]',
    'Is that a weapon?': '[nervous]',
    'Everybody act normal.': '[whispers]',
    'Do it with me.': '[excited]',
    'I just threatened you.': '[nervous]',
    'Shields at maximum.': '[nervous]',
    'Please put it away.': '[nervous]',
    'All seven kitchens, actually.': '[whispers]',
    'Danger to you, too.': '[happy]',
    'Stay hungry.': '[happy]',
};

const scriptFor = (part) => (DIRECTIONS[part] ? `${DIRECTIONS[part]} ${part}` : part);

const clipName = (part) => `${part.toLowerCase().replace(/'/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.mp3`;

/** Plays the story silently, always picking the option in that position. */
async function linesWhen({ position, blinks, eyeCount = 2 }) {
    const lines = [];
    const quiet = async () => {};
    const stage = {
        say: async (line) => { lines.push(line); },
        ask: async (options) => options[position] || options[0],
        blink: async () => blinks,
        countEyes: async () => eyeCount,
        smile: async () => true,
        atMaximum: () => true,
        challenge: async () => blinks,
    };
    await play(new Proxy(stage, { get: (target, name) => target[name] || quiet }));
    return lines;
}

/** Everything the alien can say, split at its pauses, without repeats. */
async function allParts() {
    const lines = [
        ...await linesWhen({ position: 0, blinks: true }),
        ...await linesWhen({ position: 1, blinks: false }),
        ...await linesWhen({ position: 0, blinks: false }),
        ...await linesWhen({ position: 1, blinks: true }),
        ...await linesWhen({ position: 0, blinks: true, eyeCount: 1 }),
    ];
    return [...new Set(lines.flatMap(splitPauses))];
}

module.exports = { allParts, clipName, scriptFor, DIRECTIONS };
