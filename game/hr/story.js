'use strict';
const { GestureGate, LABELS } = require('../inspection/gestures');
const chapters = [
    'The Application',
    'First Contact',
    'Human Resources',
    'Employee Training',
    'The Interview',
    'Performance Review',
];
const lessons = {
    smile: [
        'Teeth',
        'Three rows. One for each meal. Magnificent.',
        'One row on top, one below.',
        'Perfect. Very approachable.',
        'Two tidy rows',
        'Three rows of teeth',
    ],
    tilt: [
        'Neck',
        'It comes off! Do you take yours off at night?',
        'Attach it, please.',
        'Only on weekdays.',
        'Head secured',
        'Detachable head',
    ],
    open: [
        'Mouth',
        'How far does yours open? I have reached my equator.',
        'Stop at the cheeks.',
        'A little wider.',
        'Normal jaw',
        'Split jaw',
    ],
    close: [
        'Eyelids',
        'I removed the eyes. When do they grow back?',
        'Keep them. Just lower the lids.',
        'Keep four spares.',
        'Two working eyelids',
        'Four backup eyes',
    ],
};
const films = {
    hive: 'I started with Alien. Two mouths. I could answer two interview questions at once.',
    visitor: 'In Paul, this means peace. I practiced for a week. I had to grow fingers first.',
    beacon: 'I watched E.T. He got a glowing finger and a ride home. I got a very large phone bill.',
    retro: 'Mars Attacks! gave me the flying saucer. Do you validate parking?',
    agent: 'In Men in Black, these glasses make people forget things. I forget which button does it.',
    orbit: 'I studied the little pilot in Men in Black. Where do you buy the rest of the human?',
};
const looks = {
    hive: 'Double jaw',
    visitor: 'Green visitor',
    beacon: 'Glow finger',
    retro: 'Flying saucer',
    agent: 'Secret agent',
    orbit: 'Pocket pilot',
};
const endings = {
    colleague: ['Internal transfer', 'The recruiter slips Zek a spare pair of eyelids and an employee badge.'],
    consultant: ['You’re hired', 'Zek gets a referral bonus. You get the paper route.'],
    corporate: [
        'Corporate alien',
        'The Moon becomes our first international branch. Accounting is still working on the mileage.',
    ],
    exposed: ['Exposed', 'Your candidate appears to be six smaller candidates in a tie.'],
    manager: ['Overqualified', 'Regional Manager. Zek immediately schedules a meeting to discuss meetings.'],
    hired: ['Hired', 'Junior Sales Representative. His first purchase is a mug that says World’s Best Human.'],
    rejected: ['Rejected', 'We have elected to pursue candidates with more experience in the same body.'],
};
const reactions = {
    hired: [
        'You start Monday. Please bring the same face.',
        'Monday. I’ve watched nine seasons and I finally get a Monday.',
    ],
    manager: [
        'You got my job. Wonderful. I can finally go home.',
        'My first decision as manager is to cancel this meeting.',
    ],
    colleague: [
        'Welcome to the night shift. We let the spare eyes out after six.',
        'I knew there was a reason I liked this planet.',
    ],
    consultant: [
        'Zek, your consultant did all the work. I’m hiring them.',
        'You got the job! Can I borrow your commute?',
    ],
    corporate: [
        'We’ll open a lunar branch. You’re our first hire off Earth.',
        'I’ll tell my mother. She can see the office from our kitchen.',
    ],
    exposed: [
        'That badge needs six emergency contacts. We’ll have to pass.',
        'I should have listed the other five as references.',
    ],
    rejected: [
        'We’ll pass this time. Keep the badge. Security knows about it.',
        'Can we try again? I already bought a mug.',
    ],
};
function decision(a) {
    // Keep the outcome of legacy checkpoint reports without a badge.
    if (a.photo && a.photo !== 'held') return a.repair === 'reveal' ? 'exposed' : 'rejected';
    if (a.fault === 'close' && a.repair === 'cover') return 'colleague';
    if (a.pitch === 'refer') return 'consultant';
    if (a.fault && a.repair === 'reveal') return a.pitch === 'moon' ? 'corporate' : 'exposed';
    if (a.photo && !a.joke && !a.composed && !a.restored) return 'rejected';
    if (a.pitch === 'manage' && a.points >= 4 && a.advice === 'listen') return 'manager';
    return a.photo || a.points >= 2 ? 'hired' : 'rejected';
}
function report(a) {
    const issues = Object.keys(a.body).filter((k) => a.body[k]);
    return {
        result: decision(a),
        grades: [
            Math.min(100, 35 + a.points * 12),
            Math.min(100, 30 + a.points * 10 + (a.advice === 'listen' ? 20 : 0)),
            Math.max(
                0,
                100 -
                    (a.photo && a.photo !== 'held' ? 45 : 0) -
                    issues.length * 17 -
                    (a.repair === 'reveal' ? 32 : 0),
            ),
        ],
        notes: [
            ...(a.photo
                ? [
                      {
                          held: 'Held a smile independently for the badge.',
                          missing: 'No smile reached the badge camera.',
                          slipped: 'The disguise slipped at the flash.',
                      }[a.photo],
                  ]
                : []),
            a.fault
                ? lessons[a.fault][5] +
                  ' on camera. ' +
                  ({
                      cover: 'Called it a webcam filter.',
                      reveal: 'Declared extraterrestrial origin.',
                      fix: 'Restored the disguise.',
                  }[a.repair] || '')
                : 'The disguise survived the interview.',
            a.advice === 'listen'
                ? 'Waited for the interviewer to finish.'
                : 'Introduced himself as the interviewer’s superior.',
            a.early
                ? 'Smiled before the punchline.'
                : a.joke
                  ? 'Smiled at a paper joke. Excellent client service.'
                  : 'Declined to encourage the paper joke.',
            a.composed
                ? 'Kept a straight face during the private channel incident.'
                : 'The private channel incident was visible.',
            {
                refer: 'Recommended his consultant.',
                moon: 'Proposed selling paper on the Moon.',
                manage: 'Applied for my job.',
            }[a.pitch],
        ],
    };
}
const Z = 'Dr. Zek',
    H = 'Robin · Personnel',
    P = 'Zek · Private line',
    S = 'Meeting assistant';
