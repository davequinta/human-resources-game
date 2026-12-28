# Earlier prototypes

Notes from the two builds that came before [Human Resources](../README.md). They are kept as a record. `npm start` and `npm run web` now open Human Resources, so the launch commands below no longer open these games.

# One of Us Is Human

An alien collected you by accident. Teach him your greeting and prove to an inspector that you are the original.

![Four simulated scenes from One of Us Is Human](screenshots/one-of-us.jpg)

This is the experimental `one-of-us` branch. [Prototype design and controls](game-design.md). The images above use labeled simulated input. The browser build has no camera, SDK or key.

## Play the prototype

From `game/`, install dependencies with Node 22 and `npm install`. Run `npm start` on an Apple Silicon Mac. Use **Play simulated** for keyboard or touch. To use your face, follow the key setup below, pick your camera and click **Start with camera**. Hold still with both eyes open until calibration finishes. **Leave** stops the session.

For the browser simulation, run `npm run web` and open the local address shown in the terminal. Hold Space to smile, T to tilt, O to open your mouth or B to close your eyes. Release between moves. `npm test` includes the original game and inspection tests.

Camera mode uses the existing Presage integration. The detector estimates head tilt from eye landmarks and reads mouth and eyelid movement. The prototype keeps gesture labels and temporary calibration in memory. It does not save video. A selected camera ID can persist locally. There are no generated voices or conversational API calls in the prototype.

## Original game archive

The following notes describe the earlier A Smile Means build on `mac-game`. Its camera setup still applies. This branch starts the inspection instead of the cruise.

### A Smile Means ___

A short Mac game played with your face, made for the [Presage SmartSpectra SDK Challenge, Round Two](https://dev.to/challenges/presage-2026-12-09).

You click on a free cruise. It was a trap. Aliens parked behind the moon have waited nineteen years for somebody to click, and now you speak for everyone. One of them video calls you, sees your mouth move and asks what a smile means. Whatever you answer is what his whole ship will believe.

![A call where a smile means Danger, from the free cruise to the end card](screenshots/danger.jpg)

*Earlier prototype screenshots of one simulated call, in order. The green circle is a test camera: in the game you see yourself there.*

**Status:** a playable prototype with two rules and four outcomes. In Danger, let the alien come out of hiding for three seconds. In Hungry, send three trays with three separate smiles. The smile reading was tuned on one person's face and still needs to be tested on more people.

## Play it

You need:

- A Mac with Apple Silicon
- [Node.js](https://nodejs.org) 22 or newer
- A camera, sound and internet
- A Presage API key. [Create an account](https://physiology.presagetech.com/auth/register) and copy it from the developer portal

From the main folder of the repo:

```
cp .env.example .env
```

Open `.env` and put your key after `PRESAGE_API_KEY=`. Then:

```
cd game
npm install
npm start
```

The first start also downloads Electron, so it takes longer. macOS will ask for the camera the first time, on behalf of the app you ran this from, such as Terminal. Sit facing the camera, with light in front of you.

### If something goes wrong

| What you see | What to do |
| --- | --- |
| Your Presage API key is missing | Check that `.env` is in the main folder, not in `game/`, and has your key after `PRESAGE_API_KEY=` |
| macOS did not allow the camera | System Settings > Privacy & Security > Camera, turn it on for the app you ran this from, and start again |
| It opens the wrong camera | Pick another one under the **Answer** button |
| He does not see you smile | Add light in front of you. After four seconds you can simulate a smile to advance a demonstration |

## How it uses Presage

The [SmartSpectra SDK](https://presagetech.com/docs/smartspectra-sdk) for Node reads the face from the camera. The game asks only for the face metrics:

| Presage reading | What it does in the game |
| --- | --- |
| Face landmarks | The size of your smile: how much your mouth widens and its corners rise, compared to your own serious face. The alien copies it live, and the ship reacts to it in three steps |
| Expression (happy) | Helps tell whether your face is serious enough to measure as the starting point |
| Blinking | If you blink while he counts your eyes, he takes it for a signal and tries to copy it |
| Validation hints | Tells you to move into the frame or add light |

The game says which gesture it saw. It never claims to know what you feel.

What the SDK read well and what it did not is in [docs/presage-tests.md](presage-tests.md).

## Your data

- The camera turns on when you press **Answer** and off when the call ends.
- The game does not save video or readings.
- It does not ask Presage for pulse or breathing, and SDK telemetry is off.
- The SDK contacts Presage to check the API key and get its models.
- The alien's voice was recorded beforehand with ElevenLabs, so nothing about you is sent there.

## What is in this repo

| Folder | What it is |
| --- | --- |
| [`game/`](../game) | The game: Electron, Three.js and the SmartSpectra Node SDK. Its [README](../game/README.md) explains the code |
| [`mac-probe/`](../mac-probe) | A test tool that shows live everything Presage reads |
| [`docs/`](.) | The [design and script](game-design.md), the [Presage tests](presage-tests.md), the [decisions](decisions.md), [how to playtest it](playtest.md) and the [rest of the story](full-story.md), not built yet |

## Tests

```
cd game
npm test
```

They do not need a camera or a key.

## Made with

[Presage SmartSpectra](https://presagetech.com), [Electron](https://www.electronjs.org), [Three.js](https://threejs.org), voice by [ElevenLabs](https://elevenlabs.io), sound effects by [Kenney](https://www.kenney.nl) (CC0), and code written with [Claude Code](https://claude.com/claude-code) and [Codex](https://openai.com/codex).

## License

The code is under the [MIT license](../LICENSE). It does not cover the alien's voice recordings in `game/voice-clips/`, made with ElevenLabs. The sound effects in `game/sounds/` are [CC0](../game/sounds/CREDITS.md). The Presage SDK and the other packages have their own licenses.
