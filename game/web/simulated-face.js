'use strict';
// A pretend face for the browser version. Makes the same readings the camera would give.

const BIG_SMILE = 92;
const SPEED = 0.22; // how much of the way the mouth moves in each reading
const OPEN = 0.32;
const CLOSED = 0.1;

/** Only the eyelid landmarks eyes.js looks at. */
function eyelids(left, right) {
    const points = [];
    for (const [outer, inner, top, bottom, gap] of [[33, 133, 159, 145, left], [263, 362, 386, 374, right]]) {
        points[outer] = { x: 0, y: 0 };
        points[inner] = { x: 1, y: 0 };
        points[top] = { x: 0.5, y: 0 };
        points[bottom] = { x: 0.5, y: gap };
    }
    return points;
}

class SimulatedFace {
    constructor() {
        this.size = 0;
    }

    /** One reading. `held` says which gestures are being held down. */
    next({ smile, wink, blink }) {
        this.size += ((smile ? BIG_SMILE : 0) - this.size) * SPEED;
        const left = !blink && !wink;
        const right = !blink;
        return {
            size: this.size,
            left,
            right,
            eyelids: eyelids(left ? OPEN : CLOSED, right ? OPEN : CLOSED),
            mouth: { width: 0.55 + 0.18 * this.size / 100, cornerLift: 0.01 + 0.09 * this.size / 100, happy: this.size > 30 ? 99 : 0 },
        };
    }
}

module.exports = { SimulatedFace };
