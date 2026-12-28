import * as THREE from 'three';

// The profile records height, half-width, depth and forward offset.
// Pack more rings around the moving face and fewer around the back of the skull.
export function skull() {
    const controls = [
        [-0.98,0.004,0.004,0.36],[-0.94,0.24,0.26,0.37],[-0.81,0.48,0.51,0.28],
        [-0.59,0.69,0.72,0.11],[-0.31,0.83,0.875,0.012],[-0.07,0.95,0.96,-0.04],
        [0.25,1.025,1.018,-0.074],[0.56,1.075,1.09,-0.11],[0.88,1.07,1.12,-0.14],
        [1.18,0.985,1.06,-0.16],[1.43,0.73,0.78,-0.15],[1.58,0.39,0.43,-0.135],
        [1.64,0.003,0.003,-0.13],
    ];
    const path = new THREE.CatmullRomCurve3(controls.map(([y,x,z]) => new THREE.Vector3(x,y,z)));
    const offset = new THREE.SplineCurve(controls.map(([y,,,z]) => new THREE.Vector2(y,z)));
    const around = 320, rings = 194;
    const geo = new THREE.PlaneGeometry(1,1,around,rings);
    const pos = geo.attributes.position;
    for (let iy=0; iy<=rings; iy++) {
        const v = 1 - iy/rings;
        const { x:width, y, z:depth } = path.getPoint(v);
        const shift = offset.getPoint(v).y;
        for (let ix=0; ix<=around; ix++) {
            const u = (ix/around-0.5)*2;
            const a = (1.65 + (Math.PI-1.65)*u*u)*u;
            const front = Math.cos(a);
            // A flatter midface and a rounded occiput.
            const z = shift + depth * (front > 0 ? Math.pow(front,0.72) : front);
            pos.setXYZ(iy*(around+1)+ix,width*Math.sin(a),y,z);
        }
    }
    geo.computeVertexNormals();
    return geo;
}

// Shared coordinates keep the lid opening, lip color and sculpted relief aligned.
const anatomy = /* glsl */`
uniform float human, blink, jaw, smile, brow;
uniform vec2 socket, radii;
varying vec3 point;
varying vec2 tissueUV;
float sq(float v) { return v*v; }
float bump(vec2 v, vec2 origin, vec2 size) {
    vec2 d = (v-origin)/size;
    return exp(-dot(d,d));
}
float lidGap(vec2 p) {
    vec2 d = (p-socket)/radii;
    float k = d.x / .92;
    float arch = max(0.,1. - k*k);
    float line = .175*k - .055 + .03*arch;
    float aperture = (1. - blink) * (.655 - .14*human - .09*smile + .085*brow);
    float curve = pow(arch,.70);
    float upper = line + curve*aperture;
    float lower = line - curve*aperture*.76;
    return max(max(d.y-upper,lower-d.y), abs(k)-1.)*radii.y;
}
vec3 lips(vec2 p) {
    float width = .245 + smile*.172 - jaw*.07;
    float k = p.x / width;
    float bow = max(0.,1.-k*k);
    float line = -.426 + .13*smile*min(1.,k*k) + .018*exp(-sq((p.x-.076)/.045)) - jaw*.083;
    float opening = .010 + smile*.047 + jaw*.154;
    return vec3(abs(p.y-line)-opening*pow(bow,.69), line, bow);
}
float noseWeight() { return smoothstep(.19,.98,human); }
`;

