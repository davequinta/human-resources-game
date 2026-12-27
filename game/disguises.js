import * as THREE from 'three';

// All props share the pilot's coordinate system, including his dive behind the desk.
export class Disguises {
    constructor(root) {
        const sphere = new THREE.SphereGeometry(1, 24, 16);
        const paint = (color, glow = 0) => new THREE.MeshStandardMaterial({
            color, emissive: color, emissiveIntensity: glow, roughness: 0.32,
        });
        const oval = (parent, material, position, scale) => {
            const mesh = new THREE.Mesh(sphere, material);
            mesh.position.set(...position);
            mesh.scale.set(...scale);
            parent.add(mesh);
            return mesh;
        };
        const tube = (parent, material, radius, points) => {
            const path = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
            parent.add(new THREE.Mesh(new THREE.TubeGeometry(path, 32, radius, 10), material));
        };
        const group = (parent, x = 0, y = 0, z = 0) => {
            const g = new THREE.Group();
            g.position.set(x, y, z);
            parent.add(g);
            return g;
        };
        const hive = this.hive = group(root);
        const shell = paint('#192339'), rib = paint('#455C75'), acid = paint('#8CFFD3', 0.75);
        oval(hive, shell, [0, 0.76, -0.42], [1.38, 0.96, 1.04]);
        for (const side of [-1, 1]) {
            const flank = group(hive);
            flank.scale.x = side;
            for (let i = 0; i < 3; i++) {
                const x = 1.12 + i * 0.25;
                tube(flank, shell, 0.102, [[0.42,-0.62,-0.18],[x,0.12,-0.4],[x+0.32,1.05-i*0.42,-0.48],[x+0.18,1.46-i*0.48,-0.5]]);
                oval(flank, acid, [x+0.18,1.46-i*0.48,-0.5], [0.082,0.09,0.082]);
            }
            for (let i = 0; i < 5; i++) {
                const y = -0.16 - i * 0.22;
                tube(flank, rib, 0.066, [[1.02-i*0.07,y,0.32],[0.72-i*0.08,y-0.24,0.52],[0.14,y-0.42,0.56]]);
            }
            for (let i = 0; i < 4; i++) {
                const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.064, 0.24-i*0.025, 12), acid);
                tooth.position.set(0.07+i*0.13,-0.55+i*0.03,0.68);
                tooth.rotation.z = Math.PI + i * 0.09;
                flank.add(tooth);
            }
        }

        const visitor = this.visitor = group(root);
        const green = paint('#91CB41');
        oval(visitor, green, [0,-0.94,-0.1], [0.27,0.6,0.28]);
        oval(visitor, green, [0,-1.42,-0.1], [0.88,0.45,0.52]);
        tube(visitor, green, 0.13, [[-0.5,-1.34,0],[-1.27,-1.26,0.14],[-1.62,-0.54,0.34]]);
        this.peace = group(visitor,-1.62,-0.54,0.34);
        oval(this.peace, green, [0,0.23,0], [0.28,0.34,0.18]);
        for (const side of [-1,1]) {
            const finger = oval(this.peace, green, [side*0.2,0.77,0], [0.096,0.49,0.09]);
            finger.rotation.z = -side*0.29;
            oval(this.peace, green, [side*0.125,0.26,0.13], [0.112,0.14,0.10]);
        }
        oval(this.peace, green, [0.1,0.14,0.19], [0.20,0.089,0.08]).rotation.z = -0.28;

        const beacon = this.beacon = group(root);
        const bronze = paint('#B85F37');
        this.bulb = paint('#FFAD38', 1);
        for (const side of [-1,1]) {
            oval(beacon, bronze, [side*1.07,0.34,-0.18], [0.48,0.6,0.38]);
            oval(beacon, paint('#F19261'), [side*1.23,0.37,0.08], [0.24,0.37,0.12]);
        }
        for (let i = 0; i < 6; i++) {
            oval(beacon, bronze, [0,-0.74-i*0.13,0], [0.4+i*0.032,0.14,0.43]);
        }
        oval(beacon, this.bulb, [0,-1.24,0.43], [0.19,0.22,0.12]);
        this.arm = group(beacon,0.4,-1.4,0.25);
        tube(this.arm, bronze, 0.13, [[0,0,0],[0.92,0.19,0],[1.18,0.81,0.2]]);
        oval(this.arm, bronze, [1.18,0.81,0.2], [0.25,0.24,0.21]);
        tube(this.arm, bronze, 0.088, [[1.16,0.85,0.2],[1.13,1.15,0.25],[0.96,1.4,0.35]]);
        oval(this.arm, this.bulb, [0.96,1.4,0.35], [0.14,0.14,0.14]);
    }

    update(v, t) {
        for (const key of ['hive', 'visitor', 'beacon']) {
            const weight = v[key] || 0;
            this[key].visible = weight > 0.005;
            this[key].scale.setScalar(weight);
        }
        this.peace.rotation.z = 0.18 + Math.sin(t * 4) * 0.19;
        this.arm.rotation.z = 0.08 * Math.sin(t * 2);
        this.bulb.emissiveIntensity = 0.95 + 0.4 * Math.sin(t * 4) + v.talk;
    }
}
