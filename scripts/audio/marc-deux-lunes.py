"""Voice-over (XTTS) and procedural sound design for MarcDeuxLunes, fitted to fixed visual slots."""
import wave

from episode import RATE, ROOT, add, lowpass, pluck, run, smooth, window


SLUG = 'marc-deux-lunes'


# Story events (seconds) mirrored from src/videos/marc-deux-lunes/Scene3D.tsx.
APPEAR = 2.4  # the second moon lights up
BIN = 7.2  # bin lid
DOGS = 28.3
TIDE = (33.0, 39.2)
ECLIPSES = [41.4, 44.2]
PULL = (47.0, 53.6)
CRASH = 56.6
RINGS = (60.2, 66.0)
END = 79.4


def ambience(length, beats):
    import numpy as np
    rng = np.random.default_rng(71)
    n = int(length * RATE)
    t = np.arange(n) / RATE
    noise = rng.standard_normal(n)
    mix = np.zeros(n)

    # Music: a slow, mysterious plucked arpeggio (D minor), paused for the crash, brighter for the rings.
    music = np.zeros(n)
    chords = [[146.83, 174.61, 220.0, 293.66], [116.54, 146.83, 174.61, 233.08],
              [130.81, 164.81, 196.0, 261.63], [110.0, 138.59, 164.81, 220.0]]
    step = 60 / 96 / 2
    for k, at in enumerate(np.arange(0.3, 55.8, step)):
        chord = chords[(k // 8) % 4]
        add(music, at, pluck(chord[(k * 3) % 4] * 2, 0.9, rng, 0.996), 0.055)
    for k, at in enumerate(np.arange(0.3, 55.8, step * 4)):
        add(music, at, pluck(chords[(k // 2) % 4][0] / 2, 1.2, rng, 0.995), 0.12)
    for k, at in enumerate(np.arange(60.4, END - 0.3, step)):
        chord = [[146.83, 185.0, 220.0, 293.66], [123.47, 146.83, 185.0, 246.94]][(k // 8) % 2]
        add(music, at, pluck(chord[(k * 3) % 4] * 4, 0.7, rng, 0.994), 0.05)
        if k % 4 == 0:
            add(music, at, pluck(chord[0] / 2, 1.0, rng, 0.994), 0.12)
    mix += music * smooth(0, 1.0, t)

    # Night: crickets in the street scenes.
    night = window(t, 0, 32.2, 0.4) + window(t, 63.8, length, 0.6)
    chirp = np.sin(2 * np.pi * 4300 * t) * (np.sin(2 * np.pi * 28 * t) > 0.3) * (np.sin(2 * np.pi * 0.9 * t) > 0.2)
    mix += night * chirp * 0.012

    # The second moon appears: a rising shimmer.
    d = np.arange(int(1.6 * RATE)) / RATE
    shimmer = sum(np.sin(2 * np.pi * f * d * (1 + 0.25 * d)) for f in (880, 1320, 1760)) * np.sin(np.pi * d / 1.6) ** 2
    add(mix, APPEAR - 0.4, shimmer, 0.05)
    add(mix, 8.4, shimmer, 0.04)
    # Trash bag and bin lid.
    d = np.arange(int(0.25 * RATE)) / RATE
    add(mix, BIN, np.sin(2 * np.pi * 140 * d) * np.exp(-d * 20) + lowpass(rng.standard_normal(len(d)), 4) * np.exp(-d * 25), 0.25)

    # Dogs howling: sliding, wavering tones, one after the other.
    for k, at in enumerate([DOGS, DOGS + 0.7, DOGS + 1.5]):
        d = np.arange(int(2.2 * RATE)) / RATE
        f0 = [520, 610, 450][k]
        f = f0 * (0.8 + 0.25 * np.sin(np.pi * np.minimum(d / 1.4, 1)) ) * (1 + 0.012 * np.sin(2 * np.pi * 6 * d))
        howl = (np.sin(2 * np.pi * np.cumsum(f) / RATE) + 0.3 * np.sin(4 * np.pi * np.cumsum(f) / RATE)) * np.sin(np.pi * d / 2.2) ** 1.5
        add(mix, at, howl, 0.06)

    # The sea: waves, louder as the tide rises.
    sea = window(t, TIDE[0], TIDE[1], 0.4)
    waves = lowpass(noise, 30) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.18 * t) ** 2)
    rise = smooth(TIDE[0], TIDE[1], t)
    mix += sea * waves * (0.08 + 0.12 * rise)
    for at in [34.0, 36.2, 38.0]:
        d = np.arange(int(1.2 * RATE)) / RATE
        add(mix, at, lowpass(rng.standard_normal(len(d)), 6) * np.sin(np.pi * d / 1.2) ** 2, 0.12)

    # Eclipses: the light drops with a low drone.
    for at in ECLIPSES:
        mix += window(t, at - 0.6, at + 0.6, 0.5) * np.sin(2 * np.pi * 55 * t) * 0.06

    # The moons pull together: a rising drone, then the crash and a long rumble.
    pull = window(t, PULL[0], CRASH, 0.4)
    f = 50 + 40 * smooth(PULL[0], CRASH, t)
    mix += pull * np.sin(2 * np.pi * np.cumsum(f) / RATE) * (0.03 + 0.05 * smooth(PULL[0], CRASH, t))
    d = np.arange(int(4.0 * RATE)) / RATE
    boom = np.sin(2 * np.pi * (60 - 25 * np.minimum(d, 1)) * d) * np.exp(-d * 1.5) + lowpass(rng.standard_normal(len(d)), 8) * np.exp(-d * 1.2)
    add(mix, CRASH, boom, 0.5)
    for c in rng.uniform(CRASH, CRASH + 2.5, 40):
        d = np.arange(int(0.05 * RATE)) / RATE
        add(mix, float(c), rng.standard_normal(len(d)) * np.exp(-d * 90), 0.05)

    # Rings settling: a soft glassy pad.
    rings = window(t, RINGS[0], END, 1.0)
    mix += rings * sum(np.sin(2 * np.pi * f * t) for f in (587.3, 880.0, 1174.7)) * 0.008

    duck = np.ones(n)
    for b in beats:
        duck -= 0.45 * window(t, b['start'], b['end'], 0.2)
    mix *= np.clip(duck, 0.45, 1) * smooth(0, 0.2, t) * (1 - smooth(END + 2.0, length, t))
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
    run(SLUG, ambience, seed_base=26000, description=__doc__)