const relief = /* glsl */`
vec3 sculpt(vec3 raw) {
    vec3 v = raw;
    v.x *= 1. + (1.-human)*(.132*smoothstep(.08,.9,v.y) - .105*(1.-smoothstep(-.72,.1,v.y)));
    v.y -= jaw*.125*(1.-smoothstep(-.85,-.42,v.y));
    if (raw.z < .0) return v;
    vec2 p = vec2(abs(v.x),v.y);
    float nose = noseWeight();
    float ridge = .07 + .12*nose;
    float lift = .06*smile;
    float detail = .062*bump(p,vec2(.52,-.10+lift),vec2(.255,.205));
    detail += .073*bump(p,vec2(.0,-.75),vec2(.30,.15));
    detail -= .038*bump(p,vec2(.0,-.618-jaw*.09),vec2(.145,.065));
    detail += .073*bump(p,vec2(.43,.64+.07*brow),vec2(.38,.12));
    // Nasal root, bridge, tip, paired alae and philtrum.
    detail += ridge*bump(p,vec2(0.,.16),vec2(.115,.35));
    detail += (.055+.192*nose)*bump(p,vec2(0.,-.109),vec2(.135,.126));
    detail += (.024+.082*nose)*bump(p,vec2(.114,-.16),vec2(.06,.067));
    detail -= (.036+.045*nose)*bump(p,vec2(.09,-.184),vec2(.038,.024));
    detail += .022*nose*bump(p,vec2(.047,-.288),vec2(.024,.082));
    float fold = p.x - .18 + .58*(p.y+.19) - smile*.04;
    detail -= (.009+.015*smile)*exp(-sq(fold/.034)-sq((p.y+.32)/.146));
    // Orbital bowl, fleshy lids, upper crease and lower tear trough.
    vec2 q = (p-socket)/radii;
    float r2 = dot(q,q);
    float d = lidGap(p);
    float face = raw.z + detail - .105*exp(-.62*r2);
    // A smooth envelope covers the entire globe even at full closure.
    float shell = .71 + radii.y*sqrt(max(.0,1.06-r2)) + .021;
    float overlap = max(.0,.09-abs(face-shell));
    float envelope = max(face,shell) + sq(overlap)/.36;
    float z = mix(envelope,face,smoothstep(1.,1.2,r2));
    z += .032*exp(-sq((d-.026)/.036)) - .010*exp(-sq((d-.085)/.027));
    z -= .009*exp(-sq((d-.137)/.019))*smoothstep(.2,.65,-q.y);
    // The lip edge projects while the mouth cavity recedes.
    vec3 m = lips(p);
    float falloff = smoothstep(.0,.24,m.z);
    float lower = 1.-smoothstep(m.y-.02,m.y+.02,p.y);
    z += falloff*((.051+.024*lower)*exp(-sq((m.x-.036)/.048)) - .070*(1.-smoothstep(-.02,.009,m.x)));
    z -= .023*bump(p,vec2(.245+.172*smile,-.426+.13*smile),vec2(.036,.046));
    v.z = mix(raw.z,z,smoothstep(.11,.43,raw.z));
    return v;
}
`;

