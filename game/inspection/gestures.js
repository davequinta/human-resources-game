'use strict';

const { SmileMeter, measureMouth, COUNTS_AS_SMILE } = require('../smile');
const { openEyes } = require('../eyes');

const LABELS = { smile: 'Smile', tilt: 'Tilt head', open: 'Open mouth', close: 'Close eyes' };
const median = values => [...values].sort((a,b) => a-b)[Math.floor(values.length / 2)];

// The Mac probe uses these same 2D distances. Tilt is the angle of the eye
// line relative to the player's resting pose, not a pose reported by the SDK.
function features(p) {
    const indices = [33,133,159,145,263,362,386,374,13,14,61,291];
    if (p?.length < 468 || indices.some(i => !Number.isFinite(p?.[i]?.x) || !Number.isFinite(p[i].y))) return null;
    const distance = (i,j) => Math.hypot(p[i].x-p[j].x, p[i].y-p[j].y);
    const across = distance(33,263);
    const mouth = measureMouth(p);
    if (!mouth || !distance(33,133) || !distance(263,362)) return null;
    return {
        mouth,
        tilt: Math.atan2(p[263].y-p[33].y, p[263].x-p[33].x),
        gap: distance(13,14) / across,
        left: distance(159,145) / distance(33,133),
        right: distance(386,374) / distance(263,362),
        both: openEyes(p) === 'both',
    };
}

class Reader {
    constructor() {
        this.meter = new SmileMeter();
        this.baseline = [];
    }

    read(points, happy, now) {
        const f = features(points);
        if (!f) return null;
        // Ignore implausible eyelid or jaw measurements.
        if (Math.max(f.left,f.right) > 0.85 || f.gap > 0.9) return null;
        this.meter.add({ ...f.mouth, happy }, now);
        if (!this.rest) {
            if (now - this.last > 0.25 || !f.both) this.baseline = [];
            this.last = now;
            if (!f.both) return null;
            this.baseline.push({ ...f, now });
            this.baseline = this.baseline.filter(v => now - v.now <= 1.1);
            if (now-this.baseline[0].now < 0.8 || !this.meter.takeReference(now)) return null;
            this.rest = {};
            for (const key of ['tilt','left','right','gap']) this.rest[key] = median(this.baseline.map(v => v[key]));
            this.baseline = [];
        }
        const raw = f.tilt - this.rest.tilt;
        const angle = Math.atan2(Math.sin(raw), Math.cos(raw));
        const gap = f.gap - this.rest.gap;
        const size = this.meter.sizeAt(now);
        const closed = f.left < this.rest.left * 0.66 && f.right < this.rest.right * 0.66;
        const smiling = size >= COUNTS_AS_SMILE;
        // A smile can narrow both eyes. A dropped jaw can also widen the mouth.
        const gesture = Math.abs(angle) > 0.24 ? 'tilt'
            : gap > 0.135 && (!smiling || f.mouth.cornerLift < this.meter.reference.cornerLift + 0.035) ? 'open'
            : smiling ? 'smile' : closed ? 'close' : null;
        return { gesture, angle, size, closed, smiling: smiling && gesture !== 'open' };
    }
}

// A held pose counts once. Require a short neutral gap before the next pose.
class GestureGate {
    constructor() { this.reset(); }
    reset() {
        this.armed = false;
        this.candidate = null;
        this.duration = 0;
    }
    update(gesture, dt) {
        if (gesture !== this.candidate) {
            this.candidate = gesture;
            this.duration = 0;
        }
        this.duration += dt;
        if (!gesture && this.duration >= 0.14) this.armed = true;
        if (!this.armed || !gesture || this.duration < (gesture === 'close' ? 0.46 : 0.32)) return null;
        this.armed = false;
        return gesture;
    }
}

module.exports = { Reader, GestureGate, LABELS, features };
