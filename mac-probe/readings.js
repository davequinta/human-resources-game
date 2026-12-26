'use strict';
// Collects what Presage sends and summarizes it. Knows nothing about the screen
// or the camera, so it can be tested alone: `npm test`.

// Same numbers as ExpressionType in the Presage docs.
const EXPRESSIONS = { 1: 'angry', 2: 'contempt', 3: 'disgust', 4: 'fear', 5: 'happy', 6: 'neutral', 7: 'sad', 8: 'surprise' };
const HAPPY = 5;
const WAVE_SECONDS = 10;
// Our own guess, not from Presage: eyelids this far below their usual opening count as closed.
const CLOSED_EYE_RATIO = 0.65;
const SMILING_MOUTH_RATIO = 1.15;
// How long the game script asks a smile to last.
const HELD_SMILE_SECONDS = 0.4;
const REACTION_SECONDS = 1;
const BLINK_WINDOW_SECONDS = 1.8;

// Timestamps are microseconds and may arrive as a protobuf Long.
function toSeconds(ts) {
    const n = ts && typeof ts.toNumber === 'function' ? ts.toNumber() : Number(ts || 0);
    return n / 1e6;
}

const last = (list) => (list && list.length ? list[list.length - 1] : null);
const cell = (value, decimals) => (value === null ? '-' : value.toFixed(decimals));
const average = (list) => (list.length ? list.reduce((sum, v) => sum + v, 0) / list.length : null);

/**
 * Our own measurements from the landmarks, using the MediaPipe numbering Presage links to.
 * Distances are divided by eye width, so moving closer does not change them.
 */
function measureFace(p) {
    if (!p || p.length < 468) return null;
    const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const middle = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
    const eyeWidth = distance(p[33], p[263]);
    if (!(eyeWidth > 0)) return null;
    const eyes = middle(p[33], p[263]);
    const mouth = middle(p[13], p[14]);
    const eyesToMouth = distance(eyes, mouth);
    if (!(eyesToMouth > 0)) return null;
    // "Down" runs from the eyes to the mouth, even with a tilted head.
    const down = { x: (mouth.x - eyes.x) / eyesToMouth, y: (mouth.y - eyes.y) / eyesToMouth };
    const along = (from, to) => ((to.x - from.x) * down.x + (to.y - from.y) * down.y) / eyeWidth;
    const across = { x: (p[263].x - p[33].x) / eyeWidth, y: (p[263].y - p[33].y) / eyeWidth };
    const lidOpening = (top, bottom, outer, inner) => distance(p[top], p[bottom]) / (distance(p[outer], p[inner]) || Infinity);
    return {
        width: distance(p[61], p[291]) / eyeWidth,
        open: distance(p[13], p[14]) / eyeWidth,
        cornerLift: along(middle(p[61], p[291]), mouth),
        eyeOpening: (lidOpening(159, 145, 33, 133) + lidOpening(386, 374, 263, 362)) / 2,
        browHeight: along(middle(p[105], p[334]), eyes),
        // Degrees. 0 is level.
        tilt: Math.atan2(across.y, across.x) * 180 / Math.PI,
        // How far the nose tip sits from the middle of the eyes, sideways. About 0 when facing the camera.
        turn: ((p[1].x - eyes.x) * across.x + (p[1].y - eyes.y) * across.y) / eyeWidth,
    };
}

const median = (list) => (list.length ? [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)] : null);

/** Highest value kept up for `seconds`, so a one-frame spike does not count. */
function highestHeld(samples, seconds) {
    let best = null;
    for (let i = 0; i < samples.length; i++) {
        let low = samples[i].v;
        for (let j = i; j < samples.length; j++) {
            low = Math.min(low, samples[j].v);
            if (samples[j].t - samples[i].t < seconds) continue;
            best = best === null ? low : Math.max(best, low);
            break;
        }
    }
    return best;
}

/** Longest run, in seconds, with the eyelids well below their usual opening. A big smile also narrows the eyes, so it is skipped. */
function longestLidClosure(frames) {
    const lids = median(frames.map((f) => f.shape.eyeOpening)) * CLOSED_EYE_RATIO;
    const mouth = median(frames.map((f) => f.shape.width)) * SMILING_MOUTH_RATIO;
    let longest = 0;
    let since = null;
    for (const { t, shape } of frames) {
        const closed = shape.eyeOpening < lids && shape.width < mouth;
        if (closed && since === null) since = t;
        if (since !== null) longest = Math.max(longest, t - since);
        if (!closed) since = null;
    }
    return longest;
}

