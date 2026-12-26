# Presage test: expressions and heartbeats

**This is an early iPhone test app, not the game.** The game is the Mac app in [`../game`](../game). This app was never run on a real iPhone or compiled in Xcode. The logic in `Core/` has tests.

For *A Smile Means ___*, the test that decides is the **expressions** one. The app is called BeatBid because it was born for a different idea.

A small iPhone app with two tests, to decide on the idea before building it:

- **Expressions:** does Presage notice a small, spontaneous reaction? The story that reads your face depends on that.
- **Heartbeats:** can each beat be picked out in time? BeatBid depends on that. Presage doesn't report individual beats, so the app looks for them in the pulse wave.

## What is and isn't tested

- **Tested on Linux:** both tests with made-up data. Heartbeats with pulse rates from 45 to 150, noise, dropouts and movement. Expressions with tiny faces, surprise read as neutral, frozen data and hands that don't cover well.
- **Reviewed, not compiled in Xcode:** the screen and the Presage connection. The SDK names come from the 3.5.0 documentation, but they were checked against a hand-made copy, not against the real package.
- **Untested:** nothing has been run with a face, a camera or an API key.

## Running it

You need Xcode 15 or newer and an iPhone with iOS 17 or newer. The simulator has no camera.

1. Create your Presage account and copy your API key. The official guide links to the portal: https://presagetech.com/docs/smartspectra-sdk/swift/option-1-api-key.md
2. Open `BeatBid.xcodeproj` and wait for Xcode to download the SmartSpectra 3.5.0 package.
3. In the terminal, from `iphone-probe/`, run `cp Config/Secrets.example.xcconfig Config/Secrets.xcconfig`. Open the new file in Xcode and replace `PASTE_YOUR_KEY_HERE` with your key, without quotes. Git ignores that file.
4. Go to the BeatBid project, BeatBid target, **Signing & Capabilities**, and choose your Team (a free Apple ID works). If it says the Bundle Identifier already exists, change its ending.
5. Connect the iPhone, select it at the top and hit Run. If asked, turn on Settings > Privacy & Security > Developer Mode. If the app won't open, trust your account in Settings > General > VPN & Device Management.

## Expression test, about 2 minutes

1. Prop up the iPhone, with even light in front of you. Turn the volume up a bit: it makes a sound twice.
2. Tap **Test expressions** and follow the screen.
   - First a relaxed face, then six short texts. **Just read them, don't act**, and answer whether your face moved.
   - Then smile, surprise, sadness, anger and neutral, one big round and one small round.
   - At the end you cover your face with your hands and reappear.
3. Tap **Copy result** and keep it.

The texts only surprise you once. The second run brings different ones, and after that they repeat. If your face barely moved, the result comes out doubtful: try it with someone who hasn't seen them.

### What result we continue with

The spontaneous reaction decides. The limits are our own judgment, not Presage's, and with six texts this gives a hint, it doesn't prove anything.

| What | GO | DOUBTFUL | STOP |
|---|---|---|---|
| Spontaneous reaction | catches 2 of every 3 and makes up 1 of every 4 or fewer | in between, or you reacted fewer than 2 times | catches fewer than 1 of every 3, or makes up more than half |
| Each face | reads it right both times, or gets it with your calibrated face, in 1.5 s or less | reads it right only once, or takes longer | can't tell it apart |
| Cover and reappear | loses you and finds you in 1.5 s or less | takes longer | doesn't notice you covered up, or doesn't find you within 3 s |

The overall result also needs at least 3 of the 5 faces to come out right.

**Calibrated** means the app learns your big faces and tries to recognize the small ones, which it didn't use for learning. It's needed because Presage read another challenge participant's raised eyebrows as neutral and their relaxed face as sad. For the same reason the app also measures mouth and brows with the face points.

Presage doesn't document the order of those points. The app tries the MediaPipe order and discards it if the result isn't shaped like a face. If that happens, the result says "couldn't measure mouth or brows".

## Heartbeat test, about 3 minutes

1. Tap **Test heartbeats** and stay still for 40 seconds. Your resting pulse comes from that.
2. Tap **Count the ones I feel**. With one hand on your neck, tap the circle on every beat until you reach 30, then **Finish**. During this part the app doesn't play or show beats, so you don't tap along with it.
3. Do 15 squats, sit down again and see whether the pulse and the price react.
4. Tap **Stop** and then **Copy result**.

### What result we continue with

| What | GO | DOUBTFUL | STOP |
|---|---|---|---|
| First usable beat | within 25 s | within 45 s | longer |
| Beat lag (the worst 5% is left out) | up to 1 s | up to 2 s | more |
| Difference from Presage's pulse rate | up to 8% | up to 15% | more |
| Steady beats | 88% or more | 75% or more | less |
| Time with good signal | 80% or more | 60% or more | less |
| Against the ones you feel | up to 10% | up to 20% | more |

Squats and movement lower "Steady beats" and "Time with good signal". If only those two fail, repeat without squats before giving up on it.

"Difference from Presage's pulse rate" comes from the same signal, so it only says the detector doesn't misread it. The independent test is the beats you feel.

If "Lag variation" shows up instead of "Beat lag", the samples use a different clock. The app can't measure the total lag and marks it as doubtful.

This doesn't answer whether a real auction speeds up your heart. That only shows when playing.

## If something fails

- **Missing package product SmartSpectra:** File > Packages > Reset Package Caches.
- **Your API key is missing:** check `Config/Secrets.xcconfig` and hit Run again.
- **Build error:** copy the full error text and keep it.

## Files

- `BeatBid/`: the app. `PresageFeed.swift` is the only thing that touches the SDK.
- `Core/`: beat detector, face test and measurements, with nothing from Apple. Tests: `cd Core && swift test`.

SDK telemetry is turned off (`enableTelemetry = false`). The app doesn't save video. Your pulse and your face scores stay in a temporary CSV that only leaves if you share it with **Save heartbeat data** or **Save expression data**. None of this is medical data, and it doesn't say what you feel: it only reads the expression.
