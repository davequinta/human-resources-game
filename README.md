# Human Resources

*An interplanetary job interview*

An alien watched nine seasons of a paper company sitcom and decided he wants to sell paper in Scranton. Teach him to pass for human, then lend him your face for his job interview.

A Mac game you play with your face, made for the [Presage SmartSpectra SDK Challenge, Round Two](https://dev.to/challenges/presage-2026-12-09).

![First contact, a lesson about teeth, the badge photo and the verdict, with simulated input](docs/screenshots/gameplay.jpg)

More captures: [the film disguises](docs/screenshots/first-contact.jpg) and [the badge outcomes](docs/screenshots/badge-results.jpg). All of them use simulated input.

## Play on a Mac

You need:

- A Mac with Apple Silicon
- [Node.js](https://nodejs.org) 22 or newer
- A camera and internet
- A Presage API key. [Create an account](https://physiology.presagetech.com/auth/register) and copy it from the developer portal

From the main folder of the repo:

```sh
cp .env.example .env
```

Open `.env` and put your key after `PRESAGE_API_KEY=`. Then:

```sh
cd game
npm install
npm start
```

In the game, choose **Apply now → Join video call**, pick your camera and press **Start with camera**. Sit facing the camera with light in front of you. Look straight ahead with both eyes open and your mouth relaxed until Zek appears.

The first install downloads Electron and the SDK, so it takes a while. macOS asks for the camera the first time, on behalf of the app you ran this from, such as Terminal.

### Without a camera or a key

Press **Play simulated** in the Mac app, or run `npm run web` inside `game` and open http://127.0.0.1:8090. Hold **Space** to smile, **T** to tilt your head, **O** to open your mouth and **B** to close your eyes. It says it is simulated the whole time. The browser build does not include the Presage SDK.

### If something goes wrong

| What you see | What to do |
| --- | --- |
| Your Presage API key is missing | Check that `.env` is in the main folder, not in `game/`, and has your key after `PRESAGE_API_KEY=` |
| macOS did not allow the camera | System Settings > Privacy & Security > Camera, turn it on for the app you ran this from, and start again |
| It opens the wrong camera | Pick another one above **Start with camera** |
| It stays on "Look straight ahead" | Add light in front of you, relax your mouth and keep both eyes open |
| It does not count your smile | Make it bigger and hold it for half a second |

## How to play

1. **First contact.** Six eyes open in the dark. Blink to answer. Tilt your head to pick one of his movie disguises.
2. **Human Resources.** Smile, tilt your head, open your mouth and close your eyes. Zek builds whatever moves, badly. Correct him or leave him with three rows of teeth.
3. **Employee training.** Teach him what to say, and how to stop smiling.
4. **The interview.** Smile after the punchline, not before. Keep a straight face on the private line. When the disguise slips, fix it, blame a filter or tell the truth.
5. **The badge photo.** Smile until Zek copies you, then relax while he holds it alone. If you are still smiling at the flash, the wrong face ends up on the badge. You get one retake.

There are seven endings. Dialogue moves on by itself, and **Pause dialogue** lets you read at your own pace. The full rules are in [docs/game-design.md](docs/game-design.md).

## How it uses Presage

The [SmartSpectra SDK](https://presagetech.com/docs/smartspectra-sdk) for Node reads the face from the camera. The game asks only for the face metrics:

| Presage reading | What it does in the game |
| --- | --- |
| Expression (happy) | Checks that your face is neutral before the game measures it as your starting point |
| Face landmarks | Smile size, head tilt, open mouth and closed eyes, each compared with your own neutral face |
| Blinking | Answers Zek when he asks if you can hear him |
| Validation hints | Tell you to move into the frame or add light |

[`face.js`](game/face.js) talks to the SDK, [`gestures.js`](game/inspection/gestures.js) turns the readings into gestures and [`story.js`](game/hr/story.js) decides what they change. If the camera loses your face, the clock stops.

The gestures were tuned on one person's face and still need more people. What the SDK read well and what it did not is in [docs/presage-tests.md](docs/presage-tests.md).

The game says which gesture it saw. It never claims to know what you feel or whether you are telling the truth.

## Your data

- The camera turns on when you press **Start with camera** and off when you press **Leave** or the call ends. The game never uses the microphone.
- The game does not save video, face landmarks or measurements.
- One optional scene can borrow up to 24 frames of your face. It asks first, keeps them in memory and clears them when you press **Forget replay**, leave, or reach the badge photo. The badge only shows the game's own character.
- It saves your settings, camera choice, progress, answers and results of the interview on this Mac. **Settings → Reset saved game** erases them.
- It does not ask Presage for pulse or breathing, and SDK telemetry is off.
- The SDK contacts Presage to check the API key and get its models.
- No AI service is called while you play. The job, the company and the recruiter are fictional.

## What is in this repo

| Folder | What it is |
| --- | --- |
| [`game/`](game) | The game: Electron, Three.js and the SmartSpectra Node SDK. Its [README](game/README.md) explains the code |
| [`mac-probe/`](mac-probe) | A test tool that shows live everything Presage reads |
| [`docs/`](docs) | The [rules](docs/game-design.md), the [dialogue](docs/human-resources-lines.md), the [Presage tests](docs/presage-tests.md) and the [earlier prototypes](docs/earlier-prototypes.md) |

## Tests

```sh
cd game
npm test
```

They do not need a camera or a key.

## Made with

[Presage SmartSpectra](https://presagetech.com), [Electron](https://www.electronjs.org) and [Three.js](https://threejs.org). The two human characters are [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) avatars, in the GLB version from [talking-avatar](https://github.com/interviewflowai/talking-avatar/tree/489c0b820b15498d2a0084ed477d11a5aadb8cd0/avatars). Sound effects by [Kenney](https://www.kenney.nl). Code written with [Claude Code](https://claude.com/claude-code) and [Codex](https://openai.com/codex).

## License

The code is under the [MIT license](LICENSE). The Rocketbox avatars have [their own MIT license](game/hr/models/LICENSE) and the sound effects in `game/sounds/` are [CC0](game/sounds/CREDITS.md). The voice recordings in `game/voice-clips/` belong to an earlier prototype, were made with ElevenLabs and are not covered. The Presage SDK and the other packages have their own licenses.
