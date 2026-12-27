// Puts the alien and his ship on screen. Reads the call's state and never changes it.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Motion, mix } from './motion';
import { FoodPile, KINDS } from './food';
import { Encounter } from './encounter';
import { Alien } from './alien';
import { Ship, FoodView } from './ship';

const NIGHT = '#0B1420';
const PANEL = 176;           // screen pixels at the bottom kept for subtitles and buttons
const VIEW = { width: 4.05, minHeight: 4.7, distance: 8.6, y: 2.12 };
const ALIEN_Y = 1.72;
// Presage reads the camera on this same computer, so the picture is not drawn sharper than this.
const MAX_PIXEL_RATIO = 1.75;

class Scene {
    constructor(canvas, calm) {
        this.canvas = canvas;
        this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
        this.renderer.setClearColor(NIGHT);
        this.renderer.toneMapping = THREE.NeutralToneMapping;
        this.renderer.toneMappingExposure = 1;
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFShadowMap;

        this.encounter = new Encounter();
        this.world = new THREE.Scene();
        const surroundings = new THREE.PMREMGenerator(this.renderer);
        this.world.environment = surroundings.fromScene(new RoomEnvironment(), 0.04).texture;
        this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 40);

        this.motion = new Motion(calm);
        this.pile = new FoodPile();
        this.alien = new Alien();
        this.ship = new Ship();
        this.food = new FoodView(this.pile.max);
        this.world.add(this.ship.root, this.alien.root, this.food.root);
        this.addLights();
        this.lastT = null;
        this.size = '';
        this.warmUp();
    }

    /** Draws everything once, unseen. If not, the first reaction would freeze the call for a second. */
    warmUp() {
        const { v } = this.motion;
        Object.assign(v, { power: 1, light: 1, extraEyes: [1, 1, 1, 1], lamp: 1, alarm: 1, doors: 0.5, shield: 0.5, trays: 1, blink: 0.5 });
        this.pile.items = Array.from({ length: KINDS }, (_, kind) => ({ x: 0, y: 1, z: 1, r: 0.2, spinX: 0, spinZ: 0, turn: 0, kind }));
        this.encounter.draw(this.renderer, 0, 0, 0, true);
        this.show(0);
        this.reset();
    }

    addLights() {
        this.lights = [];
        /** `inDark` is how much of it is left when the ship is dark. */
        const add = (light, intensity, [x, y, z], inDark = 0.035) => {
            light.position.set(x, y, z);
            this.world.add(light);
            this.lights.push({ light, intensity, inDark });
            return light;
        };
        const key = add(new THREE.DirectionalLight('#FFF1DC', 1), 2.3, [-3, 6.5, 5.5]);
        key.castShadow = true;
        key.shadow.mapSize.set(1024, 1024);
        key.shadow.radius = 5;
        key.shadow.bias = -0.0006;
        key.shadow.normalBias = 0.03;
        Object.assign(key.shadow.camera, { left: -3.4, right: 3.4, top: 4.4, bottom: -3.2, near: 1, far: 16 });
        add(new THREE.HemisphereLight('#BDEBE6', '#17404A', 1), 0.75, [0, 5, 0]);
        // From the window, to draw the floating eye casings.
        add(new THREE.PointLight('#A6E4F2', 1, 7, 1.5), 9, [0.9, 3.3, -1.5], 0.7);
        add(new THREE.PointLight('#7FF0D8', 1, 4, 1.4), 1.6, [0, 0.3, 0.2]);
    }

    reset() {
        this.motion.reset();
        this.pile.reset();
        this.lastT = null;
    }

    /** Fits the ship above the subtitles, whatever the window's shape. The floor continues behind them. */
    fit() {
        const { canvas, camera, renderer } = this;
        const width = canvas.clientWidth;
        const height = canvas.clientHeight;
        const size = `${width}x${height}@${window.devicePixelRatio}`;
        if (size === this.size || !width || !height) return;
        this.size = size;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
        renderer.setSize(width, height, false);
        const visible = Math.max(120, height - PANEL);
        const tall = Math.max(VIEW.minHeight, VIEW.width * visible / width);
        camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(tall / 2 / VIEW.distance));
        camera.aspect = width / visible;
        camera.setViewOffset(width, visible, 0, 0, width, height);
        camera.updateProjectionMatrix();
    }

    /** `state` is null when nobody is on the call: only his eyes show in the dark. */
    draw(state, t) {
        const dt = this.lastT === null ? 0 : Math.min(0.033, t - this.lastT);
        this.lastT = t;
        this.motion.update(state, t, dt);
        this.pile.update(state && state.tracking !== false && state.word === 'hungry' ? state.level : 0, dt);
        this.show(t);
    }

    show(t) {
        this.fit();
        const { v, calm } = this.motion;
        if (v.inDark) {
            const closing = this.motion.wasPose === 'blinking' ? Math.min(1, v.blink * 1.12) : 0;
            this.encounter.draw(this.renderer, t - this.motion.calledAt, v.scan, closing, calm, v.extras, 0, null, null, v.single);
            return;
        }
        const alienY = ALIEN_Y + v.bob;
        this.alien.root.position.set(v.shake, alienY - 1.78 * v.duck, v.near * 0.42);
        this.alien.update(v, t, calm);
        this.ship.update(v, t, alienY);
        this.food.update(this.pile.items);

        for (const { light, intensity, inDark } of this.lights) {
            light.intensity = intensity * v.power * mix(inDark, 1, v.light) * mix(1, 0.6, v.lamp) * mix(1, 0.7, v.shield);
        }
        this.world.environmentIntensity = 0.42 * v.power * mix(0.07, 1, v.light) * mix(1, 0.5, v.lamp);
        this.ship.root.visible = v.power > 0.01;
        this.food.root.visible = v.power > 0.01;

        // The camera breathes a little, so the room feels deep.
        const drift = calm ? 0 : 1;
        const zoom = 1 + v.reveal * (calm ? 0 : 0.55) - v.shield * 0.08;
        if (Math.abs(this.camera.zoom - zoom) > 0.0001) {
            this.camera.zoom = zoom;
            this.camera.updateProjectionMatrix();
        }
        this.camera.position.set(Math.sin(t * 0.23) * 0.22 * drift + v.shake, VIEW.y + 0.12 + Math.sin(t * 0.31) * 0.08 * drift, VIEW.distance);
        this.camera.lookAt(0, VIEW.y, 0);
        this.renderer.render(this.world, this.camera);
        if (v.reveal > 0 && v.power > 0.01) {
            this.encounter.draw(this.renderer, t - this.motion.calledAt, 0, 0, calm, false,
                1 - v.reveal, this.alien.eyes, this.camera, v.single);
        }
    }
}

export { Scene };
