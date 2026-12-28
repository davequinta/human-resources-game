// The inside of the ship in 3D: walls, window, warning lamp, doors, shields, trays and food.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mix } from './motion';
import { KINDS } from './food';

const COLOR = { wall: '#0B1827', rib: '#263F52', metal: '#3A5265', dark: '#14323B', glow: '#8FF0DC', alarm: '#FF5A45', shield: '#9FE8F2', lampOff: '#6E2F32' };
const FOOD_COLORS = ['#EFA22F', '#EFC67E', '#DD6B3A', '#DE5F82', '#A98AD8'];
const WINDOW = { y: 3.15, z: -2.75, radius: 1.62 };
const ROOM_RADIUS = 3.6;
// The room is wider than it is deep, so its walls reach the sides of the window.
const ROOM_WIDTH = 2;

const paint = (color, options) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.25, ...options });

function mesh(geometry, material, [x, y, z] = [0, 0, 0], shadow = true) {
    const it = new THREE.Mesh(geometry, material);
    it.position.set(x, y, z);
    it.receiveShadow = shadow;
    return it;
}

/** Oceans, land and clouds, painted once. */
function earthTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const c = canvas.getContext('2d');
    c.fillStyle = '#2F78C4';
    c.fillRect(0, 0, 512, 256);
    const blob = (x, y, r, fill, flat = 0.6) => {
        c.fillStyle = fill;
        c.beginPath();
        c.ellipse(x, y, r, r * flat, x, 0, Math.PI * 2);
        c.fill();
    };
    for (let i = 0; i < 60; i++) {
        const middle = [[110, 90], [150, 170], [290, 80], [310, 150], [420, 95], [450, 190]][i % 6];
        blob(middle[0] + Math.sin(i * 7.1) * 34, middle[1] + Math.cos(i * 4.3) * 26, 9 + (i % 5) * 4, i % 4 ? '#6FB26B' : '#C9B77A', 0.8);
    }
    for (let i = 0; i < 90; i++) {
        c.fillStyle = 'rgb(255 255 255 / .42)';
        c.beginPath();
        c.ellipse((Math.floor(i / 6) * 131 + (i % 6) * 13) % 512, 30 + (Math.floor(i / 6) * 67) % 200 + (i % 3) * 3, 13, 6, 0, 0, Math.PI * 2);
        c.fill();
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
}

/** Grey, with craters. */
function moonTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const c = canvas.getContext('2d');
    c.fillStyle = '#C9CDC8';
    c.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 70; i++) {
        const [x, y, r] = [(i * 89.3) % 512, 20 + (i * 57.7) % 216, 4 + (i % 7) * 2.6];
        for (const [offset, fill] of [[0, '#A9AFAC'], [1.5, '#B9BEBA']]) {
            c.fillStyle = fill;
            c.beginPath();
            c.arc(x + offset, y + offset, r - offset, 0, Math.PI * 2);
            c.fill();
        }
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
}

/** A light that fades at the edges. Cheaper than real bloom, and Presage needs the computer too. */
function glowTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const c = canvas.getContext('2d');
    const fade = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    fade.addColorStop(0, 'rgb(255 255 255 / 1)');
    fade.addColorStop(0.25, 'rgb(255 255 255 / .38)');
    fade.addColorStop(1, 'rgb(255 255 255 / 0)');
    c.fillStyle = fade;
    c.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(canvas);
}

class Ship {
    constructor() {
        this.root = new THREE.Group();
        this.glow = glowTexture();
        this.buildRoom();
        this.buildWindow();
        this.buildLamp();
        this.buildShield();
        this.buildTrays();
    }

    makeGlow(color, size, [x, y, z]) {
        const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
        sprite.position.set(x, y, z);
        sprite.scale.setScalar(size);
        this.root.add(sprite);
        return sprite;
    }

