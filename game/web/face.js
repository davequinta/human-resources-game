'use strict';
// Stands in for face.js in the browser version: no camera and no Presage SDK.
// The player smiles, blinks and winks with keys or buttons, and the rest of the game reads it as usual.
const { SimulatedFace } = require('./simulated-face');

const HAND_KEYS = { Space: 'smile', KeyB: 'blink', KeyW: 'wink' };
const READING_MS = 1000 / 30;
const BLINK_MS = 140;

window.game = {
    simulated: true,
    async recording(name, twoVoices) {
        const response = await fetch(`voice/${twoVoices ? 'two' : 'one'}/${name}`);
        return response.ok ? response.arrayBuffer() : null;
    },
};

const held = { smile: false, wink: false, blink: false };

function hold(gesture, on) {
    if (gesture === 'blink') {
        // A blink is always short, no matter how long the key is held.
        if (!on || held.blink) return;
        held.blink = true;
        setTimeout(() => { held.blink = false; }, BLINK_MS);
    } else {
        held[gesture] = on;
    }
}

const inCall = () => ['connecting', 'calling'].includes(document.body.dataset.screen);

for (const [type, on] of [['keydown', true], ['keyup', false]]) {
    window.addEventListener(type, (event) => {
        const gesture = HAND_KEYS[event.code];
        if (!gesture || event.metaKey || event.ctrlKey || event.altKey) return;
        if (!on) hold(gesture, false);
        if (!inCall()) return;
        // So the space bar does not also press the last button that was clicked.
        event.preventDefault();
        if (on && !event.repeat) hold(gesture, true);
    }, true);
}
window.addEventListener('blur', () => { held.smile = held.wink = false; });
for (const button of document.querySelectorAll('#hands button')) {
    const { gesture } = button.dataset;
    button.addEventListener('pointerdown', (event) => {
        button.setPointerCapture(event.pointerId);
        hold(gesture, true);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(type, () => hold(gesture, false));
}

function drawFace(canvas, { size, left, right }) {
    const pen = canvas.getContext('2d');
    const smile = Math.min(1, size / 90);
    pen.fillStyle = '#24505A';
    pen.fillRect(0, 0, 128, 128);
    pen.fillStyle = '#F2D9B8';
    pen.beginPath();
    pen.arc(64, 66, 44, 0, Math.PI * 2);
    pen.fill();
    pen.strokeStyle = pen.fillStyle = '#132B35';
    pen.lineWidth = 5;
    pen.lineCap = 'round';
    for (const [x, open] of [[48, left], [80, right]]) {
        pen.beginPath();
        if (open) {
            pen.arc(x, 56, 5, 0, Math.PI * 2);
            pen.fill();
        } else {
            pen.moveTo(x - 7, 57);
            pen.lineTo(x + 7, 57);
            pen.stroke();
        }
    }
    pen.beginPath();
    pen.moveTo(50 - 6 * smile, 84 - 6 * smile);
    pen.quadraticCurveTo(64, 84 + 22 * smile, 78 + 6 * smile, 84 - 6 * smile);
    pen.stroke();
}

/** Same calls as the real one in face.js. */
class FaceReader {
    constructor({ onMouth, onEyes, onBlink }) {
        Object.assign(this, { onMouth, onEyes, onBlink });
        this.face = new SimulatedFace();
    }

    async start(_cameraId, video) {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 128;
        let wasBlinking = false;
        const read = () => {
            const reading = this.face.next(held);
            drawFace(canvas, reading);
            if (held.blink && !wasBlinking) this.onBlink();
            wasBlinking = held.blink;
            this.onEyes(reading.eyelids);
            this.onMouth(reading.mouth);
        };
        read();
        this.timer = setInterval(read, READING_MS);
        this.stream = canvas.captureStream(30);
        video.srcObject = this.stream;
        video.play().catch(() => {});
    }

    async stop() {
        clearInterval(this.timer);
        if (this.stream) this.stream.getTracks().forEach((track) => track.stop());
    }
}

module.exports = { FaceReader, listCameras: async () => {}, rememberCamera: () => {}, describe: (err) => err.message };
