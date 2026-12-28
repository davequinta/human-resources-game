'use strict';
const { Scene } = require('../scene-3d');
const { Effects } = require('../effects');
const { Reader } = require('../inspection/gestures');
const { landmarks } = require('../inspection/simulation');
const { measureMouth } = require('../smile');
const { Zek, direction } = require('./zek');
const { looks, Call, dialogue, chapters, at, LABELS, lessons, decision, endings } = require('./story');
const { portrait } = require('./avatar');
const { Replay } = require('./portraits');
const { load, desktop, checkpoint, settings, notes, toggle } = require('./desktop');
const camera = typeof SIMULATED_BUILD !== 'undefined' && SIMULATED_BUILD ? null : require('../face');
const $ = (id) => document.getElementById(id);
const now = () => performance.now() / 1000;
const state = load();
const sounds = new Effects();
const open = desktop(state, camera, start);
const keys = { Space: 'smile', KeyT: 'tilt', KeyO: 'open', KeyB: 'close' };
let scene, active, held;
let quitting = false;
const drains = new Set();
window.game?.onCloseCall?.(async () => {
    quitting = true;
    if (active) await stop(active);
    await Promise.allSettled([...drains]);
});
function text(id, value) {
    const target = $(id);
    if (target.textContent !== value) target.textContent = value;
}
function hold(move) {
    held = move;
    for (const b of $('keys').children) b.classList.toggle('held', b.dataset.move === held);
}
for (const [key, move] of Object.entries(keys)) {
    const b = document.createElement('button');
    b.textContent = LABELS[move] + ' · ' + key.replace('Key', '');
    b.dataset.move = move;
    b.onpointerdown = (e) => {
        b.setPointerCapture(e.pointerId);
        hold(move);
    };
    b.onpointercancel =
        b.onpointerup =
        b.onlostpointercapture =
            () => {
                if (held === move) hold(null);
            };
    $('keys').append(b);
}
for (const event of ['keydown', 'keyup'])
    window.addEventListener(event, (e) => {
        const move = keys[e.code];
        if (!move || !active?.g.sim || $('dialog').open || e.altKey || e.ctrlKey || e.metaKey) return;
        e.preventDefault();
        if (event === 'keydown' && !e.repeat) hold(move);
        if (event === 'keyup' && held === move) hold(null);
    });
