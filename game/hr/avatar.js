import {cast} from './cast';
import * as T from 'three';
import { act } from './acting';
import { office } from './office';

const sphere = new T.SphereGeometry(1, 40, 28);
const matte = (color, roughness = 0.64, metalness = 0) =>
    new T.MeshStandardMaterial({ color, roughness, metalness });
function node(parent, mesh, x = 0, y = 0, z = 0) {
    parent.add(mesh);
    mesh.position.set(x, y, z);
    return mesh;
}
function ball(parent, mat, x, y, z, w, h, d, roll = 0) {
    const obj = node(parent, new T.Mesh(sphere, mat), x, y, z);
    obj.scale.set(w, h, d);
    obj.rotation.z = roll;
    return obj;
}
function stroke(parent, mat, points, r, loop = false) {
    const path = new T.CatmullRomCurve3(
        points.map((p) => new T.Vector3(...p)),
        loop,
    );
    return node(parent, new T.Mesh(new T.TubeGeometry(path, loop ? 64 : 28, r, 8, loop), mat));
}
function patch(parent, mat, points, z, depth = 1) {
    const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
    const geo = new T.ExtrudeGeometry(shape, { depth, bevelSize: 0.9, bevelThickness: 0.88, bevelSegments: 3 });
    return node(parent, new T.Mesh(geo, mat), 0, 0, z);
}

// Elliptical sections along a swept curve, with a gently tapered tip.
function lock(head, mat, points, r, depth = 0.58) {
    const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    const geo = new T.PlaneGeometry(1, 1, 18, 32);
    const pos = geo.attributes.position;
    for (let j = 0; j <= 32; j++) {
        const t = j / 32,
            p = curve.getPoint(t),
            v = curve.getTangent(t);
        const radius = r * (0.015 + Math.pow(Math.sin(Math.PI * t), 0.54) * (1.18 - 0.36 * t));
        const n = new T.Vector3(-v.y, v.x, 0).normalize();
        const b = new T.Vector3().crossVectors(v, n);
        for (let i = 0; i <= 18; i++) {
            const a = (i * Math.PI) / 9;
            const q = p
                .clone()
                .addScaledVector(n, radius * Math.cos(a))
                .addScaledVector(b, depth * radius * Math.sin(a));
            pos.setXYZ(j * 19 + i, q.x, q.y, q.z);
        }
    }
    geo.computeVertexNormals();
    return node(head, new T.Mesh(geo, mat));
}
export function quiff(head, hair, shine) {
    hair.side = shine.side = T.DoubleSide;
    const sweeps = [
        [
            [50, 83, 39],
            [6, 121, 52],
            [-63, 118, 39],
            [-106, 89, 0],
        ],
        [
            [55, 79, 54],
            [-4, 104, 73],
            [-71, 97, 62],
            [-97, 47, 16],
        ],
        [
            [54, 80, 57],
            [12, 87, 82],
            [-47, 76, 78],
            [-84, 47, 44],
        ],
        [
            [38, 77, 66],
            [17, 69, 83],
            [-14, 60, 84],
            [-27, 43, 77],
        ],
        [
            [39, 86, 52],
            [65, 87, 59],
            [87, 55, 36],
            [92, 16, 17],
        ],
    ];
    sweeps.forEach((path, i) =>
        lock(head, i === 1 || i === 4 ? shine : hair, path, [22, 24, 17, 8, 17][i], 1.04),
    );
    for (let i = 0; i < 3; i++)
        stroke(
            head,
            shine,
            [
                [33, 85 + i * 4, 84],
                [1, 85 + i * 6, 98],
                [-34, 78 + i * 5, 94],
                [-66, 71 + i * 4, 74],
            ],
            0.78,
        );
}
function hairstyle(head, robin, hair, shine) {
    hair.side = shine.side = T.DoubleSide;
    ball(head, hair, 0, 39, -18, 100, 91, 89);
    for (const side of [-1, 1]) {
        ball(head, hair, side * 84, 40, 0, 16, 58, 43, -side * 0.14);
        lock(
            head,
            hair,
            [
                [side * 73, 87, 15],
                [side * 88, 51, 27],
                [side * 86, -4, 33],
            ],
            11,
            1.24,
        );
    }
    if (robin) {
        ball(head, hair, 16, 105, -60, 68, 48, 60, -0.17);
        for (let i = 0; i < 6; i++)
            ball(
                head,
                i % 3 ? hair : shine,
                16 + 41 * Math.cos(i),
                108 + Math.sin(i) * 17,
                -40,
                27,
                33,
                38,
                i * 0.45,
            );
        for (const side of [-1, 1]) {
            for (let i = 0; i < 4; i++) {
                const a = i * 8;
                lock(
                    head,
                    i % 2 ? hair : shine,
                    [
                        [11, 101 + a * 0.35, 50],
                        [side * 44, 89 + a, 54],
                        [side * 80, 64 + a, 37],
                        [side * 93, 13 + a, 13],
                    ],
                    18 - i * 1.5,
                    1.25,
                );
            }
            stroke(
                head,
                shine,
                [
                    [side * 8, 104, 66],
                    [side * 49, 84, 71],
                    [side * 78, 56, 49],
                    [side * 90, 17, 31],
                ],
                1.6,
            );
        }
    } else {
        quiff(head, hair, shine);
    }
}

