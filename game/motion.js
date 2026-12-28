'use strict';
// How the alien and his ship move. Reads the call's state, draws nothing.
// Everything in `v` is a plain number that scene-3d.js puts on screen.

// The alien copies late, one corner first.
const COPY_DELAYS = [0.35, 0.5];
const COPY_SHARES = [1, 0.55];
const BLINK_SECONDS = 0.2;

const LEAN_IN = { taunting: 1.1, demonstrating: 0.75, staring: 0.5, counting: 0.9, blinking: 0.4, listening: 0.25, waiting: 0.8, copying: 0.75, showing: 0.6, startled: -1.1, aside: -0.1, puzzled: 0.1, smiling: 0.6 };
const TILT = { listening: 0.09, waiting: -0.04, copying: -0.05, showing: 0.13, startled: -0.03, aside: 0.05, puzzled: -0.12, smiling: 0.1 };
// How far the eyelids come down when nothing else happens, 0 to 1.
const LIDS = { counting: 0.24, waiting: 0.08, copying: 0.06, aside: 0.2 };
// In this order the extra eyes open. The first one is the one that slips out on its own.
const EXTRA_EYES = 4;
const WAKE_SECONDS = 0.7;

const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const mix = (a, b, share) => a + (b - a) * share;
/** Moves toward a target at the same speed on any frame rate. */
const ease = (from, to, speed, dt) => mix(from, to, 1 - Math.exp(-speed * dt));

/** A value on a spring: it overshoots and settles, with a little bounce. */
class Spring {
    constructor(stiffness, damping) {
        Object.assign(this, { stiffness, damping, value: 0, speed: 0 });
    }

    update(target, dt) {
        this.speed += (this.stiffness * (target - this.value) - this.damping * this.speed) * dt;
        this.value += this.speed * dt;
        return this.value;
    }
}

class Motion {
    constructor(calm = false) {
        this.calm = calm; // the player asked the system for less motion
        this.reset();
    }

    reset() {
        this.sizes = []; // recent smile sizes, for the late copy
        this.wasLevel = 0;
        this.wasPose = null;
        this.blinkAt = null;
        this.glance = { x: 0, y: 0, until: 0 };
        this.stretch = new Spring(150, 8);
        this.near = new Spring(38, 8);
        this.turn = new Spring(70, 9);
        this.tilt = new Spring(45, 7);
        this.wobble = new Spring(95, 5.5);
        this.pops = Array.from({ length: EXTRA_EYES }, () => new Spring(210, 15));
        this.calledAt = null;
        this.unmaskAt = null;
        this.v = {
            human: 0, grin: 0, imitation: 0, jaw: 0,
            slime: 0, retro: 0, visitor: 0, beacon: 0, hive: 0, power: 0, light: 0, inDark: false, reveal: 0, duck: 0, lamp: 0, alarm: 0, doors: 0, shield: 0, trays: 0, joy: 0, fear: 0, talk: 0,
            corners: [0, 0], blush: 0, lookX: 0, lookY: 0, scan: 0, lids: 0, blink: 1, extraEyes: Array(EXTRA_EYES).fill(0),
            bob: 0, stretch: 0, near: 0, turn: 0, tilt: 0, nod: 0, wobble: 0, shake: 0,
        };
    }

