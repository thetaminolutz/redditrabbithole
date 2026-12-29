# Story videos

Makes one narrated TikTok video (1080×1920, 60 fps, about 65 seconds): one shocking line, then the question and its replies as a scrolling Reddit-style page, read aloud by an AI voice. The spoken word is orange, and the rabbit sits in his hole under the text and reacts.

This is for a Claude Code chat with Linux, Chromium with Playwright, ffmpeg, 4 cores, 15 GB of memory and 20 GB of free disk. It needs `huggingface.co`, `us.aws.cdn.hf.co` and `cas-bridge.xethub.hf.co`. Not for a phone.

## Steps

Work in `/tmp/story-video`, never in the repository: **stories, recordings and videos are never committed.** Do everything without asking in between. Long steps run in the background; look at them now and then.

1. `bash video/setup.sh` (3 minutes the first time, nothing to do after that). Start it first, and write the story while it runs.
2. Write `/tmp/story-video/<name>/story.json`, see below.
3. `node video/prep.mjs <folder>/story.json <folder>` checks it, rolls names, ages and votes, and estimates the length. Aim for 65 seconds. It must end up over 62 and stay under 71.
4. `cd /tmp/story-video && py/bin/python <repo>/video/voice.py <folder>` records and mixes (about 7 times as long as the audio). It also says when the first story starts: by second 5, or shorten the hook or the question. It listens to every part itself and repeats it when a word is wrong. If a part says `CHECK`, or something needs another take, run it again with that part's id: `voice.py <folder> 1_3`. Reword a sentence the voice can't manage.
5. `node video/sheet.js <folder>`, then **look at `sheet.png`**: text inside the frame, nothing cut off, the first picture (the cover) has the hook, the question and the whole rabbit with nothing overlapping, his reactions fit, the end is dark and then lights up.
6. `bash video/film.sh <folder>` renders `video.mp4` (about 4 minutes).
7. Check that it is over 62 seconds and look at a few frames. Then send the file into the chat with `SendUserFile` and `status: "proactive"`, and a push notification with the `PushNotification` tool (load it with ToolSearch if needed): "Your story video is ready 🐰". The user has usually left the app by then. Only notify when the video is there, or when it is stuck and needs them. With the video:
   - the **description**, everything in one block to copy at once, because TikTok has no title field for videos: first a short line that makes people curious or want to answer (3 to 8 words, no emojis, doesn't give the twist away), then 5 lowercase hashtags (#redditstories, two plain ones for the topic, #storytime, #fyp), then on its own line the credit the voice's licence asks for: `This audio was created with Boson AI's Higgs Audio, https://www.boson.ai/higgs-audio`
   - the reminder to turn on TikTok's AI label.

Keep the message to the user short and simple. No book ad in videos.

## The story

The most important rule: **a viewer must believe that this happened to a normal person.** Interesting comes from people and their secrets, not from crime-movie plots.

- All invented. One question that thousands of people could answer, with a dark pull. Never reuse one from the list in the prompt or one already made in the chat.
- **The first two seconds decide.** Of the first video's viewers most left at second 2, and one in a hundred saw the end. So it opens with the **hook**: one sentence of 5 to 9 words with the most shocking moment of the third reply, for example "He had a key to my apartment the whole time." It must be understood without knowing anything, make people ask how or why, and be true in the story. It may tell what happened, never the reason behind it. No greeting, no "wait for the end".
- The question follows right away, 7 to 10 words, never more than 11.
- Three replies, about 150 to 165 words in total. The first is the most gripping short one, 35 words at most, and its first sentence already has something wrong in it. No warming up. The second is short with a cold last line. The third is the longest and the best: it starts warm, one small detail is off, and one sentence turns everything around. All of them really answer the question.
- **Things that really happen:** a second phone, a hidden debt, a job lost months ago, an affair, a half-sister nobody mentioned, a friend who copied or sabotaged someone, a parent who hid letters, a neighbour who knew too much, a lie that was meant kindly and did damage. At most one reply in a video may involve a crime, and never a murder plot, a body, a secret agent, a stalker with a perfect plan or a chain of coincidences.
- **How they find out is ordinary:** a bank statement, a shared tablet, a receipt, a slip of the tongue at dinner, an old photo, a form at the doctor's. Something the viewer has at home too.
- **Real details:** one or two small, slightly boring ones per reply (the brand of cookies, the dentist appointment, the blue car). They make it believable. No names.
- **People react like people.** They ignore the first sign, feel stupid, say nothing for weeks, still have not told their mother. They don't talk in perfect punchlines, and not every last line may be a one-liner.
- **The twist is small but hits hard.** It changes what the kind thing at the beginning meant. The viewer should think of someone they know. After the reveal, one short plain sentence that makes sure everyone gets it. Never announce it.
- **The end** stays open in a believable way: a decision not made yet, a dinner tomorrow, someone who doesn't know that they know. It makes people argue in the comments. Danger in this very second only if the story really leads there, not as a habit.
- Make the three different: not three affairs, not three creepy ones. One may be sad, one quietly disturbing.
- It is read aloud: short, plain sentences, one thought each, mixed with a longer one now and then. First person, like someone telling a friend. No em dashes, no quotation marks, no emojis, no abbreviations, numbers as words ("eight fifty-nine").
- TikTok-safe: imply, don't show. No gore, no sexual content, no self-harm, no abuse of children, no real people.
- Nothing about upvotes, forums or AI in the story.

**Before recording, check every reply:** Could this have happened to a colleague? Would the people really act like this, and is there no simpler explanation that spoils it? Does the time add up? Would the hook stop someone who is scrolling? Is there a reason to keep listening after the first sentence of every reply? Would someone retell it to a friend? If one answer is no, write another reply. Think of at least five ideas for the third reply and take the best one, not the first.

## story.json

```json
{
  "hook": { "say": "<|emotion:fear|>The most shocking moment in one sentence." },
  "question": { "say": "<|prosody:expressive_high|>What is the question?" },
  "replies": [
    { "parts": [
      { "say": "First sentence. Second sentence.", "rabbit": [["left", "second"]] },
      { "say": "<|emotion:fear|>The cold last line.", "para": true, "rabbit": [["shock", "last"]] }
    ] },
    { "parts": [
      { "say": "<|emotion:sadness|>It starts like this.", "rabbit": [["sad"]] },
      { "say": "<|emotion:fear|><|prosody:speed_slow|>And this turns it around.", "para": true, "twist": true, "gap": 1.1, "rabbit": [["shock", "around"]] },
      { "say": "<|emotion:fear|><|style:whispering|>The very last sentence." }
    ] }
  ]
}
```

- `hook`: the first thing seen and heard. The rabbit looks shocked by himself; `rabbit` changes that.
- A **part** is recorded in one go, one to four sentences with the same feeling. Give the important sentences around the twist a part of their own. The first word of a part shouldn't be one that is easily swallowed; "Tonight" needs `<|prosody:expressive_high|>`.
- **Tags** are for the voice only. At the start of a sentence: `<|emotion:…|>` (sadness, fear, contemplation, confusion, affection, surprise, relief, bitterness, shame, anger, longing, awe), `<|prosody:speed_slow|>`, `<|prosody:expressive_high|>`, `<|style:whispering|>` (once at most, for the last sentence). Between phrases: `<|prosody:pause|>`, `<|prosody:long_pause|>`. One or two per sentence, and none where it can be told plainly.
- `para`: a new paragraph starts here. `gap`: silence after it in seconds (default 0.45; about 1 before and after the twist).
- `twist`: once, in the last reply, on the part that turns it around. From the end of the part before it, the picture gets darker and closer and the music sinks to a hum.
- `rabbit`: moods, each with the word it starts at (none = at the start): `calm`, `curious` (ears up), `left` and `right` (tilts his head), `sad` (ears back), `shock` (big eyes), `look` (glances around), `worried`, `scared` (ducks), `gone`. Two to four per reply, on the words that matter. He starts every reply calm; hiding at the end, his eyes in the dark and coming back are automatic.
- `end` (optional): exactly two sentences. Default: "What would you do? Follow for the next story."

## The voice

[Higgs Audio](https://huggingface.co/bosonai/higgs-tts-3-4b) by Boson AI. Its licence allows videos that earn money as long as Higgs Audio is credited in the description. The speaker in `voice.wav` was made up by [Qwen3-TTS VoiceDesign](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign) (Apache 2.0), spoken by Higgs Audio, and belongs to no real person. Never replace it with a recording of a real person.