    buildRoom() {
        const { root } = this;
        const wall = paint(COLOR.wall, { side: THREE.BackSide, roughness: 0.8 });
        root.add(mesh(new THREE.SphereGeometry(ROOM_RADIUS, 64, 40), wall, [0, 2.3, 0.3]));
        root.children[0].scale.set(ROOM_WIDTH, 1.25, 1);
        // Ribs follow the wall, like the inside of a whale.
        const rib = paint(COLOR.rib, { roughness: 0.4 });
        for (const angle of [-1.12, -0.74, -0.4, 0.4, 0.74, 1.12]) {
            const stretched = new THREE.Group();
            stretched.scale.x = ROOM_WIDTH;
            const arc = mesh(new THREE.TorusGeometry(ROOM_RADIUS - 0.02, 0.115, 14, 90), rib, [0, 2.3, 0.3]);
            arc.scale.set(1, 1.25, 1);
            arc.rotation.y = Math.PI / 2 - angle;
            stretched.add(arc);
            root.add(stretched);
        }
        const floor = mesh(new THREE.CylinderGeometry(8, 8, 0.16, 96), paint('#12202D', { roughness: 0.62, metalness: 0.2 }), [0, -0.08, 0]);
        root.add(floor);
        // The pad he floats over.
        const pad = mesh(new THREE.CylinderGeometry(1.2, 1.32, 0.07, 72), paint(COLOR.dark, { roughness: 1, metalness: 0 }), [0, 0.03, 0]);
        this.ring = mesh(new THREE.TorusGeometry(1.2, 0.028, 12, 96), new THREE.MeshBasicMaterial({ color: COLOR.glow }), [0, 0.075, 0], false);
        this.ring.rotation.x = Math.PI / 2;
        root.add(pad, this.ring);
        // Little lights on the wall that nobody on board remembers the use of.
        this.buttons = [];
        for (let i = 0; i < 14; i++) {
            const side = i % 2 ? 1 : -1;
            const angle = side * (0.88 + (i % 4 > 1 ? 0.1 : 0));
            const y = 0.95 + Math.floor(i / 4) * 0.21;
            const light = mesh(new THREE.SphereGeometry(0.042, 12, 10), new THREE.MeshBasicMaterial({ color: ['#8FF0DC', '#F2B84B', '#ECBBB3'][i % 3] }), [Math.sin(angle) * 3.05 * 1.25, y, 0.3 - Math.cos(angle) * 3.05], false);
            this.buttons.push({ light, color: light.material.color.clone() });
            root.add(light);
        }
    }

