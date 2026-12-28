'use strict';

const { GestureGate, LABELS } = require('./gestures');

const endings = {
    home: ['HUMAN', 'One return ticket. You go home.', 'Could you leave me the greeting?'],
    both: ['BOTH HUMAN', 'Two humans, then. Send both.', 'Which way is our house?'],
    alien: ['ALIEN', 'He goes to Earth. You stay for observation.', 'I’ll call your mother. Our mother.'],
    neither: ['DENIED', 'Neither cleared. Repeat the lesson.', 'This time, teach me something easier.'],
};

const outcome = (matched, smiled) => matched ? (smiled ? 'both' : 'home') : (smiled ? 'alien' : 'neither');
const matches = (target, attempt) => target.length === attempt.length && target.every((g,i) => g === attempt[i]);
const MEMORY_SECONDS = 14;
const VOTE_SECONDS = 6;
const PILOT = 'Passenger 02';
const OFFICER = 'Inspector';
const SYSTEM = 'Return control';

// Duration, speaker, line, next phase. All time here runs on valid samples.
const beats = {
    contact: [4.2, PILOT, 'Don’t move. I’m learning you.', 'mistake'],
    mistake: [3.5, PILOT, 'I pressed “collect” instead of “observe.”', 'promise'],
    promise: [3.4, PILOT, 'I can get you home. I just need a human greeting.', 'teach'],
    grin: [2.3, PILOT, 'Is this supposed to stay on?', 'reveal'],
    reveal: [3.2, PILOT, 'Two eyes. Easy. Now the greeting.', 'imitate'],
    natural: [2.8, PILOT, 'I feel very natural.', 'arrival'],
    arrival: [3.4, OFFICER, 'Two humans. I was told one.', 'betrayal'],
    betrayal: [2.8, PILOT, 'That one is new.', 'claim'],
    claim: [2.6, PILOT, 'I’ve been human for ages.', 'rules'],
    rules: [3.6, OFFICER, 'Only the original goes home. Show me the greeting.', 'practice'],
    rehearsed: [2.7, OFFICER, 'Interesting. He was watching you.', 'erase'],
    erase: [3.7, OFFICER, 'No diagram this time. I want the original.', 'steal'],
    late: [2.3, PILOT, 'You’re late.', 'memory'],
    question: [3.8, OFFICER, 'Last question. Smile if he’s human.', 'vote'],
    verdict: [3.5, OFFICER, '', 'farewell'],
    farewell: [3.3, PILOT, '', 'end'],
};

class Inspection {
    constructor() {
        this.sequence = [];
        this.attempt = [];
        this.gate = new GestureGate();
        this.clock = 0;
        this.last = null;
        this.human = 0;
        this.tiltSign = 1;
        this.grin = 0;
        this.hold = 0;
        this.advance('contact');
    }

    advance(phase) {
        this.phase = phase;
        this.age = 0;
        this.gate.reset();
        this.echo = null;
        this.notice = '';
        if (phase === 'memory') this.attempt = [];
        if (phase === 'steal') {
            // Insert an extra flourish, never show the unmodified answer as a diagram.
            const fake = Object.keys(LABELS).find(g => !this.sequence.includes(g));
            this.forgery = [this.sequence[0], fake, ...this.sequence.slice(1)];
        }
    }

    action(name) {
        if (this.paused || !['teach','review'].includes(this.phase)) return;
        if (name === 'reset') {
            this.sequence = [];
            this.grin = 0;
            this.borrowedSmile = undefined;
            this.tiltSign = 1;
            this.advance('teach');
        } else if (name === 'keep' && this.sequence.length >= 2) {
            this.advance('grin');
        }
    }

    pause() {
        this.paused = true;
        this.gate.reset();
        this.hold = 0;
    }

    sample(reading, time) {
        if (this.phase === 'end') return;
        const dt = this.last === null ? 0 : time - this.last;
        this.last = time;
        if (!reading || dt > 0.25 || dt < 0) return this.pause();
        const step = this.paused ? 0 : dt;
        this.paused = false;
        this.clock += step;
        this.age += step;
        this.reading = reading;
        const phase = this.phase;
        if (reading.blink && !this.blinkAt && ['contact','mistake','promise'].includes(phase)) {
            this.blinkAt = this.clock + 0.55;
        }
        if (this.noticeUntil < this.clock) this.notice = '';
        if (this.echo && this.clock > this.echo.end) this.echo = null;
        if (phase === 'teach' || phase === 'practice' || phase === 'memory') {
            const gesture = this.echo ? null : this.gate.update(reading.gesture, step);
            if (gesture) this.accept(gesture);
            if (phase === 'memory' && this.phase === phase && this.age >= MEMORY_SECONDS) this.finishRecall();
        } else if (phase === 'imitate' || phase === 'steal') {
            const stealing = phase === 'steal';
            const moves = stealing ? this.forgery : this.sequence;
            if (this.age >= moves.length * (stealing ? 1.05 : 1.45) + 0.45) {
                this.advance(stealing ? 'late' : 'natural');
            }
        } else if (phase === 'vote') {
            this.hold = reading.smiling ? this.hold + step : 0;
            if (this.hold >= 0.4 || this.age >= VOTE_SECONDS) {
                this.result = outcome(this.matched, this.hold >= 0.4);
                this.advance('verdict');
            }
        } else if (phase === 'grin') {
            this.grin = Math.max(this.grin, Math.min(1, this.age * 1.8));
        } else if (phase === 'reveal') {
            this.human = Math.min(0.32, this.age / 8);
        } else if (phase === 'natural') {
            this.human = Math.min(0.65, 0.32 + this.age / 6);
        } else if (phase === 'erase') {
            this.human = Math.min(1, 0.65 + this.age / 6);
        }
        // Wait for his last delayed copy before the inspector takes over.
        if (phase === 'practice' && !this.echo && this.attempt.length === this.sequence.length) this.advance('rehearsed');
        if (phase === 'record' && this.age >= 3) this.advance('question');
        if (this.phase === phase && beats[phase] && this.age >= beats[phase][0]) this.advance(beats[phase][3]);
    }

