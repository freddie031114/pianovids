# Story file and recipes

## Format (`stories/<id>.json`)
```json
{
  "title": "...",
  "voice": { "seed": 1 },
  "lines": [
    { "t": "In this town, every kid gets picked up at six.", "gap": 0.3, "captions": ["in this", "town", "every", "kid", "gets", "picked", "up at", "six"] },
    { "t": "Except me.", "gap": 0.28 },
    { "chant": true },
    { "t": "One more. That's what my dad said, every time I missed.", "gap": 0.3 }
  ]
}
```
- `gap` is the pause after the line in seconds. `tempo` on a line changes pace without changing pitch: 0.85 to 0.96 for the heavy lines.
- `voice` overrides `VOICE` in `tts.py` (speed 1.4, exaggeration 0.8, cfg 0.3, temperature 0.7). A line may set its own `"exaggeration"` (0.5 flat, 0.95 very worked up), `"cfg"` or `"temperature"`.
- A line of three words or fewer is read in one breath with the line before it, because a two-word read on its own drifts off the voice. Each line is then cut out of the shared take, so it keeps its own `tempo` and `gap`. `"join": false` reads it alone anyway.
- `"seed": n` asks for a different reading. For a shared read, put it on the first of the lines.
- `word{caption}` shows different caption text for a word: `six{6}`.
- `captions` (optional) fixes how words are grouped on screen, so that shot code word numbers stay put. Without it, very short words are folded into the next one.
- `{ "chant": true }` drops in the real "huss" clip and makes six `HUSS!` captions. `{ "chant": { "gain": 0.4 } }` overrides `CHANT` in `tts.py`.

## Recipes that were built
All three use the same narrator, song and chant; mood comes from the writing, pacing, sets and effects.

**Sad** (`onemore`, 31 s, golden-hour flashbacks, rain). A kid nobody picks up, dribbling through the chant. "One more. That's what my dad said, every time I missed." He was a firefighter and never came back to hear the shot. His crew did the watching. "One more?" then "And somebody finally picked me up." Ends "Call someone you miss."

**Funny** (`aura`, 32 s). Everyone has an aura number; the hero's says ???. Three short fails with a number each (+500, -10,000, -1,000,000), an NPC gag, then one absurd win (puts the phone down for four seconds, sky cracks, infinite aura, mayor). Chant twice. Ends by asking for the viewer's aura.

**Mystery** (`moon`, 28 s, tempo 1.26). Everyone is asleep by nine. At 9:02 the moon opens its eye and takes lights. The hero waves; it waves back; it was only lonely. Ends "Is your light still on?"

Short reels run 28 to 36 s; the best-performing ones run 60 to 90 s ([trend.md](trend.md)). Write short sentences a ten-year-old would say.
