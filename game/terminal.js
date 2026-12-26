'use strict';
// The aliens getting into your computer after you took the bait, badly. Only text inside the game's own window.

const BREAK_IN = [
    'bait: free cruise',
    'sent to: everyone',
    'clicked by: 1 human',
    'guessing password ............ "password"',
    'accepted. that was worrying',
    'cruises available: 0',
    'calling the winner',
];
const LETTER_SECONDS = 0.018;
const LINE_SECONDS = 0.32;

const waitFor = (seconds) => new Promise((resolve) => { setTimeout(resolve, seconds * 1000); });
const written = (lines) => lines.map((line) => `> ${line}`).join('\n');

/** Types the lines one letter at a time. `skipped()` turning true writes the rest at once. */
async function typeLines(lines, show, { wait = waitFor, skipped = () => false } = {}) {
    for (const [i, line] of lines.entries()) {
        for (let length = 1; length <= line.length; length++) {
            if (skipped()) return show(written(lines));
            show(written([...lines.slice(0, i), line.slice(0, length)]));
            await wait(LETTER_SECONDS);
        }
        if (!skipped()) await wait(LINE_SECONDS);
    }
}

/** What the screen says while Presage starts. Each line shows only once it is true. */
function linesFor({ connected, face }) {
    const lines = ['connecting'];
    if (connected) lines.push('connection established', 'looking for a face');
    if (face) lines.push('found one');
    return lines;
}

module.exports = { typeLines, linesFor, written, BREAK_IN };