window.addEventListener('blur', () => hold(null));
function sound(id, ...args) {
    if (!state.muted) sounds.play(id, ...args);
}
function popup(name) {
    if (!active) return open(name);
    hold(null);
    active.g.pause();
    $('subject').textContent = name;
    $('detail').innerHTML = name === 'Settings' ? settings(state, true) : notes(active.g.data);
    if (!$('dialog').open) $('dialog').showModal();
}
$('notes').onclick = () => popup('Field Notes');
$('settings').onclick = () => popup('Settings');
$('detail').onclick = (e) => {
    const id = e.target.dataset.id;
    if (id === 'sound' || id === 'motion') {
        toggle(state, id);
        scene.motion.calm = state.calm;
        if (state.muted) sounds.update(null, now(), 0);
        popup('Settings');
    }
};
$('close').onclick = () => $('dialog').close();
$('dialog').onclose = () => {
    if (active) active.started = now();
};
function clearCopy(session) {
    session.clip.clear();
    session.g.reference = false;
    $('double').width = 640;
    $('discard').hidden = true;
}
$('discard').onclick = () => {
    if (!active) return;
    clearCopy(active);
    if (active.g.phase === 'record') active.g.go('double');
};
async function stop(session, complete = false, error = '') {
    if (active !== session) return;
    active = null;
    hold(null);
    $('actions').replaceChildren();
    scene.reset();
    if ($('dialog').open) $('dialog').close();
    sounds.update(null, now(), 0);
    clearCopy(session);
    $('video').srcObject = null;
    const closed = session.device?.stop();
    if (closed) drains.add(closed);
    if (complete) {
        checkpoint(state, 5, session.g.data);
        open('Performance Review');
    } else if (error) {
        open('Video Call', session.chapter);
        $('error').textContent = error;
    } else open('Calendar');
    try {
        await closed;
    } finally {
        drains.delete(closed);
    }
}
$('leave').onclick = () => {
    if (active) stop(active);
};
window.addEventListener('beforeunload', () => {
    if (active) {
        clearCopy(active);
        active.device?.stop();
    }
});
function input(session, points, happy, t) {
    if (session !== active || $('dialog').open || document.hidden) return;
    const g = session.g;
    const r = session.reader.read(points, happy, t);
    if (r) {
        session.fresh = t;
        r.blink = !g.paused && !g.establishing && session.blinkAt != null && t - session.blinkAt <= 0.25;
        session.blinkAt = null;
        if (!g.ratio) g.ratio = Math.max(0.82, Math.min(1.18, measureMouth(points).width / 0.55));
        if (g.phase === 'record' && g.reference && !g.sim) {
            if (g.paused || t - g.last > 0.25) session.clip.clear();
            session.clip.grab($('video'), g.age);
        }
    } else if (g.phase === 'record') session.clip.clear();
    g.sample(r, t);
}
async function start(chapter, sim, id) {
    if (active || quitting) return;
    $('desktop').hidden = true;
    $('call').hidden = false;
    $('office').hidden = $('double').hidden = $('discard').hidden = true;
    $('avatar').hidden = !sim;
    $('video').hidden = sim;
    $('keys').hidden = !sim;
    $('mode').textContent = sim ? 'Simulated · No camera' : 'Live · SmartSpectra';
    try {
        if (!scene) scene = new Scene($('scene'), state.calm, Zek, 0);
    } catch (err) {
        open('Video Call', chapter);
        $('error').textContent = 'WebGL could not start. ' + err.message;
        return;
    }
    scene.motion.calm = state.calm;
    scene.reset();
    sounds.unlock();
    const g = new Call(chapter, state.checkpoints[chapter], sim, state.rotation);
    const session = (active = {
        g,
        chapter,
        reader: new Reader(),
        // The first live start can be slow: macOS asks for the camera and the SDK gets its models.
        connecting: !sim,
        started: now(),
        lastInput: -Infinity,
        clip: new Replay(),
    });
    g.pause();
    render(session);
    if (sim) return;
    session.device = new camera.FaceReader({
        onLandmarks: (points, happy) => input(session, points, happy, now()),
        onBlink: () => {
            if (!g.paused && !g.establishing && !document.hidden && !$('dialog').open) session.blinkAt = now();
        },
        onHint: (text) => {
            session.hint = text;
        },
        onError: (e) => stop(session, false, camera.describe(e)),
    });
    try {
        await session.device.start(id, $('video'));
        session.connecting = false;
        session.started = now();
    } catch (err) {
        stop(session, false, camera.describe(err));
    }
}
$('pace').onclick = () => {
    if (!active?.g.autoDelay) return;
    active.g.manual = !active.g.manual;
    render(active);
};
$('next').onclick = () => {
    if (!active?.g.autoDelay) return;
    active.g.action();
    render(active);
};
function hint(g) {
    const p = g.phase;
    if (p === 'discover')
        return (
            (g.gate.armed ? 'Hold for half a second • ' : 'Relax between moves • ') +
            g.remaining.map((k) => LABELS[k]).join(' / ')
        );
    if (p === 'lesson') return lessons[g.pending][0] + ' • Choose what Zek will keep for the interview.';
    if (p === 'import')
        return g.sim
            ? 'Demo portrait only. No camera.'
            : 'Optional. Zek replays up to 24 frames, then mirrors you live. In memory only. Forget anytime or leave to clear.';
    if (p === 'record') return 'Recording in memory • Relax first, then hold a smile.';
    if (p === 'double') return 'Relax your face. Your preview is at the bottom right.';
    if (p === 'release') return g.lit == null ? 'Hold a smile until the tie lights up.' : 'Now relax your mouth.';
    if (p === 'proof')
        return g.data.photo === 'missing'
            ? 'Start with a smile. Wait for Zek to copy it.'
            : 'Relax your mouth and keep still until the flash.';
    if (p === 'restore') return LABELS[g.data.fault] + ' • Hold briefly to reset the disguise.';
    if (p === 'brief') return 'Hold still until the flash. Only Zek appears on the badge.';
    if (p === 'photo')
        return !g.copied
            ? 'Hold a smile for 0.4 seconds.'
            : g.ready
              ? 'Keep still until the flash.'
              : 'Release the smile. Relax your face.';
    if (p === 'repair') return 'Fix it with a gesture, cover it up or tell Robin the truth.';
    if (p === 'bye') return 'Consulting fee paid in full • 150 sheets • Postage due.';
    if (p === 'joke')
        return g.age < 2 ? 'Wait for the punchline…' : 'Now smile and hold briefly to encourage Robin.';
    if (p === 'straight') return 'Stay relaxed. Any sustained smile will show on the call.';
    if (p === 'test') return 'Try a head tilt. Zek is linked to your face.';
    if (p === 'fault' && g.data.fault) return 'Disguise failure • ' + lessons[g.data.fault][5];
    if (p === 'film') return 'Tilt to wear this one  /  ' + (g.costume + 1) + ' of 3  •  ' + looks[g.film];
    if (p === 'dark') return 'Blink once for yes, or click below. No microphone needed.';

    if (p === 'mirror' || p === 'wardrobe')
        return 'Free practice • Smile, tilt, open your mouth or close your eyes. No time limit.';
    if (p === 'meeting') return 'Calendar • A fictional meeting. No one else receives this feed.';
    return '';
}
// Never sample the player video or replay canvas for the ID. In the last act
// the local synthetic actor takes over, even if the player opted into replay.
function badge(session, source) {
    const g = session.g;
    if (g.phase !== 'secret' || session.printed || g.age < 0.55) return;
    const target = $('headshot'),
        c = target.getContext('2d');
    const scale = Math.max(target.width / source.width, target.height / source.height);
    const w = source.width * scale,
        h = source.height * scale;
    c.drawImage(source, (target.width - w) / 2, (target.height - h) / 2, w, h);
    session.printed = true;
    $('badge').hidden = false;
    if (!state.calm)
        $('badge').animate(
            [
                { opacity: 0, transform: 'translateY(-12%)' },
                { opacity: 1, transform: 'none' },
            ],
            { duration: 240 },
        );
}
function feedback(g) {
    const a = g.data;
    switch (g.phase) {
        case 'joke':
            return g.age < 2 ? (a.early ? 'Too early!' : 'Wait…') : 'Smile now';
        case 'joked':
            return a.joke ? '✓ On cue' : 'Missed cue';
        case 'straight':
            return 'Keep a straight face';
        case 'five':
            return a.composed ? '✓ Kept it together' : 'Smile spotted';
        case 'photo':
            return (
                (!g.copied ? '1  Smile' : !g.ready ? '2  Relax' : '✓ Hold still') +
                '  /  ' +
                Math.ceil(g.duration - g.age)
            );
        case 'cover':
            return a.restored ? '✓ Disguise restored' : '';
        default:
            return '';
    }
}
function render(session) {
    const g = session.g,
        p = g.phase;
    if (p === 'end') {
        stop(session, true);
        return;
    }
    if ((session.chapter !== g.chapter || !session.saved) && session.fresh) {
        session.chapter = g.chapter;
        session.saved = true;
        for (const n of Object.keys(state.checkpoints)) if (+n > session.chapter) delete state.checkpoints[n];
        checkpoint(state, session.chapter, g.data);
    }
    const [speaker, line, choices] = dialogue(g);
    const mark = p + g.costume;
    const pace = g.autoDelay;
    $('advance').hidden = !pace;
    $('actions').hidden = !!pace || !choices.length;
    if (['discover', 'release', 'test'].includes(p)) $('actions').hidden = g.age < 3;
    if (pace) {
        text('pace', g.manual ? 'Resume dialogue' : 'Pause dialogue');
        $('lineTime').hidden = !!g.manual;
        $('lineTime').value = g.age / pace;
        $('next').disabled = g.paused || g.transitioning;
    }
    const cue = feedback(g);
    $('cue').hidden = !cue;
    text('cue', cue);
    $('cue').classList.toggle('good', cue.startsWith('✓'));
    $('badge').hidden = !(session.printed && ['secret', 'proof', 'wink', 'verdict'].includes(p));
    if (at(p, 'secret'))
        text('position', p === 'verdict' ? endings[decision(g.data)][0].toUpperCase() : 'BADGE PROOF');
    $('call').classList.toggle('establishing', g.establishing && !g.paused);
    $('call').classList.toggle('noLight', ['dark', 'mute', 'light'].includes(p));
    $('call').classList.toggle('cinema', p === 'film' || p === 'wardrobe');
    if (session.mark !== mark) {
        session.mark = mark;
        session.startedLine = g.clock;
        $('actions').replaceChildren(
            ...choices.map((label, i) => {
                const b = document.createElement('button');
                b.className =
                    choices.length === 1 && !['discover', 'release', 'test'].includes(p) ? 'primary' : '';
                b.textContent = pace ? 'Continue' : label;
                b.onclick = () => {
                    if (active !== session || session.mark !== mark || g.paused) return;
                    if (p === 'record') clearCopy(session);
                    g.action(i);
                    render(session);
                };
                return b;
            }),
        );
        if (p === 'lesson' || p === 'count') sound('pop', 0.4, 0.82);
        if (p === 'meeting' || p === 'noted') sound('clear', 0.23);
        if (['double', 'fault', 'stuck', 'film'].includes(p)) sound('glitch', 0.25);
        if (p === 'film' && !state.calm) {
            $('remote').animate(
                [
                    { filter: 'brightness(.22) blur(8px)' },
                    { filter: 'brightness(1.15) blur(1px)' },
                    { filter: 'none' },
                ],
                { duration: 520 },
            );
        }
        if (p === 'brief' && g.reference) clearCopy(session);
        if (p === 'photo') session.printed = false;
        if (p === 'secret') {
            sound('shut', 0.5);
            if (!state.calm)
                $('remote').animate([{ filter: 'brightness(2)' }, { filter: 'none' }], { duration: 260 });
        }
        if (p === 'verdict') sound('clear', 0.38);
        if (p === 'welcome') sound('shut', 0.24);
        $('chapter').textContent = g.chapter + 1 + ' / ' + chapters[g.chapter];
        $('hint').textContent = hint(g);
        $('speaker').textContent = speaker;
        $('speaker').classList.toggle('private', speaker.includes('Private'));
    }
    if (!session.line || session.line !== line) {
        session.line = line;
        $('line').textContent = line;
    }
    if (['discover', 'release', 'joke', 'photo'].includes(p) && $('hint').textContent !== hint(g))
        $('hint').textContent = hint(g);
    $('signal').hidden = !g.paused;
    if (g.paused)
        text(
            'signal',
            session.hint ||
                (session.connecting
                    ? 'Starting the camera and Presage. The first time takes longer'
                    : session.fresh
                      ? 'Tracking paused · Face the camera to resume'
                      : 'Look straight ahead · Relax your mouth and keep both eyes open'),
        );
    for (const b of $('actions').children) b.disabled = g.paused || g.transitioning;
    const move = g.reading?.gesture;
    text('readout', g.paused ? 'Waiting' : LABELS[move] || 'Ready');
    $('hold').value = g.duration
        ? g.hold / 0.4
        : move && g.gate.armed
          ? g.gate.duration / (move === 'close' ? 0.46 : 0.32)
          : 0;
    $('time').hidden = !g.duration;
    if (g.duration) {
        $('timer').value = 1 - g.age / g.duration;
        $('seconds').textContent = (g.duration - g.age).toFixed(1) + 's';
    }
    const s = direction(g);
    const glitched = g.glitch;
    const borrowed = at(p, 'double') && !glitched;
    const sync = at(p, 'test') && !at(p, 'brief');
    const scanning = p === 'double' && g.age < 1.45 && !state.calm;
    $('office').hidden = g.chapter !== 4;
    $('discard').hidden = !g.reference || g.sim;
    text(
        'name',
        p === 'record'
            ? '● Borrowing smile'
            : glitched
              ? 'Dr. Zek · Signal fault'
              : borrowed
                ? sync
                    ? 'Dr. Zek · Sync on'
                    : g.reference && !g.sim
                      ? 'Dr. Zek · Local replay'
                      : 'Dr. Zek · Avatar'
                : p === 'film' || p === 'wardrobe'
                  ? 'REEL 0' + (g.costume + 1) + ' / ' + looks[g.film]
                  : p === 'dark'
                    ? 'Unknown caller'
                    : 'Dr. Zek · Lunar relay',
    );
    $('double').hidden = !borrowed;
    $('double').style.clipPath = scanning ? 'inset(0 0 ' + 100 * (1 - g.age / 1.45) + '% 0)' : 'none';
    $('scene').hidden = borrowed && !scanning;
    if (scanning) scene.draw(s, g.clock);
    if (!state.muted) {
        sounds.update(s, g.clock, 0);
        if (p === 'release' && g.lit != null && session.light !== g.lit) {
            session.light = g.lit;
            sounds.sweep(360, 720, 0.15, 0.04);
        }
        if (g.duration && session.count !== Math.ceil(g.duration - g.age)) {
            session.count = Math.ceil(g.duration - g.age);
            if (session.count <= 3) sounds.sweep(430, 470, 0.065, 0.023);
        }
    }
    if (g.paused && session.fresh) return;
    const talk = g.clock - session.startedLine < Math.min(5, line.length / 15);
    const acting = { phase: p, age: g.age, calm: state.calm, angle: g.reading?.angle, strength: g.reading?.size };
    if (g.sim) portrait($('avatar'), move, g.clock, false, false, false, acting);
    if (g.chapter === 4)
        portrait(
            $('robin'),
            p === 'joked' && g.data.joke ? 'smile' : null,
            g.clock,
            true,
            p === 'wink',
            talk && speaker.startsWith('Robin'),
            { phase: p, age: g.age, calm: state.calm },
        );
    if (!borrowed) {
        scene.draw(s, g.clock);
        badge(session, $('scene'));
        return;
    }
    const canvas = $('double');
    if (g.reference && !g.sim && !at(p, 'brief')) {
        if (sync && $('video').readyState >= 2) {
            const v = $('video'),
                ctx = canvas.getContext('2d');
            const scale = Math.max(640 / v.videoWidth, 480 / v.videoHeight);
            const w = v.videoWidth * scale,
                h = v.videoHeight * scale;
            ctx.save();
            ctx.translate(640, 0);
            ctx.scale(-1, 1);
            ctx.drawImage(v, (640 - w) / 2, (480 - h) / 2, w, h);
            ctx.restore();
            return;
        }
        const progress = p === 'double' ? 0 : p === 'replay' ? g.age / 1.3 : 0.5 - 0.5 * Math.cos(g.age * 1.9);
        if (session.clip.show(canvas, progress)) return;
    }
    portrait(
        canvas,
        sync || (p === 'photo' && !g.copied)
            ? move
            : (p === 'replay' && g.age > 0.65) ||
                p === 'intro' ||
                (p === 'photo' && g.ready) ||
                (p === 'secret' && g.data.photo === 'held') ||
                (p === 'thanks' && !['rejected', 'exposed'].includes(decision(g.data)))
              ? 'smile'
              : null,
        g.clock,
        false,
        false,
        !sync && p !== 'replay' && talk && speaker === 'Dr. Zek',
        sync ? acting : { phase: p, age: g.age, calm: state.calm },
    );
    badge(session, canvas);
}
function frame() {
    const t = now(),
        sess = active;
    if (sess && !$('dialog').open && !document.hidden) {
        const g = sess.g;
        if (g.sim && t - sess.lastInput >= 1 / 32) {
            sess.lastInput = t;
            input(sess, landmarks(held), held === 'smile' ? 99 : 0, t);
        }
        if (sess.fresh && t - sess.fresh > 0.25) g.pause();
        if (!sess.fresh && !sess.connecting && t - sess.started > 35)
            stop(sess, false, 'No usable readings. Try better lighting or play simulated.');
        else render(sess);
    }
    requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange', () => {
    if (active) {
        active.g.pause();
        active.started = now();
    }
});
function clock() {
    $('clock').textContent = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}
clock();
setInterval(clock, 10000);
open();
requestAnimationFrame(frame);