// Only conversational lines advance themselves. Decisions, consent and challenge starts wait.
const automatic = new Set(
    'mute light hello rating cinema film eyes count paper noted notes heart support greet rehearse polite result double replay welcome intro reaction answer sync stuck joked fault cover family five skin sell secret wink verdict thanks'.split(
        ' ',
    ),
);
function dialogue(g) {
    const a = g.data,
        k = g.pending,
        l = lessons[k] || [],
        f = g.film;
    const choice = (text, ...buttons) => [Z, text, buttons];
    const next = (text, button = 'Continue', speaker = Z) => [speaker, text, [button]];
    switch (g.phase) {
        case 'dark':
            return next('Can you hear me?', 'I can hear you.');
        case 'mute':
            return next(
                g.blinkAt != null
                    ? 'You blinked. I tried it. I’m two eyes behind. Am I muted?'
                    : 'I think I’m muted. Am I muted?',
                'Your camera is dark.',
            );
        case 'light':
            return next('Oh. My lights.', 'Turn them on');
        case 'hello':
            return next(
                'I’m Dr. Zek. I have a job interview on Earth. I need to pass for human.',
                'What are you wearing?',
            );
        case 'paper':
            return next(
                'I studied The Office for nine seasons. The Mentalist was my psychology degree.',
                'You know those are shows, right?',
            );
        case 'rate':
            return choice('On a scale of one to ten, how human do I look?', '1 / 10', '0 / 10', 'Nice tie.');
        case 'rating':
            return next(
                [
                    'One! So there’s a resemblance.',
                    'That was not on the scale.',
                    'Thank you. It took me an hour to swallow it.',
                ][a.rating],
                'What else have you got?',
            );
        case 'cinema':
            return next(
                'I borrowed three faces from your movies. Tilt your head to pick one, or watch all three.',
                'Show me the films',
            );
        case 'film':
            return next(
                films[f],
                {
                    hive: 'Too many mouths.',
                    visitor: 'Nice fingers.',
                    beacon: 'Put the phone down.',
                    retro: 'No parking.',
                    agent: 'I remember everything.',
                    orbit: 'You need a bigger suit.',
                }[f],
            );
        case 'pick':
            return choice(
                'Which one should I wear while you teach me?',
                ...g.reel.map((key) => looks[key]),
                'Show the other three',
                'Just be yourself',
            );
        case 'eyes':
            return next('Wait. Just two eyes? Let me adjust.', 'Show me');
        case 'count':
            return next(
                'I came from behind your Moon to sell paper in Scranton. Help me build a face.',
                'Where are you calling from?',
            );
        case 'discover':
            return [
                Z,
                g.notice || 'Do something with your face. I’ll build whatever moves.',
                ['Show an example'],
            ];
        case 'lesson':
            return choice(l[1], l[2], l[3], 'Try again');
        case 'noted':
            return next(
                a.body[k]
                    ? 'Written down in permanent ink. This had better be right.'
                    : 'Fixed. I’ll remember that when it matters.',
                g.remaining.length ? 'Keep teaching' : 'Test the finished body',
            );
        case 'mirror':
            return choice(
                'Before we go any further… what happens if I try everything at once?',
                'That’s enough practice',
                'Revise a feature',
                'Test my disguises',
            );
        case 'feature':
            return [Z, 'What should I change?', ['Teeth', 'Neck', 'Mouth', 'Eyelids', 'Never mind']];
        case 'wardrobe':
            return choice(films[f], 'Next look', 'Back to the mirror');
        case 'notes':
            return next('Robin from Personnel just called. They want to interview me on video.');
        case 'heart':
            return next(
                'Everyone back home thinks it’s ridiculous. I just want someone to save me a seat at lunch.',
                'Go on',
            );
        case 'dream':
            return choice(
                'Have you ever wanted something that made absolutely no sense to anyone else?',
                'All the time.',
                'I applied for this job.',
            );
        case 'support':
            return next(
                a.kind
                    ? 'Then you understand. Most people just ask about the fuel.'
                    : 'Fair. Neither of us has read our contract.',
                'Let’s practice',
            );
        case 'greet':
            return next('Hello, subordinate. I look forward to replacing you. How was that?', 'Give advice');
        case 'advice':
            return choice('What do I do after saying hello?', 'Listen. Let them finish.', 'Establish dominance.');
        case 'rehearse':
            return next(
                a.advice === 'listen'
                    ? 'Hello. I’m Zek. … I’m listening very hard.'
                    : 'Hello. I have measured your desk. It will fit my things.',
                'Practice a joke',
            );
        case 'polite':
            return next('They take a photo for the employee badge. I can start a smile. Stopping is harder.');
        case 'release':
            return next(
                'Smile once. Let go when my tie lights up. I’ll try to stop with you.',
                'Use a demonstration',
            );
        case 'result':
            return next(
                g.releaseTime == null
                    ? 'I’ll write down “remember to stop.”'
                    : g.releaseTime < 1.5
                      ? 'Oh! A smile has an off switch. Marvelous.'
                      : 'That was a very long time to be friendly.',
                'Continue',
            );
        case 'import':
            return choice(
                'Wait. I just found a button marked “Import reference”.',
                g.sim ? 'Import demo portrait' : 'Allow temporary replay',
                'Keep the avatar',
            );
        case 'record':
            return next(
                'Look straight ahead, relax, then give me a smile. I’ll borrow just that moment.',
                'Cancel and use avatar',
            );
        case 'double':
            return next('You can stop smiling now. Watch me.', 'Watch him smile');
        case 'replay':
            return next('Oh. We could have done that from the beginning. I’m keeping the tie.', 'Open calendar');
        case 'meeting':
            return next(
                'Stationery & Co. • Junior Sales Representative • Robin is waiting in the meeting room.',
                'Join interview',
                S,
            );
        case 'welcome':
            return next(
                'You’re my fourteenth interview today. Can we keep this under one geological era?',
                'Let Zek introduce himself',
                H,
            );
        case 'intro':
            return next(
                a.advice === 'listen'
                    ? 'Hello. I’m Zek. Thank you for your time.'
                    : 'Hello, subordinate. How soon can you clear your desk?',
            );
        case 'reaction':
            return next(
                a.advice === 'listen'
                    ? 'Thank you. Finally someone who lets me finish.'
                    : 'I’ll make a note of that. In pen.',
                'Continue',
                H,
            );
        case 'excel':
            return [
                H,
                'I don’t care where you’re from. Can you use Excel?',
                ['Offer to learn', 'Claim you invented it'],
            ];
        case 'answer':
            return next(
                a.excel
                    ? 'I’m a beginner. I taught myself English. How many alphabets does Excel have?'
                    : 'Yes. Your people have been using my spreadsheet for centuries.',
            );
        case 'sync':
            return next('I’ll link our faces. Tilt your head to check the connection.', 'Enable facial sync', P);
        case 'test':
            return next('Tilt your head. See? We move together.', 'Use a demonstration', P);
        case 'stuck':
            return next(
                'Wonderful. Now I just… Oh. The off switch is on the back of my head.',
                'What do you need?',
                P,
            );
        case 'cue':
            return next(
                'Robin tells a terrible joke. Wait for the punchline, then smile.',
                'Ready for the joke',
                P,
            );
        case 'joke':
            return [H, g.age < 2 ? 'I used to hate paper…' : 'Then I turned over a new leaf.', []];
        case 'joked':
            return next(
                a.early
                    ? 'I hadn’t got to the punchline yet.'
                    : a.joke
                      ? 'You smiled. Nobody ever does that.'
                      : 'Right. Moving on.',
                'Continue',
                H,
            );
        case 'fault':
            return next(
                a.fault
                    ? 'Your camera just did something I don’t think cameras do.'
                    : 'Your connection seems surprisingly stable for a satellite call.',
                'Continue',
                H,
            );
        case 'repair':
            return [
                P,
                'The disguise is slipping. What do I tell Robin?',
                ['Blame a webcam filter', 'Restore the disguise', 'Admit you’re an alien'],
            ];
        case 'cover':
            return next(
                {
                    cover: 'It’s a filter. The free trial has been rather aggressive.',
                    fix: 'Sorry. Technical difficulty. I’ve put everything back.',
                    reveal: 'I’m an extraterrestrial. My references are a little far away.',
                }[a.repair],
            );
        case 'restore':
            return next(
                'Help me reset the disguise. ' +
                    {
                        tilt: 'Tilt your head to hook mine back on.',
                        smile: 'Smile so I can count the teeth.',
                        open: 'Open your mouth to realign the seam.',
                        close: 'Close your eyes to tuck the spares away.',
                    }[a.fault],
                'Give up and blame a filter',
                P,
            );
        case 'family':
            return next('We consider ourselves a family here.', 'Open private line', H);
        case 'warn':
            return next('Keep a straight face. Robin can still see us.', 'Hold a straight face', P);
        case 'straight':
            return [P, g.age < 2 ? '… Are we being adopted?' : 'Do I call Robin Mom now?', []];
        case 'five':
            return next(
                a.composed
                    ? 'Good composure. Where do you see yourself in five years?'
                    : 'I saw that smile. Where do you see yourself in five years?',
                'Let Zek answer',
                H,
            );
        case 'skin':
            return next('Ideally, still wearing this skin.', 'Wait for Robin');
        case 'pitch':
            return [
                H,
                'One last question. What could you bring to this company?',
                ['A lunar sales territory', 'Management skills', 'My human consultant'],
            ];
        case 'sell':
            return next(
                {
                    moon: 'Zero trees on the Moon. A completely untapped market.',
                    manage: 'I could chair a meeting about why we have so many meetings.',
                    refer: 'My consultant. They did the whole interview. You should hire them.',
                }[a.pitch],
            );
        case 'brief':
            return next(
                'Last test. Lend Zek a smile, then relax. He has to hold it on his own for the badge.',
                'Start photo · 8 seconds',
                S,
            );
        case 'photo':
            return [
                P,
                !g.copied
                    ? 'Lend me a smile. Hold it until I copy you.'
                    : !g.ready
                      ? 'Too many teeth! Relax your mouth. I’ll hold the smile.'
                      : g.age < 5.5
                        ? 'It’s working. Keep your face relaxed.'
                        : 'Quick question. Do I get dental for all three rows?',
                [],
            ];
        case 'secret':
            return next(
                a.photo === 'held'
                    ? 'You held that smile all by yourself.'
                    : a.photo === 'missing'
                      ? 'You missed the smile. We got your other four eyes, though.'
                      : 'We may need a wider badge for those teeth.',
                'See badge',
                H,
            );
        case 'proof':
            return [H, 'We have time for one more shot. Keep this one?', ['Keep this photo', 'Retake photo']];
        case 'wink':
            return next(
                'Relax. My first photo was worse. Twelve years here and they still think I’m from Ohio.',
                'Continue',
                H,
            );
        case 'verdict':
            return next(
                a.photo === 'held' && decision(a) === 'rejected'
                    ? 'Fine photo. But you missed both cues and left the disguise broken. We’ll pass.'
                    : reactions[decision(a)][0],
                'Continue',
                H,
            );
        case 'thanks':
            return next(reactions[decision(a)][1]);
        case 'bye':
            return next(
                'Your fee was 150. I sent 150 sheets of paper. Did you mean dollars?',
                'Read performance review',
            );
        default:
            throw Error('Unknown call phase ' + g.phase);
    }
}
const flow =
    'dark mute light hello rate rating cinema film pick eyes count paper discover lesson noted mirror feature wardrobe notes heart dream support greet advice rehearse polite release result import record double replay meeting welcome intro reaction excel answer sync test stuck cue joke joked fault repair restore cover family warn straight five skin pitch sell brief photo secret proof wink verdict thanks bye end'.split(
        ' ',
    );
