"""Voice-over and procedural sound design for PouleOeuf (holo style, TikTok cut), fitted to fixed visual slots.

Two voice engines:
  --engine xtts     (default) XTTS v2 with a voice profile, like the other Marc episodes (needs .venv + voice-samples).
  --engine windows  the French Windows voice (Microsoft Hortense, System.Speech) — a stand-in when XTTS is not set up.
Both go through the same cleaning, slot fitting (≤ ×1.3) and loudness steps, and write voice.json + captions.json
(captions timed proportionally to the text when Whisper is not run; `npm run captions -- poule-oeuf` replaces them).
"""
import wave

from episode import RATE, ROOT, add, lowpass, pluck, run, smooth, tone, window


SLUG = 'poule-oeuf'


# Story events (seconds) mirrored from src/videos/poule-oeuf/Scene3D.tsx.
HOOK_PUSH = 1.8
YOLK = 3.9
OVULATE = 4.6
TRACK = 6.2
WHITE = 8.3
WIDE = 10.6
MEMBR = 12.9
SHELL = 16.5
BONES = 19.0
LAID = 22.7
EXIT = (23.0, 23.6)
NEST_HIT = 24.1
NEXT = 24.8
END = 27.1
CUTS = [HOOK_PUSH, YOLK, TRACK, WHITE, WIDE, MEMBR, SHELL, BONES, LAID, NEXT, END]


def cluck(rng, length=0.12, f0=520):
    import numpy as np
    d = np.arange(int(length * RATE)) / RATE
    f = f0 * (1 + 0.5 * np.exp(-d * 30))
    body = np.sign(np.sin(2 * np.pi * np.cumsum(f) / RATE)) * 0.5 + np.sin(2 * np.pi * np.cumsum(f * 2) / RATE) * 0.5
    return body * np.exp(-d * 25) * lowpass(np.abs(rng.standard_normal(len(d))), 4)


def ambience(length, beats):
    """Bright, rhythmic bed for a fast cut: plucked loop at 112 bpm, heartbeat, clucks, plops, crystal sparkles."""
    import numpy as np
    rng = np.random.default_rng(83)
    n = int(length * RATE)
    t = np.arange(n) / RATE
    mono = np.zeros(n)

    # Music: plucked loop, steady pulse from the first frame (no silent intro).
    step = 60 / 112 / 2
    chords = [[261.63, 329.63, 392.0, 523.25], [220.0, 261.63, 329.63, 440.0], [174.61, 220.0, 261.63, 349.23], [196.0, 246.94, 293.66, 392.0]]
    for k, at in enumerate(np.arange(0.0, END + 3.6, step)):
        ch = chords[(k // 8) % 4]
        add(mono, at, pluck(ch[(k * 3) % 4] * 2, 0.5, rng, 0.994), 0.05)
        if k % 2 == 0:
            add(mono, at, pluck(ch[0] / 2, 0.9, rng, 0.995), 0.08)
        if k % 4 == 2:
            d = np.arange(int(0.04 * RATE)) / RATE
            add(mono, at, rng.standard_normal(len(d)) * np.exp(-d * 120), 0.03)
    # Heartbeat (lub-dub) under the x-ray.
    for at in np.arange(0.2, END, 60 / 72):
        add(mono, at, tone(55, 0.18, 22), 0.12)
        add(mono, at + 0.16, tone(48, 0.15, 25), 0.08)
    # Cut ticks.
    for at in CUTS:
        add(mono, at, tone(2400, 0.03, 90), 0.04)
    # Clucks at the start and at the end.
    for at in (0.05, 0.3, 0.5, END + 0.4, END + 0.6):
        add(mono, at, cluck(rng, f0=rng.uniform(480, 600)), 0.07)
    # Ovulation plops.
    for at in (OVULATE, NEXT + 0.2):
        d = np.arange(int(0.2 * RATE)) / RATE
        add(mono, at, np.sin(2 * np.pi * (180 + 900 * np.exp(-d * 25)) * d) * np.exp(-d * 14), 0.18)
    # White: soft swirl while the egg spins.
    mono += np.sin(2 * np.pi * np.cumsum(300 + 120 * np.sin(2 * np.pi * 1.6 * t)) / RATE) * window(t, WHITE + 0.2, MEMBR - 0.3, 0.3) * 0.02
    # Membranes: two stretchy blips.
    for at in (MEMBR + 0.6, MEMBR + 1.4):
        d = np.arange(int(0.25 * RATE)) / RATE
        add(mono, at, np.sin(2 * np.pi * (400 + 500 * d / 0.25) * d) * np.exp(-d * 10), 0.05)
    # Shell: crystal sparkles.
    for at in np.sort(rng.uniform(SHELL + 0.4, LAID - 0.4, 40)):
        add(mono, float(at), tone(rng.uniform(2200, 3600), 0.12, 30), 0.025)
    # Bones: calcium flow hum.
    mono += np.sin(2 * np.pi * 110 * t) * (0.5 + 0.5 * np.sin(2 * np.pi * 6 * t)) * window(t, BONES, LAID - 0.6, 0.3) * 0.02
    # Laid: slide, soft tock in the nest, a ding.
    d = np.arange(int(0.5 * RATE)) / RATE
    add(mono, EXIT[0], np.sin(2 * np.pi * (600 - 400 * d / 0.5) * d) * np.exp(-d * 6), 0.04)
    add(mono, NEST_HIT, tone(320, 0.2, 30) + 0.5 * np.pad(tone(900, 0.08, 60), (0, int(0.12 * RATE))), 0.18)
    add(mono, NEST_HIT + 0.15, tone(1320, 0.6, 6) + 0.5 * tone(1980, 0.6, 8), 0.06)
    # Question chime.
    add(mono, END + 0.2, tone(880, 0.8, 5) + 0.4 * tone(1760, 0.8, 7), 0.06)

    duck = np.ones(n)
    for b in beats:
        duck -= 0.5 * window(t, b['start'], b['end'], 0.15)
    mono *= np.clip(duck, 0.45, 1) * (1 - smooth(length - 0.8, length, t))
    peak = np.max(np.abs(mono)) or 1
    mono = np.tanh(mono / peak * 1.4) * 0.5
    right = np.concatenate([mono[int(0.004 * RATE):], np.zeros(int(0.004 * RATE))])
    pcm = (np.stack([mono, right], 1) * 32767).astype('<i2')
    dest = ROOT / 'public' / SLUG / 'ambience.wav'
    with wave.open(str(dest), 'wb') as f:
        f.setnchannels(2)
        f.setsampwidth(2)
        f.setframerate(RATE)
        f.writeframes(pcm.tobytes())
    return f'{SLUG}/ambience.wav'


if __name__ == '__main__':
    run(SLUG, ambience, seed_base=63000, fix_gain=True, engines=True, description=__doc__)
