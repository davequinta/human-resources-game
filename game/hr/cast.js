import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

// Both Rocketbox rigs use metres, but have different origins and rotated bone axes.
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
export let cast;
async function prepare(robin) {
    const { scene: body } = await loader.loadAsync('hr/models/' + (robin ? 'female' : 'male') + '.glb');
    body.updateMatrixWorld(true);
    const head = body.getObjectByName('Head');
    const pivot = head.getWorldPosition(new T.Vector3());
    const eye = body.getObjectByName('Bip01_LEye').getWorldPosition(new T.Vector3());
    const rest = head.quaternion.clone();
    const axes = head.parent.getWorldQuaternion(new T.Quaternion());
    const inverse = axes.clone().invert();
    const turn = new T.Quaternion(),
        angles = new T.Euler();
    const group = new T.Group();
    group.add(body);
    body.position.set(0, -eye.y + 0.032, -pivot.z);
    group.scale.setScalar(robin ? 935 : 960);
    const parts = [];
    body.traverse((mesh) => {
        if (!mesh.isMesh) return;
        mesh.frustumCulled = false;
        if (mesh.morphTargetDictionary) parts.push(mesh);
        if (mesh.material.transparent) mesh.material.alphaTest = 0.1;
    });
    const weights = (name, value) => {
        for (const part of parts) {
            const index = part.morphTargetDictionary[name];
            if (index !== undefined) part.morphTargetInfluences[index] = value;
        }
    };
    const frame = new T.Group();
    frame.position.set(0, eye.y, eye.z);
    body.add(frame);
    const lids = [];
    if (robin) {
        const acetate = new T.MeshStandardMaterial({ color: 0x361b24, roughness: 0.28 });
        function rim(points, radius) {
            const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
            frame.add(new T.Mesh(new T.TubeGeometry(curve, 36, radius, 8, false), acetate));
        }
        for (const side of [-1, 1]) {
            rim(
                [
                    [0.006, 0.006],
                    [0.012, 0.011],
                    [0.048, 0.013],
                    [0.058, 0.009],
                    [0.052, -0.014],
                    [0.033, -0.02],
                    [0.014, -0.016],
                    [0.006, 0.006],
                ].map(([x, y]) => [side * x, y, 0.026 - x * 0.09]),
                0.0022,
            );
            rim(
                [
                    [side * 0.056, 0.008, 0.02],
                    [side * 0.068, 0.007, -0.006],
                    [side * 0.073, 0.004, -0.077],
                ],
                0.0016,
            );
            const lid = new T.Mesh(
                new T.SphereGeometry(1, 24, 16),
                new T.MeshStandardMaterial({ color: 0xe4ad78, metalness: 0.35 }),
            );
            frame.add(lid);
            lids.push(lid);
        }
        rim(
            [
                [-0.009, 0.004, 0.026],
                [0, 0.006, 0.028],
                [0.009, 0.004, 0.026],
            ],
            0.0019,
        );
    }
    body.updateMatrixWorld(true);
    head.attach(frame);
    return {
        group,
        animate(p, t) {
            turn.setFromEuler(
                angles.set(
                    0.14 * p.down - 0.13 * p.recoil + 0.018 * Math.sin(t * 1.7) + 0.04 * p.jaw,
                    p.yaw + 0.022 * Math.sin(t * 0.9),
                    p.lean + 0.06 * p.doubt + 0.012 * Math.sin(t * 1.2),
                ),
            );
            head.quaternion.copy(inverse).multiply(turn).multiply(axes).multiply(rest);
            group.position.y = 1.6 * Math.sin(t * 1.8) + 5 * p.recoil;
            group.scale.setScalar((robin ? 935 : 960) * (1 - 0.065 * p.recoil));
            for (const [i, lid] of lids.entries()) {
                const side = i * 2 - 1;
                lid.visible = p.sideBlink > 0.02;
                lid.position.set(side * (eye.x + 0.013 * (1 - p.sideBlink)), 0, 0.014);
                lid.scale.set(0.014 * p.sideBlink, 0.0055, 0.002);
            }
            const smile = p.smile;
            weights('jawOpen', p.jaw * 0.92 + smile * 0.08 + 0.17 * p.recoil);
            weights('browInnerUp', p.brow * 0.65);
            weights('mouthFunnel', p.jaw * 0.32);
            for (const side of ['Left', 'Right']) {
                const left = side === 'Left';
                weights('mouthSmile' + side, smile * (robin ? 1.9 : 2.55));
                weights('mouthUpperUp' + side, 0.15 * smile);
                weights('mouthStretch' + side, 0.04 * smile);
                weights('cheekSquint' + side, 0.65 * smile);
                weights('mouthPress' + side, p.doubt * 0.52);
                weights('eyeBlink' + side, Math.max(p.shut, p.blink));
                weights('eyeLookDown' + side, p.down * 0.68);
                weights('eyeLook' + (left ? 'In' : 'Out') + side, Math.max(0, -p.gaze) * 0.65);
                weights('eyeLook' + (left ? 'Out' : 'In') + side, Math.max(0, p.gaze) * 0.65);
                weights('eyeWide' + side, p.brow * 0.82);
                weights('eyeSquint' + side, (robin ? 0.3 : 0) * (1 - p.brow) + smile * 0.54);
                weights('browOuterUp' + side, p.brow * 0.4 + (left ? p.doubt : 0));
                weights('browDown' + side, left ? 0 : p.doubt * 0.75);
            }
        },
    };
}
Promise.all([prepare(false), prepare(true)])
    .then((pair) => {
        cast = pair;
    })
    .catch((error) => console.warn('Using procedural portraits', error));