class Readings {
    constructor(startedAt) {
        this.startedAt = startedAt;
        this.endedAt = null;
        this.firstSeen = {};        // seconds until the first value of each signal
        this.scores = {};           // latest score per expression, 0 to 100
        this.expressionStable = false;
        this.expressionCount = 0;
        this.ranges = {};           // min, max, sum and count per expression, stable readings only
        this.landmarks = [];
        this.shape = null;          // latest measureFace()
        this.frames = [];           // every measured face: camera time, arrival time, step, shape
        this.blinkTimes = [];       // arrival time of each blink Presage reported
        this.beats = [];            // when the guide asked for a blink
        this.stepStarts = {};       // when each guided step began
        this.blinks = 0;
        this.longestClosure = 0;    // longest time Presage reported a blink
        this.eyesClosed = false;
        this.closedSince = null;
        this.talking = false;
        this.talkingStarts = 0;
        this.pulse = null;
        this.breathing = null;
        this.hrv = null;
        this.eda = null;
        this.waves = { pulse: [], chest: [], abdomen: [], eda: [], glutes: [], knees: [] };
        this.insights = [];
        this.hints = {};
        this.timeline = [];         // one entry per second
        this.step = null;           // guided test step in progress, if any
    }

    markSeen(name, now) {
        if (!(name in this.firstSeen)) this.firstSeen[name] = now - this.startedAt;
    }

    /** `now` is the arrival time in seconds. Each payload only carries what is new. */
    add(metrics, now) {
        const second = this.secondAt(now);
        const face = metrics.face || {};
        for (const expression of face.expression || []) {
            if (!expression.scores || !expression.scores.length) continue;
            this.expressionCount++;
            this.expressionStable = !!expression.stable;
            this.scores = {};
            for (const s of expression.scores) this.scores[s.type] = s.confidence || 0;
            if (expression.stable) {
                this.addToRanges();
                second.happy.push(this.scores[HAPPY] || 0);
                second.top = this.topExpression ? this.topExpression.name : second.top;
            }
            this.markSeen('expressions', now);
        }
        for (const landmarks of face.landmarks || []) {
            if (!landmarks.value || !landmarks.value.length) continue;
            this.landmarks = landmarks.value;
            this.shape = measureFace(landmarks.value);
            this.markSeen('landmarks', now);
            if (!this.shape) continue;
            this.frames.push({ t: toSeconds(landmarks.timestamp), at: now - this.startedAt, step: this.step, shape: this.shape });
            second.shapes.push(this.shape);
        }
        for (const b of face.blinking || []) this.addEyes(!!b.detected, toSeconds(b.timestamp), now);
        for (const t of face.talking || []) {
            if (t.detected && !this.talking) this.talkingStarts++;
            this.talking = !!t.detected;
            second.talking = second.talking || this.talking;
            this.markSeen('talking', now);
        }

        const cardio = metrics.cardio || {};
        const breathing = metrics.breathing || {};
        const motion = metrics.micromotion || {};
        this.pulse = this.latest('pulse', last(cardio.pulseRate), this.pulse, now);
        this.breathing = this.latest('breathing', last(breathing.rate), this.breathing, now);
        const hrv = last(cardio.hrv);
        this.hrv = this.latest('hrv', hrv && {
            value: hrv.rmssd, sdnn: hrv.sdnn, meanNn: hrv.meanNn, baevsky: hrv.baevsky, stable: hrv.stable, confidence: hrv.confidence,
        }, this.hrv, now);
        const eda = last(metrics.eda && metrics.eda.trace);
        if (eda) this.eda = { value: eda.value, stable: !!eda.stable };
        if (this.pulse) second.pulse = this.pulse.value;
        this.addWave('pulse', cardio.arterialPressureTrace, now);
        this.addWave('chest', breathing.upperTrace, now);
        this.addWave('abdomen', breathing.lowerTrace, now);
        this.addWave('eda', metrics.eda && metrics.eda.trace, now);
        this.addWave('glutes', motion.glutes, now);
        this.addWave('knees', motion.knees, now);
    }

    secondAt(now) {
        const s = Math.max(0, Math.floor(now - this.startedAt));
        if (!this.timeline.length || last(this.timeline).s !== s) {
            this.timeline.push({ s, happy: [], top: null, shapes: [], talking: false, pulse: null, step: this.step });
        }
        return last(this.timeline);
    }

