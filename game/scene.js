'use strict';
// Draws the alien and his ship. Reads the call's state and never changes it.

const WIDTH = 460;
const PANEL = 232;          // screen pixels at the bottom kept for subtitles and buttons
const FLOOR_MARGIN = 14;
const EYE = 54;
// Two eyes this wide take about 65% of the body.
const BODY = { halfWidth: 150, top: -150, bottom: 128 };

const COLOR = {
    night: '#0B1420', wall: '#17353E', rib: '#1F4650', metal: '#2B5A63', metalLight: '#3E7880',
    jelly: '#83CEB7', jellyLight: '#A9E3CF', shadow: '#367C81',
    eye: '#FFFDF0', pupil: '#132B35', cheek: '#ECBBB3', mouth: '#1E4C55',
    alarm: '#F0604D', shield: '#9FE8F2', food: ['#F2B84B', '#E98A5B', '#F6D9A0', '#C9DC7A', '#ECBBB3'],
};

// The alien copies late, one corner first.
const COPY_DELAYS = [0.35, 0.5];
const COPY_SHARES = [1, 0.55];
const MAX_FOOD = 95;
const FOOD_PER_SECOND = 16;
const GRAVITY = 900;

const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const mix = (a, b, share) => a + (b - a) * share;
/** Moves toward a target at the same speed on any frame rate. */
const ease = (from, to, speed, dt) => mix(from, to, 1 - Math.exp(-speed * dt));

function circle(c, x, y, r, fill) {
    c.beginPath();
    c.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
    c.fillStyle = fill;
    c.fill();
}

function ellipse(c, x, y, rx, ry, fill) {
    c.beginPath();
    c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, Math.PI * 2);
    c.fillStyle = fill;
    c.fill();
}

function box(c, x, y, w, h, r, fill) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fillStyle = fill;
    c.fill();
}

class Scene {
    constructor(canvas, calm) {
        this.canvas = canvas;
        this.c = canvas.getContext('2d');
        this.calm = calm; // the player asked the system for less motion
        this.stars = Array.from({ length: 34 }, (_, i) => ({ x: (i * 73.7) % 210 - 105, y: (i * 47.3) % 210 - 105, r: 0.8 + (i % 4) * 0.45 }));
        this.reset();
    }

    reset() {
        this.sizes = [];            // recent smile sizes, for the late copy
        this.food = [];
        this.nextFood = 0;
        this.lastT = null;
        this.wasLevel = 0;
        this.blinkAt = null;
        this.v = { power: 0, corners: [0, 0], fear: 0, lean: 0, lookX: 0, lookY: 0, talk: 0, lamp: 0, doors: 0, shield: 0, trays: 0, joy: 0, stretch: 0, stretchSpeed: 0 };
    }

    /** `state` is null while the phone rings: only his eyes show in the dark. */
    draw(state, t) {
        const dt = this.lastT === null ? 0 : Math.min(0.05, t - this.lastT);
        this.lastT = t;
        const { canvas, c } = this;
        const ratio = window.devicePixelRatio || 1;
        const width = Math.round(canvas.clientWidth * ratio);
        const height = Math.round(canvas.clientHeight * ratio);
        if (canvas.width !== width) canvas.width = width;
        if (canvas.height !== height) canvas.height = height;
        const scale = width / WIDTH;
        this.height = height / scale;
        this.floor = this.height - PANEL * ratio / scale - FLOOR_MARGIN;

        this.move(state, t, dt);
        c.setTransform(scale, 0, 0, scale, 0, 0);
        c.fillStyle = COLOR.night;
        c.fillRect(0, 0, WIDTH, this.height);

        const shake = this.calm ? 0 : this.v.shield * (state && state.word === 'danger' ? 2.2 : 0);
        c.save();
        c.translate(Math.sin(t * 47) * shake, Math.sin(t * 39) * shake);
        c.beginPath();
        c.rect(-10, -10, WIDTH + 20, this.floor + FLOOR_MARGIN + 10);
        c.clip();
        c.globalAlpha = this.v.power;
        this.drawShip(t);
        this.drawAlarm(t);
        this.drawFood(this.food.filter((item) => item.behind));
        c.globalAlpha = 1;
        this.drawAlien(t, state);
        this.drawShield(t);
        c.globalAlpha = this.v.power;
        this.drawFood(this.food.filter((item) => !item.behind));
        this.drawTrays();
        c.restore();
    }

    // --- Motion ---

