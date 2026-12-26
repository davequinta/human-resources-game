'use strict';
const {
    SmartSpectraSDK, ProcessingStatus, ValidationCode, SmartSpectraErrorCode,
    breathingMetrics, cardioMetrics, faceMetrics, edaMetrics, micromotionMetrics,
} = require('@smartspectra/node-sdk/renderer');
const { decodeMetrics } = require('@smartspectra/node-sdk/messages');
const { Readings, EXPRESSIONS, WAVE_SECONDS } = require('./readings');
const { decodeInsight } = require('./insight');
const { GUIDES, stepAt } = require('./guide');

const $ = (id) => document.getElementById(id);
const METRIC_GROUPS = { face: faceMetrics, cardio: cardioMetrics, breathing: breathingMetrics, eda: edaMetrics, micromotion: micromotionMetrics };
const VALIDATION_NAMES = Object.fromEntries(Object.entries(ValidationCode).map(([name, code]) => [code, name.slice(1)]));

const ERROR_HELP = {
    [SmartSpectraErrorCode.kAuthenticationFailed]: 'Presage rejected the API key. Check that it is complete and active.',
    [SmartSpectraErrorCode.kCreditExhausted]: 'Your Presage account is out of credits.',
    [SmartSpectraErrorCode.kNetworkError]: 'Could not reach Presage. Check your internet connection.',
    [SmartSpectraErrorCode.kMetricNotAuthorized]: 'Your plan does not include one of these metrics. Uncheck Micromotion first, then EDA or Pulse, and try again.',
    [SmartSpectraErrorCode.kInputUnavailable]: 'The camera could not be used.',
};
const MISSING_KEY = 'Your API key is missing. Open prueba-presage/Config/Secrets.xcconfig, replace PEGA_TU_KEY_AQUI with your key (no quotes), save, and press Start again.';
const CAMERA_DENIED = 'macOS did not allow the camera. Turn it on in System Settings > Privacy & Security > Camera, for the app you ran this from.';

let sdk = null;
let readings = null;
let currentHint = '';
let cameraStream = null;
let guide = null;
let guideKey = '';
let audio = null;

const now = () => performance.now() / 1000;

// --- Screen -----------------------------------------------------------------

const rows = {};
for (const [type, name] of Object.entries(EXPRESSIONS)) {
    const row = document.createElement('div');
    row.className = 'expression';
    row.innerHTML = '<span></span><div class="track"><div class="bar"></div></div><span class="score">–</span>';
    row.firstChild.textContent = name;
    $('expressions').append(row);
    rows[type] = { row, bar: row.querySelector('.bar'), score: row.querySelector('.score') };
}

// Screen id: [name in measureFace(), decimals, unit]
const SHAPE_FIELDS = {
    'mouth-width': ['width', 2],
    'corner-lift': ['cornerLift', 3],
    'mouth-open': ['open', 2],
    'eye-opening': ['eyeOpening', 2],
    'brow-height': ['browHeight', 2],
    'head-tilt': ['tilt', 0, '°'],
    'head-turn': ['turn', 2],
};

function setText(id, text, stable = true) {
    $(id).textContent = text;
    $(id).classList.toggle('unstable', !stable);
}

function setNumber(id, reading, decimals = 0) {
    setText(id, reading ? reading.value.toFixed(decimals) : '–', !reading || reading.stable);
}

function draw() {
    const r = readings;
    if (!r) return;
    // Same clock as the table in the copied results, to compare against a watch.
    if (sdk && sdk.processingStatus === ProcessingStatus.kRunning) setText('status', `Reading, ${Math.floor(now() - r.startedAt)} s`);
    const top = r.topExpression;
    for (const [type, { row, bar, score }] of Object.entries(rows)) {
        const value = r.scores[type] || 0;
        bar.style.transform = `scaleX(${Math.min(value, 100) / 100})`;
        score.textContent = r.expressionCount ? value.toFixed(0) : '–';
        row.classList.toggle('top', !!top && top.name === EXPRESSIONS[type]);
    }
    $('expressions').classList.toggle('unstable', r.expressionCount > 0 && !r.expressionStable);
    const hasEyes = 'blinking' in r.firstSeen;
    setText('eyes', hasEyes ? (r.eyesClosed ? 'closed' : 'open') : '–');
    setText('blinks', hasEyes ? String(r.blinks) : '–');
    setText('closure', hasEyes ? `${r.longestClosure.toFixed(2)} s` : '–');
    setText('talking', 'talking' in r.firstSeen ? (r.talking ? 'yes' : 'no') : '–');
    for (const [id, [key, decimals, unit = '']] of Object.entries(SHAPE_FIELDS)) {
        setText(id, r.shape ? r.shape[key].toFixed(decimals) + unit : '–');
    }
    setNumber('pulse', r.pulse);
    setNumber('breathing', r.breathing);
    setNumber('hrv', r.hrv);
    setNumber('eda', r.eda, 2);
    for (const key of ['sdnn', 'meanNn', 'baevsky']) {
        setText(key, r.hrv ? r.hrv[key].toFixed(key === 'baevsky' ? 1 : 0) : '–', !r.hrv || r.hrv.stable);
    }
    for (const [name, wave] of Object.entries(r.waves)) drawWave($(`${name}-wave`), wave);
    const insight = r.insights[r.insights.length - 1];
    setText('insight', insight ? insight.text : 'Nothing yet. Needs Pulse and Breathing.');
    drawLandmarks(r.landmarks);
}

