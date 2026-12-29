"""Voice-over (XTTS) and procedural sound design for MarcGravite, fitted to fixed visual slots."""
import wave

from episode import RATE, ROOT, add, lowpass, pluck, run, smooth, whoosh, window


SLUG = 'marc-gravite'

# Story events (seconds) mirrored from src/videos/marc-gravite/Scene3D.tsx.
LET_GO = 5.0
CLOUDS = 13.05
PLANE = 29.6
SPACE_FROM = 37.2
END = 42.4
KEYS = [9.2, 14.0, 19.4, 24.8, 29.6, 35.2, 40.6]


def ambience(length, beats):
    import numpy as np
    rng = np.random.default_rng(61)
    n = int(length * RATE)
    t = np.arange(n) / RATE
    noise = rng.standard_normal(n)
    mix = np.zeros(n)

    # Music: plucked arpeggio, an octave higher in space (thin and lonely).
    music = np.zeros(n)
    chords = [[146.83, 185.0, 220.0, 293.66], [123.47, 146.83, 185.0, 246.94],
              [130.81, 164.81, 196.0, 261.63], [110.0, 146.83, 185.0, 220.0]]
    step = 60 / 120 / 2
    for k, at in enumerate(np.arange(0.3, END - 0.4, step)):
        octave = 4 if at >= SPACE_FROM else 2
        chord = chords[(k // 8) % 4]
        add(music, float(at), pluck(chord[(k * 3) % 4] * octave, 0.6, rng, 0.995), 0.06)
    mix += music * smooth(0, 1.0, t)

    # Street ambiance before LET_GO.
    mix += lowpass(noise, 6) * 0.03 * window(t, 0, LET_GO + 0.5, 0.3)

    # Falling wind between LET_GO and SPACE_FROM.
    mix += lowpass(noise, 4) * window(t, LET_GO, SPACE_FROM, 0.6) * (0.02 + 0.06 * smooth(LET_GO, 30.0, t))

    # Whooshes at specific altitudes.
    add(mix, LET_GO, whoosh(rng, 0.6), 0.25)
    add(mix, CLOUDS - 0.3, whoosh(rng, 0.6), 0.2)

    # Engine sound for the plane.
    mix += window(t, PLANE - 1.5, PLANE + 1.5, 0.8) * (np.sin(2 * np.pi * 80 * t) * 0.04 + lowpass(noise, 3) * 0.06)

    # Key altitudes triggers.
    for at in KEYS:
        add(mix, at, pluck(1174.66, 0.5, rng, 0.993), 0.07)

    duck = np.ones(n)
    for b in beats:
        duck -= 0.65 * window(t, b['start'], b['end'], 0.2)
    mix *= np.clip(duck, 0.35, 1) * smooth(0, 0.2, t) * (1 - smooth(END + 2.0, length, t))
    peak = np.max(np.abs(mix)) or 1
    mix = np.tanh(mix / peak * 1.5) * 0.5
    left = mix
    right = np.concatenate([mix[int(0.004 * RATE):], np.zeros(int(0.004 * RATE))])
    stereo = (np.stack([left, right], axis=1) * 32767).astype('<i2')
    dest = ROOT / 'public' / SLUG / 'ambience.wav'
    with wave.open(str(dest), 'wb') as f:
        f.setnchannels(2)
        f.setsampwidth(2)
        f.setframerate(RATE)
        f.writeframes(stereo.tobytes())
    return f'{SLUG}/ambience.wav'


if __name__ == '__main__':
    run(SLUG, ambience, seed_base=34000, description=__doc__)
