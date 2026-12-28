# Human Resources • playable version

The live entry is [game/hr.html](../game/hr.html). [Story source](../game/hr/story.js) · [English subtitles](human-resources-lines.md)

1. **The Application.** Apply from the fictional Mail app, inspect the résumé and choose a camera or clearly labeled simulation. No call is sent to another person.
2. **First Contact.** The six eyes open in darkness for 3.6 seconds before dialogue. Blink to answer or use the button. Rate Zek. Tilt to select a movie disguise early or watch the full set of three. Pick one, browse the other set or let him keep his natural body. The choice carries through training and disguise faults. The initial set rotates after a completed run. [Simulated frames](screenshots/first-contact.jpg).
3. **Human Resources.** Demonstrate a smile, tilt, jaw opening and sustained eye closure in any order. Hold briefly, then relax. Correct, endorse or retry each discovery. The mirror allows unrestricted practice and revision. Field Notes tracks your advice.
4. **Employee Training.** Learn why Scranton matters. Coach Zek, demonstrate a smile and release it when his tie lights up. The optional local replay borrows a short sample only after consent. The avatar provides a fallback. A chapter restart never needs old frames.
5. **The Interview.** A scheduled call follows your coaching. Tilt to test facial sync. In the six-second joke window, wait two seconds for the punchline, then hold a smile for 0.4 seconds. An earlier sustained smile counts as premature. The disguise always slips. A demonstrated flaw takes priority, otherwise the teeth or neck fail. Cover, restore with a gesture or reveal. Stay composed for five seconds on the private channel. For the badge, smile for 0.4 seconds, then relax for 0.35 seconds. Keep your mouth relaxed until the eight-second timer ends. One failed photo can be retaken. Only the generated actor appears on the card. Losing tracking pauses progress. Conversations advance automatically with optional manual controls.
6. **Performance Review.** Robin announces the decision, Zek reacts and pays in paper. A failed photo means Rejected or Exposed. With a clean photo, covering spare eyes earns Internal transfer. A referral hires the consultant. Revealing the disguise leads to Corporate alien with the Moon pitch or Exposed otherwise. For a standard hire, land the joke, stay composed or restore the disguise. A management pitch with all four points (listen, Excel, joke, composure) earns Overqualified. Retry the interview from the report or replay through Calendar. Files lists unlocked decisions.

The app stores progress at chapter boundaries. Replaying replaces later checkpoints when tracking starts. Reset clears the local game and camera selection. See the root README for consent and simulation limits.

## Historical versions

The following designs and commands belong to earlier prototypes.

# One of Us Is Human

The playable prototype on `one-of-us` starts from `game/one.html`. The source for this story and all dialogue is [inspection/story.js](../game/inspection/story.js). Instructions, error messages and input controls live in [inspection/renderer.js](../game/inspection/renderer.js). Dialogue appears as English subtitles. Existing sound effects mark the reveal, inspection and verdicts. There are no spoken lines. [Dialogue and timing sheet](inspection-lines.md).

The visitor is a procedural Three.js character. The vertex shader deforms a single head mesh around the jaw, eyelids and mouth. The material adds skin variation, lip color and teeth. Separate corneas have animated pupils and irises. The opening projects both 3D eye positions onto the dark overlay before fading it out.

## The inspection

1. The inspector expects one human. The pilot pressed collect instead of observe. During contact he echoes the first detected blink with two awkward delayed attempts. The story continues if no blink is reported.
2. Teach two or three moves. A smile, head tilt in either direction, open mouth or sustained eye closure can count. Hold each for about half a second and relax before the next one. Check the labels, then lock the greeting or start over. A learned grin lingers in the dark. If the greeting contains no smile the alien invents one during the reveal.
3. The violet pilot repeats the sequence with animated eyes, jaw, tilt and mouth. Brows, ears and nose appear in stages. The 3D face borrows the smile size and tilt direction from the last example of each when available. It does not reconstruct facial identity.
4. The inspector appears. In practice, repeat the gold move in Figure 1. Let the pilot catch up. A mismatch invites another attempt.
5. The diagram disappears. The pilot preempts the player, adding one move absent from the greeting. Repeat only the original sequence from memory within 14 seconds. Scoring compares length and order. Tilt direction, gesture strength and speed are not part of the score.
6. The inspector asks whether the other passenger is human. A smile held for 0.4 seconds counts as yes. Stay relaxed for six seconds to answer no. The pilot grins wider and accidentally opens his extra eyes.

| Original repeated | Final smile | Stamp | Result |
| --- | --- | --- | --- |
| Yes | No | HUMAN | You return alone |
| Yes | Yes | BOTH HUMAN | Both return to your house |
| No | Yes | ALIEN | The pilot takes your place |
| No | No | DENIED | Neither returns |

The inspector's stamp is a fictional travel decision based on gameplay. No emotion or honesty is inferred.

## Signals and limitations

