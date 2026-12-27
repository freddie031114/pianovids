# Lessons (each one was a real defect)

## Which voice the trend uses (checked 2026-12-27)
- A local clone (Chatterbox) from 3 s of the narrator scored well on speaker similarity and still sounded wrong to the user. Find the real TTS voice; do not clone, and do not trust a similarity score without the user listening.
- Best match: ElevenLabs "Adam", varispeed about 1.4x (CapCut speed 1.4 with "keep pitch" off; ffmpeg `asetrate` x1.4). Three speaker models ranked it first of the current and older ElevenLabs stock voices and the Microsoft English voices, against the original video (@larpniverse), a copycat and the reference clip. Not proof: the creator never said; TikTok and CapCut voices were not tested; the same sentence has not been generated in Adam yet.
- What worked, and the user approved: Chatterbox copying two public Adam samples at NORMAL speed, then varispeed 1.4x. The first try copied 3 s of already sped-up audio and sounded wrong.
- For more feeling, exaggeration 0.8 with cfg 0.3 gave the widest pitch movement with every word right.
- ElevenLabs "Default" voices expire 2026-12-31 and accounts made from March 2026 do not have them. Whether Adam is one is unclear: the official table does not list him. Check which Adam voice ID the user's account offers. API use needs a paid plan for commercial posting.

## Audio
- Do not replace the reference's sound with something similar. Original music and a stock voice were rejected on sight. Use the real song and chant, and the reference's narrator.
- A clone read of two words ("Except me.") came out in a noticeably different voice. Short lines are read together with the line before.
- Check every line by transcription of the final mix. A take scored as nearly right can still hold a wrong word; re-read it with `"seed"`. Before changing anything, check whether it is the transcriber: it wrote "its eyes" for a clean "its eye" (there was no "s" sound after it), and "they've been" for "they'd been", which is just how the words run together.
- Sung words get misheard under music ("Lock in!" as "lock it"). The real chant clip has no such problem; keep effects out of its way (`mix.py` does).

## Look
- Night lighting turned skin grey and one side of the court black. The `night` set is now warm and bright, and key and rim lights follow the camera.
- Chant and slow-motion shots showed the back of the head. Put the camera on the side the character faces.
- A raised-arms "shooting" pose with the ball out of frame read as "hands up". For the chant, show the hero doing the thing with the prop in view (dribbling: ball on the floor at each shout).
- Captions sit at 60% of the height. A camera aimed at a face's height puts the caption across it: aim lower, so the face rides above centre. Jumps move the face; check the start and the end of the shot.
- With chant cuts 0.4 s apart, a bright flash on each cut washes the picture out. Keep it near 0.15.
- The frame is narrow. At distance `d` the visible half-width is about `tan(fov/2) * d * 0.5625`. A label on a character who walks sideways gets cut off; so does a label near the top. Keep text 10% in from the top (app buttons sit there) and check the last frame of the shot, not only the middle.
- Scene labels like "DAY 1" drifted off screen as the camera pushed in, and "DAY 2" was never visible at all, without anyone noticing in the first set. Use `stickers.pin` for titles that belong to the screen.
- Stills from the middle of each shot miss this. For every label, also check the last frame of its shot.
- A kid "sitting" on a man's shoulders pointed both shoe soles at the camera and hid his face. Use `shoulderRide`.
- A wide mustache on a dark face read as a grey bar. Keep it small and dark, or leave it off.
- A door panel, a phone, raised crowd arms and an NPC's walking arm each covered a face at some point. Look for this on the contact sheet.

## Process
- Render only after a full contact sheet is clean. A late fix costs a whole render again.
- Delete `out/<id>/stills` before making a sheet, or frames from the last version get mixed in.
- One video was rendered before a later fix to the rig and nearly shipped stale. Check file times.
- Remotion props must be JSON: the composition gets the video `id`, not the video object.
- `MeshBasicMaterial` warns if `transparent` is `undefined`; coerce to a boolean.
- Draw faces on a canvas and cache one texture per expression.
- Software GL needs `--gl=swangle` and a long `--timeout`.
