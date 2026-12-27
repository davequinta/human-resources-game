'use strict';
const { FaceReader, listCameras, rememberCamera, describe } = require('./face');
const { SmileMeter } = require('./smile');
const { Voice } = require('./voice');
const { ClipPlayer } = require('./clip-player');
const { Call, HungUp } = require('./call');
const { play } = require('./story');
const { typeLines, linesFor, written, BREAK_IN } = require('./terminal');
const { Effects } = require('./effects');
const effects = new Effects();
const { Scene } = require('./scene-3d');

const $ = (id) => document.getElementById(id);
const now = () => performance.now() / 1000;
// A face that blinks out for a moment should not bring up a message.
const NO_FACE_SECONDS = 0.25;
const LOOKING_FOR_FACE = 'Looking for your face';
// Long enough to read "found one" before the dark.
const FOUND_ONE_SECONDS = 0.9;

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const scene = new Scene($('scene'), reducedMotion);
let current = null; // the call in progress: { call, reader, meter, voice, hint, connected, faceAt, onStage }
let callNumber = 0; // full calls so far: each one brings other disguises
let lastPose = null; // how he looked when a finished call ended

function show(screen) {
    document.body.dataset.screen = screen;
}

const TITLES = { danger: 'Danger', hungry: 'Hungry' };

const view = {
    subtitle(text) { $('subtitle').textContent = text; },
    choices(options, pick) {
        $('choices').replaceChildren(...options.map((option) => {
            const button = document.createElement('button');
            button.textContent = option;
            button.addEventListener('click', () => pick(option), { once: true });
            return button;
        }));
    },
};

function showTerminal(text) {
    if ($('terminal').textContent !== text) $('terminal').textContent = text;
}

/** They get into the computer. Only the first time: calling back goes straight to the call. */
async function breakIn() {
    effects.unlock();
    show('breaking-in');
    let skipped = reducedMotion;
    const skip = () => { skipped = true; };
    // Capturing, so the click that took the bait does not count.
    document.addEventListener('click', skip, true);
    document.addEventListener('keydown', skip, true);
    await typeLines(BREAK_IN, showTerminal, { skipped: () => skipped });
    document.removeEventListener('click', skip, true);
    document.removeEventListener('keydown', skip, true);
    ring();
}

function ring() {
    showTerminal(written(BREAK_IN));
    show('ringing');
    effects.ring();
}

function describeNotes({ word, usedButton, sawBlink, scenes }) {
    return [
        `Word: ${word || 'none'}`,
        ...Object.entries(scenes).map(([name, { smiles, highest }]) => `${name}: ${smiles} smiles, biggest ${Math.round(highest)}%`),
        `Saw a blink while counting eyes: ${sawBlink ? 'yes' : 'no'}`,
        `Needed the button: ${usedButton ? 'yes' : 'no'}`,
    ].join('\n');
}

function updateControls(state) {
    const { word, scene, round, signal, tracking, simulated, prompt } = state;
    $('prompt').classList.toggle('message', !!prompt && (scene === 'movie' || (scene === 'contact' && state.pose === 'listening') || (scene === 'first smile' && state.pose === 'startled')));
    if ($('prompt').textContent !== (prompt || '')) $('prompt').textContent = prompt || '';
    $('console').hidden = word !== 'danger' || scene === 'goodbye';
    $('signal').hidden = !word || scene === 'goodbye';
    const level = tracking ? signal || 0 : 0;
    if ($('signal').dataset.level !== String(level)) $('signal').dataset.level = level;
    const labels = word === 'danger' ? ['Clear', 'Alarm', 'Doors', 'Shield']
        : word === 'hungry' ? ['Ready', 'Ration', 'Tray', 'Downpour'] : ['Mouth', 'Small', 'Smile', 'Big smile'];
    const label = simulated ? 'Simulated' : tracking ? labels[level] : 'Waiting';
    if ($('signal-label').textContent !== label) $('signal-label').textContent = label;
    const alert = tracking && word === 'danger' && scene !== 'goodbye' ? level : 0;
    if ($('spill').dataset.alert !== String(alert)) $('spill').dataset.alert = alert;
    $('round').hidden = !round;
    if (round) {
        $('goal').textContent = word === 'danger' ? (round.progress * 3).toFixed(1) + ' / 3 s' : round.count + ' / 3 trays';
        $('progress').hidden = word === 'hungry';
        $('orders').hidden = word !== 'hungry';
        if ($('orders').dataset.count !== String(round.count)) $('orders').dataset.count = round.count;
        $('progress').value = round.progress;
        $('timer').textContent = tracking ? Math.ceil(round.limit - round.elapsed) + 's' : 'Paused';
    }
}

