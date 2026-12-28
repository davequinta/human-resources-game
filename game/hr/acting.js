'use strict';

// Pose weights are independent of the sensor and of the game clock's frame rate.
// No automatic blinking on the self preview: only display the input given.
function act(prev, options) {
    const { move, time, role, talking, secret, phase, calm, strength, angle } = options;
    const robin = role === 'robin';
    const preview = role === 'self';
    const surprised = robin && ['fault', 'repair', 'cover', 'skin', 'secret'].includes(phase);
    const skeptical = robin && ['five', 'intro', 'answer', 'straight', 'pitch'].includes(phase);
    const t = calm ? 0 : time;
    const beat = (t + (robin ? 1.61 : 0.82)) % (robin ? 4.1 : 3.57);
    const blink = preview || calm ? 0 : Math.max(0, 1 - Math.abs(beat - 0.14) / 0.115);
    const smile = move === 'smile' ? Math.min(1, Math.max(0.55, (strength || 95) / 95)) : 0;
    const opening =
        move === 'open'
            ? 1
            : talking && !move && !calm
              ? 0.12 + 0.19 * Math.sin(7 * t) ** 2 + 0.17 * Math.sin(12 * t) ** 2
              : 0;
    // Robin checks the application, then looks up. The costume fault interrupts the routine.
    const age = options.age ?? 3;
    const review = robin && !calm && ['welcome', 'five', 'bye'].includes(phase) && age < 1.05;
    const recoil = robin && !calm && phase === 'fault' ? Math.exp(-(((age - 0.34) / 0.28) ** 2)) : 0;
    const target = {
        down: review ? 1 : 0,
        recoil,
        smile,
        jaw: opening,
        shut: move === 'close' ? 1 : 0,
        lean: move === 'tilt' ? Math.sign(angle || 1) * 0.42 : 0,
        brow: surprised ? 1 : opening * 0.65 + smile * 0.24,
        doubt: skeptical ? 1 : 0,
        yaw: preview ? 0 : robin ? (surprised ? -0.19 : -0.085) : phase === 'intro' ? 0.14 : 0.01,
        gaze: preview ? 0 : robin ? (skeptical ? -0.55 : -0.2) : phase === 'intro' ? 0.36 : 0,
    };
    const dt = prev ? time - prev.time : 0;
    if (prev && dt >= 0 && (dt < 0.4 || preview) && !calm) {
        for (const key of Object.keys(target)) {
            const speed = key === 'shut' ? 40 : key === 'jaw' ? 26 : key === 'lean' ? 13 : 16;
            target[key] += (prev[key] - target[key]) * Math.exp(-Math.min(0.08, dt) * speed);
        }
    }
    return {
        ...target,
        time,
        blink,
        sideBlink: secret ? (calm ? 0.65 : Math.max(0, 1 - Math.abs((age % 2.4) - 0.6) / 0.32)) : 0,
    };
}
module.exports = { act };