function clearCanvas(canvas, width, height) {
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    const context = canvas.getContext('2d');
    context.clearRect(0, 0, width, height);
    return context;
}

function drawWave(canvas, wave) {
    const scale = window.devicePixelRatio || 1;
    const width = Math.round(canvas.clientWidth * scale);
    const height = Math.round(canvas.clientHeight * scale);
    const context = clearCanvas(canvas, width, height);
    if (wave.length < 2) return;
    let min = Infinity;
    let max = -Infinity;
    for (const { v } of wave) {
        min = Math.min(min, v);
        max = Math.max(max, v);
    }
    const end = wave[wave.length - 1].t;
    const span = max - min || 1;
    context.beginPath();
    for (const { t, v } of wave) {
        context.lineTo(width * (1 - (end - t) / WAVE_SECONDS), height - 3 - ((v - min) / span) * (height - 6));
    }
    context.strokeStyle = '#7ee0a1';
    context.lineWidth = 1.5 * scale;
    context.stroke();
}

// The docs say landmarks come in pixels of the camera frame.
function drawLandmarks(points) {
    const video = $('video');
    const context = clearCanvas($('mesh'), video.videoWidth || 1280, video.videoHeight || 720);
    if (!sdk) return;
    context.fillStyle = 'rgb(126 224 161 / .8)';
    for (const p of points) context.fillRect(p.x - 1, p.y - 1, 2.5, 2.5);
}

// Hertz. Blink beeps are much higher, so they are not mistaken for a change of step.
const STEP_TONE = 440;
const BLINK_TONE = 1200;

function beep(frequency) {
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    tone.frequency.value = frequency;
    volume.gain.value = 0.15;
    tone.connect(volume).connect(audio.destination);
    tone.start();
    tone.stop(audio.currentTime + 0.18);
}

// Uses the voices already on the Mac.
function speak(text) {
    const speech = new SpeechSynthesisUtterance(text);
    speech.lang = 'en-US';
    speechSynthesis.speak(speech);
}

// Shows what to do now. Stops the session by itself after the last step.
function followGuide() {
    const step = stepAt(guide, now() - readings.startedAt);
    const key = step ? step.key : 'done';
    if (key !== guideKey) {
        guideKey = key;
        const blink = !!step && step.blink;
        beep(blink ? BLINK_TONE : STEP_TONE);
        readings.enterStep(step && step.name, now());
        if (blink) readings.addBeat(now());
        if (step && step.say) speak(step.say);
    }
    if (!step) {
        guide = null;
        stop();
        return;
    }
    $('guide-title').textContent = step.title;
    $('guide-text').textContent = step.text;
    $('guide-left').textContent = step.left;
    $('guide-next').textContent = step.next;
    $('guide').classList.toggle('ready', !step.name);
}

function drawLoop() {
    if (sdk && guide) followGuide();
    draw();
    if (sdk) requestAnimationFrame(drawLoop);
}

function showHint(text) {
    $('hint').hidden = !text;
    $('hint').textContent = text;
}

function showError(text) {
    $('error').hidden = !text;
    $('error').textContent = text;
}

function explain(code, message) {
    const help = ERROR_HELP[code];
    return `${help ? `${help}\n` : ''}Presage says: ${message} (code ${code ?? 'none'})`;
}

function showRunning(running) {
    $('toggle').textContent = running ? 'Stop' : 'Start';
    $('options').disabled = running;
    $('copy').disabled = running || !readings;
}

// --- Camera -----------------------------------------------------------------

const CAMERA_STORAGE_KEY = 'cameraId';

