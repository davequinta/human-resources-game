# Game design

What is in [`game/`](../game) today. The lines are in `game/story.js`, which is the source.

## In one sentence

An unsettling creature that could attack your planet calls you, and you end up teaching him to smile with your own face.

## The story

You click on an ad for a free cruise. It was a trap: that is how they get into your computer and call you. The ship is parked behind the moon, deciding whether to say hello or attack. The trap has been out for nineteen years and you are the only one who fell for it, so now you speak for all of humanity. They understand words, but they have never seen a smile. Whatever you say yours means is what they will believe.

- **Why you:** you clicked on the free cruise. Nobody else did.
- **Why you answer:** the call is about your cruise.
- **Why he sees your face:** it is a video call.

## The rules

1. **Only one gesture has a meaning: the smile.** A blink catches his attention once, and the story does not depend on it being detected.
2. **He does not smile until you teach him.** Before that his mouth is flat and he has no blush. With Danger he does not smile again until the goodbye.
3. **Danger is a threat**, not a warning.
4. **The game says which gesture it saw, never what you feel.**
5. **The hacking is a joke, and it shows.** The ad and the terminal appear only inside the game's window, they do not imitate macOS messages, and the camera never turns on before **Answer**.

## The script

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

## The alien

- Floating jelly, which is why he can hide eyes. One mouth, no nose, no teeth, no arms or legs.
- The four extra eyes are smaller and spaced apart. When they close they sink in completely.
- One eye slips out only once, from the scare. All six come out only once, with Danger.
- He is scary because he stays still and stares, not because he is ugly.
- He copies your smile 350 to 500 ms late: first one side of the mouth, then the other.
- Two voices at once while he has six eyes. One voice after that.

## An idea for later: write your own word

A third button, **Something else**, where you type what your smile means. A language model would write his reaction and pick one of the ship's reactions, and the title would use your word. It would only receive the word, never the face, the video or the Presage readings, and without its key the button would not appear.