// The deforming head is a continuous surface. The cheek and jaw blend into
// the mouth instead of stretching a photograph or rotating a flat cutout.
function face(head, robin, skin) {
    const mat = matte(skin, 0.72);
    const u = { grin: { value: 0 }, drop: { value: 0 }, tired: { value: robin ? 1 : 0 } };
    mat.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, u);
        const define = `
            varying vec3 facePoint;
            uniform float grin,drop,tired;
            float square(float x){return x*x;}
            float spot(vec2 p,vec2 center,vec2 size){
                vec2 d=(p-center)/size;
                return exp(-dot(d,d));
            }
            vec3 lip(vec2 p){
                float span=23.+15.*grin-8.*drop;
                float k=min(p.x/span,1.);
                float line=-50.-drop*5.+(grin*11.+3.0-6.*tired)*k*k;
                float bow=pow(max(0.,1.-k*k),.69);
                float gap=(1.25+9.*grin+19.*drop)*bow;
                return vec3(length(vec2(max(0.,p.x-span),max(0.,abs(p.y-line)-gap))),p.y-line,bow);
            }`;
        shader.vertexShader = shader.vertexShader
            .replace('#include <common>', '#include <common>\n' + define)
            .replace(
                '#include <begin_vertex>',
                `
            vec3 transformed=position;
            float y=position.y;
            transformed.x*=1.-(.16+.09*tired)*(1.-smoothstep(-106.,-18.,y));
            transformed.y-=drop*13.*(1.-smoothstep(-106.,-36.,y));
            vec2 p=vec2(abs(transformed.x),transformed.y);
            if(position.z>0.){
                float relief=7.*spot(p,vec2(51.,-26.+grin*7.),vec2(24.,22.));
                relief+=6.*spot(p,vec2(0.,-80.),vec2(34.,15.));
                relief+=10.*spot(p,vec2(0.,-7.),vec2(13.,32.));
                relief+=14.*spot(p,vec2(0.,-23.),vec2(15.,11.));
                relief+=5.*spot(p,vec2(12.,-26.),vec2(7.,7.));
                relief+=4.*spot(p,vec2(37.,31.),vec2(28.,9.));
                relief-=4.*spot(p,vec2(39.,6.),vec2(27.,18.));
                vec3 m=lip(p);
                relief+=m.z*(2.2*exp(-square((m.x-3.)/4.))-2.5*exp(-square(m.x/2.)));
                transformed.z+=relief*smoothstep(.0,32.,position.z);
            }
            facePoint=transformed;`,
            );
        shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', '#include <common>\n' + define)
            .replace(
                '#include <color_fragment>',
                `
            vec2 p=vec2(abs(facePoint.x),facePoint.y);
            float front=smoothstep(1.,36.,facePoint.z);
            vec3 color=diffuseColor.rgb;
            float shadow=spot(p,vec2(40.,9.),vec2(30.,24.));
            color*=1.-.44*shadow-.20*smoothstep(43.,83.,p.y);
            float blush=spot(p,vec2(57.,-22.+grin*5.),vec2(20.,16.));
            color=mix(color,vec3(.79,.115,.072),blush*(.36+.25*grin));
            color*=1.-.32*spot(p,vec2(0.,-32.),vec2(17.,6.));
            color*=1.-.74*spot(p,vec2(9.,-27.),vec2(3.9,2.));
            float grain=fract(sin(dot(floor(facePoint.xy*1.5),vec2(141.71,48.27)))*1958.);
            float beard=(1.-tired)*(1.-smoothstep(-76.,-28.,p.y+.26*p.x));
            color=mix(color,vec3(.14,.084,.07),beard*(.20+.14*grain));
            vec3 m=lip(p);
            float edge=max(fwidth(m.x),.45);
            color=mix(color,vec3(.46,.065,.061),(.4+.4*tired)*(1.-smoothstep(1.,5.,m.x)));
            vec3 mouth=mix(vec3(.054,.008,.018),vec3(.6,.092,.107),smoothstep(4.,11.,-m.y));
            float teeth=smoothstep(-1.,.5,m.y+1.6*grin)*smoothstep(.12,.6,grin);
            mouth=mix(mouth,vec3(1.,.925,.78)*(.83+.17*smoothstep(0.,.1,abs(fract(p.x/9.)-.5))),teeth);
            color=mix(color,mouth,1.-smoothstep(.7,.7+edge,m.x));
            diffuseColor.rgb=mix(diffuseColor.rgb,color,front);`,
            );
    };
    mat.flatShading = true;
    const geo = new T.SphereGeometry(1, 176, 154);
    geo.scale(92, 106, 79);
    node(head, new T.Mesh(geo, mat));
    return u;
}

