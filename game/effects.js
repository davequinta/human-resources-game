'use strict';

// Local Kenney effects (sounds/CREDITS.md) with synthesized cues as a fallback.
const FILES = {
    pop: 'slime_000', cabin: 'spaceEngineLow_002', open: 'doorOpen_001', shut: 'doorClose_001',
    shield: 'forceField_002', tray: 'impactMetal_001', drop: 'drop_001', bounce: 'drop_003',
    clear: 'confirmation_002', timeout: 'error_002', glitch: 'glitch_002',
};

class Effects {
    unlock() {
        if (!this.audio) {
            this.audio = new AudioContext();
            this.bus = this.audio.createGain();
            this.bus.connect(this.audio.destination);
            this.buffers = new Map();
            this.active = new Set();
            this.ready = Promise.all(Object.entries(FILES).map(async ([key, file]) => {
                try {
                    const response = await fetch('sounds/' + file + '.ogg');
                    if (!response.ok) throw new Error(response.statusText);
                    this.buffers.set(key, await this.audio.decodeAudioData(await response.arrayBuffer()));
                } catch (error) {
                    console.warn('Unavailable effect', file, error.message);
                }
            }));
        }
        this.audio.resume().catch(() => {});
    }

    play(key, volume, speed = 1, delay = 0) {
        const buffer = this.buffers?.get(key);
        if (!buffer) return null;
        const source = this.audio.createBufferSource();
        source.buffer = buffer;
        source.playbackRate.value = speed;
        const gain = this.audio.createGain();
        gain.gain.value = volume;
        if (key === 'cabin') {
            source.loop = true;
            gain.gain.setValueAtTime(0, this.audio.currentTime);
            gain.gain.linearRampToValueAtTime(volume, this.audio.currentTime + 0.65);
        }
        return this.start(source, gain, this.audio.currentTime + delay);
    }

    start(source, gain, at) {
        this.active.add(source);
        source.onended = () => this.active.delete(source);
        source.connect(gain).connect(this.bus);
        source.start(at);
        return source;
    }

    sweep(start, end, duration, volume, delay = 0, type = 'sine') {
        const ctx = this.audio;
        if (!ctx || ctx.state === 'closed') return;
        const at = ctx.currentTime + delay;
        const source = ctx.createOscillator();
        const gain = ctx.createGain();
        source.type = type;
        source.frequency.setValueAtTime(start, at);
        source.frequency.exponentialRampToValueAtTime(end, at + duration);
        gain.gain.setValueAtTime(0, at);
        gain.gain.linearRampToValueAtTime(volume, at + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
        this.start(source, gain, at);
        source.stop(at + duration);
        return source;
    }

    ring() {
        this.sweep(530, 590, 0.42, 0.07);
        this.sweep(530, 590, 0.42, 0.07, 0.22);
    }

    update(state, t, impacts, speaking = false) {
        if (!this.audio) return;
        if (!state) {
            if (this.last) {
                for (const sound of this.active) sound.stop();
                this.active.clear();
                this.bus.gain.cancelScheduledValues(this.audio.currentTime);
                this.bus.gain.value = 1;
                this.speaking = false;
            }
            this.last = null;
            return;
        }
        if (this.speaking !== speaking) {
            this.speaking = speaking;
            this.bus.gain.setTargetAtTime(speaking ? 0.36 : 1, this.audio.currentTime, speaking ? 0.025 : 0.13);
        }
        const prev = this.last;
        if (!prev) {
            this.play('cabin', 0.043) || this.sweep(79, 47, 12, 0.075);
            this.play('glitch', 0.14);
            if (state.scene === 'contact') {
                this.sweep(124, 39, 2.6, 0.095, 0.45, 'triangle');
                this.play('open', 0.105, 0.52, 1.34);
                this.play('open', 0.12, 0.41, 2.05);
            }
            this.nextDoor = 0;
            this.nextAlarm = 0;
            this.nextShield = 0;
            this.nextImpact = 0;
        }
        if (state.scene === 'contact' && state.pose === 'counting' && prev?.pose !== 'counting') {
            this.play('glitch', 0.15, 0.64);
            this.sweep(156, 48, 0.68, 0.11);
        }
        if (prev && state.scene === 'first smile' && state.form !== prev.form) {
            this.play('pop', 0.28, state.form === 'slime' ? 0.68 : state.form === 'retro' ? 1.5 : 1);
        }
        if (state.scene === 'movie' && (prev?.scene !== 'movie' || prev.pose !== state.pose)) this.play('drop', 0.25, 1.3);
        if (state.scene === 'movie' && prev?.scene !== 'movie') {
            this.play('glitch', 0.09);
            this.play('open', 0.14, 0.55);
        }
        if (prev && state.eyes !== prev.eyes) {
            const emerging = state.eyes > prev.eyes;
            if (!this.play('pop', 0.48, emerging ? 1.25 : 0.84)) {
                this.sweep(235, emerging ? 870 : 90, 0.22, 0.1);
            }
            if (state.eyes === 6) this.play('pop', 0.32, 1.55, 0.09);
        }
        if (state.word === 'danger' && state.tracking && state.scene !== 'goodbye') {
            if (state.level && t >= this.nextAlarm) {
                this.sweep(300, 350 + state.level * 125, 0.42, 0.041, 0, 'triangle');
                this.nextAlarm = t + 1.35 - state.level * 0.23;
            }
            if (prev && state.level !== prev.level) {
                if ((state.level >= 2) !== (prev.level >= 2) && t >= this.nextDoor) {
                    this.play(state.level >= 2 ? 'shut' : 'open', 0.28) || this.sweep(165, 31, 0.38, 0.14, 0, 'triangle');
                    this.nextDoor = t + 0.24;
                }
                if (state.level === 3 && t >= this.nextShield) {
                    this.play('shield', 0.15, 1.08) || this.sweep(95, 1270, 0.48, 0.11);
                    this.nextShield = t + 0.5;
                }
                if (prev.level === 3) this.sweep(830, 68, 0.38, 0.075);
            }
        }
        if (prev && state.scene === 'goodbye' && prev.scene !== 'goodbye') {
            this.play(state.won ? 'clear' : 'timeout', 0.24);
            if (!state.won && state.word === 'danger') this.play('shield', 0.15, 0.8);
        }
        if (impacts && t >= this.nextImpact) {
            this.play(Math.random() < 0.5 ? 'drop' : 'bounce', 0.21, 0.8 + Math.random() * 0.5) ||
                this.sweep(195 + Math.random() * 210, 64, 0.15, 0.09, 0, 'triangle');
            this.nextImpact = t + 0.095;
        }
        if (prev && state.round && state.round.count > prev.count) {
            this.play('tray', 0.24, 1.15);
            this.sweep(440, 925, 0.21, 0.06);
        }
        this.last = { form: state.form, pose: state.pose, scene: state.scene, level: state.level, eyes: state.eyes, count: state.round?.count || 0 };
    }
}

module.exports = { Effects, FILES };