[Camera input](../game/face.js) supplies facial landmarks, the expression score used for a neutral reference, and blink events. [The detector](../game/inspection/gestures.js) uses the existing SmileMeter and relative eyelid opening. It estimates tilt from the 2D eye line and mouth opening from lip separation divided by eye span. Thresholds need live validation. Look forward with eyes open for calibration. Strong head turns, speech and squinting can produce ambiguous readings. A short blink does not count as a deliberate eye closure.

Missing or invalid samples pause the encounter, reset partial holds and preserve completed moves. Initial setup times out after 35 seconds. Leave stops capture. No images or learned greeting are written to disk. [Simulated input](../game/inspection/simulation.js) supplies synthetic points to the same detector. The browser build excludes the camera module and does not use Presage. The simulation cannot validate recognition with real people.

## Original game archive

The remaining document describes the previous release branch. Danger, Hungry, the cruise and the wardrobe are not part of the inspection.

# Game design

Previous game on `mac-game`. The lines are in `game/story.js`, which is the source.

## In one sentence

An unsettling creature that could attack your planet calls you, and you end up teaching him to smile with your own face.

## The story

You click on an ad for a free cruise. It was a trap: that is how they get into your computer and call you. The ship is parked behind the moon, deciding whether to say hello or attack. The trap has been out for nineteen years and you are the only one who fell for it, so now you speak for all of humanity. They understand words and they have watched our movies, but they do not know what a smile means. Whatever you say yours means is what they will believe.

- **Why you:** you clicked on the free cruise. Nobody else did.
- **Why you answer:** the call is about your cruise.
- **Why he sees your face:** it is a video call.

## The rules

1. **Only one gesture has a meaning: the smile.** He may notice a blink, and a wink changes his appearance. The story continues without either.
2. **He does not know what a smile means until you tell him.** His mouth is flat until yours moves or until he copies a movie. In Danger he only smiles twice more: to tempt you just before you win, and at goodbye.
3. **Danger is a threat**, not a warning.
4. **The game says which gesture it saw, never what you feel.**
5. **The hacking is a joke, and it shows.** The ad and the terminal appear only inside the game's window, they do not imitate macOS messages, and the camera never turns on before **Answer**.

## The current call

The opening uses its own black backdrop. Three pairs of amber eyes open in sequence, search briefly and lock onto the caller. “Somebody clicked on the free cruise.” explains why he called this player. The pupils narrow while he says “Hold still. I'm counting your eyes.” Blinks and winks count from the start of that line. Nothing on screen asks for a gesture. A blink that slips out gets “Hey. Hey.” and “Is that a signal?” before he copies it and loses four eyes. A sustained wink gets “One eye open? I can do that.” and leaves one central eye. Without a blink he puts four eyes away himself, with “Oh, just two eyes? Let me adjust.” or, when the reading is uncertain, “Six might be a bit much.” The remaining eyes follow the 3D sockets as the lights turn on. “We watched your movies.” Then “Is that really how you see us?” Reduced motion disables the push toward the caller and the searching glances.

A silver visitor in a saucer delivers the movie joke. Then he starts trying on disguises. The violet pilot has floating eyes and luminous rings. “Hold a wink to keep this one.” Each call tries on three disguises, two seconds of fresh readings below the smile level each, and each has a movie joke in subtitles. The first call shows the violet pilot, a mint slime and a green visitor with a peace sign. Calling back shows a caller with a glowing fingertip, an armored creature and the saucer. If the player keeps none, he goes back to the first of the three. Ordinary blinks do nothing here. The **Keep this one** button is there from the start. A held smile during the reveal or any disguise interrupts the routine with “Wait. What did you just do?” and “With your mouth.” Otherwise he imitates a gesture from a movie and asks the player to copy it. The current form stays through quick retries.

At the first smile he recoils, opens a spare eye in the two-eye version and tries to imitate the two corners at different times. Pick **Danger** or **Hungry**. The ship starts reacting as soon as the player picks a word. A smile that was already active must be released before demonstrating the gesture again. After four seconds, **Simulate the gesture** can advance the first demonstration. If the player did smile but too little to count, the scale adapts to that smile, so small smiles can win **Hungry**. The interface names the smile only after the player chooses its meaning.

| Smile level | Danger | Hungry |
| --- | --- | --- |
| 20% | Alarm | First ration |
| 40% | Doors close and he ducks | Trays arrive |
| 75% | Shield | Food rains down |

- **Danger** gives the player nine seconds to keep the signal below the door threshold for three consecutive seconds. He peeks out slowly and four eyes pop back out for a moment. Then he gives the player an exaggerated smile until the end of the hold, to make them smile back. Another smile makes him dive and resets the hold. He says goodbye in the open on success or behind a shield on timeout.
- **Hungry** gives the player twelve seconds to send three separate smiles. Release between trays. A sustained smile counts once. On timeout all seven kitchens open.
- Both endings spare Earth. Each has a different line and end card. **Retry** restarts capture and calibration for the selected rule. **Call back** goes through the incoming call and the full story again.
- Only fresh mouth samples advance the challenge. Lost tracking pauses it. After fifteen seconds without usable readings the call ends with an explanation. The camera closes at the end. See [the playtest guide](playtest.md) for what still needs checking with people.

