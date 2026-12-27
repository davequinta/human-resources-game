'use strict';
// Runs one call: the stage the story plays on. Moves forward only when tick() is called,
// so it can be tested without a camera, a voice or a screen.
const { levelFor, COUNTS_AS_SMILE } = require('./smile');

const SERIOUS_PATIENCE_SECONDS = 3;
const PRETEND_SMILE = { size: 85, seconds: 1.6 };
const SMILE_BUTTON = "Simulate a smile";
// How big his own smile can get: 1 is a big one, copied from a player at 100%.
const HIS_SMILE = { smallest: 0.4, biggest: 1.5 };
const { EyeReading } = require('./eyes');
const MOVIE_LINES = {
    orbit: "The men in black said you'd forget me.",
    slime: "The Blob was my stunt double.",
    hive: "In space, nobody can hear me rehearse.",
    visitor: "We come in peace. Both fingers, right?",
    beacon: "I phoned home. Mom put me on hold.",
    retro: "We parked over the White House. Once.",
};
const FORM_PROMPT = 'Hold a wink to keep this one.';
const FORM_SECONDS = 2;
// Three disguises per call, so the smile comes soon. Calling back shows the other three.
const FORM_SETS = [['orbit', 'slime', 'visitor'], ['beacon', 'hive', 'retro']];
const ALL_EYES = 6;

/** What a waiting step gets when the player hangs up. */
class HungUp extends Error {}

