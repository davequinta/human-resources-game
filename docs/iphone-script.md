# First contact: script and design

**Superseded.** This is the first version, written for iPhone. The game that exists is the Mac one: see [game-design.md](game-design.md).

You teach an alien what your smile means. Then that rule gets you in trouble when the smile slips out. Here is the whole script.

## The story in short

A video call from space comes in. The caller sees your face moving and asks if it is a weapon. It asks you for the thing humans do with the mouth, and you choose what it means: **Friend**, **Danger** or **Hungry**. It believes you and tells the whole ship.

Then it puts something funny in front of you. If the smile slips out, the ship acts on the word you gave it.

### Why it calls you

Because you are the only one who picked up. The ship is parked behind the moon and has to decide whether to say hello, defend itself or leave. The translator has been dialing numbers on Earth for 19 years, and nobody picks up for strangers.

They understand our words, but not our faces. In their species, **each gesture means only one thing**, so they need someone to tell them what ours means. Since you were the only one who picked up, your word becomes the official one for all of humanity.

- **Who is calling:** the ship's translator. It has been calling Earth for 19 years, it is polite, easily startled and had never seen a face. It is not bad, it just takes your word for it.
- **Tone:** comedy with tenderness, and some tension when you are not allowed to laugh.
- **Working title:** *A Smile Means \_\_\_*. You fill in the blank, and the final card shows your word.
- **In one sentence, for the post:** “Teach an alien what your smile means. Then live with it.”

### The moment people remember

You told it that smiling means hunger. Near the end, the crew learns your word and wants to say it to you: forty faces smile at you at once. With *Danger* they are aiming at you, with *Friend* they are moving in with you, and with *Hungry* they are looking at you. Do not smile back.

### Why it really does feel different

- **Your word** decides who you meet: the joke, Gorrum or Button.
- **Your face** decides whether the ship acts, and picks the ending.
- **The same gesture** ruins one run and saves another. Smiling at the crew is war, and smiling after correcting the word makes you friends.

The two sample runs below have about 23 lines each, and they share only 9.

## The path map

```mermaid
flowchart TD
  A["0 to 2 · You teach it your sign and give it a word"] -->|Danger| B["3A · The nine-year joke"]
  A -->|Friend| C["3B · Gorrum and his little hat"]
  A -->|Hungry| D["3C · Button, the stuck ambassador"]
  B --> P["4 · The cake: a grandmother does your sign"]
  C --> P
  D --> P
  P -->|you stick to the word| E["5A · Forty faces do the sign at you"]
  P -->|you tell it the truth| F["5B · Its planet asks to see a real one"]
  P -->|it depends| G["5C · It does the sign and you guess"]
  E -->|you do the sign| H["To the letter"]
  E -->|you hold it in| I["They leave"]
  F -->|you do the sign| J["Friends"]
  F -->|you don't| K["It calls again"]
  G -->|you do the sign| J
  G -->|you don't| K
```

If you hang up at any point, it leaves you a voicemail and goodbye Earth. That is the fifth ending.

The 4 endings of the call are told in 12 ways, depending on your word and your sign, and there is a fifth if you hang up. Counting whether or not the sign slipped out in scene 3, that makes **72 different stories**. A script walked every combination: none is left without a response and no audio goes unused.

There is also an exit that is not an ending: if the camera cannot read you, the translator says so and asks you to call back with more light.

## The rules of the language

There is **only one sign per run**. That way it makes sense without explaining anything, and everything that happens can be traced back to something you did.

1. **You teach it.** It asks for the smile and you give it one of three words. That same smile tells the app how much you smile.
2. **It is saved.** It stays written at the top of the screen for the whole call: `SMILE = DANGER`.
3. **It turns against you.** There are two moments where your face counts: scene 3 and the ending. It always warns you beforehand what happens if you do it.
4. **You can correct it.** In the cake scene you can stick to the word, tell it the truth or tell it that it depends.

### If you barely make expressions

