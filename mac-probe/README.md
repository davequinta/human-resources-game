# Presage Probe for Mac

Shows live what the Presage SmartSpectra SDK reads from the Mac camera: all eight expressions, blinks, talking, face landmarks, pulse, breathing, HRV, EDA, their waves, and the replies of Presage's language model. Micromotion (glutes and knees) is off by default. It is a test tool, not the game.

## Run it

Needs an Apple Silicon Mac and Node.js 22 or newer. No Xcode.

1. Put your API key in `../prueba-presage/Config/Secrets.xcconfig`, replacing `PEGA_TU_KEY_AQUI`. No quotes. Git ignores that file. If it does not exist, copy `Secrets.example.xcconfig` in the same folder.
2. From this folder:

   ```
   npm install
   npm start
   ```

3. Pick your camera, press **Start**, and press **Stop** when done. A **Guided test** tells you what to do, beeps at each change and stops by itself. Test 2 also reads three lines from the game aloud. The steps are in `guide.js`.

**Copy results** copies a summary and a second-by-second table.

Mouth, eyelid, brow and head numbers are this app's own math from the landmarks, not Presage metrics.

Keep your face and chest in frame, with even light from the front.

## Data

Video is not saved. The app keeps the readings in memory until you close it, and only copies a summary when you ask. SDK telemetry is off.

The SDK still talks to Presage:

- It validates the API key and downloads its models.
- With Pulse or Breathing on, it automatically sends pulse, HRV and breathing values to Presage, which forwards them to a language model ([LLM Insights](https://presagetech.com/docs/smartspectra-sdk/llm-insights)). The docs do not mention a way to turn this off. This app shows the replies but never asks for one. Uncheck Pulse and Breathing to avoid it.

Presage says raw video and facial imagery are not sent for that feature.

## Tests

`npm test`
