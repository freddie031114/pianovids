"""Transcribe a track with faster-whisper to check what a listener would hear."""
import sys, numpy as np, soundfile as sf
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
m = WhisperModel('small.en', device='cpu', compute_type='int8')
for f in sys.argv[1:]:
    a, sr = sf.read(f, dtype='float32')
    if a.ndim > 1: a = a.mean(1)
    a = resample_poly(a, 16000, sr).astype(np.float32)
    seg, _ = m.transcribe(a, language='en', condition_on_previous_text=False, beam_size=5)
    print('==', f.split('/')[-2], '|', ' '.join(s.text.strip() for s in seg))
