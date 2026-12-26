# Context for Claude

A Mac game for the Presage SmartSpectra SDK Challenge, Round Two. Read `README.md` and `docs/game-design.md` before touching anything.

- Talk to David in Salvadoran Spanish, directly. Everything in the repo is in English: code, file names, game lines and docs. The repo will be public.
- The game is in `game/`. Run `npm test` there after every change.
- `game/story.js` is the source of the script. If it changes, update `docs/game-design.md`. `script/` belongs to the old iPhone version.
- Recording lines with `npm run voices` spends ElevenLabs credits. Ask David first.
- Keys go in `.env`, which git ignores. Never in a commit.
- Do not make up SDK names. The documentation is at https://presagetech.com/docs/smartspectra-sdk/llms.txt
- The game says which gesture it saw, never what the person feels or whether they are lying.
- Do not make the repo public or publish the post without David's yes.
