'use strict';

const { Scene } = require('../scene-3d');
const { Effects } = require('../effects');
const { Reader } = require('./gestures');
const { landmarks } = require('./simulation');
const { Inspection, LABELS, endings, MEMORY_SECONDS, VOTE_SECONDS } = require('./story');
const camera = typeof SIMULATED_BUILD !== 'undefined' && SIMULATED_BUILD ? null : require('../face');
const $ = id => document.getElementById(id);
const now = () => performance.now() / 1000;
const scene = new Scene($('scene'), matchMedia('(prefers-reduced-motion: reduce)').matches);
const effects = new Effects();
const keys = { Space: 'smile', KeyT: 'tilt', KeyO: 'open', KeyB: 'close' };
const simulated = !camera;
let active = null;
let held = null;
let lastDiagram = '';

function buttons() {
    for (const [code,gesture] of Object.entries(keys)) {
        const b = document.createElement('button');
        b.textContent = LABELS[gesture];
        b.dataset.move = gesture;
        const k = document.createElement('kbd');
        k.textContent = code.replace('Key','');
        b.append(k);
        b.addEventListener('pointerdown', e => {
            b.setPointerCapture(e.pointerId);
            hold(gesture);
        });
        for (const event of ['pointercancel','pointerup','lostpointercapture']) {
            b.addEventListener(event, () => { if (held === gesture) hold(null); });
        }
        $('hands').append(b);
    }
    for (const event of ['keydown','keyup']) window.addEventListener(event, e => {
        const move = keys[e.code];
        if (!active?.sim || !move || e.altKey || e.ctrlKey || e.metaKey) return;
        e.preventDefault();
        if (event === 'keydown' && !e.repeat) hold(move);
        if (event === 'keyup' && held === move) hold(null);
    });
    window.addEventListener('blur', () => hold(null));
}

function hold(move) {
    held = move;
    for (const b of $('hands').children) b.classList.toggle('held', b.dataset.move === held);
}

function avatar() {
    const ctx = $('avatar').getContext('2d');
    ctx.fillStyle = '#17323f';
    ctx.fillRect(0,0,200,176);
    ctx.save();
    ctx.translate(100,88);
    if (held === 'tilt') ctx.rotate(-0.36);
    ctx.fillStyle = '#ffdb97';
    ctx.beginPath();
    ctx.ellipse(0,0,64,72,0,0,Math.PI*2);
    ctx.fill();
    ctx.lineCap = 'round';
    ctx.strokeStyle = ctx.fillStyle = '#172439';
    ctx.lineWidth = 7;
    for (const side of [-1,1]) {
        ctx.beginPath();
        ctx.ellipse(25*side,-13,9,held === 'close' ? 2 : 11,0,0,Math.PI*2);
        ctx.fill();
    }
    ctx.beginPath();
    if (held === 'open') {
        ctx.ellipse(0,29,13,20,0,0,Math.PI*2);
        ctx.fill();
    } else {
        const smile = held === 'smile';
        ctx.moveTo(-26,smile ? 17 : 27);
        ctx.quadraticCurveTo(0,smile ? 54 : 27,26,smile ? 17 : 27);
        ctx.stroke();
    }
    ctx.restore();
}

function screen(name) {
    document.body.dataset.screen = name;
    for (const id of ['intro','end','stage']) $(id).hidden = id !== name;
    $('self').hidden = $('quit').hidden = name !== 'stage';
    $('hands').hidden = !active?.sim || name !== 'stage';
    $('inspector').hidden = true;
    $('source').textContent = active?.sim || simulated ? 'Simulated · No camera' : active ? 'Live · SmartSpectra' : 'Case 01 / Luna';
}

function menu(error = '') {
    scene.reset();
    screen('intro');
    $('error').textContent = error;
    if (camera) camera.listCameras($('camera')).catch(() => { $('camera').hidden = true; });
}

