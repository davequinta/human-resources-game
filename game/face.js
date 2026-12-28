'use strict';
// The camera and Presage. Only asks for the face readings: no pulse, no breathing.
const { SmartSpectraSDK, ProcessingStatus, ValidationCode, SmartSpectraErrorCode, faceMetrics } = require('@smartspectra/node-sdk/renderer');
const { decodeMetrics } = require('@smartspectra/node-sdk/messages');
const { measureMouth } = require('./smile');

const HAPPY = 5; // ExpressionType in the Presage docs
const CAMERA_STORAGE_KEY = 'cameraId';

const ERROR_HELP = {
    [SmartSpectraErrorCode.kAuthenticationFailed]: 'Presage rejected the API key. Check that it is complete and active.',
    [SmartSpectraErrorCode.kCreditExhausted]: 'Your Presage account is out of credits.',
    [SmartSpectraErrorCode.kNetworkError]: 'Could not reach Presage. Check your internet connection.',
    [SmartSpectraErrorCode.kInputUnavailable]: 'The camera could not be used.',
    [SmartSpectraErrorCode.kSustainedLowFrameRate]: 'The camera is too slow to read your face. Add light in front of you, or pick another camera.',
};
const MISSING_KEY = 'Your Presage API key is missing. Copy .env.example to .env in the main folder, put your key after PRESAGE_API_KEY=, save, and answer again.';
const CAMERA_DENIED = 'macOS did not allow the camera. Turn it on in System Settings > Privacy & Security > Camera, for the app you ran this from.';

async function listCameras(select) {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const cameras = devices.filter((device) => device.kind === 'videoinput');
    // By default, skip virtual cameras (OBS) and a nearby iPhone.
    const chosen = cameras.find((c) => c.deviceId === localStorage.getItem(CAMERA_STORAGE_KEY))
        || cameras.find((c) => !/virtual|obs|iphone|ipad/i.test(c.label))
        || cameras[0];
    select.replaceChildren(...cameras.map((camera, i) =>
        new Option(camera.label || `Camera ${i + 1}`, camera.deviceId, false, camera === chosen)));
}

const rememberCamera = (id) => localStorage.setItem(CAMERA_STORAGE_KEY, id);

function describe(err) {
    if (err.name === 'NotAllowedError') return CAMERA_DENIED;
    const help = ERROR_HELP[err.code];
    return help ? `${help}\nPresage says: ${err.message}` : err.message;
}

/** Reads one face from start() to stop(). Calls back with the mouth, each blink, Presage's hints and errors. */
class FaceReader {
    constructor({ onLandmarks, onEyes, onMouth, onBlink, onHint, onError }) {
        this.onLandmarks = onLandmarks;
        this.onMouth = onMouth;
        this.onEyes = onEyes;
        this.onBlink = onBlink;
        this.onHint = onHint;
        this.onError = onError;
        this.happy = 0;
        this.eyesClosed = false;
        this.stream = null;
        this.sdk = null;
        this.stopped = false;
    }

    async start(cameraId, video) {
        const apiKey = await window.game.apiKey();
        if (!apiKey) throw new Error(MISSING_KEY);
        // Same size and frame rate the SDK asks for when it opens the camera itself.
        const stream = await navigator.mediaDevices.getUserMedia({ video: {
            width: { ideal: 1280 },
            height: { ideal: 720 },
            frameRate: { ideal: 30 },
            ...(cameraId && { deviceId: { exact: cameraId } }),
        } });
        this.stream = stream;
        // The player may hang up while the camera is opening.
        if (this.stopped) return this.closeCamera();
        video.srcObject = stream;
        video.play().catch(() => {});

        const sdk = new SmartSpectraSDK({ apiKey, requestedMetrics: faceMetrics, enableTelemetry: false });
        this.sdk = sdk;
        const listen = (event, handler) => sdk.on(event, (...args) => { if (!this.stopped) handler(...args); });
        listen('processingStatus', (status) => {
            if (status === ProcessingStatus.kError) this.onError(new Error('Presage stopped reading the camera.'));
        });
        listen('validationStatus', (code, _timestamp, hint) => this.onHint(code === ValidationCode.kOk ? '' : hint || ''));
        listen('metrics', (buffer) => this.read(decodeMetrics(buffer)));
        listen('error', (code, message) => this.onError(Object.assign(new Error(message), { code })));
        sdk.useMediaStream(stream);
        await sdk.start();
    }

    read({ face }) {
        if (!face) return;
        for (const { scores } of face.expression || []) {
            if (!scores || !scores.length) continue;
            const happy = scores.find((score) => score.type === HAPPY);
            this.happy = happy ? happy.confidence || 0 : 0;
        }
        for (const { detected } of face.blinking || []) {
            if (detected && !this.eyesClosed) this.onBlink();
            this.eyesClosed = !!detected;
        }
        for (const { value } of face.landmarks || []) {
            if (this.onLandmarks) {
                this.onLandmarks(value, this.happy);
                continue;
            }
            this.onEyes(value);
            const mouth = measureMouth(value);
            if (mouth) this.onMouth({ ...mouth, happy: this.happy });
        }
    }

    async stop() {
        if (this.stopped) return;
        this.stopped = true;
        this.closeCamera();
        const { sdk } = this;
        this.sdk = null;
        if (!sdk) return;
        try {
            await sdk.stop();
        } catch (err) {
            console.warn('stop() failed:', err.message);
        }
        sdk.destroy();
    }

    closeCamera() {
        if (this.stream) this.stream.getTracks().forEach((track) => track.stop());
        this.stream = null;
    }
}

module.exports = { FaceReader, listCameras, rememberCamera, describe };
