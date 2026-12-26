// The alien in 3D: a floating jelly with one mouth, two big eyes and four spare ones it can swallow.
// No nose, ears, arms or legs.
import * as THREE from 'three';
import { clamp, mix } from './motion';

const COLOR = { jelly: '#7CCBB3', light: '#B9F2DD', deep: '#1F6A70', cheek: '#F2A9A0', eye: '#FFFDF0', pupil: '#0E2530', iris: '#2F7E86', mouth: '#0E3038', tongue: '#E58F88' };
const EYES = [
    { x: -0.475, y: 0.42, z: 0.69, radius: 0.5 },
    { x: 0.475, y: 0.42, z: 0.69, radius: 0.5 },
];
// Smaller and apart, following the curve of his head. In the order they open.
const EXTRA_EYES = [
    { x: 0.27, y: 1.13, z: 0.5, radius: 0.19 },
    { x: -0.31, y: 1.1, z: 0.5, radius: 0.17 },
    { x: -0.83, y: 0.93, z: 0.28, radius: 0.15 },
    { x: 0.8, y: 0.96, z: 0.28, radius: 0.17 },
];
const BUBBLES = 14;
// The point of the body that stays in place while the rest wobbles.
const HEM = -1.2;

// Moves the skin: the top trails behind (wobble) and the hem ripples like a jellyfish.
const DEFORM = /* glsl */`
uniform float uTime, uWobble, uTalk, uRipple;
varying vec3 vPlace;
vec3 deform(vec3 p) {
    float up = p.y - (${HEM.toFixed(2)});
    p.x += uWobble * up * up * 0.16;
    float hem = 1.0 - smoothstep(-1.25, -0.25, p.y);
    float angle = atan(p.z, p.x);
    float wave = sin(angle * 7.0 + uTime * 1.9) * uRipple;
    p.y += hem * wave * 0.085;
    p.xz *= 1.0 + hem * (0.05 * sin(angle * 7.0 + uTime * 1.9 + 1.2) + 0.03 * sin(uTime * 1.5)) * uRipple;
    p.xz *= 1.0 + 0.012 * sin(p.y * 4.0 - uTime * 2.4) * uRipple;
    return p;
}`;

// Draws the mouth and cheeks right on the skin, so they stretch with it.
const FACE = /* glsl */`
uniform vec2 uCorners;
uniform float uOpen, uHalf, uBlush, uPower, uFear, uGlow;
uniform vec3 uLight, uDeep, uCheek, uMouth, uTongue;
uniform float uTime;
varying vec3 vPlace;
// Distance to the mouth: negative inside.
float mouth(vec2 p, out float depth) {
    float s = clamp(p.x / uHalf, -1.0, 1.0);
    float bow = 1.0 - s * s;
    float side = (s + 1.0) * 0.5;
    float corner = mix(uCorners.x, uCorners.y, side) * 0.25;
    float smile = (uCorners.x + uCorners.y) * 0.5;
    // Without a smile, a straight line that opens into an oval.
    float learned = min(smile * 3.0, 1.0);
    float upper = corner - bow * (smile * 0.13 - uOpen * mix(0.17, 0.09, learned) - uFear * 0.05);
    float lower = corner - bow * (smile * 0.21 + uOpen * mix(0.21, 0.36, learned));
    float middle = (upper + lower) * 0.5;
    float half_ = (upper - lower) * 0.5;
    depth = (p.y - lower) / max(upper - lower, 0.001);
    float slope = 1.0 + 0.6 * abs(s) * (abs(uOpen) + smile);
    vec2 d = vec2(max(abs(p.x) - uHalf, 0.0), (abs(p.y - middle) - half_) / slope);
    return (d.x > 0.0 ? length(vec2(d.x, p.y - middle)) : d.y) - 0.024;
}`;

/** Half the outline of the body, spun around to make it. */
function bodyShape() {
    const outline = new THREE.SplineCurve([
        [0.001, 1.36], [0.36, 1.31], [0.74, 1.1], [1.02, 0.7], [1.15, 0.2], [1.2, -0.35], [1.27, -0.85],
        [1.29, -1.08], [1.17, -1.2], [0.98, -1.12], [0.78, -0.9], [0.4, -0.72], [0.001, -0.66],
    ].reverse().map(([x, y]) => new THREE.Vector2(x, y))); // bottom to top, so the outside faces out
    const shape = new THREE.LatheGeometry(outline.getPoints(110), 128);
    // Starts the seam at the back, away from the face.
    shape.rotateY(Math.PI);
    shape.scale(1, 1, 0.86);
    shape.computeVertexNormals();
    return shape;
}

