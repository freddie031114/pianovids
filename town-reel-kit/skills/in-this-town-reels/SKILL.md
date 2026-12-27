---
name: in-this-town-reels
description: Make vertical (9:16) Roblox-style "In this town, ..." story reels, rendered fully in code (three.js in Remotion), using the reference trend's real audio - the "numbers" song, the "huss huss huss" chant clip and the trend's narrator voice (ElevenLabs "Adam" at 1.4x, made locally for free) - with one-word captions. Use when the user asks for an "In this town" reel or short, a Roblox-style story video, "more of those videos", a new mood (sad, funny/brainrot, mystery), or to match a reference reel of this kind.
---

# In This Town reels

A working project is in `template/` next to this file. Three finished stories are in it: `onemore` (sad), `aura` (funny brainrot), `moon` (mystery to wholesome). Copy the folder, run `bash setup.sh` once, then change stories. Keep the engine.

Needs: Node 20+, Python 3.10 to 3.12 (or uv), ffmpeg (setup.sh gets one from PyPI if none is installed), network access for packages and models.

## The audio is the trend. Use it, do not imitate it
This user rejected a first set made with synthesized music and a stock voice: "use the same music and same voice as the reference", "just use the actual audio and voice. the song is called numbers." So:
- **Music**: `assets/numbers-bgm.mp3`, the real song, started where the reference starts it.
- **Chant**: `assets/huss-huss-huss.mp3`, the real clip.
- **Narrator**: ElevenLabs "Adam" (the "Roblox rant" voice) at 1.4x with the pitch rising too, copied for free with Chatterbox (`assets/adam_ref.wav`, built by `setup.sh` from public samples). The user heard it and approved it ("ok thats good") and does not want to pay for ElevenLabs. They asked for it a bit more emotive: that is the default in `tts.py` `VOICE` (exaggeration 0.8, cfg 0.3). Copying the voice is outside ElevenLabs' terms; say so once if they plan to monetise.

Blocky characters are original. Never add Roblox logos or copy another creator's avatar, face or script.

"numbers" is a released song, so a platform may mute or claim a post that carries it. Say that once when handing over, and offer the `--no-music` export so the sound can be added inside the app.

## How this user likes to work
- They want zero work on their side. Run everything yourself and hand over finished MP4s.
- When they give a reference video, match it exactly first (audio, voice, speed, look), then improve.
- They judge by how it looks and sounds. A flat, cheap-looking first test was rejected outright, so check stills hard before you show anything.

## Make a new video
`<id>` is one short name used for the story, the video file and the outputs. `PY=.venv/bin/python`, `HF_HUB_DISABLE_TELEMETRY=1`.

1. **Story** `stories/<id>.json` (format and three recipes: [references/stories.md](references/stories.md)).
2. **Voice** `$PY audio/tts.py <id>` reads each line as Adam (at normal speed, then 1.4x), re-reads any line that comes out wrong, and writes `out/<id>/voice.wav` and word times in `src/data/<id>.json`. Give peak lines their own `"exaggeration": 0.9`. About 1 minute per 5 s of speech on 4 cores; takes are cached. The word times are the clock for everything else.
3. **Shots** `src/videos/<id>.ts`: copy the closest of the three, then register it in `src/videos/index.ts`. A shot starts at a word: `w.s(line, word)` (negative counts from the end), `w.beats(line)` for the six chant hits, `w.since(line, t)` for one move per hit. Word numbers refer to the captions in `src/data/<id>.json`, so look there.
4. **Check** `node tools/cues.mjs <id>`, delete `out/<id>/stills`, then `node tools/stills.mjs <id> auto 0.25` and `$PY tools/sheet.py <id> 7 240`. Read `out/<id>/sheet.jpg` and fix everything before rendering.
5. **Sound** `$PY audio/mix.py <id>` then `$PY tools/heard.py out/<id>/mix.wav`. Compare the transcript with the script word by word; re-read a wrong line with `"seed"` in the story.
6. **Picture** `bash tools/render.sh <id>` (run it in the background: about 10 minutes for 30 s of video on 4 cores, no GPU).
7. **Finish** `bash tools/finish.sh <id>` writes `out/final/<id>.mp4`, lists black, frozen or silent stretches and loudness, and writes `out/<id>/motion.jpg` (2 frames a second). Look at it.

`$PY audio/mix.py <id> --no-music` gives a version without the song (narrator, chant, effects), for adding the sound inside TikTok or Reels.

If the shot list, the rig or a story changes after a render, that video has to be rendered again. Compare file times before delivering.

## What makes these work
- The rule is in the first sentence, said as if normal: "In this town, ..." Then "Except me."
- "Huss huss huss, huss huss huss" right after it, with the hero doing their thing: mouth open and one move per hit, a punch-in per hit (automatic). The funny one brings it back at the climax.
- A shot about every second (measured means 0.9 to 1.2 s). Every shot moves a little.
- Something planted early pays off at the end (a phrase, a helmet, a number over a head).
- The last line asks the viewer for something.
- Faces toward the camera, big in frame, above the caption. Expressions change on the word.

## Before you hand over
- Read [references/lessons.md](references/lessons.md) once before building. Each item there was a real defect.
- Say plainly what you did not check. Stills, contact sheets and a transcription are not the same as watching it with sound on.
- For a funny one, search the web for what is current first: brainrot words and trends go stale in weeks.

Before writing a story meant to perform, read [references/trend.md](references/trend.md): the top videos run 60 to 90 s, so go long when the story earns it.

To match a new reference video, measure it as in [references/format.md](references/format.md).