    accept(gesture) {
        const phase = this.phase;
        if (phase === 'teach') {
            this.sequence.push(gesture);
            if (gesture === 'tilt') this.tiltSign = Math.sign(this.reading.angle);
            if (gesture === 'smile') {
                this.borrowedSmile = Math.min(1.45, this.reading.size / 100 * 1.35);
                this.grin = Math.min(1, this.reading.size / 90);
            }
            if (this.sequence.length === 3) this.advance('review');
            return;
        }
        if (phase === 'practice') {
            if (this.echo || this.attempt.length === this.sequence.length) return;
            if (gesture !== this.sequence[this.attempt.length]) {
                this.notice = 'I saw ' + LABELS[gesture] + '. Try the highlighted move again.';
                this.noticeUntil = this.clock + 2;
                return;
            }
            this.notice = '';
            this.attempt.push(gesture);
            this.echo = { gesture, start: this.clock + 0.42, end: this.clock + 1.22 };
        } else {
            this.attempt.push(gesture);
            if (this.attempt.length === this.sequence.length) this.finishRecall();
        }
    }

    finishRecall() {
        this.matched = matches(this.sequence, this.attempt);
        this.advance('record');
    }

    performance() {
        if (this.echo && this.clock >= this.echo.start) return this.echo.gesture;
        if (this.phase === 'imitate' || this.phase === 'steal') {
            const stealing = this.phase === 'steal';
            const step = this.age / (stealing ? 1.05 : 1.45);
            if (step % 1 < 0.72) return (stealing ? this.forgery : this.sequence)[Math.floor(step)];
        }
        return null;
    }

    presentation() {
        const p = this.phase;
        const move = this.performance();
        const dark = ['contact','mistake','promise','teach','review','grin'].includes(p);
        const blink = this.clock - this.blinkAt;
        const blinking = dark && ((blink >= 0 && blink < 0.3) || (blink > 0.6 && blink < 0.8));
        const taunt = p === 'vote';
        const smile = move === 'smile' || p === 'reveal' && this.age < 1.9 || p === 'natural' || p === 'betrayal' || p === 'farewell';
        return {
            scene: dark ? 'contact' : p === 'reveal' ? 'movie' : p === 'verdict' ? 'goodbye' : 'inspection',
            light: dark ? 0 : 1,
            eyes: dark || (taunt && this.age > 3.5 && this.age < 5.25) ? 6 : 2,
            word: null, size: 0, level: 0, form: 'orbit',
            hisSmile: move === 'smile' ? (this.borrowedSmile || 1.32) : smile ? 1.32 : 0, won: this.matched,
            pose: blinking || move === 'close' ? 'blinking' : taunt ? 'taunting' : smile ? 'showing'
                : p === 'arrival' ? 'startled' : p === 'late' ? 'puzzled' : 'listening',
            speaking: false, loudness: 0, human: this.human, gesture: move,
            performing: ['imitate', 'practice', 'steal'].includes(p),
            grin: dark ? this.grin : 0,
            mimic: dark && this.reading?.smiling ? Math.min(1, this.reading.size / 80) : 0,
            tiltSign: this.tiltSign,
            taunt: taunt ? Math.min(1, this.age / 4.5) : 0,
        };
    }

    dialogue() {
        const p = this.phase;
        if (p === 'teach') return [PILOT, 'How do humans say hello?'];
        if (p === 'review') return [PILOT, 'Is that right? I wrote it down.'];
        if (p === 'imitate') return [PILOT, 'Like this?'];
        if (p === 'practice') return [OFFICER, 'Repeat your greeting. One move at a time.'];
        if (p === 'steal') return [PILOT, 'Allow me.'];
        if (p === 'memory') return [OFFICER, 'Your original greeting. Leave out his extra move.'];
        if (p === 'record') return [OFFICER, this.matched ? 'That matches the original.' : 'You missed your own greeting.'];
        if (p === 'vote') return [PILOT, this.age < 3.5 ? 'We’re practically family.' : 'I already packed our toothbrush.'];
        if (p === 'verdict') return [OFFICER, endings[this.result][1]];
        if (p === 'farewell') return [PILOT, endings[this.result][2]];
        return beats[p]?.slice(1,3) || [SYSTEM, ''];
    }
}

module.exports = { Inspection, LABELS, endings, matches, outcome, MEMORY_SECONDS, VOTE_SECONDS };
