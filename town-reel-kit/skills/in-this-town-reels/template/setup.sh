#!/usr/bin/env bash
# One-time setup: Node packages, the caption font, the song and chant, the voice reference and the Python tools.
set -e
cd "$(dirname "$0")"
if [ -f package-lock.json ]; then npm ci; else npm install; fi
mkdir -p public/fonts assets
cp node_modules/@expo-google-fonts/nunito/Nunito_900Black.ttf public/fonts/Nunito-Black.ttf   # SIL OFL
# The trend's song and chant clip, from the public roblox-reels plugin.
if [ ! -f assets/numbers-bgm.mp3 ] || [ ! -f assets/huss-huss-huss.mp3 ]; then
  tmp=$(mktemp -d)
  git clone -q --depth 1 https://github.com/playlikemen/roblox-reels-skill "$tmp"
  cp "$tmp"/skills/roblox-reels/assets/audio/{numbers-bgm.mp3,huss-huss-huss.mp3} assets/
  rm -rf "$tmp"
fi
# Chatterbox (MIT) pins torch 2.6, which needs Python 3.10 to 3.12.
PYBIN=""
for c in python3.12 python3.11 python3.10 python3 python; do
  if command -v "$c" >/dev/null && "$c" -c 'import sys; sys.exit(not (3, 10) <= sys.version_info[:2] < (3, 13))'; then PYBIN="$c"; break; fi
done
if [ -n "$PYBIN" ]; then "$PYBIN" -m venv --clear .venv
elif command -v uv >/dev/null; then uv venv --seed --clear -p 3.12 .venv
else echo "Install Python 3.12 (or uv) first."; exit 1
fi
PIP=.venv/bin/pip; [ -x "$PIP" ] || PIP=.venv/Scripts/pip.exe   # Windows venvs use Scripts/
$PIP install -q torch==2.6.0 torchaudio==2.6.0 --index-url https://download.pytorch.org/whl/cpu
$PIP install -q chatterbox-tts==0.1.7 "setuptools<81" faster-whisper==1.2.1 soundfile scipy pillow
# No system ffmpeg? Use the static build from PyPI, linked into the venv (the scripts put the venv on PATH).
BIN=.venv/bin; [ -d "$BIN" ] || BIN=.venv/Scripts
if ! command -v ffmpeg >/dev/null; then
  $PIP install -q imageio-ffmpeg
  PY="$BIN/python"; [ -x "$PY" ] || PY="$BIN/python.exe"
  EXE=ffmpeg; [ "$BIN" = .venv/Scripts ] && EXE=ffmpeg.exe
  cp "$("$PY" -c 'import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())')" "$BIN/$EXE"
  export PATH="$PWD/$BIN:$PATH"
fi
# The voice reference: two public samples of "Adam", joined at normal speed.
if [ ! -f assets/adam_ref.wav ]; then
  tmp=$(mktemp -d)
  curl -fsSL -o "$tmp/a.mp3" https://augie-background-music.s3.amazonaws.com/voices/Adam.mp3
  curl -fsSL -o "$tmp/b.mp3" https://storage.googleapis.com/eleven-public-prod/premade/voices/pNInz6obpgDQGcFmaJgB/d6905d7a-dd26-4187-bfff-1bd3a5ea7cac.mp3 || cp "$tmp/a.mp3" "$tmp/b.mp3"  # that sample may be retired
  ffmpeg -v error -y -i "$tmp/a.mp3" -i "$tmp/b.mp3" -filter_complex "[0:a]aresample=24000[a];[1:a]aresample=24000[b];[a][b]concat=n=2:v=0:a=1" -ac 1 assets/adam_ref.wav
  rm -rf "$tmp"
fi
echo "Ready. Next: PY=.venv/bin/python (Windows: .venv/Scripts/python.exe). The first narration downloads about 4 GB of models."
