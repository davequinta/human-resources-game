# Human Resources • current entry

Electron loads [hr.html](hr.html) through main.js. Run `npm start` from game. The native build bundles [hr/renderer.js](hr/renderer.js) into dist/hr.js. The browser simulation (`npm run web`, port 8090) builds into dist/hr-web. Use `npm run build:web` after edits to refresh an already running local server.

[Story](hr/story.js) owns chapter transitions, reaction windows, and results. [Desktop](hr/desktop.js) owns the save and apps. [Zek](hr/zek.js) adapts the older Alien mesh and costume rig. [Avatar](hr/avatar.js) draws the 3D candidate and Robin with [pose blending](hr/acting.js) over cached [office backgrounds](hr/office.js). [Replay](hr/portraits.js) manages the temporary camera frames separately. Shared camera input uses face.js, inspection/gestures.js and smile.js. [Tests](test/hr.test.js) include all seven routes. Run `npm test` here.

The legacy voices command targets a different game. Human Resources uses captions and existing local effects only. See [English line inventory](../docs/human-resources-lines.md).

## Archived prototypes

The references below describe previous launches, not the current entry.

# One of Us Is Human

This branch launches [one.html](one.html). Run `npm start` with the usual Mac setup below, or `npm run web` for a local simulation. Both use the same [inspection rules](inspection/story.js) and [gesture detector](inspection/gestures.js). The gameplay, new English lines, privacy and controls are covered in the [prototype notes](../docs/game-design.md). The original game files remain for reference. No voice generation is needed.

### Original game archive

# A Smile Means ___

You click on a free cruise. It was a trap: aliens parked behind the moon have waited nineteen years for somebody to click, and now you speak for everyone. One of them asks what your smile means, believes you, and tells his whole ship.

The pilot borrowed his entrance from Earth movies. Hold a wink, or press **Keep this one**, to keep a disguise. If you smile during the reveal or while he tries on disguises, he interrupts the routine to ask about your mouth. Otherwise he demonstrates something he saw in a movie and asks you to copy him. Quick retries keep the current shape and eye count.

Choose **Danger** and keep your mouth relaxed for three seconds while he tries to come out of hiding. Choose **Hungry** and send three separate smiles before the kitchens overflow. In Danger he smiles at you just before you win, to make you lose. The retry button skips the introduction and turns the camera back on for a fresh round. The mouth reading comes from the [Presage SmartSpectra SDK](https://presagetech.com/docs/smartspectra-sdk).

## Run it

Needs an Apple Silicon Mac, Node.js 22 or newer, a camera and internet. No Xcode.

1. Put your Presage API key in `../.env`, after `PRESAGE_API_KEY=`. If that file does not exist, copy `../.env.example`. Git ignores it.
2. From this folder:

   ```
   npm install
   npm start
   ```

3. Turn the sound on and claim your cruise. A click or any key skips the typing. Pick your camera and press **Answer**. Sit facing the camera with light in front of you.

## How it reads a smile

It compares the mouth with your own serious face, measured while he counts your eyes and again whenever you happen to be serious before he asks for a smile. The ship reacts from 20%, 40% and 75% of a big smile. A smile counts when it stays above 40% for 0.4 seconds. The scale adapts to the first smile, also when it is too small to count. These numbers come from one face and need more people.

While he counts your eyes, he notices a blink if Presage saw one. A sustained difference in eyelid opening counts as a wink. It gives him a single central eye during the count, and keeps a disguise later. Ordinary blinks never pick a disguise. Unclear readings give him two eyes with a neutral message. The estimate uses the same landmarks as the Mac probe and needs real-player validation.

The game says what gesture it saw, never how you feel.

## The browser version

```
npm run web
```

Then open http://localhost:8080. It is the same game without a camera, the Presage SDK or an API key: hold Space to smile, W to wink, and press B to blink. It is simulated, and the page says so all the time. `npm run build:web` only builds it, in `dist-web/`.

## Record the voice

Uses ElevenLabs, model `eleven_v4`. The recordings are already in the repo, so you only need this to change them. Put your key in `../.env`, after `ELEVENLABS_API_KEY=`.

```
npm run voices -- list                 your plan and the voices it can use
npm run voices -- try <voice id> ...   one sample per voice, in voice-samples/
npm run voices -- <voice id>           every line, in voice-clips/
```

The last one needs ffmpeg, which makes a second copy of each line with two voices at once. He talks like that only while he has six eyes. Running it again only records lines that are missing.

## Data

- The camera turns on when you press **Answer** and off when the call ends.
- The game does not save video or readings. Test notes stay in memory and are hidden during normal play.
- It only requests Presage's face readings, not pulse or breathing. SDK telemetry is off.
- The SDK contacts Presage to check the API key and get its models.
- The alien's lines are recorded beforehand, so nothing you do is sent to ElevenLabs. Any line without a recording uses one of macOS's own voices.

## Files

| File | What it does |
| --- | --- |
| `story.js` | The script, top to bottom |
| `call.js` | Runs a call: waiting, asking, measuring, taking notes |
| `terminal.js` | The text of the break-in, and how it types itself |
| `smile.js` | Turns the mouth into a smile size |
| `scene-3d.js` | Puts the 3D scene on screen, with [Three.js](https://threejs.org) |
| `alien.js`, `pilot.js`, `disguises.js`, `ship.js` | What the alien and the ship look like |
| `motion.js`, `food.js` | How they move, and how the food falls |
| `face.js` | The camera and Presage |
| `eyes.js` | Tells a blink from a wink |
| `build-web.js`, `web/` | The browser version, with a simulated face |
| `effects.js` | Local Web Audio synthesis and [Kenney CC0 effects](sounds/CREDITS.md) for the ship and player actions |
| `voice.js`, `clip-player.js` | Say the lines aloud |
| `make-recordings.js` | Records the lines with ElevenLabs |

`npm test` runs the tests, without a camera.
