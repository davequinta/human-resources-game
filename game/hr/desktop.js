'use strict';
const { chapters, lessons, endings, report } = require('./story');
const $ = (id) => document.getElementById(id);
const icons = {
    Mail: '<rect x="3" y="10" width="42" height="28" rx="3" fill="#fff1cb"/><path d="M4 11L24 27 44 11M4 37L18 23M44 37L30 23"/><circle fill="#fe7647" cx="39" cy="9" r="7"/>',
    Calendar:
        '<rect x="4" y="6" width="40" height="36" rx="4" fill="#fffde3"/><path fill="#ff8565" d="M4 8h40v10H4z"/><path d="M13 2v9M35 2v9M14 25h6v4h-6zM27 25h6v4h-6z"/>',
    'Video Call':
        '<path fill="#ffcb65" d="M30 19l15-9v28l-15-9Z"/><rect x="2" y="9" width="31" height="31" rx="7" fill="#a0ebd3"/><circle cx="17" cy="24" r="8" fill="#7ba2ff"/><circle cx="17" cy="24" r="4" fill="#172453"/>',
    'Field Notes':
        '<rect x="9" y="4" width="32" height="40" rx="4" fill="#c4f487"/><path d="M16 5v39M4 12h10M4 23h10M4 34h10M22 15h13M22 22h13M22 29h7"/>',
    Files: '<path fill="#ffb33f" d="M3 39V8h16l5 6h20v25Z"/><path fill="#fff" d="M10 15h28v19H10Z"/><path fill="#ffde82" d="M3 40L7 20h40l-5 20Z"/>',
    Settings:
        '<rect x="5" y="5" width="38" height="38" rx="8" fill="#c2d7ff"/><path d="M10 15h28M10 24h28M10 33h28"/><g fill="white"><circle cx="17" cy="15" r="4"/><circle cx="31" cy="24" r="4"/><circle cx="21" cy="33" r="4"/></g>',
};
const key = 'orbit.hr.v1';
function load() {
    const initial = {
        applied: false,
        checkpoints: {},
        unlocked: [],
        rotation: 0,
        muted: false,
        calm: matchMedia('(prefers-reduced-motion: reduce)').matches,
    };
    try {
        return { ...initial, ...JSON.parse(localStorage.getItem(key)) };
    } catch {
        return initial;
    }
}
function save(state) {
    try {
        localStorage.setItem(key, JSON.stringify(state));
    } catch {
        $('chapter').textContent = 'Session only · storage unavailable';
    }
}
function checkpoint(s, n, a, persist = save) {
    s.checkpoints[n] = structuredClone(a);
    s.last = n;
    if (n === 5) {
        const ending = report(a).result;
        if (!s.unlocked.includes(ending)) s.unlocked.push(ending);
        s.rotation = (s.rotation + 3) % 6;
    }
    persist(s);
}
const button = (label, id, main = false) =>
    '<button data-id="' + id + '" class="' + (main ? 'primary' : '') + '">' + label + '</button>';
