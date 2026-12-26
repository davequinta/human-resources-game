# Presage tests

On December 26, 2026 the SDK was tested on a Mac with [`mac-probe`](../mac-probe), on one face only: the author's. **A smile on request, a blink and closed eyes can be read.** Smiles that slip out on their own, and other people, have not been tested. Nothing has been tested on a real iPhone.

## What had to be checked

| # | Question | Result on the Mac |
| --- | --- | --- |
| 1 | Do the face landmarks arrive and follow the movement? | Yes, 478 points |
| 2 | Does it read a smile on request? | Yes, big and small |
| 3 | Does it notice a smile that slips out? | **Unknown.** Three jokes from the script got no smile |
| 4 | Does a still face stay quiet? | Yes, if the serious face is measured right before. Talking can trigger it |
| 5 | Does it recover when the face goes away? | Not tested on purpose. There were gaps of 1 to 2 s, and it came back on its own |
| 6 | Does the pulse arrive, and how soon? | Yes, in 14 to 25 s. Not compared with another device |
| 7 | Does it read a normal blink? | 5 of 5 in the second guided test, 0 in the first |
| 8 | Does it read eyes closed on purpose? | Yes, from the eyelids. Tested with about 8 s, not with a short close |

## How it was tested

- **Setup:** Apple Silicon Mac, Node SDK 3.5.0 in Electron. The camera and light of each test were not written down.
- **Person:** the author, wearing glasses in both guided tests.
- **Tests:** two free ones, of 67 and 44 s, and two guided ones, of 123 and 119 s. The numbers below come from the guided ones unless noted.
- **Speed:** 26 to 29 expression readings per second.

It is one face. Good enough to start, not to say that it works for everyone.

## What we found

### Smile

`happy` works almost like a switch: it says how sure it is, not how big the smile is. The size comes from the mouth. Here 0% is the serious face and 100% is the big smile of that same test, averaging how much the mouth widened and how much its corners rose.

| Moment | `happy` | Against the serious face from the start | Against the serious face from right before |
| --- | --- | --- | --- |
| Small smile, test 1 | 2 to 10 | 15% | 26% |
| Small smile, test 2 | 99 | 48% | 52% |
| Three jokes, no smile | 0 | up to 21% | up to 10% |
| Talking, test 1 | 2 to 53 | up to 51% | up to 54% |
| Talking, test 2 | 0 to 68 | up to 43% | up to 37% |

The last column was calculated afterwards, from one-second averages.

- **The serious face has to be measured right before each scene.** Against the one from the start, a small smile (15%) and a serious face (up to 21%) overlap. Against a fresh one they separate: 26% and 10%. The mouth does not return exactly to its place after a smile, and moving the head also changes the measurement.
- **Talking can look like a smile** and go over 40%. We do not know if there was also a real smile while talking.

### Eyes

- **Blinks:** in the second guided test Presage saw all 5 blinks. In the first it saw none in two minutes. In the free tests it saw 6 and 2. Glasses alone do not explain the 0, because they were on in both guided tests.
- **Closed eyes:** Presage marks the blink, not how long the eyes stay closed. With eyes closed for about 8 s, its longest reading was 0.20 s. The eyelid landmarks do show it: they went from 0.30 to 0.17.
- **A big smile narrows the eyes.** In the first test it took them to 0.11, lower than closing them (0.15), and our calculation confused the two.

### Other face readings

- **Eyebrows:** visible in the landmarks, from 0.21 to 0.26. Presage labelled it "fear" or "neutral", not "surprise".
- **Talking:** `talking` was not useful here. It turned on when a smile started or ended, and almost never during speech.
- **Emotions:** the serious face was labelled "sad" at times, and the small smile "contempt". That is why the game says which gesture it saw, never what the person feels.

### Body

- **Pulse:** the first reading arrived between 14 and 25 s, and ended with a confidence of 97 to 100 in the guided tests.
- **Breathing:** unstable at the end of one guided test, stable in the other. According to the docs, talking or not showing the chest affects it.
- **HRV:** needs a full 60 s. It arrived in one of the two guided tests, at 69 s. Too slow for this game.
- **EDA:** it arrives, but we do not know how good it is.

The game does not use any of these. Personal pulse and HRV values are left out on purpose.

### Data that leaves the computer

- **With pulse and breathing on, the SDK sends pulse, HRV and breathing to Presage, which passes them to a language model.** It is [documented](https://presagetech.com/docs/smartspectra-sdk/llm-insights), and the replies arrived during the tests. We found no way to turn it off, so the game does not request those metrics.
- **Presage says video and images of the face are not sent for that.** Landmarks, expressions and blinks are not in the list of what is sent. The docs do not say directly whether landmarks always stay on the device.

### Platform

- There is no SDK for browsers. There is one for iPhone, Android, C++, Node with Electron, and Windows.
- An iPhone can be the Mac's camera, but it uses the rear one.
- It needs internet to check the key and download its models.

## Still to test

- Three to five other people, in different light. This is the most important one.
- A smile that slips out, with someone who does not know the script.
- With and without glasses, changing nothing else.

To add a test, run `mac-probe`, press **Copy results** and write down here the date, the camera, the light and whether the person wears glasses. Do not paste the full result: it includes pulse and HRV.
