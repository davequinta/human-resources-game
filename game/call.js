'use strict';
// Runs one call: the stage the story plays on. Moves forward only when tick() is called,
// so it can be tested without a camera, a voice or a screen.
const { levelFor, COUNTS_AS_SMILE } = require('./smile');

const SERIOUS_PATIENCE_SECONDS = 6;
const PRETEND_SMILE = { size: 85, seconds: 1.6 };
const SMILE_BUTTON = "I'm doing it.";
// How big his own smile can get: 1 is a big one, copied from a player at 100%.
const HIS_SMILE = { smallest: 0.4, biggest: 1.5 };
const ALL_EYES = 6;

/** What a waiting step gets when the player hangs up. */
class HungUp extends Error {}

class Call {
    constructor({ meter, view, voice }) {
        this.meter = meter;
        this.view = view;
        this.voice = voice;
        this.now = 0;
        this.waits = new Set();
        this.ended = false;
        this.waitingForSmile = false;
        this.pretendUntil = -Infinity;
        this.reacting = false;
        this.blinkIsNew = false;
        // What the drawing needs.
        this.state = { scene: null, pose: 'staring', word: null, size: 0, level: 0, eyes: ALL_EYES, light: 0, hisSmile: 0 };
        // What David wants to know after each test. Only kept in memory.
        this.notes = { word: null, usedButton: false, sawBlink: false, scenes: {} };
        this.wasSmiling = false;
    }

    // --- Clock ---

    tick(now) {
        this.now = now;
        const pretending = now < this.pretendUntil;
        const size = pretending ? PRETEND_SMILE.size : this.meter.sizeAt(now);
        this.state.size = size || 0;
        this.state.level = this.reacting ? levelFor(size, this.state.level) : 0;
        if (!pretending) this.takeNotes(size);
        for (const wait of [...this.waits]) {
            if (wait.check()) this.finish(wait, true);
            else if (now >= wait.deadline) this.finish(wait, false);
        }
    }

    takeNotes(size) {
        const scene = this.notes.scenes[this.state.scene];
        const smiling = this.meter.isSmilingAt(this.now);
        if (scene && size !== null) {
            scene.highest = Math.max(scene.highest, size);
            if (smiling && !this.wasSmiling) scene.smiles++;
        }
        this.wasSmiling = smiling;
    }

    /** True once `check` passes, false after `seconds`. */
    until(check, seconds) {
        if (this.ended) return Promise.reject(new HungUp());
        return new Promise((resolve, reject) => {
            this.waits.add({ check, deadline: this.now + seconds, resolve, reject });
        });
    }

    finish(wait, passed) {
        this.waits.delete(wait);
        wait.resolve(passed);
    }

    hangUp() {
        if (this.ended) return;
        this.ended = true;
        this.voice.stop();
        for (const wait of this.waits) wait.reject(new HungUp());
        this.waits.clear();
    }

    // --- What the story can do ---

    async scene(name) {
        this.state.scene = name;
        this.notes.scenes[name] = { smiles: 0, highest: 0 };
        this.view.subtitle('');
    }

    async pose(name) {
        this.state.pose = name;
    }

    async eyes(count) {
        this.state.eyes = count;
    }

    /** 0 is almost dark, 1 is fully lit. */
    async light(amount) {
        this.state.light = amount;
    }

    async setWord(word) {
        this.state.word = word;
        this.notes.word = word;
    }

    async reactions(on) {
        this.reacting = on;
    }

    async rest(seconds) {
        await this.until(() => false, seconds);
    }

    async say(line) {
        let said = false;
        const show = (text) => { if (!this.ended) this.view.subtitle(text); };
        this.voice.say(line, show, this.state.eyes === ALL_EYES).then(() => { said = true; });
        await this.until(() => said, Infinity);
    }

    async ask(options) {
        let picked = null;
        this.view.choices(options, (option) => { picked = option; });
        await this.until(() => picked !== null, Infinity);
        this.view.choices([]);
        return picked;
    }

    /** Waits only if this person's serious face was never measured. */
    async needSeriousFace() {
        await this.refreshSeriousFace();
        if (this.meter.reference) return;
        if (await this.until(() => this.meter.takeReference(this.now), SERIOUS_PATIENCE_SECONDS)) return;
        await this.until(() => this.meter.takeReference(this.now) || this.meter.takeBestReference(this.now), Infinity);
    }

    /** Measures again only if the person happens to be serious right now. Never makes them wait. */
    async refreshSeriousFace() {
        this.meter.takeReference(this.now);
    }

    /** Presage saw a blink. */
    noticeBlink() {
        this.blinkIsNew = true;
    }

    /** True if they blink within `seconds`. */
    async blink(seconds) {
        this.blinkIsNew = false;
        const blinked = await this.until(() => this.blinkIsNew, seconds);
        this.notes.sawBlink = this.notes.sawBlink || blinked;
        return blinked;
    }

    async smile(seconds) {
        this.waitingForSmile = true;
        const smiled = await this.until(() => this.meter.isSmilingAt(this.now) || this.now < this.pretendUntil, seconds);
        this.waitingForSmile = false;
        if (smiled) this.view.choices([]);
        return smiled;
    }

    async showSmileButton() {
        this.view.choices([SMILE_BUTTON], () => {
            this.notes.usedButton = true;
            this.pretendUntil = this.now + PRETEND_SMILE.seconds;
        });
    }

    /** Remembers how big this person smiles, to measure them better and to smile like them. */
    async learnBigSmile() {
        const { highest } = this.notes.scenes[this.state.scene];
        const shown = highest >= COUNTS_AS_SMILE ? highest : PRETEND_SMILE.size;
        this.state.hisSmile = Math.min(HIS_SMILE.biggest, Math.max(HIS_SMILE.smallest, shown / 100));
        if (highest >= COUNTS_AS_SMILE) this.meter.learnBigSmile(highest);
    }
}

module.exports = { Call, HungUp };
