# Playtest

What the prototype has to answer, and how to test it. The script and the look are in [game-design.md](game-design.md).

## What it has to answer

1. Does it read the smile of someone who is not the author?
2. Does the person understand that their face moved the ship, without being told?
3. Do they smile again on their own, just to see what happens?

If the answer to 3 is yes, there is a game here.

## Before

Pick someone who knows nothing about it. Turn the sound on, put light in front of them, and do not explain anything.

## After

Ask in this order, without hints:

1. What just happened?
2. What did you do to make it happen?
3. What do you think of the one who called you?
4. Was there a moment when you did not know what to do?
5. What was the most memorable part?

Then open **Test notes** on the last screen. They are hidden by default. To show them, pass `{ search: 'debug' }` as the second argument of `loadFile` in `game/main.js`. They say how many smiles there were in each part, how big they were, whether he saw a blink and whether the button was needed. They are not saved, so copy them before calling back.

## What helps nobody get stuck

- **The button *Simulate the gesture*, later *Simulate a smile*.** It appears after four seconds without a smile. It only advances the demonstrations, not the round.
- **The button *Keep this one*** picks a disguise without a wink.
- **The scale adjusts to each person** with the first smile they show, between 0.7 and 1.4 times the author's. Someone whose smile is too small to count gets a scale as low as 0.5.
- **Hang up** turns off the camera at any time.
- **Losing is an ending too.** Each round can be won or lost, Earth is safe either way, and **Retry** skips the introduction.