    update(state, t, dt) {
        const { v } = this;
        const s = state || { pose: 'staring', level: 0, size: 0, word: null, speaking: false, loudness: 0, eyes: 6, light: 0, hisSmile: 0 };
        if (this.calledAt === null) this.calledAt = t;
        const danger = s.word === 'danger' ? s.level : 0;
        const hungry = s.word === 'hungry' ? s.level : 0;

        v.power = ease(v.power, state ? 1 : 0, state ? 2.5 : 6, dt);
        v.light = ease(v.light, s.light, 2.2, dt);
        const dark = (s.scene === 'contact' || s.scene === 'movie') && s.light === 0;
        for (const form of ['slime', 'retro', 'visitor', 'beacon', 'hive']) {
            const target = Number(s.form === form);
            const weight = ease(v[form], target, this.calm ? 10 : 6, dt);
            v[form] = Math.abs(target - weight) < 0.002 ? target : weight;
        }
        // The spare eyes come and go. The central one stays single for the whole call.
        v.single = (s.restEyes || s.eyes) === 1;
        v.extras = s.eyes === 6;
        v.inDark = dark;
        if (dark) this.unmaskAt = t;
        const elapsed = this.unmaskAt === null ? Infinity : t - this.unmaskAt;
        v.reveal = 1 - clamp(elapsed / (this.calm ? 0.85 : 1.85));
        // He dives behind the console much faster than he dares to peek out.
        const hide = danger >= 2 && s.scene !== 'goodbye';
        v.duck = ease(v.duck, hide ? 1 : 0, hide ? 11 : 1.7, dt);
        v.lamp = ease(v.lamp, danger >= 1 ? 1 : 0, 9, dt);
        // About once per second: well under the rate that can trigger seizures.
        v.alarm = v.lamp * (this.calm ? 0.8 : 0.5 + 0.5 * Math.sin(t * 6.3));
        v.doors = ease(v.doors, danger >= 2 ? 1 : 0, 7, dt);
        v.shield = ease(v.shield, danger >= 3 ? 1 : 0, 6, dt);
        v.trays = ease(v.trays, hungry >= 2 ? 1 : 0, 6, dt);
        const flooded = s.word === 'hungry' && s.won === false;
        v.joy = ease(v.joy, flooded ? 0 : hungry / 3, 6, dt);
        v.fear = ease(v.fear, Math.max(flooded ? 0.85 : danger / 3, s.pose === 'startled' ? 0.55 : 0), 8, dt);
        v.talk = ease(v.talk, this.mouthOpening(s, t), 26, dt);
        v.bob = Math.sin(t * 1.5) * (this.calm ? 0.02 : 0.09);
        if (dark) v.bob = 0;
        v.shake = this.calm ? 0 : v.shield * 0.022 * Math.sin(t * 47);

        this.moveBody(s, t, dt);
        this.moveEyes(s, hungry, t, dt);
        v.human = ease(v.human, s.human || 0, 5, dt);
        v.grin = ease(v.grin, Math.max(s.grin || 0, s.mimic || 0), 12, dt);
        v.imitation = ease(v.imitation, s.gesture === 'tilt' ? 0.46 * s.tiltSign : 0, 10, dt);
        v.jaw = ease(v.jaw, s.gesture === 'open' ? 1 : 0, 12, dt);
        this.copySmile(s, t, dt);
    }

    mouthOpening({ speaking, loudness }, t) {
        if (!speaking) return 0;
        // Without a recording to follow, he just babbles.
        return loudness === null ? 0.3 + 0.7 * Math.abs(Math.sin(t * 9) * Math.sin(t * 5.3)) : loudness;
    }

    moveBody(s, t, dt) {
        const { v } = this;
        // A jump in level, or a new pose, makes the pilot wobble.
        if (s.level > this.wasLevel) {
            this.stretch.speed += (s.word === 'danger' ? 2.6 : 1.7) * (s.level - this.wasLevel);
            this.wobble.speed += 5;
        }
        if (this.wasPose !== null && s.pose !== this.wasPose) {
            this.stretch.speed += s.pose === 'startled' ? 3 : -0.7;
            this.wobble.speed += 1.8;
        }
        this.wasLevel = s.level;
        this.wasPose = s.pose;

        const joyHop = this.calm ? 0 : v.joy * 0.05 * Math.sin(t * 9);
        v.stretch = clamp(this.stretch.update(v.fear * 0.14 + joyHop + v.talk * 0.025, dt), -0.2, 0.3);
        v.near = this.near.update((LEAN_IN[s.pose] || 0) - v.fear * 0.9 - v.duck, dt);
        const counting = s.pose === 'counting' ? 0.12 * Math.sign(Math.sin(t * 2.1)) : 0;
        v.turn = this.turn.update(s.pose === 'aside' ? -0.85 : counting + (s.pose === 'staring' ? 0 : Math.sin(t * 0.7) * 0.05), dt);
        v.tilt = this.tilt.update((TILT[s.pose] || 0) + Math.sin(t * 0.9) * 0.02, dt);
        v.nod = ease(v.nod, v.talk * 0.05 + v.near * 0.05, 12, dt);
        v.wobble = this.wobble.update(-this.turn.speed * 0.12 - this.tilt.speed * 0.2, dt);
    }