If you do not give it the smile, the translator notices something else: “Your eyes closed. Both of them. You were gone.” Then **your sign is the blink**, and you give it a word all the same. The difference is that you can hold back a laugh, but you can hardly hold back a blink. A stone face slips too.

With the forty faces, a single blink is not enough to lose. On the first one it warns you, “Careful. That was half a word”, and the second one counts.

### What counts as doing the sign

| What is read | When it counts | If it is doubtful |
| --- | --- | --- |
| Smile | The mouth reaches 40% of the one you gave when asked, for 0.4 seconds | It asks |
| Blink | Presage marks a blink while it is counting your face | It asks |
| Eyes closed on purpose | 0.8 seconds closed, according to the eyelid points | It asks |
| Your face left the camera | Never counts as a sign | It asks |

These are starting numbers, based on the author's judgment. They get tuned with the author's expression test.

The smile is measured with the mouth points, compared with the size of your face. Presage's “HAPPY” only confirms it, because it says how sure it is, not how big the smile is.

### The heartbeat

The alien also listens to your heart, and nobody on the ship knows what it is. The favorite theory is that you carry a tiny drummer inside.

- **What it does:** from then on, the ship lights follow the rhythm of your pulse.
- **What it does not do:** it decides nothing and does not hint that you are lying. A rising pulse does not prove a lie, and the challenge already has several games that catch you by your pulse.
- **If there is no reading:** the pulse takes about 12 seconds to show up. If it does not, the scene is skipped.

### It never punishes you for a bad reading

- **If it is in doubt, it asks:** “I’m not sure what I saw. Was that the sign?” Whatever you answer counts, no arguing. It asks once per moment.
- **If it gets it wrong, you correct it:** in scene 3 the **That wasn’t it** button shows for 4 seconds. It answers “I’m sorry. I’m new at faces” and it is erased.
- **If it cannot see you, it says so** and asks for light. It does not make up an ending.
- **You do not lose for not laughing.** In every scene, holding it in has its own joke too.

The app never says what you feel. It says which gesture it saw, and the one who invents the meaning is you.

## How it looks

Vertical iPhone, like any video call. Your points go in the corner, where your video would be.

- **It starts out not knowing how to move its mouth.** It is made of points and copies you from the first second, late and badly. It only gets it right in the friends ending.
- **Cause and effect in plain sight:** when the sign slips out, your face and the word at the top light up at the same time. That way it is clear what the camera did, in the video too.
- **The other characters are silhouettes made of points:** Gorrum is a huge blob with a little hat, Button is a small ball that bows. Nothing needs to be illustrated.
- **Everything is subtitled** and can be played without sound, except the ending with eyes closed.

## Two runs from start to finish

### Run 1: the joke that did work (about 3 minutes)

Ana answers. The translator sees her face moving and asks if it is a weapon: “It’s my face”. It counts her eyes, finds them too few, and asks her for the mouth gesture. Ana smiles. Out of meanness, she tells it that it means **Danger**.

It warns her that if she does it the shields go up. And meanwhile it wants to tell her a joke that the crew took nine years to write. Ana tries to hold it in, and it slips out at “they just keep walking”. Red screen, shields up, and the translator, hurt: “That was the joke.”

It shows her a video of a grandmother smiling at a child in front of a lit cake. It wants to go rescue them. Ana taps **No! She’s just happy.** It thinks about that: “That’s not the word you gave me.” Ana says she was joking, and it clicks: “So when I told the joke, and you did the sign... you were happy? It worked! The joke worked!”

It had already sent the wrong word to its planet, and to change it they need to see a new smile. It goes first and a piece of its face falls off. Ana laughs. It finally gets the smile right: “Oh. It works on the one doing it, too.”

**Ending: friends. A smile means: HAPPY.**

### Run 2: dinner is you (under 3 minutes)

Carlos barely makes expressions. When asked if his face is a weapon, he taps **Yes.** “It’s armed. Everybody act normal.” It asks him for a smile and he does not give it. The translator notices something else: he closed his eyes, both of them, and was gone. Carlos gives his blink a word: **Hungry**.

