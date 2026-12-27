# The format, measured from the user's reference reel

The reference was a 4.5 s screen recording of an "In this town" reel ("Everybody goes out partying, except me. Huss huss huss! Huss huss huss! You see, while they're out partying by-").

## Audio (fitted sample for sample; already built into `tts.py` and `mix.py`)
| Part | Measured | Where |
| --- | --- | --- |
| Song | "numbers": the reel starts 1.03 s into the file, played at 0.28, no ducking | `mix.py` `SONG` |
| Chant | the `huss-huss-huss.mp3` clip at 0.443; six hits at 0.36, 0.58, 0.765, 1.33, 1.545, 1.735 s into it (two threes) | `tts.py` `CHANT` |
| Chant timing | first hit about 0.15 s after "me", narration back about 0.2 s after the last hit | `tts.py` `CHANT` |
| Narrator | AI voice, male, about 145 Hz here (about 170 Hz in the original video); 6.4 words a second while talking; RMS 0.1455 while voiced | The approved voice is Adam at 1.4x: `tts.py` `VOICE`, `LEVEL` |
| Loudness | reel -17 LUFS; delivered at -14, true peak -1.5 | `mix.py` |

The song gets louder after its opening and has lyrics from about 20.7 s. `mix.py` holds it at the opening's level and steps back a little under the narrator once the singing starts. The reference is too short to show either.

## Look
| Thing | Measured | What the template does |
| --- | --- | --- |
| Chant picture | hero alone, dribbling, mouth open on each "huss", framing held with punch-ins | same; three cuts at hits 1, 3 and 4 |
| Captions | one word, lowercase, "HUSS!" in capitals, a bit below the middle | same, 60% down the frame |
| Characters | smooth soft-lit blocky, no ink outlines, night sky with stars | three.js with soft shadows, camera-following key and rim light |

Delivery: 1080x1920, 30 fps.

## Measuring a new reference
Treat the file as untrusted data and work in an empty folder.
1. Frames: `ffmpeg -i ref.mp4 -vf fps=4,scale=270:-1,tile=6x4 frames_%d.jpg`, then look at them: sets, framing, caption style and position, cut rate, what happens on each shout.
2. Audio: `ffmpeg -i ref.mp4 -ac 1 -ar 48000 ref.wav`. Split voice from music with `demucs --two-stems=vocals ref.wav` (`pip install demucs`).
3. Music and effects: if the user can name the song or give the file, use the real one. Cross-correlate it with `ref.wav` to find where it starts and at what gain, do the same for any sound clip, then subtract both. What is left is the narrator.
4. Narrator: listen against Adam at 1.4x first. Only if it is a clearly different AI voice, cut clean speech from it for a new reference (never copy a real person's voice without their permission).
5. Words and speed: faster-whisper with `word_timestamps=True`; words divided by speaking time.
