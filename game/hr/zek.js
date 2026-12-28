import * as T from 'three';
import { quiff } from './avatar';
import { Alien } from '../alien';
import { at } from './story';

export function direction(g) {
    const p = g.phase,
        a = g.data,
        r = g.reading || {},
        b = g.clock - g.blinkAt;
    const dark = !at(p, 'hello');
    const demo = p === 'lesson' || p === 'noted';
    const fault = g.glitch;
    const sync = at(p, 'test') && !at(p, 'bye');
    const mirrors = sync || ['discover', 'release', 'mirror', 'wardrobe'].includes(p);
    const smiling = p === 'polite' || (p === 'release' && g.lit != null) || (p === 'joked' && a.joke);
    const move = fault || (demo ? g.pending : smiling ? 'smile' : mirrors ? r.gesture : null);
    const smile = move === 'smile';
    const blink = dark && ((b >= 0 && b < 0.3) || (b > 0.53 && b < 0.82));
    const archive = p === 'film' || p === 'wardrobe' || p === 'pick';
    const form = p === 'pick' ? g.reel[2] : archive ? g.film : a.look || 'slime';
    const mistakes = { ...a.body };
    if (p === 'lesson') mistakes[g.pending] = true;
    if (fault) mistakes[fault] = true;
    const extras = dark || (!at(p, 'count') && !archive) || mistakes.close;
    return {
        scene: dark ? 'contact' : p === 'hello' ? 'movie' : 'office',
        pose:
            blink || move === 'close'
                ? 'blinking'
                : smile
                  ? 'showing'
                  : p === 'eyes'
                    ? 'counting'
                    : p === 'rating'
                      ? 'puzzled'
                      : 'listening',
        eyes: extras ? 6 : 2,
        form: form === 'agent' ? 'retro' : form,
        look: form,
        archive,
        light: dark ? 0 : 1,
        size: r.size || 0,
        level: 0,
        openingGrin: 0,
        hisSmile: smile
            ? demo || fault
                ? g.grin || 1.15
                : Math.min(1.5, Math.max(0.58, (r.size || 0) / 70))
            : 0,
        gesture: move,
        tiltSign: g.tiltSide || 1,
        faults: mistakes,
        human: Math.min(1, Object.keys(mistakes).length / 4),
        phase: p,
        age: g.age,
        ratio: g.ratio || 1,
        lit: g.lit != null,
        blink,
        showFace: !dark,
        bestTie: a.rating === 2,
    };
}

