'use strict';
// Turns the mouth into a smile size: 0 is this person's serious face, 100 their big smile.
// Knows nothing about the screen or the camera. Times are in seconds.

// From one face only (docs/presage-tests.md). How much the mouth widens and its corners rise in a big smile.
const BIG_SMILE = { width: 0.18, cornerLift: 0.09 };
const LEVELS = [20, 40, 75];
const COUNTS_AS_SMILE = LEVELS[1];
const HELD_SECONDS = 0.4;
// Below this, it may just be a face at rest. Three jokes without a smile reached 10 (docs/presage-tests.md).
const SMALLEST_SMILE = LEVELS[0];
// How far the size has to fall below a level before the ship lets go of it.
const LEVEL_MARGIN = 8;

const HISTORY_SECONDS = 6;
const LOST_FACE_SECONDS = 0.25;
const SMOOTHING_FRAMES = 5;

const SERIOUS_SECONDS = 1;
const SERIOUS_MIN_FRAMES = 8;
const SERIOUS_MAX_HAPPY = 50;
const SERIOUS_MAX_MOVEMENT = 0.04;
// The mouth does not return exactly to where it was after a smile.
const SERIOUS_MAX_SIZE = 30;

const median = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
const average = (list) => list.reduce((sum, v) => sum + v, 0) / list.length;
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

/**
 * Mouth width and corner lift from the face landmarks, using the MediaPipe numbering Presage links to.
 * Divided by eye width, so moving closer does not change them.
 */
function measureMouth(p) {
    if (!p || p.length < 468) return null;
    const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const middle = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    const eyes = middle(p[33], p[263]);
    const mouth = middle(p[13], p[14]);
    const eyeWidth = distance(p[33], p[263]);
    const eyesToMouth = distance(eyes, mouth);
    if (!(eyeWidth > 0) || !(eyesToMouth > 0)) return null;
    // "Down" runs from the eyes to the mouth, even with a tilted head.
    const down = { x: (mouth.x - eyes.x) / eyesToMouth, y: (mouth.y - eyes.y) / eyesToMouth };
    const corners = middle(p[61], p[291]);
    return {
        width: distance(p[61], p[291]) / eyeWidth,
        cornerLift: ((mouth.x - corners.x) * down.x + (mouth.y - corners.y) * down.y) / eyeWidth,
    };
}

class SmileMeter {
    constructor() {
        this.frames = [];
        this.reference = null;
        this.scale = 1;             // this person's big smile, compared to BIG_SMILE
        this.smilingSince = null;
    }

    /** `happy` is Presage's score, 0 to 100. */
    add({ width, cornerLift, happy }, t) {
        const previous = this.frames.at(-1);
        if (previous && t - previous.t > LOST_FACE_SECONDS) {
            this.frames = [];
            this.smilingSince = null;
        }
        this.frames.push({ width, cornerLift, happy, t });
        while (t - this.frames[0].t > HISTORY_SECONDS) this.frames.shift();
        const size = this.sizeAt(t);
        if (size === null || size < COUNTS_AS_SMILE) this.smilingSince = null;
        else if (this.smilingSince === null) this.smilingSince = t;
    }

    get lastSampleTime() {
        return this.frames.at(-1)?.t;
    }

    seesFaceAt(t) {
        return this.frames.length > 0 && t - this.frames.at(-1).t <= LOST_FACE_SECONDS;
    }

    /** Null without a face or before the first serious face. */
    sizeAt(t) {
        if (!this.reference || !this.seesFaceAt(t)) return null;
        return Math.max(0, median(this.frames.slice(-SMOOTHING_FRAMES).map((frame) => this.sizeOf(frame))));
    }

    sizeOf(frame) {
        const share = (key) => (frame[key] - this.reference[key]) / (BIG_SMILE[key] * this.scale);
        return 50 * (share('width') + share('cornerLift'));
    }

    isSmilingAt(t) {
        return this.seesFaceAt(t) && this.smilingSince !== null && this.frames.at(-1).t - this.smilingSince >= HELD_SECONDS;
    }

    /** Uses the last second as the serious face, only if it was serious and still. */
    takeReference(t) {
        const frames = this.frames.filter((frame) => t - frame.t <= SERIOUS_SECONDS);
        if (!this.seesFaceAt(t) || frames.length < SERIOUS_MIN_FRAMES) return false;
        const widths = frames.map((frame) => frame.width);
        if (Math.max(...widths) - Math.min(...widths) > SERIOUS_MAX_MOVEMENT) return false;
        if (average(frames.map((frame) => frame.happy)) > SERIOUS_MAX_HAPPY) return false;
        if (this.reference && median(frames.map((frame) => this.sizeOf(frame))) > SERIOUS_MAX_SIZE) return false;
        this.setReference(frames);
        return true;
    }

    /** For someone who never stays still: the narrowest third of the last seconds. */
    takeBestReference(t) {
        if (!this.seesFaceAt(t)) return false;
        const narrowest = [...this.frames].sort((a, b) => a.width - b.width);
        this.setReference(narrowest.slice(0, Math.ceil(narrowest.length / 3)));
        return true;
    }

    setReference(frames) {
        this.reference = {
            width: median(frames.map((frame) => frame.width)),
            cornerLift: median(frames.map((frame) => frame.cornerLift)),
        };
        this.smilingSince = null;
    }

    /** Adjusts the scale to someone whose smile peaked at `size`. Limited, because they may have held back. */
    learnBigSmile(size) {
        this.scale = clamp(this.scale * size / 100, Math.min(0.7, this.scale), 1.4);
    }

    /** For someone asked to smile who never reached a smile that counts: makes theirs land above it. */
    learnSmallSmile(size) {
        if (size < SMALLEST_SMILE || size >= COUNTS_AS_SMILE) return;
        this.scale = Math.max(0.5, this.scale * size / 60);
    }
}

/** 0 to 3. Going down takes a little more than going up, so it does not flicker at the edge. */
function levelFor(size, previous) {
    if (size === null) return 0;
    return LEVELS.filter((from, i) => size >= (previous > i ? from - LEVEL_MARGIN : from)).length;
}

module.exports = { SmileMeter, measureMouth, levelFor, COUNTS_AS_SMILE };