const complexion = /* glsl */`
uniform sampler2D pores;
float field(float size) { return texture2D(pores, tissueUV * (size * .078)).r; }
vec3 pigment(vec3 p3, out float wet) {
    vec2 p = vec2(abs(p3.x),p3.y);
    float front = smoothstep(.18,.58,p3.z);
    float d = lidGap(p);
    if (front>.5 && d < -.001) discard;
    vec2 q = (p-socket)/radii;
    float s = field(5.)*.55 + field(12.)*.28 + field(36.)*.17;
    float micro = field(160.);
    float veins = smoothstep(.42,.49,s)*(1.-smoothstep(.49,.52,s));
    float nose = noseWeight();
    vec3 color = mix(vec3(.285,.153,.445),vec3(.395,.201,.36),human);
    color *= .78 + .22*smoothstep(-.96,1.1,p.y);
    color *= .85 + .29*s + .11*(micro-.5);
    color += vec3(-.016,-.010,.004)*veins;
    float scatter = bump(p,vec2(.49,-.091),vec2(.30,.22)) + bump(p,vec2(.0,-.12),vec2(.16,.115));
    color = mix(color,vec3(.55,.118,.179),front*scatter*(.34+.23*smile));
    float orbit = exp(-.65*dot(q,q))*front;
    color *= 1. - .47*orbit;
    color = mix(color, vec3(.20,.047,.095),.36*front*exp(-sq(d/.067)));
    color *= 1. - front*(.65*exp(-sq(d/.012))+.24*exp(-sq((d-.084)/.018)));
    float underBrow = p.y - (.657 + .076*brow + .116*human) + .56*sq(p.x-.40) - .06*(p.x-.4);
    float browHair = exp(-sq(underBrow/.038) - pow(abs((p.x-.43)/.31),4.));
    color *= 1. - front*browHair*human*(.65+.28*field(95.));
    float nostril = bump(p,vec2(.095,-.188),vec2(.042,.022));
    color *= 1. - front*(.6+.39*nose)*smoothstep(.06,.68,nostril);
    color *= 1. - .21*front*nose*bump(p,vec2(.0,-.214),vec2(.158,.038));
    // Speckling is strongest over the temples and nose.
    float spot = smoothstep(.73,.91,field(52.)) * front;
    color *= 1. - spot*.39*(scatter+.31);
    float flecks = smoothstep(.80,.96,field(29.))*front*smoothstep(.42,.88,p.x);
    color += vec3(.11,.31,.27)*flecks;
    // A moist lip line and teeth partly occluded by the upper lip.
    vec3 m = lips(p);
    float edge = max(.001,fwidth(m.x));
    float lip = front*smoothstep(.0,.24,m.z)*(1.-smoothstep(.028,.084,m.x));
    color = mix(color,vec3(.29,.054,.098)*(.84+.30*micro), .74*lip);
    float aperture = front*smoothstep(.0,.06,m.z)*(1.-smoothstep(-edge,edge,m.x));
    float height = p.y-m.y;
    float bite = .013 + .044*smile;
    float tooth = smoothstep(.02,.16,abs(fract(p.x*12.+.015)-.5));
    float row = smoothstep(-.014,.003,height-.007+.006*cos(p.x*76.))*(1.-smoothstep(bite-.01,bite+.01,height));
    vec3 inside = mix(vec3(.013,.002,.009),vec3(.22,.026,.051),smoothstep(.04,.15,-height)*jaw);
    inside = mix(inside,vec3(.84,.74,.56)*(.63+.37*tooth),row*smoothstep(.16,.95,smile));
    color = mix(color,inside,aperture);
    wet = max(lip,front*(1.-smoothstep(.002,.025,d)));
    return max(vec3(.001),color);
}
`;

export function tissueNoise() {
    const n = 256;
    const data = new Uint8Array(n*n);
    let seed = 41;
    for (let i=0; i<data.length; i++) {
        seed = (Math.imul(1664525,seed)+1013904223)>>>0;
        data[i] = seed>>>24;
    }
    const tex = new THREE.DataTexture(data,n,n,THREE.RedFormat);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    return tex;
}

export function skinMaterial(uniforms) {
    const noise = uniforms.pores.value;
    const micro = noise.clone();
    micro.repeat.set(3.1,1.75);
    micro.needsUpdate = true;
    const mat = new THREE.MeshPhysicalMaterial({
        roughness: .57, clearcoat: .095, clearcoatRoughness: .38, envMapIntensity: .24,
        bumpMap: micro, bumpScale: .0018, flatShading: true,
    });
    mat.onBeforeCompile = shader => {
        Object.assign(shader.uniforms,uniforms);
        shader.vertexShader = shader.vertexShader
            .replace('#include <common>', '#include <common>\n'+anatomy+relief)
            .replace('#include <begin_vertex>', 'vec3 transformed = sculpt(position); point = transformed; tissueUV = uv;');
        shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', '#include <common>\n'+anatomy+complexion)
            .replace('#include <color_fragment>', 'float wet; diffuseColor.rgb = pigment(point,wet);')
            .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor -= wet*.135;')
            .replace('#include <emissivemap_fragment>', /* glsl */`
                #include <emissivemap_fragment>
                float rim = pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
                totalEmissiveRadiance += vec3(.15,.035,.05)*rim + diffuseColor.rgb*.034;
            `);
    };
    return mat;
}