function lens(head, side, robin) {
    const uniforms = {
        iris: { value: new T.Color(robin ? '#643120' : '#197373') },
        gaze: { value: new T.Vector2() },
        lid: { value: 1 },
        sideways: { value: 0 },
        side: { value: side },
    };
    const mat = new T.ShaderMaterial({
        uniforms,
        vertexShader: `varying vec2 q;
        void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec2 q;
        uniform vec2 gaze;
        uniform float lid,sideways,side;
        uniform vec3 iris;
        void main(){
            vec2 p=q;
            float curve=sqrt(max(0.,1.-p.x*p.x));
            float line=(-.24+.09*lid)*curve+.064*side*p.x;
            float h=(p.y-line);
            float upper=(.85*lid+.094)*curve;
            float lower=(.60*lid+.069)*curve;
            if(h>upper||h < -lower||abs(p.x)>.99)discard;
            vec2 v=(p-gaze)*vec2(1.,.86);
            float r=length(v),theta=atan(v.y,v.x);
            float fiber=.88+.12*sin(theta*48.+sin(theta*25.)*2.+r*15.);
            vec3 c=iris*fiber*(.49+1.8*smoothstep(-.3,.49,-v.y));
            c+=vec3(.25,.11,.018)*exp(-pow(abs(r-.39)*18.,2.));
            c=mix(vec3(.009,.007,.019),c,smoothstep(.32,.36,r));
            c=mix(c,vec3(.025,.014,.027),smoothstep(.5,.58,r));
            c=mix(c,vec3(.99,.91,.82)*(.97-.32*abs(p.x)),smoothstep(.61,.65,r));
            c*=1.-.51*smoothstep(.38,1.,h/max(.02,upper));
            c+=vec3(1.)*(1.-smoothstep(.106,.138,length(v-vec2(-.165,.235))));
            c+=vec3(.8,.96,1.)*.64*(1.-smoothstep(.038,.061,length(v-vec2(.125,-.146))));
            c=mix(c,vec3(.32,.68,.43),smoothstep(1.-sideways,1.05-sideways,abs(p.x)));
            c=mix(c,vec3(.044,.016,.023),smoothstep(upper-.115,upper-.055,h));
            c=mix(vec3(.05,.013,.02),c,smoothstep(.01,.20,lid));
            gl_FragColor=vec4(c,1.);
            #include <colorspace_fragment>
        }`,
    });
    const eye = node(head, new T.Mesh(new T.SphereGeometry(1, 48, 32), mat), side * 36, 5, 63);
    eye.scale.set(24, 21, 15);
    eye.rotation.y = side * 0.32;
    return uniforms;
}

