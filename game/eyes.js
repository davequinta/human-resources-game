'use strict';

// Same eyelid landmarks as mac-probe. This estimates an open-eye gesture,
// not whether the player has one or two eyes.
function openEyes(points) {
    const distance = (i, j) => {
        const a = points?.[i], b = points?.[j];
        return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : NaN;
    };
    const left = distance(159, 145) / distance(33, 133);
    const right = distance(386, 374) / distance(263, 362);
    const high = Math.max(left, right), low = Math.min(left, right);
    if (!Number.isFinite(high) || high < 0.22 || high > 0.75) return null;
    if (low < 0.2 && low < high * 0.62) return left < right ? 'left' : 'right';
    return low >= 0.21 && low >= high * 0.7 ? 'both' : null;
}

class EyeReading {
    add(points, time) {
        const gesture = openEyes(points);
        if (gesture !== this.gesture || time - this.last > 0.2) this.start = time;
        this.last = time;
        this.gesture = gesture;
        if (gesture && time - this.start >= (gesture === 'both' ? 0.15 : 0.35)) {
            this.count = gesture === 'both' ? 2 : 1;
            this.at = time;
            if (gesture === 'both') this.bothAt = time;
            else this.winkAt = time;
        }
    }

    /** One eye is closed right now, maybe only for a moment. */
    oneClosed(time) {
        return (this.gesture === 'left' || this.gesture === 'right') && time - this.last <= 0.2;
    }

    read(time) {
        return time - this.at <= 0.55 ? this.count : null;
    }
}

module.exports = { EyeReading, openEyes };