    addToRanges() {
        for (const type of Object.keys(EXPRESSIONS)) {
            const score = this.scores[type] || 0;
            const range = this.ranges[type] || (this.ranges[type] = { min: Infinity, max: 0, sum: 0, count: 0 });
            range.min = Math.min(range.min, score);
            range.max = Math.max(range.max, score);
            range.sum += score;
            range.count++;
        }
    }

    // Confidence stays at 0 until Presage has a full window of data.
    latest(name, sample, previous, now) {
        if (!sample || !(sample.confidence > 0)) return previous;
        this.markSeen(name, now);
        return { ...sample, value: sample.value, stable: !!sample.stable, confidence: sample.confidence };
    }

    addWave(name, samples, now) {
        if (!samples || !samples.length) return;
        this.markSeen(`${name} wave`, now);
        const wave = this.waves[name];
        for (const s of samples) wave.push({ t: toSeconds(s.timestamp), v: s.value });
        while (last(wave).t - wave[0].t > WAVE_SECONDS) wave.shift();
    }

    addEyes(closed, t, now) {
        this.markSeen('blinking', now);
        if (closed && !this.eyesClosed) {
            this.blinks++;
            this.blinkTimes.push(now - this.startedAt);
            this.closedSince = t;
        }
        // Uses camera time, not arrival time.
        if (this.closedSince !== null) this.longestClosure = Math.max(this.longestClosure, t - this.closedSince);
        if (!closed) this.closedSince = null;
        this.eyesClosed = closed;
    }

    addHint(name) {
        this.hints[name] = (this.hints[name] || 0) + 1;
    }

    addInsight(text, now) {
        this.insights.push({ text, at: now - this.startedAt });
        this.markSeen('insight', now);
    }

    get topExpression() {
        const top = Object.entries(this.scores).sort((a, b) => b[1] - a[1])[0];
        return top && top[1] > 0 ? { name: EXPRESSIONS[top[0]] || 'unknown', score: top[1] } : null;
    }

    /** Called when a guided step begins (or null between steps). */
    enterStep(name, now) {
        this.step = name;
        if (name && !(name in this.stepStarts)) this.stepStarts[name] = now - this.startedAt;
    }

    addBeat(now) {
        this.beats.push(now - this.startedAt);
    }

    framesIn(step) {
        return this.frames.filter((f) => f.step === step && f.at - this.stepStarts[step] >= REACTION_SECONDS);
    }

    /** Mouth of each step as a share of this person's own big smile: 0 is the first serious face, 100 the big smile. */
    smileLines() {
        const [first] = Object.keys(this.stepStarts);
        const serious = first ? this.framesIn(first) : [];
        const smiling = this.framesIn('big smile');
        if (!serious.length || !smiling.length) return [];
        const progress = (key) => {
            const from = median(serious.map((f) => f.shape[key]));
            const to = median(smiling.map((f) => f.shape[key]));
            return (f) => (100 * (f.shape[key] - from)) / ((to - from) || Infinity);
        };
        const width = progress('width');
        const corners = progress('cornerLift');
        return Object.keys(this.stepStarts).map((step) => {
            const frames = this.framesIn(step);
            const both = frames.map((f) => ({ t: f.t, v: (width(f) + corners(f)) / 2 }));
            return [step, cell(average(frames.map(width)), 0), cell(average(frames.map(corners)), 0), cell(highestHeld(both, HELD_SMILE_SECONDS), 0)].join(',');
        });
    }

    /** For each requested blink: how far the eyelids dropped and whether Presage reported it. */
    blinkLines() {
        const usual = median(this.frames.map((f) => f.shape.eyeOpening));
        return this.beats.map((beat, i) => {
            const inWindow = (at) => at >= beat && at < beat + BLINK_WINDOW_SECONDS;
            const lids = this.frames.filter((f) => inWindow(f.at)).map((f) => f.shape.eyeOpening);
            const lowest = lids.length ? (100 * Math.min(...lids)) / usual : null;
            return `${i + 1},${cell(lowest, 0)},${this.blinkTimes.some(inWindow) ? 'yes' : 'no'}`;
        });
    }

    /** Averages per guided step. Skips the first second of each one, while the person reacts. */
    stepLines() {
        const steps = new Map();
        for (const second of this.timeline) {
            if (!second.step) continue;
            if (!steps.has(second.step)) steps.set(second.step, []);
            else steps.get(second.step).push(second);
        }
        return [...steps].map(([name, seconds]) => {
            const shapes = seconds.flatMap((second) => second.shapes);
            const mean = (key) => average(shapes.map((shape) => shape[key]));
            return [
                name, cell(average(seconds.flatMap((second) => second.happy)), 0),
                cell(mean('width'), 2), cell(mean('cornerLift'), 3), cell(mean('eyeOpening'), 2), cell(mean('browHeight'), 2),
                seconds.some((second) => second.talking) ? 'yes' : 'no',
            ].join(',');
        });
    }