He is introduced to Button, the smallest one on the ship, who volunteered as ambassador. He prepared a traditional human greeting: a bow. He is still down there. He got stuck. Carlos blinks, because we all blink. “You looked at Button, and you’re hungry. Button. Walk away slowly. ... No. Not into the kitchen.”

In the video, the grandmother closes her eyes in front of the cake, with the child next to her. “Is she going to eat the small one?” Carlos taps **Yes. Every year.**

Then the crew learns the word and wants to say it to him. Forty faces blink at him: “If you say it back, dinner is official. We bring the pot. You bring you.” Carlos holds on with his eyes open, and one blink gets away. “Careful. That was half a word.” Another one gets away.

“Don’t eat before we come. ... Actually, do. Eat a lot.”

**Ending: to the letter. A blink means: HUNGRY.**

## The script scene by scene

The lines are in English because entries in another language cannot win a prize. A run lasts between 2:40 and 4:05, estimated at a normal speaking pace. All the lines say “the sign”, so the same audio works for both the smile and the blink.

### 0. Incoming call

The camera permission is the call itself: **Unknown number. Very unknown. Wants to see your face.** Below it says:

> Teach an alien what your smile means. Then live with it.
>
> This app reads points on your face and your pulse while the call lasts. It saves no video, photos or sound. Both stay in memory and are erased when you hang up. It reads movement, not feelings, and it can be wrong.

Buttons: **Answer**, **Play without camera** and **Not now**. Without a camera you play with a smile button, and the screen says it is simulated. During the call, the red button always really hangs up.

### 1. Contact

> Hello? Is this Earth? ... Good. Stay there. Your face is moving. Is that a weapon?

| You tap | It answers |
| --- | --- |
| It’s my face. | It’s on the front. That’s where I would put a weapon. |
| Yes. | Thank you for being honest. *(to the crew)* It’s armed. Everybody act normal. |

> Hold your face still. I need to count your eyes.

Here it measures your face at rest for 4 seconds.

> Two. ... Is that all of them?

If it is dark: *It’s very dark on your planet. Is there a light you can turn on?*

### 2. You teach it your sign

> Now. That thing humans do with the mouth. The corners go up. Show me.

| Your face | It answers | Your sign |
| --- | --- | --- |
| Smiles | Oh. ... Like this? *(it tries and gets it upside down)* | Smile |
| Doubtful | Was that the sign? It was quick. | Whichever you say |
| Still | No? That’s fine. We’ll find another one. Just look at me. ... There! Your eyes closed. Both of them. You were gone. ... Like this? *(closes one, then the other)* | Blink |

> What does it mean?

| You tap | It answers | You go to |
| --- | --- | --- |
| Danger. | Danger. ... Thank you. I’m telling the whole ship. | 3A |
| Friend. | Friend. ... Already? I’m telling the whole ship. | 3B |
| Hungry. | Hungry. ... The poor thing. I’m telling the whole ship. | 3C |

It takes about 40 seconds to get to choosing the word. The part about the 19 years comes later, once you have answered it and have to live with that:

> So that’s official now. I’ve been calling your planet for nineteen years, and you’re the first one to pick up. You speak for everyone. ... And up here, a face only ever means one thing.

### 3A. Danger: the joke

> So if you do the sign, we raise the shields. Simple. ... While I have you. The crew wrote a joke for humans. It took nine years. Please don’t do the sign.
>
> Why did the human cross the road? ... We don’t know. We’ve watched for nine years. They get to the other side, and they just keep walking.

| Your face | It answers | What stays on the ship |
| --- | --- | --- |
| It slips out | *(shouting)* The sign! Shields! Shields up! ... *(hurt)* That was the joke. | Red screen |
| You hold it in | Nothing. No danger. ... Nine years. | All normal |

### 3B. Friend: Gorrum

> Careful with that one. Up here, if you’re somebody’s friend, you move in with them. ... This is Gorrum. Gorrum has eaten two moons. Do not do the sign at Gorrum.
>
> *(whispers)* He’s wearing a little hat. He heard there would be a human.