const starts = ['apply', 'dark', 'discover', 'notes', 'welcome', 'end'];
const at = (p, start) => flow.indexOf(p) >= flow.indexOf(start);
class Call {
    constructor(chapter = 1, data = {}, sim = true, rotation = 0) {
        this.sim = sim;
        this.data = { points: 0, ...data, body: { ...data.body } };
        this.clock = 0;
        this.gate = new GestureGate();
        this.rotation = rotation;
        this.costume = 0;
        this.go(starts[chapter]);
    }
    get remaining() {
        return Object.keys(lessons).filter((k) => !(k in this.data.body));
    }
    get establishing() {
        return this.phase === 'dark' && this.age < 3.6;
    }
    get transitioning() {
        return (
            this.establishing ||
            (this.phase === 'film' && this.age < 0.85) ||
            (this.phase === 'secret' && this.age < 0.75) ||
            (this.phase === 'hello' && this.age < 1.65)
        );
    }
    get reel() {
        return Object.keys(films).slice(this.rotation, this.rotation + 3);
    }
    get film() {
        return Object.keys(films)[(this.costume + this.rotation) % 6];
    }
    get chapter() {
        return starts.reduce((c, start, i) => (i && at(this.phase, start) ? i : c), 0);
    }
    get glitch() {
        const p = this.phase;
        if (p === 'photo' && this.copied && !this.ready) return 'smile';
        if (p === 'secret' && this.data.photo !== 'held') return this.copied ? 'smile' : 'close';
        if (['fault', 'repair', 'restore'].includes(p) || (p === 'cover' && this.data.repair === 'reveal'))
            return this.data.fault;
        return null;
    }
    get autoDelay() {
        if (!automatic.has(this.phase)) return 0;
        return Math.max(2.4, dialogue(this)[1].length / 16 + 0.8);
    }
    get duration() {
        if (this.phase === 'photo') return 8 + (this.photoGrace || 0);
        return this.phase === 'joke' ? 6 : this.phase === 'straight' ? 5 : 0;
    }
    go(p) {
        if (p === 'photo') {
            this.copied = this.ready = false;
            this.strain = 0;
            this.photoGrace = 0;
        }
        this.phase = p;
        this.age = 0;
        this.notice = '';
        this.gate.reset();
        this.hold = 0;
        this.lit = null;
    }
    pause() {
        if (this.phase === 'photo') {
            // Give the player time to re-establish a neutral pose after reacquiring tracking.
            this.ready = false;
            this.strain = 0;
            this.photoGrace = Math.max(0, this.age + 1 - 8);
        }
        this.eyeState = undefined;
        this.eyeHold = 0;
        this.paused = true;
        this.lit = null;
        this.gate.reset();
        this.hold = 0;
    }
    sample(r, t) {
        const dt = this.last == null ? 0 : t - this.last;
        this.last = t;
        if (!r || dt > 0.25 || dt < 0) {
            this.pause();
            return;
        }
        const step = this.paused ? 0 : dt;
        this.paused = false;
        this.clock += step;
        this.age += step;
        this.reading = r;
        if (r.gesture === 'tilt') this.tiltSide = Math.sign(r.angle || 1);
        if (this.phase === 'discover' && r.gesture === 'smile')
            this.grin = Math.min(1.5, Math.max(0.55, r.size / 75));
        if (this.phase === 'dark' && !this.establishing) {
            // Recover a missed blink event from a continuous open → closed → open sequence.
            const reopened = this.eyeState === 'closed' && !r.closed;
            if (!r.closed) this.eyeState = 'open';
            else if (this.eyeState === 'open') this.eyeState = 'closed';
            if (r.blink || reopened) {
                this.blinkAt = this.clock + 0.45;
                this.go('mute');
                return;
            }
        }
        const p = this.phase;
        if (!this.manual && automatic.has(p) && this.age >= this.autoDelay) {
            this.action();
            return;
        }
        if (p === 'photo') {
            if (!this.copied) {
                this.hold = r.smiling ? this.hold + step : 0;
                if (this.hold >= 0.4) {
                    this.copied = true;
                    this.hold = 0;
                }
            } else {
                // Eye blinks are irrelevant to releasing a smile. Debounce a stray mouth sample.
                const relaxed = !r.smiling && r.gesture !== 'open';
                this.strain = relaxed ? 0 : this.strain + step;
                if (!this.ready || this.strain >= 0.16) {
                    this.hold = relaxed ? this.hold + step : 0;
                    this.ready = this.hold >= 0.35;
                }
            }
            if (this.age >= this.duration) {
                this.data.photo = this.ready ? 'held' : this.copied ? 'slipped' : 'missing';
                this.go('secret');
            }
            return;
        }
        if (at(p, 'test') && !at(p, 'fault')) {
            // A natural blink should not accidentally select the spare-eyes ending.
            this.eyeHold = r.gesture === 'close' ? (this.eyeHold || 0) + step : 0;
            if (this.data.body[r.gesture] && (r.gesture !== 'close' || this.eyeHold >= 0.46))
                this.trigger = r.gesture;
        }
        if (this.duration) {
            if (p === 'joke' && this.age < 2) {
                this.hold = r.smiling ? this.hold + step : 0;
                if (this.hold >= 0.4) this.data.early = true;
                return;
            }
            if (p === 'joke' && this.age - step < 2) this.hold = 0;
            this.hold = r.smiling ? this.hold + step : 0;
            if (this.hold >= 0.4 || this.age >= this.duration) {
                const yes = this.hold >= 0.4,
                    a = this.data;
                if (p === 'joke') {
                    a.joke = yes && !a.early;
                    if (a.joke) a.points++;
                    this.go('joked');
                } else {
                    a.composed = !yes;
                    if (!yes) a.points++;
                    this.go('five');
                }
            }
            return;
        }
        if (p === 'release' && this.lit != null) {
            if (!r.gesture) {
                this.hold += step;
                if (this.hold > 0.18) {
                    this.releaseTime = this.age - this.lit;
                    this.go('result');
                }
            } else this.hold = 0;
            return;
        }
        const move = this.gate.update(r.gesture, step);
        if (!move) return;
        if (p === 'film' && move === 'tilt') {
            this.data.look = this.film;
            this.go('eyes');
            return;
        }
        if (p === 'discover') {
            if (!this.remaining.includes(move)) {
                this.notice = 'Already in my notes. Show me something else.';
                return;
            }
            this.learn(move);
        }

        if (p === 'release' && move === 'smile') this.lit = this.age;
        if (p === 'restore' && move === this.data.fault) {
            this.data.restored = true;
            this.go('cover');
        }

        if (p === 'test' && move === 'tilt') this.go('stuck');
        if (p === 'record' && move === 'smile') this.go('double');
    }
    learn(k) {
        this.pending = k;
        this.go('lesson');
    }
    action(i = 0) {
        if (this.paused || this.transitioning || this.phase === 'end' || !dialogue(this)[2][i]) return;
        const a = this.data,
            p = this.phase;
        let dest = flow[flow.indexOf(p) + 1];
        if (p === 'rate') a.rating = i;
        if (p === 'film' && ++this.costume < 3) dest = 'film';
        if (p === 'pick') {
            if (i === 3) {
                this.rotation = this.rotation === 0 ? 3 : 0;
                this.costume = 0;
                dest = 'film';
            } else a.look = this.reel[i] || 'slime';
        }
        if (p === 'discover') {
            this.learn(this.remaining[0]);
            return;
        }
        if (p === 'lesson') {
            if (i === 2) dest = this.revising ? 'mirror' : 'discover';
            else a.body[this.pending] = i === 1;
            this.revising = false;
        }
        if (p === 'noted' && this.remaining.length) dest = 'discover';
        if (p === 'mirror') dest = ['notes', 'feature', 'wardrobe'][i];
        if (p === 'feature') {
            if (i === 4) dest = 'mirror';
            else {
                this.pending = Object.keys(lessons)[i];
                this.revising = true;
                dest = 'lesson';
            }
        }
        if (p === 'wardrobe') {
            if (i === 0) {
                this.costume = (this.costume + 1) % 6;
                dest = 'wardrobe';
            } else dest = 'mirror';
        }
        if (p === 'dream') a.kind = i === 0;
        if (p === 'advice') {
            a.advice = i ? 'dominate' : 'listen';
            if (!i) a.points++;
        }
        if (p === 'import') {
            this.reference = i === 0;
            if (!this.reference || this.sim) dest = 'double';
        }
        if (p === 'record') this.reference = false;
        if (p === 'excel') {
            a.excel = i === 0;
            if (!i) a.points++;
        }
        if (p === 'joked') a.fault = this.trigger || (a.joke ? 'smile' : 'tilt');
        if (p === 'restore') a.repair = 'cover';
        if (p === 'repair') {
            a.repair = ['cover', 'fix', 'reveal'][i];
            if (i !== 1) dest = 'cover';
        }
        if (p === 'secret' && (a.photo === 'held' || this.retake)) dest = 'wink';
        if (p === 'proof' && i === 1) {
            this.retake = true;
            delete a.photo;
            dest = 'photo';
        }
        if (p === 'pitch') a.pitch = ['moon', 'manage', 'refer'][i];

        this.go(dest);
    }
}
module.exports = { looks, Call, chapters, dialogue, lessons, report, decision, endings, LABELS, at, flow };
