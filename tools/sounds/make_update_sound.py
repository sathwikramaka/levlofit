# The Levlofit update sound (owner request 2026-12-01: a sound users know means "a new version is out").
# The logo's own motion: the bubble drops into the L, bounces once and lands (a falling glide, a soft low thump, a
# smaller second drop), then three bell notes climb a fifth and an octave (G5, D6, G6), the last ringing over a soft
# G4. Unlike the reminder chime (levlo_chime), which only rises, this one falls first. 1.5 s, mono, 44.1 kHz, 16-bit,
# peak -3 dBFS. Python standard library only:  python tools/sounds/make_update_sound.py
import math
import struct
import sys
import wave

RATE = 44100
LENGTH = 1.5
OUT = sys.argv[1] if len(sys.argv) > 1 else 'app/android/app/src/main/res/raw/levlo_update.wav'

n = int(RATE * LENGTH)
buf = [0.0] * n


def glide(start, f0, f1, glide_s, decay, gain):
    """A sine whose pitch moves f0 -> f1 over glide_s, its phase summed sample by sample (no jumps)."""
    a, phase = int(start * RATE), 0.0
    for i in range(int((glide_s + 6 * decay) * RATE)):
        t = i / RATE
        f = f0 + (f1 - f0) * min(t / glide_s, 1.0)
        phase += 2 * math.pi * f / RATE
        env = min(t / 0.003, 1.0) * math.exp(-t / decay)
        if a + i < n:
            buf[a + i] += gain * env * math.sin(phase)


def bell(start, freq, decay, gain):
    """A soft bell: the fundamental, two quiet harmonics and one inharmonic partial for shimmer."""
    a = int(start * RATE)
    partials = ((1.0, 1.0), (2.0, 0.22), (3.0, 0.07), (2.76, 0.05))
    for i in range(n - a):
        t = i / RATE
        env = min(t / 0.004, 1.0) * math.exp(-t / decay)
        buf[a + i] += gain * env * sum(p * math.sin(2 * math.pi * freq * k * t) for k, p in partials)


glide(0.00, 1300, 640, 0.085, 0.040, 0.50)   # the drop
glide(0.085, 190, 150, 0.05, 0.030, 0.45)    # it lands: a soft low thump
glide(0.15, 900, 640, 0.05, 0.030, 0.22)     # one smaller bounce
bell(0.26, 783.99, 0.26, 0.40)               # G5
bell(0.36, 1174.66, 0.28, 0.34)              # D6
bell(0.46, 1567.98, 0.55, 0.40)              # G6, rings out
bell(0.46, 392.00, 0.45, 0.15)               # G4 body under it

fade = int(0.12 * RATE)
for i in range(fade):
    buf[n - fade + i] *= 1 - i / fade
peak = max(abs(x) for x in buf)
scale = (10 ** (-3 / 20)) / peak
with wave.open(OUT, 'wb') as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(RATE)
    w.writeframes(b''.join(struct.pack('<h', int(max(-1, min(1, x * scale)) * 32767)) for x in buf))
print('wrote', OUT, f'{LENGTH} s')