    move(state, t, dt) {
        const v = this.v;
        const s = state || { pose: 'ringing', level: 0, size: 0, word: null, speaking: false };
        const danger = s.word === 'danger' ? s.level : 0;
        const hungry = s.word === 'hungry' ? s.level : 0;

        v.power = ease(v.power, state ? 1 : 0, state ? 2.5 : 6, dt);
        v.lamp = ease(v.lamp, danger >= 1 ? 1 : 0, 9, dt);
        v.doors = ease(v.doors, danger >= 2 ? 1 : 0, 7, dt);
        v.shield = ease(v.shield, danger >= 3 ? 1 : 0, 6, dt);
        v.trays = ease(v.trays, hungry >= 2 ? 1 : 0, 6, dt);
        v.joy = ease(v.joy, hungry / 3, 6, dt);
        v.fear = ease(v.fear, Math.max(danger / 3, s.pose === 'worried' ? 0.45 : 0), 8, dt);
        v.talk = ease(v.talk, s.speaking ? 0.35 + 0.65 * Math.abs(Math.sin(t * 9) * Math.sin(t * 5.3)) : 0, 22, dt);
        v.lean = ease(v.lean, { listening: 0.07, copying: 0.05, showing: -0.04, worried: -0.03 }[s.pose] || 0, 4, dt);

        const counting = s.pose === 'counting' ? Math.sign(Math.sin(t * 3.2)) * 0.8 : 0;
        v.lookX = ease(v.lookX, s.pose === 'aside' ? -1.5 : counting, 11, dt);
        v.lookY = ease(v.lookY, hungry >= 1 ? 0.7 : 0, 8, dt);

        // A jump in level makes the jelly wobble like a spring.
        if (s.level > this.wasLevel) v.stretchSpeed += (s.word === 'danger' ? 2.4 : 1.5) * (s.level - this.wasLevel);
        this.wasLevel = s.level;
        v.stretchSpeed += (-140 * (v.stretch - v.fear * 0.16) - 9 * v.stretchSpeed) * dt;
        v.stretch += v.stretchSpeed * dt;

        this.copySmile(s, t, dt);
        this.moveFood(hungry, dt);
        if (this.blinkAt === null || t > this.blinkAt + 0.18) this.blinkAt = t + 2 + (Math.sin(t * 91) + 1) * 1.6;
    }

    copySmile(s, t, dt) {
        this.sizes.push({ t, size: s.size });
        while (t - this.sizes[0].t > 1) this.sizes.shift();
        const sizeBefore = (delay) => (this.sizes.findLast((entry) => t - entry.t >= delay) || { size: 0 }).size;
        COPY_DELAYS.forEach((delay, i) => {
            let lift = 0;
            // With Danger he is too scared to copy it.
            if (s.pose === 'copying' && s.word !== 'danger') lift = clamp(sizeBefore(delay) / 70) * COPY_SHARES[i];
            if (s.pose === 'showing') lift = COPY_SHARES[i];
            this.v.corners[i] = ease(this.v.corners[i], lift, 9, dt);
        });
    }

    moveFood(level, dt) {
        const wanted = level === 1 && !this.food.length ? 1 : 0;
        this.nextFood = level >= 3 ? this.nextFood + dt * FOOD_PER_SECOND : 0;
        for (let i = 0; i < wanted + Math.floor(this.nextFood); i++) this.dropFood();
        this.nextFood %= 1;
        for (const item of this.food) {
            item.speedY += GRAVITY * dt;
            item.x += item.speedX * dt;
            item.y += item.speedY * dt;
            item.angle += item.speedX * dt * 0.05;
        }
        // Pushes overlapping pieces apart, so they pile up.
        for (let pass = 0; pass < 3; pass++) {
            this.food.forEach((a, i) => {
                for (let j = i + 1; j < this.food.length; j++) this.separate(a, this.food[j]);
                if (a.y > this.floor - a.r) {
                    a.y = this.floor - a.r;
                    a.speedY *= -0.25;
                    a.speedX *= 0.8;
                }
                a.x = clamp(a.x, a.r, WIDTH - a.r);
            });
        }
    }

    separate(a, b) {
        if (a.behind !== b.behind) return;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distance = Math.hypot(dx, dy) || 0.01;
        const overlap = a.r + b.r - distance;
        if (overlap <= 0) return;
        const pushX = (dx / distance) * overlap / 2;
        const pushY = (dy / distance) * overlap / 2;
        a.x -= pushX;
        a.y -= pushY;
        b.x += pushX;
        b.y += pushY;
        for (const item of [a, b]) {
            item.speedX *= 0.96;
            item.speedY *= 0.9;
        }
    }

