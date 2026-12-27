// The lunar pilot's face, animated mouth and six eyes.
import { Pilot } from './pilot';
import * as THREE from 'three';
import { clamp, mix } from './motion';

const COLOR = { coat: '#9875E5', light: '#CEBDFF', deep: '#6442AE', cheek: '#FF789E', eye: '#FFEFCA', pupil: '#170E35', iris: '#F5942A', mouth: '#210F3A', tongue: '#F895A5' };
const BUBBLES = 14;
const PALETTE = {
    coat: [COLOR.coat, '#7CCBB3', '#A5BACE'],
    light: [COLOR.light, '#B9F2DD', '#EBF9FF'],
    deep: [COLOR.deep, '#1F6A70', '#4B668B'],
};
for (const key in PALETTE) PALETTE[key] = PALETTE[key].map(hex => new THREE.Color(hex));

const colors = (coat, light, deep) => ({
    coat: new THREE.Color(coat), light: new THREE.Color(light), deep: new THREE.Color(deep),
});
const HIVE = colors('#283450', '#526884', '#100D24');
const VISITOR = colors('#A7DB43', '#DAFF97', '#38773D');
const BEACON = colors('#DA743B', '#FFC88E', '#803737');
const EYES = [
    { x: -0.475, y: 0.42, z: 0.69, radius: 0.5 },
    { x: 0.475, y: 0.42, z: 0.69, radius: 0.5 },
];
const EXTRA_EYES = [0.29, 0.29, 0.225, 0.225].map((radius, i) => ({ radius, satellite: true, side: i % 2 ? 1 : -1 }));
const HEM = -0.89;