function jellyMaterial(uniforms) {
    const material = new THREE.MeshPhysicalMaterial({
        color: COLOR.jelly, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.13, envMapIntensity: 0.6,
    });
    material.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = shader.vertexShader
            .replace('#include <common>', `#include <common>\n${DEFORM}`)
            .replace('#include <beginnormal_vertex>', /* glsl */`
                vec3 moved = deform(position);
                vec3 side = normalize(cross(normal, abs(normal.y) > 0.95 ? vec3(1., 0., 0.) : vec3(0., 1., 0.)));
                vec3 along = cross(side, normal);
                vec3 objectNormal = normalize(cross(deform(position + along * 0.01) - moved, deform(position + side * 0.01) - moved));
                if (dot(objectNormal, normal) < 0.0) objectNormal = -objectNormal;`)
            .replace('#include <begin_vertex>', 'vec3 transformed = moved;\nvPlace = position;');
        shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', `#include <common>\n${FACE}`)
            .replace('#include <color_fragment>', /* glsl */`
                #include <color_fragment>
                float height = smoothstep(-1.2, 1.3, vPlace.y);
                diffuseColor.rgb = mix(uDeep, diffuseColor.rgb, smoothstep(0.0, 0.62, height));
                diffuseColor.rgb = mix(diffuseColor.rgb, uLight, smoothstep(0.66, 1.0, height) * 0.55);
                float front = step(0.0, vPlace.z);
                vec2 cheek = vec2(abs(vPlace.x) - 0.8, vPlace.y + 0.2 - uBlush * 0.06);
                float blush = front * exp(-dot(cheek * vec2(5.2, 8.2), cheek * vec2(5.2, 8.2))) * uBlush * 0.95;
                diffuseColor.rgb = mix(diffuseColor.rgb, uCheek, blush);
                float mouthDepth;
                float away = mouth(vPlace.xy - vec2(0.0, -0.36), mouthDepth);
                float edge = fwidth(away);
                float inMouth = front * (1.0 - smoothstep(-edge, edge, away));
                float lip = front * (1.0 - smoothstep(0.0, 0.05, away));
                float tongue = smoothstep(0.55, 0.3, mouthDepth + abs(vPlace.x) / uHalf * 0.4) * smoothstep(0.12, 0.4, uOpen);
                diffuseColor.rgb = mix(diffuseColor.rgb, uDeep, lip * 0.45);
                diffuseColor.rgb = mix(diffuseColor.rgb, mix(uMouth, uTongue, tongue * 0.85), inMouth);`)
            .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.75, inMouth);')
            // Light that travels through the jelly: strongest at the thin edges and the hem.
            .replace('#include <emissivemap_fragment>', /* glsl */`
                #include <emissivemap_fragment>
                float facing = clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0);
                float thin = pow(1.0 - facing, 2.2);
                float hem = 1.0 - smoothstep(-1.25, -0.75, vPlace.y);
                vec3 through = uLight * thin * 0.42 + diffuseColor.rgb * (0.13 + hem * 0.3);
                // In the dark he glows a little on his own, like something from the bottom of the sea.
                vec3 deepGlow = vec3(0.03, 0.42, 0.48) * (thin * 0.75 + hem * 0.1 * (0.6 + 0.4 * sin(uTime * 1.3)));
                totalEmissiveRadiance += mix(deepGlow, through, uGlow) * uPower * (1.0 - inMouth);`)
            .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat *= 1.0 - inMouth * 0.85;');
    };
    return material;
}

