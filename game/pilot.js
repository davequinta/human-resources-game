// A floating pilot. Four independent optical organs surround the primary pair.
// Each closed eye looks like an amber seam in a small levitating shell.
import { Disguises } from './disguises.js';
import * as THREE from 'three';

function luminous(color, intensity) {
    return new THREE.MeshStandardMaterial({
        color, emissive: color, emissiveIntensity: intensity, roughness: 0.29,
    });
}

export class Pilot {
    constructor(root, eyes) {
        this.root = new THREE.Group();
        root.add(this.root);
        this.disguises = new Disguises(this.root);
        this.light = luminous('#79FFEC', 0.68);
        const shell = luminous('#44317C', 0.18);
        const amber = luminous('#FF9038', 0.7);
        const orb = new THREE.SphereGeometry(1, 32, 24);
        this.saucer = new THREE.Group();
        this.saucer.position.y = -0.87;
        this.root.add(this.saucer);
        const hull = new THREE.Mesh(orb, new THREE.MeshStandardMaterial({
            color: '#BBCDE2', metalness: 0.48, roughness: 0.26,
        }));
        hull.scale.set(1.72, 0.32, 1.32);
        this.saucer.add(hull);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(1.71, 0.045, 10, 96), amber);
        rim.rotation.x = Math.PI / 2;
        rim.scale.y = 0.77;
        this.saucer.add(rim);
        for (let i = 0; i < 16; i++) {
            const a = i * Math.PI / 8;
            const port = new THREE.Mesh(orb, i % 2 ? shell : this.light);
            port.position.set(1.49 * Math.cos(a), 0.15, 1.14 * Math.sin(a));
            port.scale.set(0.095, 0.05, 0.095);
            this.saucer.add(port);
        }
        this.core = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), this.light);
        this.root.add(this.core);
        this.rings = [0.66, 0.44, 0.24].map((radius, i) => {
            const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.048, 12, 72), shell);
            const filament = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.014, 8, 72), this.light);
            filament.position.z = 0.065;
            ring.add(filament);
            this.root.add(ring);
            return ring;
        });
        this.satellites = eyes.map(({ holder, place }, i) => {
            const socket = new THREE.Group();
            const casing = new THREE.Mesh(orb, shell);
            const r = place.radius;
            casing.scale.set(r * 1.09, r * 1.08, r);
            socket.add(casing);
            const seam = new THREE.Mesh(new THREE.TorusGeometry(r * 1.04, 0.018, 10, 48), amber);
            seam.position.z = r * 0.27;
            socket.add(seam);
            socket.add(holder);
            this.root.add(socket);
            return { socket, holder, r, side: i % 2 ? 1 : -1, upper: i < 2 };
        });
    }

    update(v, t, calm) {
        this.root.visible = v.power > 0.01;
        this.light.emissiveIntensity = 0.48 + v.talk * 1.1 + v.blush * 0.5;
        const time = calm ? 0 : t;
        this.disguises.update(v, time);
        const retro = v.retro || 0;
        const orbit = Math.max(0, 1 - retro - (v.slime || 0) - (v.hive || 0) - (v.visitor || 0) - (v.beacon || 0));
        this.saucer.visible = retro > 0.01;
        this.saucer.scale.setScalar(retro);
        this.saucer.rotation.z = 0.055 * Math.sin(time * 2);
        this.core.visible = orbit > 0.01;
        this.core.position.y = -1.13;
        this.core.rotation.y = time;
        this.core.scale.setScalar(orbit * (0.84 + v.talk * 0.45));
        this.rings.forEach((ring, i) => {
            ring.visible = this.core.visible;
            ring.scale.setScalar(orbit);
            ring.position.y = -0.93 - i * 0.21 + 0.035 * Math.sin(time * 3.1 - i);
            ring.rotation.set(1.43 + 0.1 * Math.sin(time * 2 + i), 0.17 * Math.cos(time * 2.2 - i), 0);
        });
        this.satellites.forEach(({ socket, holder, r, side, upper }, i) => {
            const opening = Math.min(1, v.extraEyes[i]);
            const phase = time * (1.4 + i * 0.18) + i * 2.1;
            const tuck = Math.max(v.duck, v.shield);
            const x = (upper ? 1.37 : 1.72) + 0.07 * Math.sin(phase) + opening * 0.22;
            const y = (upper ? 1.14 : 0.09) + 0.14 * Math.cos(phase) + v.joy * 0.13;
            socket.position.set(side * x * (1 - tuck * 0.34), y - tuck * 0.29,
                0.16 + 0.25 * Math.sin(phase * 0.7) - tuck * 0.58);
            socket.rotation.set(0.12 * Math.cos(phase), -side * 0.17, side * 0.2);
            socket.scale.setScalar(orbit * 0.62 * (1 - opening) + opening);
            socket.visible = socket.scale.x > 0.01;
            holder.position.z = r * (0.18 + opening * 0.57);
        });
    }
}