function costume(group, robin) {
    const coat = matte(robin ? '#134b4c' : '#1e3251');
    const lapel = matte(robin ? '#226664' : '#324b6a');
    const white = matte('#e0eeff'),
        gold = matte('#f7bd5a', 0.34, 0.35);
    ball(group, coat, 0, -214, -20, 154, 104, 77);
    patch(
        group,
        white,
        [
            [-42, -120],
            [42, -120],
            [43, -142],
            [0, -226],
            [-42, -142],
        ],
        53,
    );
    for (const side of [-1, 1]) {
        const mirror = (pts) => pts.map(([x, y]) => [x * side, y]);
        patch(
            group,
            lapel,
            mirror([
                [42, -110],
                [92, -132],
                [73, -148],
                [90, -155],
                [13, -206],
            ]),
            57,
        );
        patch(
            group,
            white,
            mirror([
                [36, -102],
                [59, -124],
                [29, -155],
                [6, -135],
            ]),
            63,
        );
    }
    if (!robin) {
        const red = matte('#bb281f');
        patch(
            group,
            red,
            [
                [-13, -143],
                [13, -143],
                [21, -219],
                [-21, -219],
            ],
            62,
        );
        for (let i = 0; i < 3; i++)
            stroke(
                group,
                gold,
                [
                    [-14, -173 - i * 18, 67],
                    [14, -158 - i * 18, 67],
                ],
                2,
            );
        patch(
            group,
            red,
            [
                [-21, -133],
                [21, -133],
                [10, -156],
                [-10, -156],
            ],
            68,
        );
    } else {
        ball(group, gold, 72, -154, 67, 8, 8, 4);
        ball(group, coat, 72, -154, 71, 4, 4, 1);
    }
}
function build(robin) {
    const group = new T.Group(),
        head = node(group, new T.Group());
    const tone = robin ? '#c2754d' : '#f2a377';
    const skin = matte(tone),
        hair = matte(robin ? '#3d2531' : '#261d2b', 0.56),
        shine = matte(robin ? '#583543' : '#403345', 0.54);
    const shell = face(head, robin, tone);
    const eyes = [],
        brows = [];
    ball(group, matte(robin ? '#a35238' : '#ce7853'), 0, -99, 2, 35, 63, 40);
    costume(group, robin);
    hairstyle(head, robin, hair, shine);
    const frames = matte('#321c30', 0.3),
        gold = matte('#fbc275', 0.32, 0.41);
    for (const side of [-1, 1]) {
        ball(head, skin, side * 88, -9, -1, 16, 25, 15, -side * 0.22);
        ball(head, matte(robin ? '#8b4336' : '#d16e54'), side * 93, -9, 11, 8, 14, 4);
        if (robin) ball(head, gold, side * 94, -29, 11, 6, 6, 6);
        eyes.push(lens(head, side, robin));
        const brow = node(head, new T.Group(), side * 37, 33, 74);
        lock(
            brow,
            hair,
            [
                [-side * 24, -2, 4],
                [-side * 4, 4, 1],
                [side * 14, 4, -7],
                [side * 26, -4, -15],
            ],
            robin ? 3.4 : 5.6,
            1.24,
        );
        brows.push(brow);
        if (robin) {
            const contour = [
                [7, 16, 97],
                [42, 24, 91],
                [77, 23, 77],
                [74, 4, 77],
                [63, -17, 84],
                [27, -21, 94],
                [12, -13, 97],
            ];
            stroke(
                head,
                frames,
                contour.map(([x, y, z]) => [x * side, y, z]),
                3.3,
                true,
            );
            stroke(
                head,
                frames,
                [
                    [77 * side, 17, 77],
                    [88 * side, 10, 39],
                    [91 * side, 5, 0],
                ],
                2.9,
            );
            ball(head, gold, side * 72, 19, 82, 3, 2, 2);
        } else {
            for (let i = 0; i < 6; i++) {
                const x = side * (43 + i * 3.9),
                    y = -19 + Math.sin(i * 4) * 4;
                const z = 79 * Math.sqrt(1 - (x / 92) ** 2 - (y / 106) ** 2) + 6;
                ball(head, matte('#ba654b'), x, y, z, 1.2, 1.1, 1.3);
            }
        }
    }
    if (robin)
        stroke(
            head,
            frames,
            [
                [-9, 9, 98],
                [0, 11, 99],
                [9, 9, 98],
            ],
            3,
        );
    return { group, head, eyes, brows, shell };
}