/** An eyeball whose pupil is painted by the shader, so it can look around and change size. */
function eyeMaterial(uniforms) {
    const material = new THREE.MeshPhysicalMaterial({ color: COLOR.eye, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 0.7 });
    material.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = shader.vertexShader
            .replace('#include <common>', '#include <common>\nvarying vec3 vEye;')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\nvEye = normalize(position);');
        shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', /* glsl */`#include <common>
                varying vec3 vEye;
                uniform vec3 uLook, uPupil, uIris;
                uniform float uPupilSize, uDark, uShine;
                float dot_(vec3 at, float size) { float a = acos(clamp(dot(normalize(vEye), normalize(at)), -1.0, 1.0)); float e = fwidth(a); return 1.0 - smoothstep(size - e, size + e, a); }`)
            .replace('#include <color_fragment>', /* glsl */`
                #include <color_fragment>
                vec3 eye = normalize(vEye);
                float pupil = dot_(uLook, uPupilSize);
                float below = clamp((uLook.y - eye.y) / uPupilSize * 0.5 + 0.5, 0.0, 1.0);
                float ring = smoothstep(uPupilSize * 0.35, uPupilSize * 0.95, acos(clamp(dot(eye, normalize(uLook)), -1.0, 1.0)));
                diffuseColor.rgb *= mix(vec3(1.0), vec3(0.72, 0.86, 0.86), smoothstep(0.35, -0.9, -eye.y) * 0.35);
                diffuseColor.rgb = mix(diffuseColor.rgb, mix(uPupil, uIris, ring * below * below * 0.95), pupil);
                float shine = max(dot_(uLook + vec3(-0.36, 0.4, 0.0) * uPupilSize, uPupilSize * 0.3), 0.75 * dot_(uLook + vec3(0.36, -0.4, 0.0) * uPupilSize, uPupilSize * 0.13)) * uShine;
                diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), shine);`)
            // When nobody is on the call, his eyes are all you can see.
            .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * mix(0.16, 0.85, uDark) + vec3(shine * 0.6);');
    };
    return material;
}

class Alien {
    constructor() {
        this.root = new THREE.Group();
        const color = (name) => ({ value: new THREE.Color(COLOR[name]) });
        this.skin = {
            uTime: { value: 0 }, uWobble: { value: 0 }, uTalk: { value: 0 }, uRipple: { value: 1 },
            uCorners: { value: new THREE.Vector2() }, uOpen: { value: 0 }, uHalf: { value: 0.16 }, uBlush: { value: 0 }, uPower: { value: 0 }, uFear: { value: 0 }, uGlow: { value: 1 },
            uLight: color('light'), uDeep: color('deep'), uCheek: color('cheek'), uMouth: color('mouth'), uTongue: color('tongue'),
        };
        this.body = new THREE.Mesh(bodyShape(), jellyMaterial(this.skin));
        this.body.castShadow = true;
        this.root.add(this.body);
        this.eyes = EYES.map((place) => this.makeEye(place));
        this.extraEyes = EXTRA_EYES.map((place) => this.makeEye(place));
        this.makeBubbles();
    }

    makeEye(place) {
        const { radius } = place;
        const uniforms = {
            uLook: { value: new THREE.Vector3(0, 0, 1) }, uPupilSize: { value: 0.6 }, uDark: { value: 1 }, uShine: { value: 1 },
            uPupil: { value: new THREE.Color(COLOR.pupil) }, uIris: { value: new THREE.Color(COLOR.iris) },
        };
        const holder = new THREE.Group();
        const ball = new THREE.Mesh(new THREE.SphereGeometry(radius, 64, 48), eyeMaterial(uniforms));
        const skin = new THREE.MeshPhysicalMaterial({ color: COLOR.jelly, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.15, emissive: COLOR.jelly, emissiveIntensity: 0, side: THREE.DoubleSide });
        // Half a shell each. They wait hidden inside the head and turn down over the eye.
        const lids = [0, Math.PI].map((turn) => {
            const lid = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.045, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), skin);
            lid.userData.turn = turn;
            holder.add(lid);
            return lid;
        });
        holder.add(ball);
        this.root.add(holder);
        return { place, holder, lids, skin, uniforms };
    }

    makeBubbles() {
        this.bubbles = new THREE.InstancedMesh(
            new THREE.SphereGeometry(1, 16, 12),
            // Drawn over the skin, faintly, so they seem to be inside.
            new THREE.MeshBasicMaterial({ color: COLOR.light, transparent: true, opacity: 0.2, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }),
            BUBBLES,
        );
        this.bubbles.renderOrder = 2;
        this.bubbles.frustumCulled = false;
        this.root.add(this.bubbles);
    }

    update(v, t, calm) {
        const { root, skin } = this;
        const wide = 1 - v.stretch * 0.55;
        // Bigger in the dark: it is hard to tell where he ends.
        const size = mix(1.14, 1, v.light);
        root.scale.set(wide * size, (1 + v.stretch) * size, wide * size);
        root.rotation.set(v.nod + v.near * 0.07, v.turn, v.tilt);
        this.body.visible = v.power > 0.01;

        const smile = Math.max(...v.corners);
        skin.uTime.value = t;
        skin.uRipple.value = calm ? 0.35 : 1;
        skin.uWobble.value = v.wobble;
        skin.uCorners.value.set(v.corners[0], v.corners[1]);
        skin.uOpen.value = clamp(v.talk * 0.62 + v.fear * 0.42 + v.joy * 0.5, 0, 1.1);
        skin.uHalf.value = mix(0.17, 0.4, smile) * mix(1, 0.72, v.fear) * (1 - 0.25 * v.talk * (1 - clamp(smile))) + v.joy * 0.09;
        skin.uBlush.value = v.blush;
        skin.uGlow.value = v.light;
        skin.uFear.value = v.fear;
        skin.uPower.value = v.power;

        this.moveEyes(v, t);
        this.moveBubbles(v, t);
    }

    moveEyes(v, t) {
        this.eyes.forEach((eye, i) => {
            this.moveEye(eye, v, 1, v.scan * 0.5 * Math.sin(t * (1.7 + i * 0.5) + i * 2));
        });
        this.extraEyes.forEach((eye, i) => {
            this.moveEye(eye, v, v.extraEyes[i], v.scan * 0.8 * Math.sin(t * (2.3 + i * 0.6) + i * 2.4));
        });
    }

    /** `out` goes from 0, swallowed by the jelly, to 1. `wander` is where this eye looks on its own. */
    moveEye({ place, holder, lids, skin, uniforms }, v, out, wander) {
        const side = Math.sign(place.x);
        const up = place.y - HEM;
        // In the dark, closed eyes would show as black holes.
        holder.visible = out > 0.02 && !(v.blink > 0.97 && v.power < 0.5);
        holder.position.set(place.x + v.wobble * up * up * 0.16, place.y, place.z + 0.02 * v.fear - (1 - out) * place.radius);
        holder.scale.setScalar((1 + v.fear * 0.13) * out);
        // Slightly inward, so he looks at the player.
        uniforms.uLook.value.set(-place.x * 0.27 + (v.lookX + wander) * 0.62 - v.turn * 0.35, -0.02 - Math.max(0, place.y - 0.6) * 0.3 + (v.lookY + wander * 0.4) * 0.55, 1).normalize();
        // Small, hard pupils in the dark. They soften as the light comes up.
        uniforms.uPupilSize.value = mix(0.36, 0.62, v.light) * (1 - v.fear * 0.5) * (1 + v.joy * 0.2 + v.near * 0.05);
        uniforms.uDark.value = 1 - v.power * mix(0.25, 1, v.light);
        uniforms.uShine.value = mix(0.25, 1, v.light);
        const smile = clamp(Math.max(...v.corners));
        const closed = [Math.max(v.blink, v.lids), Math.max(v.blink, smile * 0.24 + v.joy * 0.1)];
        lids.forEach((lid, i) => {
            // Both meet a little below the middle of the eye.
            lid.rotation.x = mix(i === 0 ? -1.3 : 1.3, i === 0 ? 0.47 : 0.43, closed[i]) + lid.userData.turn;
            lid.rotation.z = i === 0 ? -side * v.fear * 0.2 : 0;
            lid.visible = closed[i] > 0.02;
        });
        skin.emissiveIntensity = 0.16 * v.power * v.light;
    }

    moveBubbles(v, t) {
        const place = this.place || (this.place = new THREE.Object3D());
        for (let i = 0; i < BUBBLES; i++) {
            const rise = (t * (0.045 + (i % 3) * 0.02) + i * 0.377) % 1;
            const across = ((i * 0.618) % 1 - 0.5) * 1.75;
            place.position.set(across + Math.sin(t * 0.8 + i) * 0.04, mix(-0.95, -0.42 + Math.abs(across) * 0.35, rise), 0.7);
            place.scale.setScalar((0.018 + (i % 4) * 0.012) * Math.sin(rise * Math.PI) * v.power * mix(0.5, 1, v.light));
            place.updateMatrix();
            this.bubbles.setMatrixAt(i, place.matrix);
        }
        this.bubbles.instanceMatrix.needsUpdate = true;
    }
}

export { Alien };