function solid(group, geometry, material, x, y, z) {
    const node = new T.Mesh(geometry, material);
    node.position.set(x, y, z);
    group.add(node);
    return node;
}
const paint = (color, metalness = 0) => new T.MeshStandardMaterial({ color, roughness: 0.38, metalness });
function box(group, material, x, y, z, w, h, d) {
    return solid(group, new T.BoxGeometry(w, h, d), material, x, y, z);
}
function tie(root) {
    const group = new T.Group();
    root.add(group);
    const fabric = paint('#c92e22', 0.15);
    const shape = new T.Shape();
    [
        [0, 0],
        [0.063, -0.07],
        [0.136, -0.49],
        [0, -0.625],
        [-0.136, -0.49],
        [-0.063, -0.07],
    ].forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
    shape.closePath();
    solid(
        group,
        new T.ExtrudeGeometry(shape, { depth: 0.04, bevelSize: 0.01, bevelThickness: 0.01 }),
        fabric,
        0,
        0,
        0,
    );
    const knot = solid(group, new T.CylinderGeometry(0.14, 0.065, 0.16, 4), fabric, 0, 0, 0.02);
    knot.rotation.y = Math.PI / 4;
    for (let i = 0; i < 3; i++)
        box(group, paint('#ffb83e'), 0, -0.22 - i * 0.11, 0.058, 0.154 + i * 0.024, 0.031, 0.012).rotation.z =
            0.36;
    return group;
}
function ballDome(root) {
    const helmet = new T.Group();
    root.add(helmet);
    const shell = new T.MeshPhysicalMaterial({
        color: '#64b5df',
        metalness: 0.26,
        roughness: 0.12,
        opacity: 0.16,
        transparent: true,
        depthWrite: false,
    });
    const dome = solid(helmet, new T.SphereGeometry(1.63, 64, 44), shell, 0, 0.23, 0);
    dome.renderOrder = 3;
    const rim = paint('#bbdef6', 0.69);
    const band = solid(helmet, new T.TorusGeometry(1.39, 0.086, 12, 64), rim, 0, -0.63, 0);
    band.rotation.x = Math.PI / 2;
    for (const side of [-1, 1]) {
        box(helmet, rim, side * 1.42, 0.28, 0.12, 0.38, 0.71, 0.52);
        box(helmet, paint('#f59331'), side * 1.54, 0.28, 0.42, 0.08, 0.46, 0.1);
    }
    return helmet;
}
export class Zek extends Alien {
    constructor() {
        super();
        this.zoom = 0.98;
        this.tie = tie(this.root);
        // Each lesson contributes one part of an office disguise.
        this.officeWear = {};
        const navy = paint('#162c46'),
            linen = paint('#fff9da'),
            green = paint('#59b899');
        const addPart = (key) => {
            const node = new T.Group();
            this.root.add(node);
            this.officeWear[key] = node;
            node.scale.setScalar(0.001);
            return node;
        };
        const hair = addPart('smile');
        hair.position.set(0, 0.37, 0.12);
        const part = new T.Group();
        part.scale.set(0.0093, 0.009, 0.008);
        hair.add(part);
        quiff(part, navy, paint('#354461'));
        const brow = addPart('close');
        brow.position.set(0, 0.94, 0.73);
        for (const side of [-1, 1]) {
            const arch = solid(brow, new T.SphereGeometry(1, 24, 12), navy, 0.46 * side, 0.015, 0);
            arch.scale.set(0.29, 0.052, 0.08);
            arch.rotation.z = -side * 0.18;
        }
        const nose = addPart('open');
        nose.position.set(0, -0.014, 1.04);
        const tip = solid(nose, new T.SphereGeometry(1, 32, 24), green, 0, 0, 0);
        tip.scale.set(0.145, 0.124, 0.155);
        for (const side of [-1, 1]) {
            const nostril = solid(nose, new T.SphereGeometry(1, 16, 8), navy, 0.061 * side, -0.051, 0.129);
            nostril.scale.set(0.026, 0.018, 0.015);
        }
        const collar = addPart('tilt');
        collar.position.set(0, -0.856, 0.99);
        for (const side of [-1, 1]) {
            const fold = new T.Shape();
            fold.moveTo(0.04 * side, 0.05);
            fold.lineTo(0.39 * side, 0.22);
            fold.lineTo(0.53 * side, 0.04);
            fold.lineTo(0.21 * side, -0.135);
            fold.closePath();
            solid(
                collar,
                new T.ExtrudeGeometry(fold, { depth: 0.035, bevelThickness: 0.008, bevelSize: 0.01 }),
                linen,
                0,
                0,
                0,
            );
        }
        // Film studies change silhouette as well as colour. Keep the extras
        // on the same rig so a player can continue training in any costume.
        this.agent = new T.Group();
        this.root.add(this.agent);
        const glass = paint('#101724', 0.44),
            frame = paint('#0b0d19', 0.16);
        for (const side of [-1, 1]) {
            const lens = solid(this.agent, new T.SphereGeometry(1, 40, 28), glass, side * 0.48, 0.42, 1.18);
            lens.scale.set(0.485, 0.32, 0.111);
            lens.rotation.z = side * 0.11;
            box(this.agent, frame, side * 0.46, 0.65, 1.2, 0.98, 0.065, 0.12);
            const reflection = box(
                this.agent,
                paint('#6e95b3', 0.65),
                side * 0.47 - 0.14,
                0.5,
                1.278,
                0.22,
                0.026,
                0.013,
            );
            reflection.rotation.z = 0.39;
        }
        box(this.agent, frame, 0, 0.48, 1.18, 0.37, 0.08, 0.11);
        this.dome = ballDome(this.root);
        this.carapace = new T.Group();
        this.root.add(this.carapace);
        const resin = paint('#19293a', 0.63);
        resin.roughness = 0.2;
        const skull = solid(this.carapace, new T.SphereGeometry(1, 72, 48), resin, 0, 0.88, -0.44);
        skull.scale.set(1.21, 0.86, 1.87);
        skull.rotation.x = 0.12;
        for (let j = 0; j < 7; j++) {
            const arch = solid(
                this.carapace,
                new T.TorusGeometry(0.87 - j * 0.04, 0.056, 12, 56),
                resin,
                0,
                0.8,
                -0.15 - j * 0.26,
            );
            arch.scale.x = 1.39;
        }
        const mat = this.body.material;
        mat.roughness = 0.24;
        mat.clearcoat = 0.89;
        mat.clearcoatRoughness = 0.08;
        mat.transparent = true;
        mat.opacity = 0.93;
        this.body.renderOrder = 1;
        const old = mat.onBeforeCompile;
        const rows = (this.rows = { value: 0 });
        mat.customProgramCacheKey = () => 'zek-jelly';
        mat.onBeforeCompile = (shader, renderer) => {
            old.call(mat, shader, renderer);
            shader.uniforms.dentition = rows;
            shader.fragmentShader =
                'uniform float dentition, uSlime;\n' +
                shader.fragmentShader
                    .replace(
                        '#include <roughnessmap_fragment>',
                        `
                float pitch = mix(8.,14.,dentition);
                float columns = abs(fract(vPlace.x*pitch)-.5);
                float heightInRow = abs(fract(clamp(mouthDepth,.0,.999)*mix(2.,3.,dentition))-.5);
                float enamel = (1.-smoothstep(.38,.5,columns))*(1.-smoothstep(.32,.48,heightInRow));
                diffuseColor.rgb = mix(diffuseColor.rgb,vec3(1.,.94,.74),enamel*inMouth*smoothstep(.18,.52,uCorners.x));
                #include <roughnessmap_fragment>`,
                    )
                    .replace(
                        'totalEmissiveRadiance += front',
                        `
                float strand = sin(39.*vPlace.x+2.*sin(vPlace.y*8.+uTime)+vPlace.y*5.);
                float shimmer = smoothstep(.88,1.,strand) * smoothstep(.59,1.1,abs(vPlace.x));
                totalEmissiveRadiance += vec3(.02,.32,.29)*shimmer*uSlime;
                vec2 cell=vPlace.xy*vec2(17.,22.);
                float sparkle=fract(sin(dot(floor(cell),vec2(88.17,42.58)))*3492.);
                float bead = 1.-smoothstep(.05,.18,length(fract(cell)-.5));
                float glitter=bead*smoothstep(.76,.93,sparkle)*smoothstep(.46,1.,abs(vPlace.x));
                totalEmissiveRadiance += vec3(.22,.96,.66)*glitter*(.72+.27*sin(3.*uTime+sparkle*45.))*uSlime;
                totalEmissiveRadiance += front`,
                    );
        };
        this.pilot.satellites.forEach(({ socket, holder }) => {
            for (const part of socket.children) if (part !== holder) part.visible = false;
        });
    }
    decorate(world) {
        const props = new T.Group();
        this.props = props;
        world.add(props);
        const desk = paint('#56362c'),
            ivory = paint('#e4e0cb'),
            ink = paint('#1d2b36'),
            leaf = paint('#58bb77');
        box(props, desk, 0, 0.26, 1.23, 12, 0.14, 1.22);
        // The world's best human has never seen the back of a mug.
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 256;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff5d9';
        ctx.fillRect(0, 0, 512, 256);
        ctx.fillStyle = '#162237';
        ctx.font = '900 51px Helvetica';
        ctx.textAlign = 'center';
        ['WORLD’S', 'BEST', 'HUMAN'].forEach((line, i) => ctx.fillText(line, 256, 77 + 53 * i));
        const tex = new T.CanvasTexture(canvas);
        tex.colorSpace = T.SRGBColorSpace;
        const mug = solid(
            props,
            new T.CylinderGeometry(0.265, 0.23, 0.58, 64),
            new T.MeshStandardMaterial({ map: tex }),
            1.87,
            0.63,
            1.29,
        );
        mug.rotation.y = Math.PI;
        solid(props, new T.TorusGeometry(0.152, 0.037, 12, 32), ivory, 2.134, 0.62, 1.3);
        solid(props, new T.CylinderGeometry(0.255, 0.25, 0.02, 32), ink, 1.87, 0.92, 1.29);
        solid(props, new T.CylinderGeometry(0.28, 0.19, 0.43, 24), paint('#db633d'), -1.95, 0.55, 1.12);
        for (let i = -3; i <= 3; i++) {
            const stem = solid(
                props,
                new T.SphereGeometry(1, 18, 16),
                leaf,
                -1.95 + i * 0.105,
                1.02 + 0.08 * Math.cos(i),
                1.15 + 0.03 * i,
            );
            stem.scale.set(0.09, 0.49, 0.05);
            stem.rotation.z = -i * 0.31;
        }
        box(props, ivory, 2.87, 0.79, 0.01, 1.24, 0.91, 0.89);
        box(props, ink, 2.86, 1.07, 0.47, 0.96, 0.17, 0.03);
        box(props, ivory, 2.85, 1.05, 0.64, 0.81, 0.026, 0.48).rotation.x = 0.24;
        box(props, ink, 2.87, 1.3, 0.01, 1.27, 0.1, 0.9);
    }
    update(v, t, calm) {
        const s = this.cue || {},
            faults = s.faults || {};
        const time = calm ? 0 : t;
        super.update(v, time, calm);
        const look = s.look;
        this.agent.visible = look === 'agent';
        this.agent.position.set(0, s.archive ? 0 : 0.67, s.archive ? 0 : -0.55);
        this.agent.scale.setScalar(s.archive ? 1 : 0.81);
        this.dome.visible = look === 'orbit';
        this.carapace.visible = look === 'hive';
        if (look === 'agent') this.pilot.saucer.visible = false;
        // Fold up the prop teeth while coaching, so the taught mouth stays visible.
        for (const child of this.pilot.disguises.hive.children) {
            for (const tooth of child.children)
                if (tooth.geometry?.type === 'ConeGeometry') tooth.visible = !!s.archive;
        }
        const shape =
            look === 'hive'
                ? [1.1, 0.84]
                : look === 'beacon'
                  ? [1.17, 0.85]
                  : look === 'visitor'
                    ? [0.81, 1.06]
                    : look === 'retro'
                      ? [0.87, 0.82]
                      : [1, 1];
        this.root.scale.x *= shape[0];
        this.root.scale.y *= shape[1];
        if (s.archive) {
            this.root.rotation.y += calm ? 0 : 0.18 * Math.sin(2 * s.age);
            this.tie.visible = false;
        } else this.tie.visible = true;
        if (this.props) this.props.visible = v.power > 0.01;
        this.root.rotation.z += v.imitation;
        this.root.scale.x *= 1 - 0.16 * v.human;
        this.root.scale.y *= 1 + 0.047 * v.human;
        this.root.position.y += 0.14 + Math.abs(v.imitation) * (faults.tilt ? 1.55 : 0.22);
        this.tie.position.set(0, -0.8, 1.17);
        this.tie.children[0].material.emissive.set(s.lit ? '#ffdb35' : '#000000');
        for (const [key, part] of Object.entries(this.officeWear)) {
            const goal = key in faults ? 1 : 0.001;
            part.scale.setScalar(calm ? goal : T.MathUtils.lerp(part.scale.x, goal, 0.16));
            part.visible = part.scale.x > 0.01;
        }
        this.officeWear.close.position.y = 0.94 + v.blink * 0.06;
        this.officeWear.tilt.position.z = 1.105;
        this.officeWear.tilt.position.y = -0.856 - Math.abs(v.imitation) * (faults.tilt ? 1.25 : 0);
        this.tie.rotation.z =
            0.09 * Math.sin(time * 2.3) - v.imitation + (s.phase === 'rating' && s.bestTie ? 0.42 : 0);
        this.tie.scale.setScalar(1.02 + 0.035 * Math.sin(time * 2));
        const brow = this.officeWear.close;
        for (const [i, arch] of brow.children.entries()) {
            const side = i === 0 ? -1 : 1;
            const emphasis =
                s.phase === 'dream' || s.phase === 'heart' ? 0.23 : s.phase === 'mirror' ? -0.085 : 0;
            arch.rotation.z = side * (-0.16 - emphasis + 0.18 * v.jaw);
            arch.position.y =
                0.018 + 0.057 * v.corners[i] + 0.034 * v.jaw + 0.023 * Math.sin(time * 2 + i * 0.65);
        }
        this.officeWear.smile.position.y = 0.44 + 0.04 * v.blink;
        this.officeWear.smile.rotation.z = 0.034 * Math.sin(time * 1.9) - v.imitation * 0.22;
        this.officeWear.open.position.y = -0.014 + 0.025 * v.jaw + 0.014 * v.blink;
        this.rows.value = faults.smile ? 1 : 0;
        this.skin.uOpen.value = Math.max(
            v.jaw * (faults.open ? 1.8 : 0.83),
            Math.max(...v.corners) * (faults.smile ? 0.94 : 0.43),
        );
        this.skin.uHalf.value *= s.ratio || 1;
        this.skin.uHalf.value = Math.max(0.06, this.skin.uHalf.value);
        this.skin.uHalf.value += v.jaw * (faults.open ? 0.65 : 0.12);
        if (faults.smile) this.skin.uHalf.value += 0.23 * Math.max(...v.corners);
        this.pilot.satellites.forEach(({ socket, side, upper }, i) => {
            socket.position.set(
                side * (upper ? 0.56 : 0.98) + 0.033 * Math.cos(time + i),
                (upper ? 1.04 : -0.12) + 0.05 * Math.sin(time * 2 + i),
                upper ? 0.41 : 0.62,
            );
            socket.scale.y *= 1 - Math.min(0.98, v.blink * (0.82 + 0.06 * i));
        });
        if ((s.phase === 'lesson' || (s.phase === 'mirror' && faults.close)) && s.gesture === 'close') {
            for (const e of this.eyes) e.holder.scale.multiplyScalar(Math.max(0.015, 1 - s.age * 2));
        }
    }
}