    dropFood() {
        if (this.food.length >= MAX_FOOD) this.food.shift();
        const first = !this.food.length;
        this.food.push({
            x: first ? WIDTH * 0.78 : 30 + Math.random() * (WIDTH - 60),
            y: first ? 60 : -30,
            r: first ? 24 : 15 + Math.random() * 11,
            speedX: first ? 0 : (Math.random() - 0.5) * 90,
            speedY: 0,
            angle: 0,
            kind: first ? 0 : Math.floor(Math.random() * 4),
            color: COLOR.food[Math.floor(Math.random() * COLOR.food.length)],
            behind: !first && Math.random() < 0.4,
        });
    }

    // --- Ship ---

    drawShip(t) {
        const { c, v, floor } = this;
        box(c, 0, 0, WIDTH, floor + FLOOR_MARGIN, 0, COLOR.wall);
        c.strokeStyle = COLOR.rib;
        c.lineWidth = 16;
        for (const x of [-60, 20, 440, 520]) {
            c.beginPath();
            c.moveTo(x, floor);
            c.quadraticCurveTo(x + (x < 230 ? -46 : 46), floor / 2, mix(x, 230, 0.35), -20);
            c.stroke();
        }
        this.drawWindow(t, WIDTH / 2, this.windowY());
        this.drawLamp(t);
        box(c, 0, floor, WIDTH, FLOOR_MARGIN, 0, COLOR.metal);
        box(c, 0, floor, WIDTH, 3, 0, COLOR.metalLight);
    }

    windowY() {
        return Math.min(215, this.floor * 0.4);
    }

    drawWindow(t, x, y) {
        const { c, v } = this;
        const radius = 128;
        circle(c, x, y, radius + 13, COLOR.metal);
        circle(c, x, y, radius, '#07101B');
        c.save();
        c.beginPath();
        c.arc(x, y, radius, 0, Math.PI * 2);
        c.clip();
        for (const star of this.stars) circle(c, x + star.x * 1.2, y + star.y * 1.2, star.r, '#CFE6E6');
        // Earth, far away.
        circle(c, x + 82, y - 66, 17, '#5B9BD0');
        ellipse(c, x + 78, y - 70, 8, 5, '#8CC48A');
        ellipse(c, x + 87, y - 59, 5, 4, '#8CC48A');
        // The doors close over the window.
        const gap = (1 - v.doors) * radius;
        for (const side of [-1, 1]) {
            const edge = x + side * gap;
            c.fillStyle = COLOR.metalLight;
            c.fillRect(side < 0 ? edge - radius * 2 : edge, y - radius, radius * 2, radius * 2);
            c.fillStyle = COLOR.metal;
            c.fillRect(side < 0 ? edge - 12 : edge, y - radius, 12, radius * 2);
            for (let i = -2; i <= 2; i++) circle(c, edge + side * 30, y + i * 42, 4, COLOR.metal);
        }
        c.restore();
    }

    /** Between 0 and 1, about once per second: well under the rate that can trigger seizures. */
    pulse(t) {
        return this.calm ? 0.8 : 0.5 + 0.5 * Math.sin(t * 6.3);
    }

    drawLamp(t) {
        const { c, v } = this;
        const x = 36;
        const y = 78;
        const light = v.lamp * this.pulse(t);
        if (light > 0.02) {
            const glow = c.createRadialGradient(x, y, 4, x, y, 170);
            glow.addColorStop(0, `rgb(240 96 77 / ${0.75 * light})`);
            glow.addColorStop(1, 'rgb(240 96 77 / 0)');
            c.fillStyle = glow;
            c.fillRect(x - 170, y - 170, 340, 340);
        }
        box(c, x - 24, y + 12, 48, 11, 4, COLOR.metalLight);
        c.beginPath();
        c.arc(x, y + 12, 18, Math.PI, 0);
        c.fillStyle = light > 0.35 ? COLOR.alarm : '#6E3A3C';
        c.fill();
    }

    drawAlarm(t) {
        const { c, v, floor } = this;
        const light = v.lamp * (0.1 + 0.4 * v.shield) * (0.6 + 0.4 * this.pulse(t));
        if (light < 0.005) return;
        c.fillStyle = `rgb(240 96 77 / ${light})`;
        c.fillRect(-10, -10, WIDTH + 20, floor + FLOOR_MARGIN + 20);
    }

