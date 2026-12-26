# A Smile Means ___

You click on a free cruise. It was a trap: aliens parked behind the moon have waited nineteen years for somebody to click, and now you speak for everyone. One of them asks what your smile means, believes you, and tells his whole ship.

This is one call of under two minutes, a prototype to test on people. The mouth reading comes from the [Presage SmartSpectra SDK](https://presagetech.com/docs/smartspectra-sdk).

## Run it

Needs an Apple Silicon Mac, Node.js 22 or newer, a camera and internet. No Xcode.

1. Put your Presage API key in `../prueba-presage/Config/Secrets.xcconfig`, replacing `PEGA_TU_KEY_AQUI`. No quotes. Git ignores that file. If it does not exist, copy `Secrets.example.xcconfig` in the same folder.
2. From this folder:

   ```
   npm install
   npm start
   ```

3. Turn the sound on and claim your cruise. A click or any key skips the typing. Pick your camera and press **Answer**. Sit facing the camera with light in front of you.

## How it reads a smile

It compares the mouth with your own serious face, measured while he counts your eyes and again whenever you happen to be serious before he asks for a smile. The ship reacts from 20%, 40% and 75% of a big smile. A smile counts when it stays above 40% for 0.4 seconds. These numbers come from one face and need more people.

He notices a blink while he counts your eyes, but only if Presage saw one. The story goes on either way.

The game says what gesture it saw, never how you feel.

## Record the voice

Uses ElevenLabs, model `eleven_v4`. Put your key in `../.env`, after `ELEVENLABS_API_KEY=`. Git ignores that file.

```
npm run voices -- list                 your plan and the voices it can use
npm run voices -- try <voice id> ...   one sample per voice, in voice-samples/
npm run voices -- <voice id>           every line, in voice-clips/
```

The last one takes about 1,250 characters and needs ffmpeg, which makes a second copy of each line with two voices at once. He talks like that only while he has six eyes. Running it again only records lines that are missing.

## Data

- The camera turns on when you press **Answer** and off when the call ends.
- The game does not save video or readings. **Test notes** on the last screen stay in memory until the next call, and are copied only if you ask.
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
| `alien.js`, `ship.js` | What the alien and the ship look like |
| `motion.js`, `food.js` | How they move, and how the food falls |
| `scene.js` | The first version, flat. Not used |
| `face.js` | The camera and Presage |
| `voice.js`, `clip-player.js` | Say the lines aloud |
| `make-recordings.js` | Records the lines with ElevenLabs |

`npm test` runs the tests, without a camera.