class Studio {
    constructor() {
        this.renderer = new T.WebGLRenderer({
            alpha: true,
            antialias: true,
            powerPreference: 'high-performance',
        });
        this.renderer.setSize(720, 540, false);
        this.scene = new T.Scene();
        this.camera = new T.OrthographicCamera(-240, 240, 180, -180, 1, 1300);
        this.camera.position.set(0, -5, 640);
        const light = (color, power, x, y, z) => node(this.scene, new T.DirectionalLight(color, power), x, y, z);
        this.scene.add(new T.HemisphereLight('#fff4e7', '#ffb1a0', 1.25));
        light('#ffe5c6', 2.05, -3, 4, 5);
        light('#b6dcff', 0.85, 5, 2, 2);
        light('#ffdfb8', 3.6, -4, 3, -4);
        light('#bbe8ff', 2.15, 3, 1, -4);
        this.models = [build(false), build(true)];
        this.backgrounds = [office(false), office(true)];
        this.states = new WeakMap();
    }
    draw(canvas, options) {
        const c = canvas.getContext('2d');
        const robin = options.role === 'robin';
        const preview = options.role === 'self';
        const last = this.states.get(canvas);
        if (
            preview &&
            last &&
            last.time <= options.time &&
            last.move === options.move &&
            last.calm === options.calm &&
            options.time - last.change > 0.44 &&
            last.settled
        )
            return;
        if (
            last &&
            last.time <= options.time &&
            options.time - last.time < 1 / (preview ? 18 : 30) &&
            last.move === options.move &&
            last.phase === options.phase &&
            last.calm === options.calm
        )
            return;
        const pose = act(last, options);
        const change =
            last && last.move === options.move && options.time >= last.time ? last.change : options.time;
        this.states.set(canvas, {
            ...pose,
            move: options.move,
            phase: options.phase,
            calm: options.calm,
            change,
            settled: options.time - change > 0.44,
        });
        const t = options.calm || preview ? 0 : options.time;
        if (!preview && cast) {
            const actor = cast[+robin];
            actor.animate(pose,t);
            this.paint(c,canvas,robin,actor.group);
            return;
        }
        const model = this.models[+robin];
        const { group, head, eyes, brows, shell } = model;

        group.position.set(0, 1 + 1.4 * Math.sin(t * 1.9), 0);
        head.rotation.set(
            0.02 + 0.021 * Math.sin(t * 1.82) + pose.jaw * 0.07,
            pose.yaw + 0.038 * Math.sin(t * 0.81),
            pose.lean + pose.doubt * 0.067 + 0.018 * Math.cos(t * 1.3),
        );
        head.position.x = -pose.lean * 32;
        shell.grin.value = pose.smile;
        shell.drop.value = pose.jaw;
        for (let i = 0; i < 2; i++) {
            const side = i * 2 - 1,
                eye = eyes[i];
            eye.lid.value =
                (robin ? 0.78 : 1) * (1 - Math.max(pose.shut, pose.blink)) * (1 - pose.smile * 0.2) +
                pose.brow * 0.13 * (1 - pose.shut);
            eye.sideways.value = pose.sideBlink;
            eye.gaze.value.set(
                -side * 0.068 + pose.gaze * 0.39 - pose.yaw * 0.3 + 0.025 * Math.sin(t * 2.1),
                0.015 + 0.026 * Math.sin(t * 1.5),
            );
            brows[i].position.y = 33 + pose.brow * 11 + pose.doubt * (i === 0 ? 10 : -3) + pose.smile * 3;
            brows[i].rotation.z = side * (pose.doubt * -0.18 - 0.07 + pose.brow * 0.09);
        }
        this.paint(c,canvas,robin,group);
    }
    paint(c,canvas,robin,group) {
        this.scene.add(group);
        this.renderer.render(this.scene, this.camera);
        this.scene.remove(group);
        c.drawImage(this.backgrounds[+robin], 0, 0, canvas.width, canvas.height);
        c.drawImage(this.renderer.domElement, 0, 0, canvas.width, canvas.height);
    }
}
let studio;
export function portrait(canvas, move, time, robin = false, secret = false, talking = false, options = {}) {
    studio ??= new Studio();
    studio.draw(canvas, {
        move,
        time,
        role: robin ? 'robin' : canvas.id === 'avatar' ? 'self' : 'candidate',
        secret,
        talking,
        ...options,
    });
}
