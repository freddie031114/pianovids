#!/usr/bin/env bash
# Join picture + mix, then check the result: tools/finish.sh <id>
set -e
cd "$(dirname "$0")/.."
PATH="$PWD/.venv/bin:$PWD/.venv/Scripts:$PATH"
id="$1"; out="out/$id"; mkdir -p out/final
ffmpeg -y -v error -i "$out/picture.mp4" -i "$out/mix.wav" -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart "out/final/$id.mp4"
echo "== $id"
if command -v ffprobe >/dev/null; then ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate:format=duration,size -of compact=p=0 "out/final/$id.mp4"
else ffmpeg -hide_banner -i "out/final/$id.mp4" 2>&1 | grep -E "Duration|Stream" || true; fi
ffmpeg -hide_banner -nostats -i "out/final/$id.mp4" -vf "blackdetect=d=0.15:pix_th=0.08,freezedetect=n=0.001:d=0.7" -af "silencedetect=n=-45dB:d=0.8,ebur128=peak=true:framelog=quiet" -f null - 2>&1 |
  grep -E "black_start|freeze_start|freeze_duration|silence_start|silence_duration|    I:|    Peak:" || true
ffmpeg -y -v error -i "out/final/$id.mp4" -vf "fps=2,scale=135:240,tile=12x6" -frames:v 1 "$out/motion.jpg"