    drawShield(t) {
        const { c, v } = this;
        if (v.shield < 0.02) return;
        const { x, y } = this.alienAt(t);
        const radius = mix(120, 206, v.shield);
        c.save();
        c.globalAlpha = v.shield;
        c.beginPath();
        c.arc(x, y, radius, 0, Math.PI * 2);
        c.fillStyle = 'rgb(159 232 242 / .13)';
        c.fill();
        c.strokeStyle = COLOR.shield;
        c.lineWidth = 5;
        c.stroke();
        c.clip();
        c.lineWidth = 1.4;
        c.globalAlpha = v.shield * 0.5;
        const cell = 34;
        for (let row = -7; row <= 7; row++) {
            for (let column = -5; column <= 5; column++) {
                const cx = x + column * cell * 1.74 + (row % 2 ? cell * 0.87 : 0);
                const cy = y + row * cell * 0.5 * 1.02;
                if (Math.hypot(cx - x, cy - y) < radius * 0.62) continue; // keeps his face clear
                c.beginPath();
                for (let i = 0; i < 6; i++) c.lineTo(cx + Math.cos(i * Math.PI / 3) * cell * 0.56, cy + Math.sin(i * Math.PI / 3) * cell * 0.49);
                c.closePath();
                c.stroke();
            }
        }
        c.restore();
    }

    // --- Food ---

    drawFood(items) {
        const { c } = this;
        for (const { x, y, r, angle, kind, color } of items) {
            c.save();
            c.translate(x, y);
            c.rotate(kind === 2 ? 0 : angle);
            if (kind === 0) { // a ration
                box(c, -r * 0.9, -r * 0.75, r * 1.8, r * 1.5, 5, color);
                box(c, -r * 0.9, -r * 0.2, r * 1.8, r * 0.4, 0, COLOR.eye);
            } else if (kind === 1) { // a dumpling
                circle(c, 0, 0, r, color);
                c.strokeStyle = 'rgb(19 43 53 / .35)';
                c.lineWidth = 2;
                for (const turn of [-0.6, 0, 0.6]) {
                    c.beginPath();
                    c.moveTo(0, -r * 0.75);
                    c.quadraticCurveTo(turn * r, -r * 0.4, turn * r, r * 0.1);
                    c.stroke();
                }
            } else if (kind === 2) { // a bowl
                circle(c, 0, -r * 0.1, r * 0.72, color);
                c.beginPath();
                c.arc(0, -r * 0.05, r, 0, Math.PI);
                c.fillStyle = COLOR.eye;
                c.fill();
            } else { // a ring
                c.beginPath();
                c.arc(0, 0, r * 0.68, 0, Math.PI * 2);
                c.strokeStyle = color;
                c.lineWidth = r * 0.62;
                c.stroke();
            }
            c.restore();
        }
    }

    drawTrays() {
        const { c, v, floor } = this;
        if (v.trays < 0.02) return;
        for (const [side, y] of [[-1, floor - 62], [1, floor - 128]]) {
            const x = side < 0 ? mix(-190, 0, v.trays) : mix(WIDTH + 190, WIDTH, v.trays);
            const left = side < 0 ? x : x - 150;
            for (let i = 0; i < 3; i++) this.drawFood([{ x: left + 32 + i * 43, y: y - 17, r: 18, angle: 0, kind: (i + (side > 0 ? 1 : 0)) % 3, color: COLOR.food[(i * 2 + (side > 0 ? 1 : 0)) % 5] }]);
            box(c, left, y, 150, 9, 4, COLOR.metalLight);
            box(c, side < 0 ? left - 40 : left + 120, y + 9, 70, 7, 3, COLOR.metal);
        }
    }

    // --- Alien ---

    alienAt(t) {
        const bob = Math.sin(t * 1.5) * (this.calm ? 2 : 7);
        return { x: WIDTH / 2, y: this.floor - 176 + bob };
    }

    drawAlien(t, state) {
        const { c, v } = this;
        const { x, y } = this.alienAt(t);
        const stretch = clamp(v.stretch, -0.2, 0.3);
        if (v.power > 0.02) {
            c.globalAlpha = v.power * 0.35;
            ellipse(c, x, this.floor + 4, 112 - (this.floor - y - 176) * 0.4, 8, COLOR.night);
            c.globalAlpha = 1;
        }
        c.save();
        c.translate(x, y);
        c.rotate(v.lean + Math.sin(t * 0.9) * 0.012);
        c.scale(1 - stretch * 0.6, 1 + stretch);
        if (v.power > 0.01) {
            c.globalAlpha = v.power;
            this.drawBody(t);
        }
        c.globalAlpha = 1;
        this.drawEyes(t);
        c.globalAlpha = v.power;
        this.drawMouth(state);
        c.restore();
        c.globalAlpha = 1;
    }