    buildWindow() {
        const { root } = this;
        const { y, z, radius } = WINDOW;
        this.space = new THREE.Group();
        this.space.position.set(0, y, z);
        const sky = new THREE.Mesh(new THREE.CircleGeometry(radius, 72), new THREE.MeshBasicMaterial({ color: '#060E1A' }));
        this.space.add(sky);
        const points = [];
        for (let i = 0; i < 130; i++) {
            const angle = i * 2.399;
            const r = Math.sqrt((i + 0.5) / 130) * (radius - 0.06);
            points.push(Math.cos(angle) * r, Math.sin(angle) * r, 0.01);
        }
        const stars = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
        this.stars = new THREE.Points(stars, new THREE.PointsMaterial({ color: '#D9F0F0', size: 0.11, map: this.glow, transparent: true, depthWrite: false }));
        this.space.add(this.stars);
        this.earth = new THREE.Mesh(new THREE.SphereGeometry(0.3, 40, 28), new THREE.MeshLambertMaterial({ map: earthTexture(), color: '#8E9AA0' }));
        // Almost flat, so the doors can slide in front of it.
        const flat = new THREE.Group();
        flat.scale.z = 0.1;
        flat.position.set(0.2, 1.06, 0.01);
        flat.add(this.earth);
        this.space.add(flat);
        // They are parked behind the moon, with Earth peeking over its edge.
        this.moon = new THREE.Mesh(new THREE.SphereGeometry(0.64, 48, 32), new THREE.MeshLambertMaterial({ map: moonTexture(), color: '#8F9A9C' }));
        const flatMoon = new THREE.Group();
        flatMoon.scale.z = 0.05;
        flatMoon.position.set(-0.6, 0.72, 0.03);
        flatMoon.add(this.moon);
        this.space.add(flatMoon);
        root.add(this.space);
        this.earthGlow = this.makeGlow('#5FA8F0', 1.15, [0.2, y + 1.06, z + 0.02]);

        const frame = mesh(new THREE.TorusGeometry(radius + 0.09, 0.17, 24, 110), paint(COLOR.metal, { roughness: 0.3, metalness: 0.5 }), [0, y, z + 0.1]);
        root.add(frame);
        for (let i = 0; i < 12; i++) {
            const angle = (i + 0.5) * Math.PI / 6;
            root.add(mesh(new THREE.SphereGeometry(0.045, 14, 10), paint(COLOR.dark), [Math.cos(angle) * (radius + 0.09), y + Math.sin(angle) * (radius + 0.09), z + 0.26]));
        }
        // Two half discs that slide shut.
        this.doors = [-1, 1].map((side) => {
            const door = new THREE.Group();
            const plate = new THREE.Shape().absarc(0, 0, radius, -Math.PI / 2, Math.PI / 2, false);
            const metal = paint('#4C8E98', { roughness: 0.72, metalness: 0.15 });
            const half = mesh(new THREE.ExtrudeGeometry(plate, { depth: 0.09, bevelSize: 0.02, bevelThickness: 0.02, curveSegments: 48 }), metal);
            if (side < 0) half.rotation.z = Math.PI;
            door.add(half);
            const edge = mesh(new RoundedBoxGeometry(0.13, radius * 1.98, 0.17, 3, 0.03), paint('#F2B84B', { roughness: 0.5 }), [side * 0.075, 0, 0.07]);
            door.add(edge);
            for (let i = -1; i <= 1; i++) door.add(mesh(new THREE.TorusGeometry(0.16, 0.035, 10, 32), paint(COLOR.dark), [side * 0.68, i * 0.72, 0.12]));
            door.position.set(0, y, z + 0.06);
            this.root.add(door);
            return { door, side };
        });
    }