async function stop(session, complete = false, error = '') {
    if (active !== session) return;
    active = null;
    const replaySimulated = session.sim;
    hold(null);
    effects.update(null,now(),0);
    $('video').srcObject = null;
    if (complete) {
        const g = session.game;
        screen('end');
        $('stamp').textContent = endings[g.result][0];
        $('stamp').dataset.failed = String(!g.matched);
        $('decision').textContent = endings[g.result][1];
        $('replay').textContent = 'Original   ' + g.sequence.map(x => LABELS[x]).join(' → ') +
            '   /   Yours   ' + (g.attempt.map(x => LABELS[x]).join(' → ') || 'No moves');
        $('again').textContent = session.sim ? 'Replay simulated' : 'Replay with camera';
        $('again').onclick = () => start(replaySimulated);
    } else menu(error);
    await session.device?.stop();
}

function ingest(session, points, happy, t) {
    if (session !== active) return;
    const reading = session.reader.read(points,happy,t);
    if (reading) {
        session.fresh = t;
        reading.blink = session.blink;
        session.blink = false;
    }
    session.game.sample(reading,t);
}

async function start(sim) {
    if (active) return;
    effects.unlock();
    scene.reset();
    $('again').onclick = null;
    const session = { sim, game: new Inspection(), reader: new Reader(), start: now(), lastInput: -Infinity };
    active = session;
    screen('stage');
    $('video').hidden = sim;
    $('avatar').hidden = !sim;
    $('diagram').replaceChildren();
    lastDiagram = '';
    update(session);
    if (sim) return;
    session.device = new camera.FaceReader({
        onLandmarks: (points,happy) => ingest(session,points,happy,now()),
        onBlink: () => { session.blink = true; },
        onHint: text => { session.hint = text; },
        onError: error => stop(session,false,camera.describe(error)),
    });
    try {
        await session.device.start($('camera').value,$('video'));
    } catch (error) {
        stop(session,false,camera.describe(error));
    }
}

function diagram(g) {
    const p = g.phase;
    const cells = [];
    const add = (text,style='') => cells.push([text,style]);
    if (p === 'teach' || p === 'review') {
        for (let i=0;i<3;i++) add(LABELS[g.sequence[i]] || (i===2 ? 'Optional' : 'Move ' + (i+1)),
            g.sequence[i] ? 'done' : i === g.sequence.length ? 'next' : '');
    } else if (p === 'practice') {
        add('Fig. 1');
        g.sequence.forEach((x,i) => add(LABELS[x],i < g.attempt.length ? 'done' : i === g.attempt.length ? 'next' : ''));
    } else if (p === 'memory') {
        g.sequence.forEach((_,i) => add(LABELS[g.attempt[i]] || ('? ' + (i+1)),i < g.attempt.length ? 'done' : ''));
    }
    const key = JSON.stringify(cells);
    if (key === lastDiagram) return;
    lastDiagram = key;
    $('diagram').replaceChildren(...cells.map(([text,style]) => {
        const el = document.createElement('span');
        el.textContent = text;
        el.className = style;
        return el;
    }));
}