    moveEyes(s, hungry, t, dt) {
        const { v, glance } = this;
        // Now and then he looks somewhere else for a moment, like anyone on a call.
        if (t > glance.until) {
            const away = glance.x === 0 && glance.y === 0 && s.pose === 'listening' && s.level === 0;
            Object.assign(glance, away
                ? { x: (Math.random() - 0.5) * 0.7, y: (Math.random() - 0.5) * 0.5, until: t + 0.35 + Math.random() * 0.4 }
                : { x: 0, y: 0, until: t + 2 + Math.random() * 2.5 });
        }
        v.lookX = ease(v.lookX, s.pose === 'aside' ? -0.8 : glance.x, 16, dt);
        const down = hungry >= 1 ? -0.55 : v.duck * 0.8;
        // He tries to see his own mouth.
        v.lookY = ease(v.lookY, s.pose === 'puzzled' ? -0.95 : down + glance.y, 14, dt);
        // While he counts, each eye checks something different.
        v.scan = ease(v.scan, s.pose === 'counting' ? 1 : 0, 9, dt);
        this.pops.forEach((pop, i) => { v.extraEyes[i] = Math.max(0, pop.update(i < s.eyes - 2 ? 1 : 0, dt)); });

        if (this.blinkAt === null || t > this.blinkAt + BLINK_SECONDS) this.blinkAt = t + 1.6 + Math.random() * 3.2;
        const blinking = t > this.blinkAt ? Math.sin(clamp((t - this.blinkAt) / BLINK_SECONDS) * Math.PI) : 0;
        if (t - this.calledAt < WAKE_SECONDS) v.blink = 1; // all the eyes open at once
        else if (s.pose === 'blinking') v.blink = ease(v.blink, 1, 14, dt); // his first try takes effort
        else if (s.eyes === 6 || s.performing) v.blink = ease(v.blink, 0, 10, dt); // with six eyes he does not know how
        else v.blink = Math.max(blinking, ease(v.blink, 0, 18, dt));
        v.lids = ease(v.lids, (LIDS[s.pose] || 0.04) * (1 - v.fear), 9, dt);
    }

    copySmile(s, t, dt) {
        this.sizes.push({ t, size: s.size });
        while (t - this.sizes[0].t > 1) this.sizes.shift();
        const sizeBefore = (delay) => (this.sizes.findLast((entry) => t - entry.t >= delay) || { size: 0 }).size;
        COPY_DELAYS.forEach((delay, i) => {
            let lift = 0;
            // Once it means Danger, he does not dare copy it.
            if (s.pose === 'copying' && s.word !== 'danger') lift = clamp(sizeBefore(delay) / 100, 0, 1.5) * COPY_SHARES[i];
            // The exception: he tries to win the round by making the player laugh.
            if (s.pose === 'taunting') lift = s.taunt == null ? 1.5 : 0.22 + 1.48 * s.taunt;
            if (s.pose === 'demonstrating') lift = 1.1 * COPY_SHARES[i];
            if (s.pose === 'showing' || s.pose === 'smiling') lift = s.hisSmile * COPY_SHARES[i];
            this.v.corners[i] = ease(this.v.corners[i], lift, 9, dt);
        });
        this.v.blush = ease(this.v.blush, clamp(Math.max(...this.v.corners) + this.v.joy * 0.6), 3, dt);
    }
}

module.exports = { Motion, clamp, mix };