    buildLamp() {
        const { root } = this;
        this.lamp = new THREE.Group();
        this.lamp.position.set(-1.5, 3.62, 0.15);
        this.lamp.add(mesh(new THREE.CylinderGeometry(0.25, 0.29, 0.12, 40), paint(COLOR.metal, { metalness: 0.6, roughness: 0.3 })));
        this.dome = mesh(new THREE.SphereGeometry(0.2, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: COLOR.lampOff, roughness: 0.12, clearcoat: 1, emissive: COLOR.alarm, emissiveIntensity: 0 }), [0, 0.06, 0]);
        this.dome.scale.y = 1.25;
        this.lamp.add(this.dome);
        root.add(this.lamp);
        this.alarm = new THREE.PointLight(COLOR.alarm, 0, 14, 1.1);
        this.alarm.position.set(-1.35, 3.7, 0.9);
        root.add(this.alarm);
        this.lampGlow = this.makeGlow(COLOR.alarm, 2.5, [-1.5, 3.78, 0.3]);
    }

    buildShield() {
        this.shieldLook = { uTime: { value: 0 }, uOn: { value: 0 }, uColor: { value: new THREE.Color(COLOR.shield) } };
        this.shield = new THREE.Mesh(new THREE.SphereGeometry(1.86, 72, 48), new THREE.ShaderMaterial({
            uniforms: this.shieldLook,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            vertexShader: 'varying vec3 vN, vV, vP; void main() { vec4 m = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-m.xyz); vP = position; gl_Position = projectionMatrix * m; }',
            fragmentShader: /* glsl */`
                uniform float uTime, uOn; uniform vec3 uColor; varying vec3 vN, vV, vP;
                float hexEdge(vec2 p) {
                    vec2 s = vec2(1.0, 1.732);
                    vec2 a = mod(p, s) - s * 0.5, b = mod(p - s * 0.5, s) - s * 0.5;
                    vec2 g = dot(a, a) < dot(b, b) ? a : b;
                    g = abs(g);
                    return 0.5 - max(g.x, dot(g, vec2(0.5, 0.866)));
                }
                void main() {
                    float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.4);
                    float edge = hexEdge(vP.xy * 3.1);
                    float line = 1.0 - smoothstep(0.02, 0.02 + fwidth(edge) * 1.6 + 0.02, edge);
                    // It closes from the floor up, with a bright band at the front.
                    float top = mix(-2.1, 2.3, uOn);
                    float built = 1.0 - smoothstep(top - 0.1, top, vP.y);
                    float band = exp(-abs(vP.y - top) * 9.0) * (1.0 - smoothstep(0.9, 1.0, uOn));
                    float sweep = exp(-abs(fract(vP.y * 0.22 - uTime * 0.35) - 0.5) * 16.0);
                    float light = rim * 0.9 + line * (rim * 1.1 + 0.012 + sweep * 0.05);
                    gl_FragColor = vec4(uColor, (light * built + band * 0.9) * min(1.0, uOn * 4.0));
                    #include <colorspace_fragment>
                }`,
        }));
        this.shield.renderOrder = 5;
        this.root.add(this.shield);
        this.shieldLight = new THREE.PointLight(COLOR.shield, 0, 6, 1.2);
        this.shieldLight.position.set(0, 0.7, 2.1);
        this.root.add(this.shieldLight);
    }

    buildTrays() {
        this.trays = [[-1, 0.92, 0.55], [1, 1.62, 0.35]].map(([side, y, z]) => {
            const tray = new THREE.Group();
            tray.position.set(0, y, z);
            tray.add(mesh(new RoundedBoxGeometry(1.25, 0.07, 0.62, 4, 0.03), paint('#A9C8CC', { metalness: 0.75, roughness: 0.22 })));
            tray.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 6, 16), paint(COLOR.metal, { metalness: 0.6 }), [side * 3.3, -0.08, 0]));
            tray.children[1].rotation.z = Math.PI / 2;
            for (let i = 0; i < 3; i++) {
                const kind = (i + (side > 0 ? 2 : 0)) % KINDS;
                const dish = new THREE.Group();
                for (const { geometry, material } of foodParts(kind)) {
                    const part = mesh(geometry, material);
                    part.castShadow = true;
                    dish.add(part);
                }
                dish.scale.setScalar(0.17);
                dish.position.set((i - 1) * 0.39, 0.19, 0.02);
                tray.add(dish);
            }
            this.root.add(tray);
            return { tray, side };
        });
    }

    update(v, t, alienY) {
        const lit = v.power * mix(0.3, 1, v.light);
        this.ring.material.color.set(COLOR.glow).lerp(new THREE.Color(COLOR.alarm), v.lamp).multiplyScalar(lit * (0.75 + 0.25 * Math.sin(t * 1.5)));
        this.buttons.forEach(({ light, color }, i) => light.material.color.copy(color).multiplyScalar(lit * (Math.sin(t * (0.5 + (i % 5) * 0.21) + i * 2.1) > -0.2 ? 1 : 0.16)));
        this.earth.visible = this.moon.visible = false;
        this.earth.rotation.set(0.35, t * 0.12, 0.2);
        this.earthGlow.material.opacity = 0.09 * lit * (1 - v.doors);
        this.space.visible = v.power > 0.02 && v.doors < 0.995;
        this.stars.material.opacity = v.power;
        this.space.children[0].material.color.set('#060E1A').multiplyScalar(v.power);
        this.stars.rotation.z = t * 0.008;

        for (const { door, side } of this.doors) {
            // Squeezed as they open, so they slip behind the frame.
            const shut = Math.max(0.001, v.doors);
            door.scale.x = shut;
            door.position.x = side * WINDOW.radius * (1 - shut);
            door.visible = v.doors > 0.01;
        }

        this.dome.material.emissiveIntensity = v.alarm * 2.6;
        this.lampGlow.material.opacity = v.alarm * 0.85 * lit;
        this.alarm.intensity = v.alarm * (16 + 26 * v.shield) * lit;

        this.shield.visible = v.shield > 0.01;
        this.shield.position.y = alienY;
        this.shieldLook.uOn.value = v.shield;
        this.shieldLook.uTime.value = t;
        this.shieldLight.intensity = v.shield * 3.2 * lit;

        for (const { tray, side } of this.trays) {
            tray.position.x = side * mix(7.6, 1.42, v.trays);
            tray.visible = v.trays > 0.01;
        }
    }
}

