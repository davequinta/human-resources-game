import * as THREE from 'three';
import { skull, skinMaterial, tissueNoise } from './skin.js';
import { HumanFeatures } from './features.js';
import { mix } from '../motion';

function cornea() {
    const uniforms = {
        gaze: { value: new THREE.Vector2() },
        pupil: { value: .32 },
        human: { value: 0 },
    };
    const material = new THREE.MeshPhysicalMaterial({
        roughness: .21, clearcoat: .95, clearcoatRoughness: .065, envMapIntensity: .3,
    });
    material.onBeforeCompile = shader => {
        Object.assign(shader.uniforms,uniforms);
        shader.vertexShader = shader.vertexShader
            .replace('#include <common>','#include <common>\nvarying vec3 sphere;')
            .replace('#include <begin_vertex>','#include <begin_vertex>\nsphere=position;');
        shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>',`#include <common>
                varying vec3 sphere;
                uniform vec2 gaze;
                uniform float pupil, human;
                float hash(float x) { return fract(sin(x*19.392)*193.314); }
            `)
            .replace('#include <color_fragment>',/* glsl */`
                vec2 p = normalize(sphere).xy - gaze;
                vec2 coord = p * vec2(1.,1.22);
                float r = length(coord) / mix(.76,.555,human);
                float a = atan(coord.y,coord.x+.000001);
                float edge = max(fwidth(r),.008);
                float strand = .5+.5*sin(a*91.+sin(a*24.+r*4.)*1.8+sin(a*9.-r*7.));
                float beams = hash(floor(a*46.+sin(r*8.+a*7.)*.37));
                float fiber = mix(.38,1.13,.45*strand+.55*beams);
                float outer = smoothstep(.72,.98,r);
                vec3 iris = mix(vec3(.71,.29,.034),vec3(.145,.079,.053),smoothstep(.42,.86,r));
                iris *= fiber * (1.-.9*outer);
                iris += vec3(.19,.074,.017)*exp(-pow(abs((r-pupil-.07)/.042),2.));
                iris *= .36+.65*(1.-smoothstep(-.42,.51,p.y));
                float slit = length(coord*vec2(mix(1.64,1.,human),.94))/mix(.76,.555,human);
                iris = mix(vec3(.003,.002,.008),iris,smoothstep(pupil-edge,pupil+edge,slit));
                vec3 sclera = mix(vec3(.26,.19,.245),vec3(.67,.54,.50),human);
                sclera *= .65 + .35*(1.-smoothstep(.4,.95,length(sphere.xy)));
                vec3 pigment = mix(iris,sclera,smoothstep(.98-edge,1.+edge,r));
                float lid = smoothstep(.13,.6,sphere.y);
                pigment *= 1.-.76*lid;
                diffuseColor.rgb = pigment;
            `)
            .replace('#include <emissivemap_fragment>', /* glsl */`
                #include <emissivemap_fragment>
                vec2 glint = (sphere.xy-vec2(-.198,.166))*vec2(.77,1.45);
                float catchlight = 1.-smoothstep(.04,.068,length(glint));
                catchlight += .35*(1.-smoothstep(.016,.032,length(glint+vec2(.1,.03))));
                totalEmissiveRadiance += pigment*.21 + vec3(.9,1.,1.)*catchlight;
            `);
    };
    return { material, uniforms };
}

export class Visitor {
    constructor() {
        this.root = new THREE.Group();
        this.head = new THREE.Group();
        this.root.add(this.head);
        const uniforms = this.uniforms = {
            blink: { value: 0 }, human: { value: 0 }, smile: { value: 0 },
            jaw: { value: 0 }, brow: { value: 0 },
            socket: { value: new THREE.Vector2() }, radii: { value: new THREE.Vector2() },
            pores: { value: tissueNoise() },
        };
        this.head.add(new THREE.Mesh(skull(),skinMaterial(uniforms)));
        this.features = new HumanFeatures(this.head,this.root);
        const orb = new THREE.SphereGeometry(1,64,48);
        this.eyes = [-1,1].map(side => {
            const { material, uniforms } = cornea();
            const holder = new THREE.Mesh(orb,material);
            this.head.add(holder);
            return { side, holder, uniforms };
        });
        // Secondary organs retract under the temples as the visitor learns.
        this.spares = [-1,1,-1,1].map((side,i) => {
            const {material,uniforms} = cornea();
            const holder = new THREE.Mesh(orb,material);
            const rim = new THREE.Mesh(new THREE.TorusGeometry(1,.105,12,48),
                new THREE.MeshStandardMaterial({color:'#755479', roughness:.5}));
            rim.position.z = .24;
            holder.add(rim);
            this.head.add(holder);
            return { holder, side, uniforms, high:i<2 };
        });
    }

    update(v,t,calm) {
        const u = this.uniforms;
        const h = v.human;
        const time = calm ? 0 : t;
        const smile = Math.max(...v.corners);
        const taunt = Math.max(0,smile-1.35);
        this.root.visible = v.power > .01;
        this.head.rotation.set(v.nod + v.near*.075 - v.jaw*.06, v.turn*.8, v.tilt + v.imitation);
        this.head.position.set(-.3*v.imitation,.055+.026*Math.sin(time*2.3),v.near*.25+taunt*.65);
        u.human.value = h;
        u.smile.value = smile;
        u.blink.value = Math.max(v.lids,v.blink);
        u.jaw.value = v.jaw;
        u.brow.value = v.fear*1.35 + .68*v.jaw + .35*smile;
        const x = mix(.475,.382,h);
        const y = mix(.328,.254,h);
        const rx = mix(.417,.309,h);
        const ry = mix(.364,.275,h);
        u.socket.value.set(x,y);
        u.radii.value.set(rx,ry);
        this.features.update(v,time);
        for (const { side,holder,uniforms } of this.eyes) {
            holder.position.set(side*x,y,.71);
            holder.scale.set(rx,ry,ry);
            uniforms.gaze.value.set(-side*.065+v.lookX*.41-v.turn*.45+.014*Math.sin(time*3.3),
                -.015+v.lookY*.28 + .01*Math.sin(time*2.7));
            uniforms.human.value = h;
            uniforms.pupil.value = .43-.14*v.fear+.018*Math.sin(time*1.83);
        }
        this.spares.forEach(({holder,side,high,uniforms},i) => {
            const out = v.extraEyes[i];
            holder.visible = out > .05;
            holder.position.set(side*(high ? .785 : .89),high ? .916 : -.028,high ? .565 : .395);
            holder.rotation.set(0,side*.43,side*.32);
            holder.scale.set(.174*out,.134*out*(1.-u.blink.value*.94),.157*out);
            uniforms.gaze.value.set(-side*.31,-.12);
        });
    }
}