    timelineLines() {
        return this.timeline.map(({ s, happy, top, shapes, talking, pulse, step }) => {
            const mean = (key) => average(shapes.map((shape) => shape[key]));
            return [
                s, cell(average(happy), 0), top || '-',
                cell(mean('width'), 2), cell(mean('cornerLift'), 3), cell(mean('open'), 2),
                cell(shapes.length ? Math.min(...shapes.map((shape) => shape.eyeOpening)) : null, 2),
                cell(mean('browHeight'), 2), cell(mean('tilt'), 0), cell(mean('turn'), 2),
                talking ? 'yes' : 'no', cell(pulse, 0), step || '-',
            ].join(',');
        });
    }

    summary(now) {
        const duration = (this.endedAt ?? now) - this.startedAt;
        const perSecond = duration > 0 ? Math.round(this.expressionCount / duration) : 0;
        const rate = (r, unit) => (r ? `${r.value.toFixed(0)} ${unit}, confidence ${r.confidence.toFixed(0)}${r.stable ? '' : ', unstable'}` : 'no data');
        const received = Object.keys(this.waves).filter((name) => this.waves[name].length);
        const lines = [
            'PRESAGE ON MAC',
            `Duration: ${duration.toFixed(1)} s`,
            `Expression readings: ${this.expressionCount}, about ${perSecond} per second`,
            'Expression scores (min / average / max of 100):',
            ...Object.entries(this.ranges).map(([type, r]) =>
                `  ${EXPRESSIONS[type]}: ${r.min.toFixed(0)} / ${(r.sum / r.count).toFixed(0)} / ${r.max.toFixed(0)}`),
            `Blinks: ${this.blinks}, longest closure ${this.longestClosure.toFixed(2)} s`,
            `Longest closure by eyelid landmarks (our estimate): ${longestLidClosure(this.frames).toFixed(2)} s`,
            `Talking: ${'talking' in this.firstSeen ? `started ${this.talkingStarts} times` : 'no data'}`,
            `Face landmarks: ${this.landmarks.length}, ${this.shape ? 'face measured' : 'face not measured'}`,
            `Pulse: ${rate(this.pulse, 'bpm')}`,
            `Breathing: ${rate(this.breathing, 'per minute')}`,
            `HRV (RMSSD): ${rate(this.hrv, 'ms')}`,
        ];
        if (this.hrv) lines.push(`  SDNN ${this.hrv.sdnn.toFixed(0)} ms, mean NN ${this.hrv.meanNn.toFixed(0)} ms, Baevsky ${this.hrv.baevsky.toFixed(1)}`);
        lines.push(
            `EDA: ${this.eda ? `${this.eda.value.toFixed(3)}${this.eda.stable ? '' : ', unstable'}` : 'no data'}`,
            `Waves received: ${received.join(', ') || 'none'}`,
            'First value of each signal:',
            ...Object.entries(this.firstSeen).map(([name, t]) => `  ${name}: ${t.toFixed(1)} s`),
        );
        const hints = Object.entries(this.hints).map(([hint, n]) => `${hint} x${n}`);
        if (hints.length) lines.push(`Presage hints: ${hints.join(', ')}`);
        for (const { text, at } of this.insights) lines.push(`LLM insight at ${at.toFixed(1)} s: ${text}`);
        const steps = this.stepLines();
        if (steps.length) lines.push('Guided test (averages per step):', 'step,happy,mouth width,corner lift,eye opening,brow height,talking', ...steps);
        const smiles = this.smileLines();
        if (smiles.length) lines.push(`Smile size, 0 = serious face, 100 = your big smile (last column: highest held ${HELD_SMILE_SECONDS} s):`, 'step,mouth width,corner lift,highest', ...smiles);
        if (this.beats.length) lines.push('Blinks on the beep (eyelids at their lowest, 100 = usual opening):', 'beep,eyelids,Presage saw it', ...this.blinkLines());
        if (this.timeline.length) {
            lines.push('Second by second (averages; eye opening is the lowest):',
                'second,happy,top,mouth width,corner lift,mouth open,eye opening,brow height,head tilt,head turn,talking,pulse,step',
                ...this.timelineLines());
        }
        return lines.join('\n');
    }
}

module.exports = { Readings, EXPRESSIONS, WAVE_SECONDS, measureFace, longestLidClosure, highestHeld };
