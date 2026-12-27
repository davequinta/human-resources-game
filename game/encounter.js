// A separate camera feed until the lights come on. No ship geometry in this pass.
import * as THREE from 'three';

const fragmentShader = /* glsl */`
varying vec2 coord;
uniform float time, aspect, scan, shut, motion, reveal, extras, singleEye;
uniform vec2 leftEye, rightEye;

float hash(float n) { return fract(sin(n * 71.31) * 43758.53); }

vec3 eye(vec2 p, float delay, float seed) {
    if (abs(p.x) > 1.26 || abs(p.y) > 1.25) return vec3(0.);
    float wake = smoothstep(delay, delay + .33, time);
    float lid = wake * (1. - shut * (delay < 1. ? .77 : 1.));
    if (lid < .002) return vec3(0.);
    // Mirror the sockets, but let the pupils hunt separately before locking on.
    float soften = smoothstep(.06, .57, reveal);
    p.y -= .23 * p.x * (1. - soften);
    float span = max(0., 1. - p.x*p.x);
    float edge = mix((.49 - .12 * scan) * (1. - p.x*p.x), sqrt(span) * .94, soften) * lid;
    float gap = edge - abs(p.y + .035 * p.x*p.x);
    float aperture = smoothstep(-.015, .025, gap) * (1. - smoothstep(.95, 1., abs(p.x)));
    float halo = exp(-9. * max(0., -gap)) * lid * (1. - soften) * (1. - smoothstep(.86, 1.20, length(p)));
    vec2 gaze = vec2(-.11, .035);
    float search = smoothstep(1.85, 2.04, time) - smoothstep(2.55, 2.63, time);
    gaze.x += motion * search * sin(seed * 18.) * .31;
    gaze.y += motion * search * cos(seed * 9.) * .12;
    vec2 q = p - gaze;
    float r = length(q);
    float angle = atan(q.y, q.x + .00001);
    float streak = .35 + .65 * hash(floor((angle + 3.15) * 57. + seed));
    streak *= .75 + .25 * sin(angle * 113. + r * 13.);
    float pupil = length(q * mix(vec2(3.6 + 3.8 * scan, .88), vec2(.68), soften));
    float slit = smoothstep(.39, .425, pupil);
    float ring = exp(-80. * abs(r - .49));
    float core = exp(-12. * abs(pupil - .45));
    vec3 amber = vec3(1., .34, .068);
    vec3 iris = mix(vec3(.12, .018, .009), amber, streak * (1. - smoothstep(.19, .59, r)));
    iris += vec3(1., .74, .34) * (ring * .36 + core * .8);
    iris *= (.25 + .75 * smoothstep(0., .24, gap)) * slit;
    float glint = 1. - smoothstep(.013, .036, length(q - vec2(-.15, .12)));
    vec3 softEye = mix(vec3(.04, .014, .038), vec3(.91, .84, .69), slit);
    iris = mix(iris, softEye, soften * .95);
    iris += vec3(1., .89, .64) * glint;
    return iris * aperture + vec3(.044, .006, .002) * halo;
}

void main() {
    vec2 p = vec2((coord.x - .5) * aspect, coord.y - .575);
    float side = sign(p.x);
    if (singleEye < .5) p.x = abs(p.x);
    float push = .89 + motion * (.09 * smoothstep(.3, 5., time) + .105 * scan);
    float scale = min(1., aspect / 1.99) * push;
    vec2 dest = side < 0. ? leftEye : rightEye;
    float settle = smoothstep(0., .60, reveal);
    vec2 center = mix(vec2(.276, -.024) * scale, dest, settle);
    float radius = mix(.246 * scale, (leftEye.x + rightEye.x) * .51, settle);
    vec3 color = eye((p - center) / max(.001, radius), .48, side);
    if (singleEye > .5) {
        vec2 socket = mix(vec2(0., -.024) * scale, leftEye, settle);
        color = eye((p - socket) / (.30 * scale), .48, 1.);
    }
    if (extras > 0.) {
        color += eye((p / scale - vec2(.475, .199)) / .168, 1.34, side + 5.);
        color += eye((p / scale - vec2(.694, .064)) / .137, 2.05, side + 7.);
    }
    float fade = smoothstep(.46, .91, reveal);
    gl_FragColor = vec4(color, 1. - fade);
    #include <colorspace_fragment>
}`;

export class Encounter {
    constructor() {
        this.scene = new THREE.Scene();
        this.point = new THREE.Vector3();
        this.camera = new THREE.Camera();
        this.uniforms = {
            time: { value: 0 }, aspect: { value: 1 }, scan: { value: 0 },
            leftEye: { value: new THREE.Vector2() }, rightEye: { value: new THREE.Vector2() },
            singleEye: { value: 0 }, reveal: { value: 0 }, extras: { value: 1 },
            shut: { value: 0 }, motion: { value: 1 },
        };
        const plane = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
            uniforms: this.uniforms,
            vertexShader: 'varying vec2 coord; void main(){coord=uv; gl_Position=vec4(position.xy,0.,1.);}',
            fragmentShader, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
        }));
        plane.frustumCulled = false;
        this.scene.add(plane);
    }

    draw(renderer, time, scan, shut, calm, extras = true, reveal = 0, eyes, camera, single = false) {
        const u = this.uniforms;
        u.aspect.value = renderer.domElement.width / renderer.domElement.height;
        u.singleEye.value = single ? 1 : 0;
        u.time.value = time;
        u.scan.value = scan;
        u.shut.value = shut;
        u.motion.value = calm ? 0 : 1;
        u.extras.value = extras ? 1 : 0;
        u.reveal.value = reveal;
        if (reveal > 0) {
            // Project the real sockets into the opening shader's screen coordinates.
            const point = this.point;
            for (const [i, target] of [u.leftEye, u.rightEye].entries()) {
                eyes[i].holder.getWorldPosition(point).project(camera);
                target.value.set((single ? point.x : Math.abs(point.x)) * u.aspect.value / 2, point.y / 2 - .075);
            }
        }
        const clear = renderer.autoClear;
        if (reveal > 0) renderer.autoClear = false;
        renderer.render(this.scene, this.camera);
        renderer.autoClear = clear;
    }
}
