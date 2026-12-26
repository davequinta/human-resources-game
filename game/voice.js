'use strict';
// Says the alien's lines: the recording if there is one, a voice already on the Mac if not.
// "..." in a line is a pause.

const PAUSE_SECONDS = 0.75;
const PREFERRED_VOICES = ['Samantha'];

const splitPauses = (line) => line.split('...').map((part) => part.trim()).filter(Boolean);

/** Chromium sometimes never reports the end of a line, so nobody waits longer than this. */
const longestExpected = (text) => 2 + text.length * 0.13;

const wait = (seconds) => new Promise((resolve) => { setTimeout(resolve, seconds * 1000); });

class Voice {
    /** `player` plays recordings (clip-player.js). */
    constructor(player) {
        this.player = player;
        this.speaking = false;
        this.usingMac = false;
        this.stopped = false;
    }

    /** 0 to 1, or null when it cannot be known: macOS does not say how loud its voice is. */
    get loudness() {
        if (!this.speaking) return 0;
        return this.usingMac ? null : this.player.loudness;
    }

    /** `onPart` gets the text so far, right when each part starts. */
    async say(line, onPart, twoVoices = false) {
        let shown = '';
        for (const part of splitPauses(line)) {
            if (this.stopped) return;
            if (shown) await wait(PAUSE_SECONDS);
            if (this.stopped) return;
            shown = shown ? `${shown} ${part}` : part;
            onPart(shown);
            await this.speak(part, twoVoices);
        }
    }

    async speak(text, twoVoices) {
        this.speaking = true;
        if (!await this.player.play(text, twoVoices) && !this.stopped) {
            this.usingMac = true;
            await this.speakWithMac(text);
            this.usingMac = false;
        }
        this.speaking = false;
    }

    speakWithMac(text) {
        const speech = new SpeechSynthesisUtterance(text);
        speech.lang = 'en-US';
        speech.voice = speechSynthesis.getVoices().find((voice) => PREFERRED_VOICES.includes(voice.name)) || null;
        speech.pitch = 1.35;
        speech.rate = 0.92;
        const ended = new Promise((resolve) => {
            speech.onend = resolve;
            speech.onerror = resolve;
        });
        speechSynthesis.speak(speech);
        return Promise.race([ended, wait(longestExpected(text))]);
    }

    stop() {
        this.stopped = true;
        this.speaking = false;
        this.player.stop();
        speechSynthesis.cancel();
    }
}

module.exports = { Voice, splitPauses, longestExpected };