| Your face | It answers | What stays on the ship |
| --- | --- | --- |
| It slips out | You did the sign. At Gorrum. ... He’s crying. Nobody’s ever done that. ... He’s getting his things. | Gorrum with a suitcase |
| You hold it in | Nothing. That was wise. ... He’s taking off the hat. | Gorrum without the hat |

### 3C. Hungry: Button

> Then we’ll be quick. ... This is Button. He’s the smallest one on the ship. He volunteered to be the ambassador. He is not food.
>
> He prepared a traditional human greeting. He’s bowing. ... He’s still bowing. ... *(whispers)* I think he’s stuck.

| Your face | It answers | What stays on the ship |
| --- | --- | --- |
| It slips out | The sign. You looked at Button, and you’re hungry. ... Button. Walk away slowly. ... No. Not into the kitchen. | Button hidden |
| You hold it in | No sign. You’re not hungry. ... Button, you can stand up now. | Button standing, proud |

### 3D. The heartbeat

It appears on all three routes, only if there is already a pulse reading.

> Also. Something inside you is knocking. Our scientists have seventeen theories. ... One of them is a very small drummer.

| You tap | It answers |
| --- | --- |
| It’s my heart. | And it just does that? All day? ... Who told it to? |
| It’s the drummer. | *(shouting to the crew)* I knew it! Pay up, all of you! |

### 4. The cake

> One more thing. We caught this on one of your channels. An old human, a small human, and a cake on fire. ... The old one is doing the sign.

| Your word | It asks | If you stick to it, you tap |
| --- | --- | --- |
| Danger | She’s saying danger. And there is fire. ... Should we come and get them? | Yes. Hurry. |
| Friend | She’s doing it at the fire. ... So the fire lives there now? | Yes. Old friends. |
| Hungry | And the small one is right there. ... Is she going to eat the small one? | Yes. Every year. |

The other two buttons are **No! She’s just happy.** and **It depends.** If your sign is the blink, the first one says **No! It means nothing.**

### 5A. You stick to the word: the forty faces

> Understood. ... I taught your word to the crew. All forty of them. They want to say it to you.

| Your word | It says |
| --- | --- |
| Danger | Forty faces, all saying danger. ... The weapons are listening too. If you say it back, it’s a war. So don’t. |
| Friend | Forty faces, all saying friend. ... If you say it back, it’s official, and they move in. They’re asking how many bathrooms you have. |
| Hungry | Forty faces, all saying hungry. ... They’re saying it to you. If you say it back, dinner is official. We bring the pot. You bring you. |

And it makes it hard for you:

> *(whispers)* The one on the left is doing it upside down. He’s trying so hard.

With a blink: *The one on the left can only close one eye. He’s trying so hard.* On the first blink it warns, *Careful. That was half a word.*, and the second one counts.

| Your word | It slips out: to the letter | You hold it in: they leave |
| --- | --- | --- |
| Danger | You said it back. ... You gave us one word, and we believed you. ... Goodbye, human. | You didn’t say it. ... Weapons down. ... We’ll leave a note on your planet, for the others. It says: lovely people. Do not amuse. |
| Friend | You said it back! It’s official! ... We land at six. Forty of us. Gorrum sleeps in the middle. | You didn’t say it back. ... That’s all right. Forty is a lot. ... *(to the others)* The human is shy. Unpack. |
| Hungry | You said it back. Wonderful. We’ll be there by dinner. Don’t eat before we come. ... Actually, do. Eat a lot. | You didn’t say it back. ... I’ll tell them you’re full. ... *(whispers)* Stay inside for a while. |

### 5B. You tell it the truth: the proof

With a smile: *Happy. ... That’s not the word you gave me.* With a blink: *Nothing? You all do it. All day. And it means nothing? ... That’s not what you told me.*

| You tap | It answers |
| --- | --- |
| I was joking. | A joke. So you say one thing, you mean another, and nobody gets hurt? ... That’s advanced. |
| I was nervous. | Me too. I have three hearts. All three wanted to hang up. |

If your sign is the smile, it understands what happened in scene 3:

| Before | It says |
| --- | --- |
| You laughed at the joke | So when I told the joke, and you did the sign... you were happy? ... *(shouting)* It worked! The joke worked! |
| You smiled at Gorrum | So when you did it at Gorrum, you were just happy to see him. ... *(shouting)* Gorrum! Keep the hat on! |
| You smiled at Button | So when you did it at Button, you were happy. ... Button. You can come out now. |
| You held it in | So all this time, we’ve been afraid of you being happy. ... I’m sorry about that. |

**With a smile:**

> There’s a problem. I already sent the first word home. To change it, they need to see a new one. Not like the one I asked for. One that just happens. ... I’ll go first. ... How is it? I think part of it fell off.

**With a blink:**

> There’s a problem. I already told home it’s a word. They’re very excited. ... So let’s make it one. Close your eyes, and keep them closed. Nobody on my ship would do that in front of a stranger.

| Your face | It answers | Ending |
| --- | --- | --- |
| Smiles | There it is. ... Oh. It works on the one doing it, too. ... Nobody ever put that in a broadcast. | Friends |
| Closes its eyes | You’re still doing it. I could have done anything. ... I just stayed here. ... Trust. I’m writing down: trust. ... You can open them. | Friends. When you open them, the one with closed eyes is the translator |
| Does not do it | Nothing yet? That’s all right. It’s a big word. ... I’ll tell them it’s still loading. I’ll call you tomorrow. ... How long is a tomorrow? | It calls again |

### 5C. You tell it that it depends: the other way around

> It depends. ... One face, more than one meaning. ... On what?

| You tap | It answers |
| --- | --- |
| On who’s doing it. | So I’d have to know you first. That’s so much slower. ... I like it. |
| On everything. | Oh no. |

> Then let me try. I’ll do the sign, and you tell me what I mean.

| You tap | It answers |
| --- | --- |
| You’re friendly. | I was going for friendly. I’ve been practising while we talked. |
| You’re hungry. | I did skip lunch for this call. ... You’re very good. |
| You’re lonely. | ... Nineteen years. ... You got all that from one sign? |

> Your turn. Do it once, however you want. I won’t write it down.

| Your face | It answers | Ending |
| --- | --- | --- |
| Does the sign, and it had slipped out in scene 3 | You did that one before. And it was a different one. Same face. ... It really does depend. ... Good call, Earth. | Friends |
| Does the sign for the first time | I don’t know the word for that one. ... But I know it was for me. ... Good call, Earth. | Friends |
| Does not do it | I can’t tell what that one was. ... I really can’t tell. One word took us a whole call. How many do you have? ... I’m going to have to call back. Please pick up. | It calls again |

### If you hang up: the fifth ending

The red button really hangs up: it turns off the camera and erases everything. But you get a voicemail.

| You hang up | The voicemail |
| --- | --- |
| Before giving your gesture a word | Hello. It’s the translator. You hung up. ... Nineteen years. ... The crew has decided that hanging up is also a word. ... Goodbye, Earth. |
| Afterwards | Hello. It’s the translator. We got cut off. I told them it was the signal. ... I don’t think they believed me. ... If you see a bright light, that’s us. Sorry. |

The Earth, made of points, disappears. The card says **EARTH: GONE**.

**Not now**, on the entry screen, does not punish. There you are deciding whether to grant camera permission, and nobody should be pressured on that.

### When it is not sure

> I’m not sure what I saw. Was that the sign?

If you say yes: *Thank you. I’m new at faces.* If you say no: *Then it wasn’t. You’d know.* If it cannot see you at all: *I can’t see you well enough today. That’s my window, not your face. ... Find a light, and call me back.*

## What is missing

The challenge closes on **Monday, December 28, at 07:59 UTC**.

### Needed from the author

- [ ] Presage key
- [ ] Result of the expression test
- [ ] ElevenLabs on Starter or higher before generating voices, because of the license
- [ ] Front light and something to prop the iPhone on
- [ ] Two adults who play it without knowing what it is about

### The voices