// Keep the face and eyes together as the pilot recoils.
const DEFORM = /* glsl */`
uniform float uTime, uWobble, uTalk, uRipple, uSlime, uRetro;
varying vec3 vPlace;
vec3 deform(vec3 p) {
    float up = p.y - (${HEM.toFixed(2)});
    p.x += uWobble * up * up * 0.16;
    float hem = uSlime * (1.0 - smoothstep(-1.25, -0.25, p.y));
    float angle = atan(p.z, p.x);
    float wave = sin(angle * 7.0 + uTime * 1.9) * uRipple;
    p.y += hem * wave * 0.085;
    p.xz *= 1.0 + hem * (0.05 * sin(angle * 7.0 + uTime * 1.9 + 1.2) + 0.03 * sin(uTime * 1.5)) * uRipple;
    p.xz *= 1.0 + uRetro * (smoothstep(-0.6, 0.8, p.y) - 0.5) * 0.38;
    p.xz *= 1.0 + 0.009 * sin(p.y * 4.0 - uTime * 2.4) * uRipple;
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
function bodyShape(slime = false) {
    const points = slime ? [
        [0.001, 1.36], [0.36, 1.31], [0.74, 1.1], [1.02, 0.7], [1.15, 0.2], [1.2, -0.35], [1.27, -0.85],
        [1.29, -1.08], [1.17, -1.2], [0.98, -1.12], [0.78, -0.9], [0.4, -0.72], [0.001, -0.66],
    ] : [
        [0.001, 1.49], [0.43, 1.44], [0.86, 1.23], [1.18, 0.82], [1.21, 0.48],
        [1.06, 0.01], [0.87, -0.38], [0.59, -0.66], [0.3, -0.79], [0.001, -0.84],
    ];
    const outline = new THREE.SplineCurve(points.reverse().map(([x, y]) => new THREE.Vector2(x, y))); // bottom to top, so the outside faces out
    const shape = new THREE.LatheGeometry(outline.getPoints(110), 128);
    // Starts the seam at the back, away from the face.
    shape.rotateY(Math.PI);
    shape.scale(1, 1, 0.86);
    shape.computeVertexNormals();
    return shape;
}

function coatMaterial(uniforms) {
    const material = new THREE.MeshPhysicalMaterial({
        color: COLOR.coat, roughness: 0.44, clearcoat: 0.4, clearcoatRoughness: 0.13, envMapIntensity: 0.6,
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
                vec2 spot = vec2(abs(vPlace.x), vPlace.y);
                float trace = abs(spot.y - 1.02 - .44 * spot.x);
                float glyph = (1. - smoothstep(.012, .027, trace)) * (1. - smoothstep(.29, .32, spot.x));
                glyph += 1. - smoothstep(.042, .057, length(spot - vec2(0., 1.20)));
                glyph += 1. - smoothstep(.022, .037, length(spot - vec2(.74, -.17)));
                glyph += 1. - smoothstep(.014, .029, length(spot - vec2(.83, -.11)));
                glyph += 1. - smoothstep(.010, .023, length(spot - vec2(.91, -.04)));
                vec2 cheek = vec2(abs(vPlace.x) - 0.68, vPlace.y + 0.2 - uBlush * 0.06);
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
            // A soft rim separates the face from the blue cabin.
            .replace('#include <emissivemap_fragment>', /* glsl */`
                #include <emissivemap_fragment>
                float facing = clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0);
                float thin = pow(1.0 - facing, 2.2);
                float hem = 1.0 - smoothstep(-1.25, -0.75, vPlace.y);
                vec3 through = uLight * thin * 0.42 + diffuseColor.rgb * (0.13 + hem * 0.3);
                // In the dark he glows a little on his own, like something from the bottom of the sea.
                vec3 deepGlow = vec3(0.03, 0.42, 0.48) * (thin * 0.75 + hem * 0.1 * (0.6 + 0.4 * sin(uTime * 1.3)));
                totalEmissiveRadiance += front * vec3(.16, 1., .82) * glyph * (.8 + uOpen);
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
            uSlime: { value: 0 }, uRetro: { value: 0 },
            uTime: { value: 0 }, uWobble: { value: 0 }, uTalk: { value: 0 }, uRipple: { value: 1 },
            uCorners: { value: new THREE.Vector2() }, uOpen: { value: 0 }, uHalf: { value: 0.16 }, uBlush: { value: 0 }, uPower: { value: 0 }, uFear: { value: 0 }, uGlow: { value: 1 },
            uLight: color('light'), uDeep: color('deep'), uCheek: color('cheek'), uMouth: color('mouth'), uTongue: color('tongue'),
        };
        this.body = new THREE.Mesh(bodyShape(), coatMaterial(this.skin));
        this.orbitShape = this.body.geometry.clone();
        this.slimeShape = bodyShape(true);
        this.makeBubbles();
        this.body.castShadow = true;
        this.root.add(this.body);
        this.eyes = EYES.map((place) => this.makeEye(place));
        this.extraEyes = EXTRA_EYES.map((place) => this.makeEye(place));
        this.pilot = new Pilot(this.root, this.extraEyes);
    }

    makeEye(place) {
        const { radius } = place;
        const uniforms = {
            uLook: { value: new THREE.Vector3(0, 0, 1) }, uPupilSize: { value: 0.6 }, uDark: { value: 1 }, uShine: { value: 1 },
            uPupil: { value: new THREE.Color(COLOR.pupil) }, uIris: { value: new THREE.Color(COLOR.iris) },
        };
        const holder = new THREE.Group();
        const ball = new THREE.Mesh(new THREE.SphereGeometry(radius, 64, 48), eyeMaterial(uniforms));
        const skin = new THREE.MeshPhysicalMaterial({ color: COLOR.coat, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.15, emissive: COLOR.coat, emissiveIntensity: 0, side: THREE.DoubleSide });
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
            new THREE.MeshBasicMaterial({ color: PALETTE.light[1], transparent: true, opacity: 0.2, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }),
            BUBBLES,
        );
        this.bubbles.renderOrder = 2;
        this.bubbles.frustumCulled = false;
        this.root.add(this.bubbles);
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

    reshape({ slime, retro, hive, visitor, beacon }) {
        // Equal lathe resolutions keep the mouth and shadows on the moving surface.
        if (slime !== this.skin.uSlime.value) {
            for (const key of ['position', 'normal']) {
                const dst = this.body.geometry.attributes[key];
                const a = this.orbitShape.attributes[key].array;
                const b = this.slimeShape.attributes[key].array;
                for (let i = 0; i < a.length; i++) dst.array[i] = mix(a[i], b[i], slime);
                dst.needsUpdate = true;
            }
        }
        this.skin.uSlime.value = slime;
        this.skin.uRetro.value = retro + visitor;
        const tint = (color, key) => {
            const [violet, mint, silver] = PALETTE[key];
            color.copy(violet).lerp(mint, slime).lerp(silver, retro)
                .lerp(HIVE[key], hive).lerp(VISITOR[key], visitor).lerp(BEACON[key], beacon);
        };
        tint(this.body.material.color, 'coat');
        tint(this.skin.uLight.value, 'light');
        tint(this.skin.uDeep.value, 'deep');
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
        this.reshape(v);
        this.bubbles.visible = this.body.visible && v.slime > 0;
        this.bubbles.material.opacity = v.slime * 0.22;
        if (this.bubbles.visible) this.moveBubbles(v, calm ? 0 : t);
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
        this.pilot.update(v, t, calm);
    }

    moveEyes(v, t) {
        this.eyes.forEach((eye, i) => {
            this.moveEye(eye, v, v.single ? (i ? 0 : 1.22) : 1, v.scan * 0.5 * Math.sin(t * (1.7 + i * 0.5) + i * 2));
        });
        this.extraEyes.forEach((eye, i) => {
            this.moveEye(eye, v, v.extraEyes[i], v.scan * 0.8 * Math.sin(t * (2.3 + i * 0.6) + i * 2.4));
        });
    }

    /** The four auxiliary eyes open inside their own floating shells. */
    moveEye({ place, holder, lids, skin, uniforms }, v, out, wander) {
        const side = place.satellite ? place.side : Math.sign(place.x);
        holder.visible = out > 0.02 && !(v.blink > 0.97 && v.power < 0.5);
        if (!place.satellite) {
            const up = place.y - HEM;
            holder.position.set((v.single ? 0 : place.x) + v.wobble * up * up * 0.16, place.y, place.z + (v.single ? 0.13 : 0) + 0.02 * v.fear);
        }
        holder.scale.setScalar((1 + v.fear * 0.13) * out);
        skin.color.copy(this.body.material.color);
        skin.emissive.copy(skin.color);
        if (!place.satellite) {
            holder.scale.y *= 1 - 0.39 * v.retro - 0.57 * v.hive - 0.22 * v.visitor;
            holder.scale.x *= 1 + 0.1 * v.visitor;
            holder.position.x *= 1 + 0.25 * v.beacon;
            holder.position.y -= 0.14 * v.beacon;
            holder.rotation.z = (v.single ? 0 : side) * 0.38 * (v.retro + v.visitor + v.hive);
        }
        // Slightly inward, so he looks at the player.
        if (place.satellite) uniforms.uLook.value.set(-side * 0.08, 0, 1).normalize();
        else uniforms.uLook.value.set((v.single ? 0 : -place.x) * 0.27 + (v.lookX + wander) * 0.62 - v.turn * 0.35, -0.02 - Math.max(0, place.y - 0.6) * 0.3 + (v.lookY + wander * 0.4) * 0.55, 1).normalize();
        // Small, hard pupils in the dark. They soften as the light comes up.
        uniforms.uPupilSize.value = mix(0.36, 0.62, v.light) * (1 - v.fear * 0.5) * (1 + v.joy * 0.2 + v.near * 0.05);
        uniforms.uPupilSize.value = mix(uniforms.uPupilSize.value, 1.37, v.retro + v.visitor + v.hive);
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

}

export { Alien };
