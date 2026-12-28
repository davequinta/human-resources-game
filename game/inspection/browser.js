'use strict';
// Keep the simulated build separate from the Electron preload and native SDK.
const fs = require('node:fs');
const path = require('node:path');
const esbuild = require('esbuild');
const game = path.resolve(__dirname,'..');
const out = path.join(game,'dist','inspection-web');

async function build() {
    fs.mkdirSync(out, { recursive: true });
    const html = fs.readFileSync(path.join(game,'one.html'),'utf8')
        .replace('dist/inspection.js','inspection.js')
        .replace('inspection/style.css','style.css');
    fs.writeFileSync(path.join(out,'index.html'),html);
    fs.copyFileSync(path.join(__dirname,'style.css'),path.join(out,'style.css'));
    fs.cpSync(path.join(game,'sounds'),path.join(out,'sounds'),{recursive:true});
    await esbuild.build({
        entryPoints: [path.join(__dirname,'renderer.js')],
        bundle: true, platform: 'browser', outfile: path.join(out,'inspection.js'),
        define: { SIMULATED_BUILD: 'true' },
    });
    if (!process.argv.includes('--serve')) return;
    const { port } = await (await esbuild.context({})).serve({servedir:out,host:'127.0.0.1',port:8080});
    console.log('Simulated version at http://127.0.0.1:' + port + '/');
}

build().catch(error => { console.error(error); process.exitCode = 1; });
