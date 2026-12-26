'use strict';
// Plays the alien's recorded lines and tells how loud he is right now, so his mouth can follow.
const { clipName } = require('./recordings');

const LOUD = 0.22; // the volume (RMS) of a strong syllable

class ClipPlayer {
    constructor() {
        this.audio = new AudioContext();
        this.analyser = this.audio.createAnalyser();
        this.analyser.fftSize = 1024;
        this.analyser.connect(this.audio.destination);
        this.samples = new Float32Array(this.analyser.fftSize);
        this.source = null;
        this.stopped = false;
    }

    /** False if that line has no usable recording. */
    async play(text, twoVoices) {
        const file = await window.game.recording(clipName(text), twoVoices);
        if (!file || this.stopped) return false;
        let sound;
        try {
            sound = await this.audio.decodeAudioData(new Uint8Array(file).buffer);
        } catch (err) {
            console.warn(`Could not play ${clipName(text)}:`, err.message);
            return false;
        }
        if (this.stopped) return true;
        await this.audio.resume();
        const source = this.audio.createBufferSource();
        source.buffer = sound;
        source.connect(this.analyser);
        this.source = source;
        return new Promise((resolve) => {
            source.onended = () => resolve(true);
            source.start();
        });
    }

    get loudness() {
        this.analyser.getFloatTimeDomainData(this.samples);
        const power = this.samples.reduce((sum, v) => sum + v * v, 0) / this.samples.length;
        return Math.min(1, Math.sqrt(power) / LOUD);
    }

    stop() {
        if (this.stopped) return;
        this.stopped = true;
        if (this.source) this.source.stop();
        this.audio.close();
    }
}

module.exports = { ClipPlayer };
