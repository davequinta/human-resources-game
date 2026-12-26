'use strict';
// Finds the recording of a line in the voice chosen with `npm run voices`.
const fs = require('fs/promises');
const path = require('path');

const CLIPS_FOLDER = path.join(__dirname, 'voice-clips');
const CURRENT_VOICE = path.join(CLIPS_FOLDER, 'voice.json');

/** Each voice has its recordings twice: as they came, and with a second throat. */
const voiceFolder = (voiceId, twoVoices) => (twoVoices ? `${voiceId}-second-throat` : voiceId);

/** Null when there is no voice chosen or that line is not recorded. */
async function readRecording(name, twoVoices, folder = CLIPS_FOLDER) {
    if (!/^[a-z0-9-]+\.mp3$/.test(name)) return null;
    try {
        const { voiceId } = JSON.parse(await fs.readFile(path.join(folder, path.basename(CURRENT_VOICE)), 'utf8'));
        return await fs.readFile(path.join(folder, voiceFolder(voiceId, twoVoices), name));
    } catch (err) {
        if (err.code !== 'ENOENT') console.warn(`Could not read ${name}:`, err.message);
        return null;
    }
}

module.exports = { readRecording, voiceFolder, CLIPS_FOLDER, CURRENT_VOICE };
