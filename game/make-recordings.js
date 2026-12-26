'use strict';
// Records the alien's lines with ElevenLabs. Run by a person, never by the game.
//   npm run voices -- list             your plan, and the voices it can use (free)
//   npm run voices -- try <voice id>…  one sample per voice, in voice-samples/
//   npm run voices -- <voice id>       every line that is missing, in voice-clips/ (needs ffmpeg)
const fs = require('fs/promises');
const path = require('path');
const { execFile } = require('child_process');
const { promisify } = require('util');
const { allParts, clipName, scriptFor } = require('./recordings');
const { voiceFolder, CLIPS_FOLDER, CURRENT_VOICE } = require('./read-recording');

const API = 'https://api.elevenlabs.io';
const MODEL = 'eleven_v4';
const ENV_FILE = path.join(__dirname, '..', '.env');
const SAMPLES = path.join(__dirname, 'voice-samples');
const SAMPLE = "[curious] Hello? Is this Earth? ... [excited] Two eyes! Are you a human? ... [whispers] Everybody act normal.";
// How he sounds with six eyes: a lower and a higher copy under the real voice, then a slow shimmer.
const SECOND_THROAT = [
    '[0:a]aresample=44100,asplit=3[voice][low][high]',
    '[low]asetrate=27783,aresample=44100,atempo=1.5873,volume=0.5,adelay=14[low]',
    '[high]asetrate=66150,aresample=44100,atempo=0.6667,volume=0.28,adelay=24[high]',
    '[voice][low][high]amix=inputs=3:normalize=0,vibrato=f=5.5:d=0.18,chorus=0.75:0.8:28|41:0.3|0.22:0.5|0.8:1.6|2.2,aecho=0.9:0.7:35|62:0.16|0.1,loudnorm=I=-17:TP=-1.5,aresample=44100',
].join(';');
const REAL_KEY_LENGTH = 30; // anything shorter is still the placeholder

async function readKey() {
    const text = await fs.readFile(ENV_FILE, 'utf8').catch(() => '');
    const [, key = ''] = text.match(/^ELEVENLABS_API_KEY[ \t]*=[ \t]*["']?([^"'\s]*)/m) || [];
    if (key.length < REAL_KEY_LENGTH) throw new Error(`Put your ElevenLabs API key in ${ENV_FILE}, after ELEVENLABS_API_KEY=`);
    return key;
}

async function request(key, route, body) {
    const response = await fetch(API + route, {
        method: body ? 'POST' : 'GET',
        headers: { 'xi-api-key': key, ...(body && { 'Content-Type': 'application/json' }) },
        body: body && JSON.stringify(body),
    });
    if (!response.ok) throw new Error(`ElevenLabs answered ${response.status}: ${(await response.text()).slice(0, 300)}`);
    return response;
}

async function record(key, voiceId, text, file) {
    const response = await request(key, `/v1/text-to-speech/${encodeURIComponent(voiceId)}`, {
        text,
        model_id: MODEL,
        voice_settings: { stability: 0.5, similarity_boost: 0.75 },
    });
    await fs.writeFile(file, Buffer.from(await response.arrayBuffer()));
    console.log(`${path.relative(__dirname, file)}  (${text.length} characters)`);
}

async function list(key) {
    const plan = await (await request(key, '/v1/user/subscription')).json();
    console.log(`Plan: ${plan.tier}. Used ${plan.character_count} of ${plan.character_limit}.`);
    const { voices } = await (await request(key, '/v2/voices?category=premade&page_size=100')).json();
    for (const { voice_id: id, name, labels } of voices) console.log(id, name, Object.values(labels || {}).join(', '));
}

async function trySome(key, voiceIds) {
    await fs.mkdir(SAMPLES, { recursive: true });
    for (const id of voiceIds) await record(key, id, SAMPLE, path.join(SAMPLES, `${id}.mp3`));
}

/** Keeps the original recordings, so changing the effect never costs credits. */
async function addSecondThroat(from, to) {
    await fs.mkdir(to, { recursive: true });
    for (const name of (await fs.readdir(from)).filter((file) => file.endsWith('.mp3'))) {
        await promisify(execFile)('ffmpeg', ['-loglevel', 'error', '-y', '-i', path.join(from, name), '-filter_complex', SECOND_THROAT, '-b:a', '128k', path.join(to, name)]);
    }
}

async function recordAll(key, voiceId) {
    if (!/^\w+$/.test(voiceId)) throw new Error(`"${voiceId}" does not look like a voice id.`);
    const folder = path.join(CLIPS_FOLDER, voiceFolder(voiceId, false));
    await fs.mkdir(folder, { recursive: true });
    const existing = await fs.readdir(folder);
    for (const part of await allParts()) {
        if (!existing.includes(clipName(part))) await record(key, voiceId, scriptFor(part), path.join(folder, clipName(part)));
    }
    await addSecondThroat(folder, path.join(CLIPS_FOLDER, voiceFolder(voiceId, true)));
    await fs.writeFile(CURRENT_VOICE, `${JSON.stringify({ voiceId, model: MODEL }, null, 2)}\n`);
    console.log('Done. The game uses this voice from now on.');
}

async function main([command, ...rest]) {
    if (!command) throw new Error('Say what to do: list, try <voice id>…, or a voice id to record every line.');
    const key = await readKey();
    if (command === 'list') return list(key);
    if (command === 'try') return trySome(key, rest);
    return recordAll(key, command);
}

main(process.argv.slice(2)).catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
});