function update(session) {
    const g = session.game;
    const p = g.phase;
    const paused = !session.fresh || g.paused;
    const [speaker,line] = g.dialogue();
    const teach = p === 'teach' || p === 'review';
    const limit = p === 'memory' ? MEMORY_SECONDS : p === 'vote' ? VOTE_SECONDS : 0;
    const inspecting = g.human >= 0.64 && p !== 'natural';
    const move = g.reading?.gesture;
    const release = !g.gate.armed && move;
    const capturing = p === 'teach' || p === 'practice' || p === 'memory';
    const hint = {
        teach: release ? 'Return to neutral before the next move.' : g.sequence.length === 2
            ? 'Lock these two or add one last move.' : 'Pick 2 or 3. Smile, tilt your head, open your mouth or close your eyes. Hold each briefly.',
        review: 'Check the order before you teach him.',
        practice: g.echo ? 'Relax. Let him copy you…' : release ? 'Relax before the next move.' : 'Follow the gold box. Hold each move briefly, then relax.',
        erase: 'Remember the order. The inspector only scores your next attempt.',
        steal: 'Watch out. He added a move.',
        memory: release ? 'Relax before the next move.' : 'One attempt. Hold each move briefly, then relax.',
        vote: 'Smile for yes. Keep your mouth relaxed for no.',
        question: 'Your answer decides who boards the shuttle.',
        record: 'Original   ' + g.sequence.map(x => LABELS[x]).join(' → '),
        promise: 'Get your greeting right to earn a ticket home.',
    };
    const chapter = teach ? 'Teach' : p === 'practice' ? '01 / Practice' : p === 'memory' ? '02 / Recall'
        : p === 'vote' ? '03 / Vote' : inspecting ? 'Inspection' : 'First contact';
    $('inspector').hidden = !inspecting;
    $('speaker').dataset.officer = String(speaker === 'Inspector');
    $('speaker').textContent = paused ? 'Signal check' : speaker;
    $('chapter').textContent = chapter;
    $('line').textContent = paused ? (session.fresh ? 'Reading paused.' : 'Look straight ahead and relax your mouth.') : line;
    $('hint').textContent = paused ? session.hint || (session.fresh ? 'Move back into view to resume.' : 'Keep both eyes open for a moment.') : g.notice || hint[p] || '';
    $('readout').textContent = paused ? 'Waiting' : LABELS[move] || (g.echo ? 'Watch' : 'Ready');
    $('hold').hidden = !capturing && p !== 'vote';
    $('hold').value = p === 'vote' ? g.hold / 0.4 :
        move && !g.echo ? Math.min(1, g.gate.duration / (move === 'close' ? 0.46 : 0.32)) : 0;
    $('actions').hidden = paused || !teach || !g.sequence.length;
    $('keep').hidden = g.sequence.length < 2;
    $('time').hidden = !limit;
    if (limit) {
        $('clock').value = Math.max(0,1 - g.age/limit);
        $('seconds').textContent = Math.max(0,limit-g.age).toFixed(1) + ' s';
    }
    diagram(g);
    const mark = p + '/' + g.sequence.length + '/' + g.attempt.length;
    if (mark !== session.mark) {
        if (p === 'arrival') effects.play('shut',0.32,0.65);
        else if (['teach','review','memory','practice'].includes(p)) effects.play('pop',0.28,1.18);
        else if (p === 'record') effects.play(g.matched ? 'clear' : 'timeout',0.28);
        session.mark = mark;
    }
}

function frame() {
    const t = now();
    const session = active;
    if (!session) {
        if (!$('intro').hidden) scene.draw({scene:'contact',pose:'staring',light:0,eyes:6,size:0,level:0},t);
    } else {
        const g = session.game;
        if (session.sim && t - session.lastInput >= 1/32) {
            session.lastInput = t;
            session.blink = held === 'close' && !session.closed;
            session.closed = held === 'close';
            avatar();
            ingest(session,landmarks(held),held === 'smile' ? 99 : 0,t);
        }
        if (session.fresh && t - session.fresh > 0.25) g.pause();
        if (!session.fresh && t - session.start > 35) {
            stop(session,false,'No usable readings. Face the camera in steady light and try again.');
        } else if (g.phase === 'end') {
            stop(session,true);
        } else {
            update(session);
            const state = g.presentation();
            if (!g.paused || !session.fresh) scene.draw(state,g.clock);
            effects.update(state,t,0);
        }
    }
    requestAnimationFrame(frame);
}

$('sim').onclick = () => start(true);
$('quit').onclick = () => { if (active) stop(active); };
$('menu').onclick = () => menu();
$('reset').onclick = () => active?.game.action('reset');
$('keep').onclick = () => active?.game.action('keep');
$('consent').textContent = simulated ? 'Use keys or touch. This simulation uses neither your camera nor Presage.'
    : 'Camera mode uses Presage SmartSpectra to read mouth and eye movements and head tilt. No video or gestures are saved. Leave at any time to turn off the camera.';
if (camera) {
    $('live').hidden = $('camera').hidden = false;
    $('live').onclick = () => start(false);
    $('camera').onchange = () => camera.rememberCamera($('camera').value);
} else $('sim').className = 'primary';
window.addEventListener('beforeunload', () => active?.device?.stop());
buttons();
menu();
requestAnimationFrame(frame);