/** What each kind of food is made of, for a radius of 1. */
function foodParts(kind) {
    const main = FOOD_COLORS[kind];
    const soft = (color) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3 });
    const cream = '#FFFDF0';
    if (kind === 0) return [ // a ration
        { geometry: new RoundedBoxGeometry(1.7, 1.35, 1.35, 5, 0.24), material: soft(main) },
        { geometry: new RoundedBoxGeometry(1.74, 0.42, 1.39, 4, 0.1), material: soft(cream) },
    ];
    if (kind === 1) { // a dumpling
        const dough = new THREE.SphereGeometry(1, 48, 32);
        const at = dough.attributes.position;
        for (let i = 0; i < at.count; i++) {
            const p = new THREE.Vector3().fromBufferAttribute(at, i);
            const pleat = 1 + 0.075 * Math.sin(Math.atan2(p.z, p.x) * 11 + p.y * 3) * Math.max(0, p.y);
            at.setXYZ(i, p.x * pleat, p.y * 0.82 + 0.3 * Math.max(0, p.y) ** 6, p.z * pleat);
        }
        dough.computeVertexNormals();
        return [{ geometry: dough, material: soft(main) }];
    }
    if (kind === 2) { // a bowl
        const bowl = new THREE.LatheGeometry([[0.001, -0.8], [0.42, -0.8], [0.8, -0.45], [1, 0.1], [0.92, 0.12], [0.7, -0.3], [0.001, -0.45]].map(([x, y]) => new THREE.Vector2(x, y)), 40);
        return [
            { geometry: bowl, material: soft(cream) },
            { geometry: new THREE.SphereGeometry(0.82, 32, 20).scale(1, 0.62, 1).translate(0, 0.06, 0), material: soft(main) },
        ];
    }
    if (kind === 3) return [ // a ring with icing
        { geometry: new THREE.TorusGeometry(0.64, 0.36, 20, 44).rotateX(Math.PI / 2), material: soft('#E3B071') },
        { geometry: new THREE.TorusGeometry(0.64, 0.345, 20, 44).rotateX(Math.PI / 2).scale(1, 0.8, 1).translate(0, 0.12, 0), material: soft(main) },
    ];
    return [ // a fruit nobody on Earth has seen
        { geometry: new THREE.IcosahedronGeometry(0.88, 6), material: soft(main) },
        { geometry: new THREE.ConeGeometry(0.24, 0.62, 16).translate(0, 1, 0), material: soft('#4FA08A') },
    ];
}

/** Draws every piece of the pile with only a few calls to the graphics card. */
class FoodView {
    constructor(max) {
        this.root = new THREE.Group();
        this.kinds = Array.from({ length: KINDS }, (_, kind) => foodParts(kind).map(({ geometry, material }) => {
            const all = new THREE.InstancedMesh(geometry, material, max);
            all.castShadow = true;
            all.receiveShadow = true;
            all.frustumCulled = false;
            this.root.add(all);
            return all;
        }));
        this.place = new THREE.Object3D();
        this.place.rotation.order = 'XZY';
    }

    update(items) {
        const { place } = this;
        this.kinds.forEach((parts, kind) => {
            const mine = items.filter((item) => item.kind === kind);
            mine.forEach((item, i) => {
                place.position.set(item.x, item.y, item.z);
                // Bowls stay upright: nobody wants to clean that up.
                if (kind === 2) place.rotation.set(0, item.turn, 0);
                else place.rotation.set(item.spinX, item.turn, item.spinZ);
                place.scale.setScalar(item.r);
                place.updateMatrix();
                for (const part of parts) part.setMatrixAt(i, place.matrix);
            });
            for (const part of parts) {
                part.count = mine.length;
                part.instanceMatrix.needsUpdate = true;
            }
        });
    }
}

export { Ship, FoodView };
