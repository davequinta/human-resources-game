import * as THREE from 'three';

const surface = (color, roughness, metalness = 0) =>
    new THREE.MeshStandardMaterial({color, roughness, metalness});

function mesh(group, geometry, material, x, y, z) {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x,y,z);
    group.add(m);
    return m;
}

function tube(group, material, radius, points) {
    const line = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    return mesh(group,new THREE.TubeGeometry(line,40,radius,10),material,0,0,0);
}

function oval(group, material, at, size) {
    const m = mesh(group,new THREE.SphereGeometry(1,40,28),material,...at);
    m.scale.set(...size);
    return m;
}

export class HumanFeatures {
    constructor(head,root) {
        const cartilage = surface('#975F89',.52);
        const rim = surface('#BA7D9E',.55);
        const earCanal = surface('#532947',.62);
        this.ears = [-1,1].map(side => {
            const ear = new THREE.Group();
            head.add(ear);
            ear.position.set(side*.94,.075,-.025);
            ear.rotation.y = side*.46;
            oval(ear,cartilage,[0,.028,0],[.211,.341,.118]);
            oval(ear,earCanal,[side*.04,.05,.083],[.143,.213,.06]);
            tube(ear,rim,.046,[[.006,.2,.126],[.046,.324,.065],[.194,.289,.063],
                [.218,.125,.076],[.171,-.068,.091],[.11,-.218,.057]].map(([x,y,z])=>[side*x,y,z]));
            tube(ear,cartilage,.037,[[.106,.23,.142],[.118,.167,.158],[.064,.043,.161],
                [.12,-.024,.129],[.09,-.094,.107]].map(([x,y,z])=>[side*x,y,z]));
            return ear;
        });
        const skin = surface('#694976',.58);
        const fabric = surface('#18252E',.75,.12);
        const metal = surface('#41606B',.35,.73);
        const edge = surface('#839D9C',.33,.7);
        const signal = new THREE.MeshStandardMaterial({ color:'#A0FFEA', emissive:'#5BFFE1',emissiveIntensity:1.5 });
        const band = surface('#D8853B',.46,.38);
        const torso = this.torso = new THREE.Group();
        root.add(torso);
        const neck = new THREE.LatheGeometry([[.52,-1.58],[.39,-1.14],[.385,-.91],[.48,-.65],[.59,-.43]]
            .map(([x,y])=>new THREE.Vector2(x,y)),80);
        mesh(torso,neck,skin,0,0,-.14);
        oval(torso,fabric,[0,-2.08,-.18],[1.54,.88,.82]);
        for (const side of [-1,1]) {
            tube(torso,skin,.055,[[.395*side,-.57,-.08],[.30*side,-.92,.136],[.15*side,-1.31,.246]]);
            const pad = oval(torso,metal,[side*1.14,-1.78,-.1],[.69,.397,.61]);
            pad.rotation.z = -side*.34;
            for (let i=0;i<3;i++) {
                const seam = mesh(torso,new THREE.TorusGeometry(.432,.023,12,56),i===1?band:edge,side*(1.12+.076*i),-1.79-.03*i,-.1);
                seam.rotation.set(0,Math.PI/2,-side*.33,'ZXY');
                seam.scale.set(1.41,.91,1);
            }
            tube(torso,edge,.034,[[.19*side,-1.73,.57],[.54*side,-1.55,.44],[.85*side,-1.47,.31],[1.27*side,-1.66,.491]]);
        }
        for (let i=0;i<6;i++) {
            const ring = mesh(torso,new THREE.TorusGeometry(.61+i*.018,i===2?.015:.048,16,96),
                [fabric,metal,signal,edge,metal,fabric][i],0,-1.075-.062*i,-.14);
            ring.rotation.x = Math.PI/2+.15;
            ring.scale.y = .89;
        }
        for (let i=0;i<3;i++) mesh(torso,new THREE.BoxGeometry(.046,.112,.035),signal,-.08+i*.08,-1.51,.52);
    }

    update(v,t) {
        for (const ear of this.ears) {
            const amount = THREE.MathUtils.smoothstep(v.human,.32,.65);
            ear.visible = amount > .02;
            ear.scale.setScalar(amount);
        }
        this.torso.position.y = .025*Math.sin(t*2.3);
        this.torso.rotation.y = v.turn*.38;
    }
}