async function listCameras() {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const cameras = devices.filter((device) => device.kind === 'videoinput');
    // By default, skip virtual cameras (OBS) and a nearby iPhone.
    const chosen = cameras.find((c) => c.deviceId === localStorage.getItem(CAMERA_STORAGE_KEY))
        || cameras.find((c) => !/virtual|obs|iphone|ipad/i.test(c.label))
        || cameras[0];
    $('camera-select').replaceChildren(...cameras.map((camera, i) =>
        new Option(camera.label || `Camera ${i + 1}`, camera.deviceId, false, camera === chosen)));
}

// Same size and frame rate the SDK asks for when it opens the camera itself.
function openCamera() {
    const id = $('camera-select').value;
    return navigator.mediaDevices.getUserMedia({ video: {
        width: { ideal: 1280 },
        height: { ideal: 720 },
        frameRate: { ideal: 30 },
        ...(id && { deviceId: { exact: id } }),
    } });
}

function closeCamera() {
    if (cameraStream) cameraStream.getTracks().forEach((track) => track.stop());
    cameraStream = null;
    $('video').srcObject = null;
}

$('camera-select').addEventListener('change', (event) => localStorage.setItem(CAMERA_STORAGE_KEY, event.target.value));
navigator.mediaDevices.addEventListener('devicechange', () => { if (!sdk) listCameras(); });
listCameras();

// --- Presage ----------------------------------------------------------------

async function start() {
    showError('');
    const apiKey = await window.probe.apiKey();
    if (!apiKey) return showError(MISSING_KEY);
    const requestedMetrics = [...document.querySelectorAll('#options input[value]:checked')].flatMap((box) => METRIC_GROUPS[box.value]);
    if (!requestedMetrics.length) return showError('Check at least one thing to measure.');

    try {
        cameraStream = await openCamera();
    } catch (err) {
        return showError(err.name === 'NotAllowedError' ? CAMERA_DENIED : `Could not open that camera: ${err.message}`);
    }
    $('video').srcObject = cameraStream;
    $('video').play().catch(() => {});

    const session = new SmartSpectraSDK({ apiKey, requestedMetrics, enableTelemetry: false });
    sdk = session;
    readings = new Readings(now());
    currentHint = '';
    guide = GUIDES[$('guide-select').value] || null;
    guideKey = '';
    audio = audio || new AudioContext();
    $('guide').hidden = !guide;
    showRunning(true);
    $('status').textContent = 'Starting';
    showHint('Starting');

    // Late events from a session that already ended are ignored.
    const listen = (event, handler) => session.on(event, (...args) => { if (sdk === session) handler(...args); });
    listen('processingStatus', (status) => {
        if (status === ProcessingStatus.kError) stop();
    });
    listen('validationStatus', (code, _timestamp, hint) => {
        const text = code === ValidationCode.kOk ? '' : hint || VALIDATION_NAMES[code] || `Code ${code}`;
        // Counts hint changes, not every frame a hint stays up.
        if (text && text !== currentHint) readings.addHint(VALIDATION_NAMES[code] || `Code ${code}`);
        currentHint = text;
        showHint(text);
    });
    listen('metrics', (buffer) => readings.add(decodeMetrics(buffer), now()));
    // Sent automatically by the SDK. This app never asks for one.
    listen('insight', (buffer) => {
        const text = decodeInsight(buffer);
        if (text) readings.addInsight(text, now());
    });
    listen('error', (code, message) => showError(explain(code, message)));

    requestAnimationFrame(drawLoop);
    try {
        session.useMediaStream(cameraStream);
        await session.start();
    } catch (err) {
        if (sdk !== session) return;
        showError(explain(err.code, err.message));
        await stop();
    }
}

async function stop() {
    const session = sdk;
    if (!session) return;
    sdk = null;
    readings.endedAt = now();
    try {
        await session.stop();
    } catch (err) {
        console.warn('stop() failed:', err.message);
    }
    session.destroy();
    closeCamera();
    guide = null;
    speechSynthesis.cancel();
    $('guide').hidden = true;
    $('status').textContent = 'Stopped';
    showHint('');
    draw();
    showRunning(false);
}

$('toggle').addEventListener('click', async () => {
    $('toggle').disabled = true;
    try {
        await (sdk ? stop() : start());
    } catch (err) {
        showError(err.message);
    } finally {
        $('toggle').disabled = false;
    }
});

$('copy').addEventListener('click', async () => {
    try {
        await navigator.clipboard.writeText(readings.summary(now()));
        $('copy').textContent = 'Copied';
        setTimeout(() => { $('copy').textContent = 'Copy results'; }, 1500);
    } catch (err) {
        showError(`Could not copy: ${err.message}`);
    }
});

window.addEventListener('beforeunload', () => { if (sdk) sdk.destroy(); });