const row = (...items) => '<div class="row">' + items.join('') + '</div>';
function notes(a) {
    return (
        '<small>Confidential • lunar field study</small><h2>Species 01 / Human</h2><p>“I am forbidden to make contact. This is technically recruitment.”</p><hr>' +
        Object.entries(lessons)
            .map(
                ([k, l]) =>
                    '<p><b>' +
                    l[0] +
                    '</b> &nbsp; ' +
                    (!(k in a.body) ? 'Pending observation' : l[a.body[k] ? 5 : 4]) +
                    '</p>',
            )
            .join('') +
        '<hr><p>Observation #014. Humans close their eyes periodically. Possible explanation: internal software updates.</p>' +
        (a.advice
            ? '<p>Office etiquette • ' +
              (a.advice === 'listen' ? 'Listen before speaking.' : 'Establish dominance.') +
              '</p>'
            : '')
    );
}
function settings(s, busy) {
    return (
        '<small>Orbit OS / Preferences</small><h2>Workstation settings</h2>' +
        row(
            button(s.muted ? 'Enable sound' : 'Mute sound', 'sound'),
            button(s.calm ? 'Enable motion' : 'Reduce motion', 'motion'),
        ) +
        '<p>Dialogue plays automatically. Pause dialogue switches to manual reading. Decisions and timed challenges wait for you. For keyboard or touch controls choose Play simulated.</p>' +
        '<p>This device saves chapter starts, coaching choices, interview outcomes (including smile timing), camera selection and settings. Camera frames and facial measurements are never written to your save. Leaving clears any temporary replay.</p>' +
        (busy ? '<p>Leave the call to erase local progress.</p>' : row(button('Reset saved game…', 'reset')))
    );
}
function screen(page, s, camera, n) {
    const a = s.checkpoints[s.last] || { body: {} };
    const join = button(s.last > 1 ? 'Resume chapter ' + (s.last + 1) : 'Join video call →', 'join', true);
    const review = button('Read performance review →', 'report', true);
    switch (page) {
        case 'Mail':
            return (
                '<small>Inbox / ' +
                (s.last === 5 ? '02 · Personnel' : '01 · Recruitment') +
                '</small>' +
                '<div class="poster"><i class="logo"></i><h1>Human<br><em>Resources</em></h1><small>An interplanetary job interview</small></div>' +
                (s.last === 5
                    ? '<h2>A decision has arrived.</h2><p>From Robin, Stationery &amp; Co. • Scranton, PA</p>' +
                      row(review, button('Replay first contact', 'ch1'), button('Replay a chapter', 'Calendar'))
                    : !s.applied
                      ? '<div class="job"><strong>Human Behavior Consultant</strong><b>$150 / hour</b></div><p class="muted">Remote &nbsp; • &nbsp; No experience required &nbsp; • &nbsp; Webcam requested</p><p>Must be human. Must have experience interacting with other humans. Must possess a functioning face.</p>' +
                        row(button('Apply now →', 'apply', true), button('View attachment', 'Files')) +
                        '<p class="muted">A fictional vacancy. No real application or payment.</p>'
                      : '<h2>You’ve been shortlisted.</h2><p>I reviewed your application very carefully for 0.003 seconds. I would like to meet you immediately.</p><p>Dr. Zek &nbsp; / &nbsp; Field Research</p>' +
                        row(
                            join,
                            s.last > 1 ? button('Replay first contact', 'ch1') : '',
                            button('View schedule', 'Calendar'),
                        ))
            );
        case 'Calendar':
            return (
                '<small>Today / Local time</small><h2>Two meetings. One tie.</h2><p>Now &nbsp; • &nbsp; Consultant interview with Dr. Zek<br>Location: Behind the Moon &nbsp; / &nbsp; Dress code: Skin required.</p><p>Later &nbsp; • &nbsp; Private appointment, Scranton, PA</p><hr><b>Chapter starts</b>' +
                row(
                    button('1. The Application', 'new'),
                    ...chapters
                        .slice(1)
                        .map((c, i) =>
                            s.checkpoints[i + 1]
                                ? button(i + 2 + '. ' + c, i === 4 ? 'report' : 'ch' + (i + 1))
                                : '<span class="muted">' + (i + 2) + '. ' + c + ' · Locked</span>',
                        ),
                ) +
                '<p class="muted">Replaying an earlier chapter replaces later checkpoints when you start. Unlocked endings stay available.</p>'
            );
        case 'Video Call':
            return !s.applied
                ? '<h2>No invitations yet.</h2>' + row(button('Open vacancy', 'Mail', true))
                : '<small>Call setup &nbsp; / &nbsp; Chapter ' +
                      (n + 1) +
                      '</small><h2>' +
                      chapters[n] +
                      '</h2>' +
                      (camera
                          ? '<p>Camera mode uses Presage SmartSpectra to read your mouth, eyes and head tilt. The SDK contacts Presage to check the key and get its models. No microphone. Image replay requires separate permission. Local progress includes your interview results. Reset it in Settings.</p><select id="camera" aria-label="Camera"></select>'
                          : '<p>Browser edition • Simulated input only. Use the Mac app for a live Presage call.</p>') +
                      '<p>Hold a gesture briefly and relax between moves. Leave at any time to stop the camera. Progress resumes at the chapter start.</p>' +
                      row(
                          camera ? button('Start with camera', 'live', true) : '',
                          button('Play simulated', 'sim', !camera),
                      ) +
                      '<p class="muted">Simulation uses keys or touch, without your camera or Presage.</p><p class="error" id="error" role="alert"></p>';
        case 'Field Notes':
            return notes(a);
        case 'Files':
            return (
                '<small>Attachment / Zek_CV.pdf</small><h2>Dr. Zek</h2><p>Objective: An ordinary Monday in Pennsylvania.</p><hr><p>Interstellar navigation &nbsp; / &nbsp; 47 years</p><p>Molecular reconstruction &nbsp; / &nbsp; 32 years</p><p>Microsoft Excel &nbsp; / &nbsp; Beginner</p><p>References available after the light reaches them.</p><hr><b>Decisions collected · ' +
                s.unlocked.length +
                ' / 7</b><p>' +
                s.unlocked.map((id) => endings[id][0]).join(' · ') +
                '</p>' +
                row(button('Back to inbox', 'Mail', true))
            );
        case 'Settings':
            return settings(s, false);
        case 'Performance Review': {
            const r = report(a),
                [title, letter] = endings[r.result];
            return (
                '<small>Stationery &amp; Co. / Office of Personnel</small><br><h2 class="stamp">' +
                title +
                '</h2><p>' +
                letter +
                '</p><hr><b>Candidate assessment · Dr. Zek</b><p>' +
                ['Professionalism', 'Communication', 'Human compatibility']
                    .map((name, i) => name + ' ' + r.grades[i] + '%')
                    .join(' &nbsp; / &nbsp; ') +
                '</p><ul>' +
                r.notes.map((t) => '<li>' + t + '</li>').join('') +
                '</ul>' +
                row(
                    button('Retry interview', 'ch4', true),
                    button('Replay a chapter', 'Calendar'),
                    button('All endings · ' + s.unlocked.length + ' / 7', 'Files'),
                    button('New application', 'new'),
                )
            );
        }
    }
}
function desktop(s, camera, run) {
    let n, page;
    $('apps').innerHTML = Object.entries(icons)
        .map(
            ([name, lines]) =>
                '<button data-id="' +
                name +
                '"><svg viewBox="0 0 48 48" fill="none" stroke="#162545" stroke-width="2.7" stroke-linejoin="round" aria-hidden="true">' +
                lines +
                '</svg>' +
                name +
                '</button>',
        )
        .join('');
    function open(name = 'Mail', chapter) {
        n = chapter || (s.last === 5 ? 1 : s.last || 1);
        page = name;
        $('desktop').hidden = false;
        $('call').hidden = true;
        $('chapter').textContent = chapters[s.last || 0];
        $('title').textContent = name;
        $('page').parentNode.hidden = false;
        $('page').innerHTML = screen(name, s, camera, n);
        $('page').scrollTop = 0;
        const select = $('camera');
        if (select) {
            camera.listCameras(select).catch(() => {
                select.hidden = true;
            });
            select.onchange = () => camera.rememberCamera(select.value);
        }
    }
    $('hide').onclick = () => {
        $('page').parentNode.hidden = true;
    };
    $('desktop').onclick = (e) => {
        const id = e.target.closest('button')?.dataset.id;
        if (!id) return;
        if (id in icons) return open(id);
        if (id === 'apply') {
            s.applied = true;
            checkpoint(s, 1, { body: {} });
            open();
        }
        if (id === 'join') open('Video Call');
        if (id === 'report') open('Performance Review');
        if (/^ch[1-4]$/.test(id)) open('Video Call', +id[2]);
        if (id === 'sim' || id === 'live') run(n, id === 'sim', $('camera')?.value);
        if (id === 'new') {
            if (s.last > 1 && !confirm('Start over? This replaces chapter progress. Collected endings stay.'))
                return;
            s.applied = false;
            s.checkpoints = {};
            s.last = 0;
            save(s);
            open();
        }
        if (id === 'reset' && confirm('Erase chapter progress, endings and preferences?')) {
            localStorage.removeItem(key);
            localStorage.removeItem('cameraId');
            location.reload();
        }
        if (id === 'sound' || id === 'motion') {
            toggle(s, id);
            open(page);
        }
    };
    return open;
}
function toggle(s, id) {
    const name = id === 'motion' ? 'calm' : 'muted';
    s[name] = !s[name];
    save(s);
}
module.exports = { load, save, checkpoint, notes, settings, toggle, desktop };