There are 82 lines and about 7,100 characters, all from the translator. The other characters make noises, and those are made in code. Text to create the voice in Voice Design, without cloning anyone:

```
A small, polite alien translator who learned English from television. Androgynous, light, slightly breathy voice. Careful, precise diction with tiny pauses, as if checking each word. Easily startled, dry without knowing it, warm underneath. Conversational pace, close to the microphone.
```

### What is still unknown

- **Whether it is funny.** Everything depends on the smile slipping out, and only someone playing it can tell. That is why holding it in has its own joke too.
- **Whether Presage notices small smiles.** Other entries in the challenge use the smile as a control and it works for them, but with smiles made on purpose.
- **Whether your face points leave the phone.** Presage says its reports carry no video and can be turned off, but it says nothing about the points. This has to be cleared up before writing the data section of the post.

### Similar things that already exist

The closest one seen in the challenge is a set of audio stories you play with your body: there, smiling or closing your eyes picks the path. The difference is that there the gesture already comes with its meaning, and here you give it one and have to live with it. Outside the challenge, there is a game about talking to aliens with emojis, with no camera. The list of entries that could be read is incomplete and goes up to December 24.

It is not pitched as a don't-laugh game or a catch-you-by-your-pulse game, because the challenge already has those, such as [Poker Face](https://dev.to/muazashraf/poker-face-ai-detective-a-game-where-your-heartbeat-can-get-you-caught-4g81). It is pitched as a call between two species where you make up the language.

### What gets cut first if we fall behind

1. The heartbeat. The game works fully without it.
2. The animation of Gorrum and Button. They stay still.
3. The translator's mouth moving with the voice.
4. Scene 5C, along with the **It depends.** button.

Not cut: giving your gesture a word, the gesture slipping out, the forty faces and the friends ending.

### The video and the post

The first 10 seconds go straight to the consequence, with no logo or intro:

1. You choose **Danger**. “I’m telling the whole ship.”
2. You laugh at the joke, with your face and the screen in view.
3. Red screen: “The sign! Shields!”
4. Title: *A Smile Means \_\_\_*

Everything shown in the video has to be a real reading. The challenge also encourages attaching the Claude Code session to the post. It is optional, and it has to be reviewed first in case it contains keys.

## Sources

Read on December 25, 2026. Several DEV pages came from cached copies dated between the 19th and the 25th.

- [Challenge page](https://dev.to/challenges/presage-2026-12-09) and [rules](https://dev.to/page/presage-2026-12-09-contest-rules)
- [Round 1 winners](https://dev.to/devteam/congrats-to-the-presage-smartspectra-sdk-challenge-winners-563b)
- Presage: [metrics in Swift](https://presagetech.com/docs/smartspectra-sdk/swift/metrics.md), [data types](https://presagetech.com/docs/smartspectra-sdk/data-types.md), [limitations](https://presagetech.com/docs/smartspectra-sdk/model-cards-and-limitations.md) and [reports and privacy](https://presagetech.com/docs/smartspectra-sdk/telemetry-and-privacy.md)
- How others read the smile: [expression test](https://dev.to/kakeroth/my-webcam-thought-my-raised-eyebrows-were-neutral-so-i-taught-it-my-face-now-my-typed-words-3a96), [hands-free reader](https://dev.to/shanye/blink-to-turn-smile-to-pause-a-hands-free-reader-on-smartspectra-39a6) and [round 1 game](https://dev.to/osodotsol/i-built-a-game-where-smiling-saves-you-until-the-teacher-catches-you-1n82)
- How others read closed eyes: [a photo with your eyes open](https://dev.to/soumyadeepdey/close-your-eyes-to-take-a-photo-with-your-eyes-open-3536), which uses the eyelid points held for 0.65 seconds
- Similar ones: [audio stories played with your body](https://dev.to/malbolged/i-built-audio-stories-you-play-with-your-body-turn-toward-a-sound-hold-your-breath-close-your-3fl8) and [Talk to Aliens: Emoji](https://plotcraft.itch.io/talk-to-aliens-emoji/devlog/951854/talk-to-aliens-emoji-first-devlog)