async function answer(replayWord = null) {
    effects.unlock();
    $('signal').hidden = true;
    $('hint').textContent = '';
    $('error').hidden = true;
    const meter = new SmileMeter();
    const voice = new Voice(new ClipPlayer());
    const session = { meter, voice, call: new Call({ meter, view, voice, callNumber }), hint: '', connected: false, faceAt: null, onStage: false, problem: null };
    let finished = false;
    session.reader = new FaceReader({
        onMouth: (mouth) => {
            session.faceAt = now();
            meter.add(mouth, session.faceAt);
        },
        onEyes: points => session.call.eyeReading.add(points, now()),
        onBlink: () => session.call.noticeBlink(),
        onHint: (text) => { session.hint = text; },
        onError: (err) => {
            session.problem = session.problem || err;
            session.call.hangUp();
        },
    });
    current = session;
    session.call.tick(now());
    view.subtitle('');
    view.choices([]);
    const replayEyes = lastPose?.restEyes;
    const replayForm = lastPose?.form;
    lastPose = null;
    show('connecting');
    try {
        const firstFace = session.call.until(() => session.faceAt !== null, 30);
        const started = session.reader.start($('camera-select').value, $('self')).then(() => { session.connected = true; });
        if (!await Promise.race([started.then(() => firstFace), firstFace])) {
            throw new Error('No face found. Check your camera and lighting, then answer again.');
        }
        await session.call.rest(FOUND_ONE_SECONDS);
        scene.reset();
        session.onStage = true;
        show('calling');
        if (!replayWord) callNumber++;
        await play(session.call, replayWord, replayForm, replayEyes);
        if (session.call.ended) throw new HungUp();
        finished = true;
    } catch (err) {
        // Presage can also complain because the player hung up while it was starting.
        if (!(err instanceof HungUp) && !session.call.ended) session.problem = session.problem || err;
    }
    session.call.hangUp();
    current = null;
    $('self').srcObject = null;
    if (session.problem) {
        $('error').textContent = describe(session.problem);
        $('error').hidden = false;
        ring();
    } else {
        if (finished) lastPose = session.call.state;
        else scene.reset();
        $('ended-title').textContent = finished ? `A Smile Means ${TITLES[session.call.state.word]}` : 'Call ended';
        const { word, won } = session.call.state;
        $('retry').hidden = !finished;
        if (finished) $('retry').textContent = 'Retry ' + TITLES[word] + (window.game.simulated ? '' : ' with camera');
        $('outcome').textContent = !finished ? '' : word === 'danger'
            ? (won ? 'He came out. Earth is safe.' : 'Earth is safe. He’s staying in the bubble.')
            : (won ? 'Three trays served. Lunch is on Earth.' : 'All seven kitchens flooded the bridge.');
        $('notes').hidden = !location.search.includes('debug');
        $('notes').open = false;
        $('notes-text').textContent = describeNotes(session.call.notes);
        show('ended');
    }
    await session.reader.stop();
    // Names are complete only after the camera was allowed once.
    listCameras($('camera-select'));
}

function hintFor({ faceAt, hint, onStage }, t) {
    if (!onStage) return faceAt === null ? hint : '';
    if (faceAt !== null && t - faceAt < NO_FACE_SECONDS) return '';
    return hint || LOOKING_FOR_FACE;
}

function drawLoop() {
    const t = now();
    const session = current;
    if (session) {
        session.call.tick(t);
        if (session.onStage) updateControls(session.call.state);
        const hint = hintFor(session, t);
        if ($('hint').textContent !== hint) $('hint').textContent = hint;
    }
    if (session && !session.onStage) {
        const face = session.faceAt !== null;
        showTerminal(written(linesFor({ connected: session.connected || face, face })));
    }
    const onStage = session && session.onStage;
    scene.draw(onStage ? { ...session.call.state, speaking: session.voice.speaking, loudness: session.voice.loudness } : lastPose, t);
    effects.update(onStage ? session.call.state : null, t, scene.pile.impacts, session?.voice.speaking);
    requestAnimationFrame(drawLoop);
}

$('claim').addEventListener('click', breakIn, { once: true });
async function startCall(word) {
    if (current || $('answer').disabled) return;
    $('answer').disabled = $('retry').disabled = true;
    try {
        await answer(word);
    } finally {
        $('answer').disabled = $('retry').disabled = false;
    }
}
$('answer').addEventListener('click', () => startCall(null));
$('retry').addEventListener('click', () => startCall(lastPose?.word));
$('hang-up').addEventListener('click', () => {
    if (!current) return;
    current.call.hangUp();
    current.reader.stop();
});
$('not-now').addEventListener('click', () => {
    $('retry').hidden = true;
    $('outcome').textContent = '';
    lastPose = null;
    $('ended-title').textContent = 'Maybe later';
    $('notes').hidden = true;
    show('ended');
});
$('again').addEventListener('click', ring);
$('copy').addEventListener('click', async () => {
    try {
        await navigator.clipboard.writeText($('notes-text').textContent);
        $('copy').textContent = 'Copied';
    } catch (err) {
        $('copy').textContent = `Could not copy: ${err.message}`;
    }
    setTimeout(() => { $('copy').textContent = 'Copy notes'; }, 1500);
});
$('camera-select').addEventListener('change', (event) => rememberCamera(event.target.value));
navigator.mediaDevices.addEventListener('devicechange', () => { if (!current) listCameras($('camera-select')); });
window.addEventListener('beforeunload', () => { if (current) current.reader.stop(); });

listCameras($('camera-select'));
requestAnimationFrame(drawLoop);
