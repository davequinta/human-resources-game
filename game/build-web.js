'use strict';
// Builds the browser version in dist-web/. It has no camera, no Presage SDK and no API key.
//   npm run web          builds it and opens a local server
//   npm run build:web    only builds it
const fs = require('fs');
const path = require('path');
const esbuild = require('esbuild');
const { allParts, clipName } = require('./recordings');
const { voiceFolder, CLIPS_FOLDER, CURRENT_VOICE } = require('./read-recording');

const OUT = path.join(__dirname, 'dist-web');
const REPO = 'https://github.com/davequinta/human-resources-game';
const PORT = 8080;

const PANEL = `<aside id="simulated">
  <strong>Simulated version</strong>
  No camera and no Presage SDK here. In the <a href="${REPO}" target="_blank" rel="noopener">Mac game</a> you play with your real face.
  <div id="hands">
    <button data-gesture="smile">Hold to smile <kbd>Space</kbd></button>
    <button data-gesture="wink">Hold to wink <kbd>W</kbd></button>
    <button data-gesture="blink">Blink <kbd>B</kbd></button>
  </div>
</aside>`;

/** The same page as the Mac game, minus everything about the camera. Fails if that page changed. */
function webPage(html) {
    const change = (from, to) => {
        if (!from.test(html)) throw new Error(`index.html has no ${from}`);
        html = html.replace(from, to);
    };
    change(/<link rel="stylesheet" href="styles\.css">/, '$&\n<link rel="stylesheet" href="web.css">\n<meta name="viewport" content="width=device-width, initial-scale=1">');
    change(/<main>/, `${PANEL}\n\n$&`);
    change(/Your camera turns on only if you answer\.[^<]*/, 'This browser version never uses your camera. You smile with the space bar or the button on the left.');
    change(/ *<label class="small">Camera [^\n]*\n/, '    <select id="camera-select" hidden></select>\n');
    change(/aria-label="Your camera"/, 'aria-label="Your simulated face"');
    change(/dist\/renderer\.js/, 'renderer.js');
    return html;
}

const options = {
    entryPoints: [path.join(__dirname, 'renderer.js')],
    bundle: true,
    minify: true,
    outfile: path.join(OUT, 'renderer.js'),
    platform: 'browser',
    format: 'iife',
    logLevel: 'warning',
    plugins: [{
        name: 'simulated-face',
        setup: ({ onResolve }) => onResolve({ filter: /^\.\/face$/ }, () => ({ path: path.join(__dirname, 'web', 'face.js') })),
    }],
};

async function copyVoice() {
    const { voiceId } = JSON.parse(fs.readFileSync(CURRENT_VOICE, 'utf8'));
    for (const [folder, twoVoices] of [['one', false], ['two', true]]) {
        fs.mkdirSync(path.join(OUT, 'voice', folder), { recursive: true });
        for (const name of (await allParts()).map(clipName)) {
            fs.copyFileSync(path.join(CLIPS_FOLDER, voiceFolder(voiceId, twoVoices), name), path.join(OUT, 'voice', folder, name));
        }
    }
}

async function main() {
    fs.rmSync(OUT, { recursive: true, force: true });
    await copyVoice();
    fs.cpSync(path.join(__dirname, 'sounds'), path.join(OUT, 'sounds'), { recursive: true });
    for (const file of ['styles.css', path.join('web', 'web.css')]) fs.copyFileSync(path.join(__dirname, file), path.join(OUT, path.basename(file)));
    fs.writeFileSync(path.join(OUT, 'index.html'), webPage(fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8')));
    await esbuild.build(options);
    if (!process.argv.includes('--serve')) return;
    const { port } = await (await esbuild.context({})).serve({ servedir: OUT, host: '127.0.0.1', port: PORT });
    console.log(`Browser version: http://localhost:${port}`);
}

if (require.main === module) main();

module.exports = { webPage };