    bodyPath(t, grow = 0) {
        const { c } = this;
        const w = BODY.halfWidth + grow;
        const top = BODY.top - grow;
        const bottom = BODY.bottom + grow;
        const sway = this.calm ? 0 : Math.sin(t * 2.1) * 4;
        c.beginPath();
        c.moveTo(-w, 24);
        c.bezierCurveTo(-w, top * 0.72, -w * 0.62 + sway, top, sway, top);
        c.bezierCurveTo(w * 0.62 + sway, top, w, top * 0.72, w, 24);
        c.bezierCurveTo(w + 4, bottom * 0.72, w * 0.93, bottom, w * 0.72, bottom);
        // A soft, wavy hem.
        const waves = 4;
        const step = (w * 1.44) / waves;
        for (let i = 0; i < waves; i++) {
            const from = w * 0.72 - i * step;
            const dip = 17 + (this.calm ? 0 : Math.sin(t * 2.6 + i * 1.7) * 7);
            c.bezierCurveTo(from - step * 0.1, bottom + dip, from - step * 0.9, bottom + dip, from - step, bottom);
        }
        c.bezierCurveTo(-w * 0.93, bottom, -w - 4, bottom * 0.72, -w, 24);
        c.closePath();
    }

    drawBody(t) {
        const { c } = this;
        this.bodyPath(t);
        const jelly = c.createLinearGradient(-60, BODY.top, 70, BODY.bottom);
        jelly.addColorStop(0, COLOR.jellyLight);
        jelly.addColorStop(0.42, COLOR.jelly);
        jelly.addColorStop(1, COLOR.shadow);
        c.fillStyle = jelly;
        c.fill();
        c.save();
        c.clip();
        // Bubbles trapped in the jelly.
        for (let i = 0; i < 7; i++) {
            const rise = (t * (0.05 + (i % 3) * 0.02) + i * 0.29) % 1;
            circle(c, -118 + i * 40, mix(BODY.bottom, 40, rise), 4 + (i % 3) * 3, `rgb(255 253 240 / ${0.2 * Math.sin(rise * Math.PI)})`);
        }
        c.rotate(-0.72);
        ellipse(c, 6, -138, 30, 8, 'rgb(255 253 240 / .5)');
        c.restore();
    }

    drawEyes(t) {
        const { c, v } = this;
        const closing = t > this.blinkAt ? Math.sin(clamp((t - this.blinkAt) / 0.18) * Math.PI) : 0;
        const radius = EYE * (1 + v.fear * 0.13);
        const pupil = 29 * (1 - v.fear * 0.55) * (1 + v.joy * 0.22);
        const y = -46;
        for (const side of [-1, 1]) {
            const x = side * 51;
            c.save();
            c.translate(x, y);
            c.scale(1, Math.max(0.05, 1 - closing));
            circle(c, 0, 0, radius, COLOR.eye);
            c.beginPath();
            c.arc(0, 0, radius, 0, Math.PI * 2);
            c.clip();
            // Slightly inward, so he looks at the player.
            const px = -side * 5 + v.lookX * 17;
            const py = 3 + v.lookY * 15;
            circle(c, px, py, pupil, COLOR.pupil);
            circle(c, px - pupil * 0.34, py - pupil * 0.38, pupil * 0.3, COLOR.eye);
            circle(c, px + pupil * 0.36, py + pupil * 0.36, pupil * 0.13, 'rgb(255 253 240 / .75)');
            c.restore();
        }
    }

    drawMouth(state) {
        const { c, v } = this;
        const [first, second] = v.corners;
        const calmMouth = 1 - v.fear;
        for (const side of [-1, 1]) {
            const lift = side < 0 ? first : second;
            ellipse(c, side * 104, 30 - lift * 7, 19 + lift * 5, 11 + lift * 2, `rgb(236 187 179 / ${0.6 + lift * 0.3})`);
        }
        const y = 48;
        const half = mix(17, 38, Math.max(first, second)) * mix(0.55, 1, calmMouth);
        const open = 2 + v.talk * 15 + v.fear * 13 + v.joy * 12;
        const left = y - first * 21 + v.fear * 3;
        const right = y - second * 21 + v.fear * 3;
        const dip = 6 + (first + second) * 5;
        c.beginPath();
        c.moveTo(-half, left);
        c.quadraticCurveTo(0, y + dip - open * 0.5, half, right);
        c.quadraticCurveTo(0, y + dip + open * 1.5, -half, left);
        c.closePath();
        c.fillStyle = COLOR.mouth;
        c.strokeStyle = COLOR.mouth;
        c.lineWidth = 6;
        c.lineJoin = 'round';
        c.stroke();
        c.fill();
    }
}

module.exports = { Scene };
