'use strict';
// The food that falls into the cabin: round pieces that bounce, roll and pile up. Draws nothing.

const ROOM = { halfWidth: 2.1, back: -1.3, front: 1.9, alienRadius: 1.25, alienTop: 3.1 };
const KINDS = 5;
const GRAVITY = 9;
const PER_SECOND = 15;
const FIRST = { x: 1.55, y: 4.2, z: 0.9, r: 0.27 };

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const between = (min, max) => min + Math.random() * (max - min);

class FoodPile {
    constructor(max = 100) {
        this.max = max;
        this.reset();
    }

    reset() {
        this.items = [];
        this.due = 0;
    }

    /** `level` 0 to 3: one ration at 1, a downpour at 3. */
    update(level, dt) {
        this.impacts = 0;
        if (level >= 1 && !this.items.length) this.drop(FIRST);
        this.due = level >= 3 ? this.due + dt * PER_SECOND : 0;
        for (; this.due >= 1; this.due--) {
            this.drop({ x: between(-ROOM.halfWidth, ROOM.halfWidth) * 0.9, y: 5.4, z: between(ROOM.back, ROOM.front) * 0.9, r: between(0.17, 0.29) });
        }
        for (const item of this.items) {
            item.vy -= GRAVITY * dt;
            item.x += item.vx * dt;
            item.y += item.vy * dt;
            item.z += item.vz * dt;
            // Rolls the way it moves.
            item.spinX += (item.vz / item.r) * dt;
            item.spinZ -= (item.vx / item.r) * dt;
        }
        for (let pass = 0; pass < 3; pass++) this.settle();
    }

    drop({ x, y, z, r }) {
        if (this.items.length >= this.max) return;
        const isFirst = !this.items.length;
        this.items.push({
            x, y, z, r, vx: isFirst ? 0 : between(-0.5, 0.5), vy: 0, vz: isFirst ? 0 : between(-0.5, 0.5),
            spinX: 0, spinZ: 0, turn: Math.random() * 6, kind: isFirst ? 0 : Math.floor(Math.random() * KINDS),
        });
    }

    settle() {
        const { items } = this;
        for (let i = 0; i < items.length; i++) {
            for (let j = i + 1; j < items.length; j++) this.separate(items[i], items[j]);
        }
        for (const item of items) {
            this.leaveAlien(item);
            if (item.y < item.r) {
                if (item.vy < -1.4) this.impacts++;
                item.y = item.r;
                item.vy *= -0.28;
                item.vx *= 0.9;
                item.vz *= 0.9;
            }
            item.x = clamp(item.x, item.r - ROOM.halfWidth, ROOM.halfWidth - item.r);
            item.z = clamp(item.z, ROOM.back + item.r, ROOM.front - item.r);
        }
    }

    separate(a, b) {
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dz = b.z - a.z;
        const reach = a.r + b.r;
        const squared = dx * dx + dy * dy + dz * dz;
        if (squared >= reach * reach) return;
        const distance = Math.sqrt(squared) || 0.001;
        const push = (reach - distance) / distance / 2;
        a.x -= dx * push; a.y -= dy * push; a.z -= dz * push;
        b.x += dx * push; b.y += dy * push; b.z += dz * push;
        for (const item of [a, b]) {
            item.vx *= 0.95;
            item.vy *= 0.88;
            item.vz *= 0.95;
        }
    }

    /** The alien floats in the middle, so pieces slide off him. */
    leaveAlien(item) {
        if (item.y > ROOM.alienTop) return;
        const distance = Math.hypot(item.x, item.z) || 0.001;
        const reach = ROOM.alienRadius;
        if (distance >= reach) return;
        const push = (reach - distance) / distance * 0.4;
        item.x += item.x * push;
        item.z += item.z * push;
    }
}

module.exports = { FoodPile, ROOM, KINDS };