## Previous script and timing

The material below documents the earlier prototype shown in the original screenshots. For the playable dialogue see [story.js](../game/story.js).


"..." is a pause.

**0. The trap.** The first thing you see is an ad that is ugly on purpose: *Congratulations! You are visitor number 1,000,000 and you have won a FREE CRUISE.* Button: **Claim my free cruise**. In small print: *Ship may vary. Planet may vary.*

The click turns the window into a terminal that types by itself for about 5 seconds. A click or any key skips it.

```
> bait: free cruise
> sent to: everyone
> clicked by: 1 human
> guessing password ............ "password"
> accepted. that was worrying
> cruises available: 0
> calling the winner
```

> Incoming video call. Unknown caller. It's about your cruise.

Buttons: **Answer** and **Not now**. Below them, outside the joke and in plain words, what the camera reads and that nothing is saved.

Answering turns the camera on. The time Presage takes to start is used for this, and each line appears only when it is true:

```
> connecting
> connection established
> looking for a face
> found one
```

The text goes out and six eyes open in the dark.

**1. Contact, about 50 seconds**

| He says | You see |
| --- | --- |
| Hello? Is this Earth? ... Finally. Nineteen years. ... Somebody clicked on the free cruise. | Six eyes fixed on you. Two voices at once |
| We're parked behind your moon. We're deciding: say hello, or attack. ... It's close. | A huge silhouette. In the window, Earth peeks out from behind the moon |
| **Why me?** You clicked. Nobody else did. ... So you speak for everyone. | |
| **Say hello!** That's one vote. ... You speak for everyone. | |
| Hold still. I'm counting your eyes. | The six eyes check you. Your serious face is measured |
| **If you blink:** Hey. Hey. ... What was that? With your eyes. ... Is that a signal? | The six eyes lock on you |
| Let me try. ... I seem to have lost some. | He closes all six and only two open. The light comes on, and one voice is left |
| **If no blink is detected:** Two. ... Is that all? ... I'll put some away. | Four eyes sink into the jelly, in pairs. The light also comes on, and one voice is left |
| You're a human? ... Good. We tried a potato first. More eyes. Never answered. | Two eyes, flat mouth |

**2. The first smile, about 23 seconds**

| He says | You see |
| --- | --- |
| Humans do a thing with the mouth. The corners go up. Could you show me? | He leans in |
| Oh. ... Is that a weapon? | You smiled: he pulls back and one eye slips out |
| Everybody act normal. | He tells the crew, looking aside |
| My turn. ... Do it with me. | **Four seconds live:** if you raise your corners, he raises his. If you lower them, so does he. Late and crooked. He starts to blush |
| What does it mean? ... I'm telling everyone. | He keeps the crooked smile |

Buttons: **Danger** and **Hungry**.

If you do not smile for 8 seconds: *Take your time. We've had practice waiting.* After 8 more, the button **I'm doing it.** appears.

**3. Your word, about 15 seconds**

The ship reacts to your smile **from the moment you choose**. If you laugh at what he says, the shields go up or food falls.

| Size of the smile | Danger | Hungry |
| --- | --- | --- |
| From 20% | A red light blinks | A ration appears |
| From 40% | The doors close | Trays arrive |
| From 75% | Shields and full alarm | It rains food |

| Danger | Hungry |
| --- | --- |
| *(All six eyes pop out and his smile is gone)* I just threatened you. ... Was it a big threat? | *(He looks at his own mouth)* Oh. ... Apparently, I'm hungry. |
| The crew wants to see yours. | The crew wants to see yours. |
| Shields at maximum. ... Very clear. ... Please put it away. | The kitchen has been notified. ... All seven kitchens, actually. |

**4. Free play, 10 seconds.** Nobody asks you for anything.

**5. The decision, about 8 seconds**

| Danger | Hungry |
| --- | --- |
| We've decided not to attack. ... You're clearly armed. | The attack is cancelled. ... Everyone's at lunch. |
| *(He smiles on his own, crooked)* Goodbye, human. ... Danger to you, too. | *(He smiles on his own, crooked)* Goodbye, human. ... Stay hungry. |

End card: **A Smile Means Danger** or **A Smile Means Hungry**. Button: **Call back**.

With a simulated player, a call takes 103 to 112 seconds from the moment the eyes open.

## The alien in the previous prototype

- Floating jelly, which is why he can hide eyes. One mouth, no nose, no teeth, no arms or legs.
- The four extra eyes are smaller and spaced apart. When they close they sink in completely.
- One eye slips out only once, from the scare. All six come out only once, with Danger.
- He is scary because he stays still and stares, not because he is ugly.
- He copies your smile 350 to 500 ms late: first one side of the mouth, then the other.
- Two voices at once while he has six eyes. One voice after that.

## An idea for later: write your own word

A third button, **Something else**, where you type what your smile means. A language model would write his reaction and pick one of the ship's reactions, and the title would use your word. It would only receive the word, never the face, the video or the Presage readings, and without its key the button would not appear.