class Call {
    constructor({ meter, view, voice, callNumber = 0 }) {
        this.meter = meter;
        this.view = view;
        this.voice = voice;
        this.forms = FORM_SETS[callNumber % FORM_SETS.length];
        this.now = 0;
        this.waits = new Set();
        this.ended = false;
        this.waitingForSmile = false;
        this.pretendUntil = -Infinity;
        this.reacting = false;
        this.eyeReading = new EyeReading();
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
        this.state.tracking = size !== null;
        this.state.simulated = pretending;
        if (size !== null) {
            this.state.size = size;
            this.state.signal = levelFor(size, this.state.signal || 0);
            if (this.reacting) this.state.level = this.state.signal;
        }
        if (!this.reacting) this.state.level = this.state.finalLevel || 0;
        if (!pretending) this.takeNotes(size);
        for (const wait of [...this.waits]) {
            try {
                if (wait.check()) this.finish(wait, true);
                else if (now >= wait.deadline) this.finish(wait, false);
            } catch (err) {
                this.waits.delete(wait);
                wait.reject(err);
            }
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
        if (count === 1 || count === 2) this.state.restEyes = count;
        this.state.eyes = count;
    }

    /** 0 is almost dark, 1 is fully lit. */
    async light(amount) {
        this.state.light = amount;
    }

    form(name) {
        this.state.form = name;
        if (this.state.scene === 'first smile') this.view.subtitle(MOVIE_LINES[name]);
        this.formElapsed = 0;
        this.formSample = null;
    }

    // Only count time with fresh mouth readings. Freeze on the rising smile.
    cycleForm() {
        const sample = this.meter.lastSampleTime;
        const delta = sample - (this.formSample ?? sample);
        this.formSample = sample;
        if (!this.state.tracking || this.state.size >= COUNTS_AS_SMILE || !(delta > 0 && delta < 0.5)) return;
        this.formElapsed += delta;
        if (this.formElapsed >= FORM_SECONDS) {
            this.form(this.forms[(this.forms.indexOf(this.state.form) + 1) % this.forms.length]);
        }
    }

    watchMouth(seconds) {
        return this.until(() => this.meter.isSmilingAt(this.now), seconds);
    }

    /** Shows each of this call's shapes once. A held wink or the button keeps the current one. True if a smile interrupted. */
    async chooseForm() {
        this.prompt(FORM_PROMPT);
        this.choosingForm = true;
        this.form(this.forms[0]);
        let picked = false, surprised = false;
        // Glasses or a turned head can make one eye look closed all the time. That is not a wink.
        // So a wink only counts after both eyes were clearly open.
        const start = this.now;
        this.view.choices(['Keep this one'], () => { picked = true; });
        await this.until(() => {
            const { bothAt, winkAt } = this.eyeReading;
            const winking = bothAt >= start && this.eyeReading.oneClosed(this.now);
            if (picked || (winking && winkAt > bothAt)) return true;
            // Do not change shape in the middle of a wink.
            if (winking) return false;
            surprised = this.meter.isSmilingAt(this.now);
            if (surprised) return true;
            const previous = this.state.form;
            this.cycleForm();
            return previous === this.forms.at(-1) && this.state.form === this.forms[0];
        }, 12);
        this.choosingForm = false;
        this.prompt('');
        this.view.subtitle('');
        this.view.choices([]);
        return surprised;
    }

    async setWord(word) {
        this.state.word = word;
        this.notes.word = word;
    }

    async reactions(on) {
        this.reacting = on;
    }

    prompt(text) {
        if (text && this.state.scene === 'contact') this.view.subtitle('');
        this.state.prompt = text;
    }

    atMaximum() {
        return this.state.level === 3 && this.state.tracking;
    }

    async challenge(word) {
        const danger = word === 'danger';
        const round = { elapsed: 0, limit: danger ? 9 : 12, progress: 0, count: 0 };
        this.state.round = round;
        let last = this.meter.lastSampleTime;
        let held = 0;
        let ready = false;
        const { pose } = this.state;
        let usableAt = this.now; // the last reading the round could use
        this.prompt(danger ? 'Relax your mouth for 3 seconds.' : 'Serve 3 trays. Relax between smiles.');
        await this.until(() => {
            const seesFace = this.meter.seesFaceAt(this.now);
            if (this.now - usableAt > 15) {
                throw new Error(seesFace ? 'The camera is reading too slowly. Close other apps, add light and answer again.'
                    : 'Face lost. Check the camera and answer again.');
            }
            if (!seesFace) return false;
            const sample = this.meter.lastSampleTime;
            const dt = sample - last;
            last = sample;
            if (!(dt > 0 && dt <= 0.25)) return false;
            usableAt = this.now;
            round.elapsed += dt;
            if (danger) {
                held = this.state.level < 2 ? held + dt : 0;
                round.progress = Math.min(1, held / 3);
                // First his spare eyes peek out. Then he tries to make the player smile.
                this.state.eyes = held > 0.8 && held < 1.75 ? 6 : (this.state.restEyes || 2);
                this.state.pose = held > 1.75 ? 'taunting' : pose;
            } else {
                if (this.state.level < 2) ready = true;
                if (ready && this.meter.isSmilingAt(this.now)) {
                    round.count++;
                    ready = false;
                }
                round.progress = round.count / 3;
                this.prompt(ready ? 'Smile to send a tray.' : 'Relax your mouth to reload.');
            }
            return round.progress >= 1 || round.elapsed >= round.limit;
        }, Infinity);
        this.state.pose = pose;
        const won = round.progress >= 1;
        this.state.won = won;
        this.state.finalLevel = won ? 0 : 3;
        this.state.round = null;
        this.prompt('');
        return won;
    }

    async rest(seconds) {
        await this.until(() => false, seconds);
    }

    async say(line) {
        let said = false;
        const show = (text) => { if (!this.ended) this.view.subtitle(text); };
        this.voice.say(line, show, this.state.eyes === ALL_EYES).catch(() => show(line)).finally(() => { said = true; });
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
        this.prompt('Relax your mouth for a moment.');
        if (!await this.until(() => this.meter.takeReference(this.now), SERIOUS_PATIENCE_SECONDS)) {
            if (!await this.until(() => this.meter.takeReference(this.now) || this.meter.takeBestReference(this.now), 12)) {
                throw new Error('Face lost. Check the camera and answer again.');
            }
        }
        this.prompt('');
    }

    /** Measures again only if the person happens to be serious right now. Never makes them wait. */
    async refreshSeriousFace() {
        this.meter.takeReference(this.now);
    }

    /** From here on, a blink or a wink counts, even while he is still talking. */
    async watchEyes() {
        this.blinkIsNew = false;
        this.watchingSince = this.now;
    }

    winked() {
        return this.eyeReading.winkAt >= this.watchingSince;
    }

    async countEyes() {
        // A wink can trigger the global blink event before it has settled.
        const wink = this.winked() || await this.until(() => this.winked(), 0.45);
        return wink ? 1 : this.eyeReading.read(this.now);
    }

    /** Presage saw a blink. */
    noticeBlink() {
        this.blinkIsNew = true;
    }

    /** Waits for a blink or a sustained wink since watchEyes(). */
    async blink(seconds) {
        const blinked = await this.until(() => this.blinkIsNew || this.winked(), seconds);
        this.notes.sawBlink = this.notes.sawBlink || this.blinkIsNew;
        return blinked;
    }

    async smile(seconds) {
        this.waitingForSmile = true;
        const prompt = this.state.prompt;
        this.biggestWhileWaiting = 0;
        if (this.state.word && this.state.level >= 2) this.requireRelease = true;
        const smiled = await this.until(() => {
            if (this.now < this.pretendUntil) return true;
            if (this.requireRelease) {
                this.requireRelease = !this.state.tracking || this.state.signal >= 2;
                this.prompt(this.requireRelease ? 'Relax your mouth first.' : prompt);
                return false;
            }
            if (this.state.tracking) this.biggestWhileWaiting = Math.max(this.biggestWhileWaiting, this.state.size);
            return this.meter.isSmilingAt(this.now);
        }, seconds);
        this.waitingForSmile = false;
        this.prompt(prompt);
        if (smiled) this.view.choices([]);
        return smiled;
    }

    async showSmileButton() {
        this.view.choices([this.state.word ? SMILE_BUTTON : 'Simulate the gesture'], () => {
            this.notes.usedButton = true;
            this.pretendUntil = this.now + PRETEND_SMILE.seconds;
        });
    }

    /** After asking for a smile that never counted: maybe this person just smiles less. */
    async learnSmallSmile() {
        this.meter.learnSmallSmile(this.biggestWhileWaiting);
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
