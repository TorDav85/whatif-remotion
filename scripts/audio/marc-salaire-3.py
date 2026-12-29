"""Voice-over (XTTS) and procedural sound design for MarcSalaire3, fitted to fixed visual slots."""
import wave

from episode import RATE, ROOT, add, lowpass, pluck, run, smooth, window


SLUG = 'marc-salaire-3'


# Story events (seconds) mirrored from src/videos/marc-salaire-3/Scene3D.tsx.
CHAIR = (5.4, 7.6)
REVEAL = 7.6
LOTO = 15.6
PAYS = [22.2, 23.0, 23.8, 24.6, 25.4, 26.2]
CURTAIN = (47.6, 49.4)
RUN = (58.6, 61.6)
END = 76.4


def ambience(length, beats):
    import numpy as np
    rng = np.random.default_rng(83)
    n = int(length * RATE)
    t = np.arange(n) / RATE
    noise = rng.standard_normal(n)
    mix = np.zeros(n)

    # Tense drone until the reveal, then a bouncy comic tune for the rest.
    drone = np.sin(2 * np.pi * 55 * t) + 0.5 * np.sin(2 * np.pi * 65.41 * t)
    mix += drone * window(t, 0.0, REVEAL, 0.4) * 0.05
    chords = [[130.81, 164.81, 196.0, 261.63], [174.61, 220.0, 261.63, 349.23],
              [196.0, 246.94, 293.66, 392.0], [130.81, 164.81, 196.0, 261.63]]
    step = 60 / 120 / 2
    for k, at in enumerate(np.arange(REVEAL + 0.6, END - 0.2, step)):
        if RUN[0] < at < RUN[1]:
            continue
        chord = chords[(k // 8) % 4]
        add(mix, at, pluck(chord[(k * 3) % 4] * 2, 0.6, rng, 0.99), 0.055)
        if k % 2 == 0:
            add(mix, at, pluck(chord[0] / 2, 0.8, rng, 0.993), 0.12)

    # The chair turns, then a comic "ta-da" sting and a record scratch on the reveal.
    d = np.arange(int((CHAIR[1] - CHAIR[0]) * RATE)) / RATE
    add(mix, CHAIR[0], np.sin(2 * np.pi * np.cumsum(150 + 40 * np.sin(2 * np.pi * 1.5 * d)) / RATE) * np.sin(np.pi * d / d[-1]) * 0.6, 0.06)
    d = np.arange(int(0.35 * RATE)) / RATE
    add(mix, REVEAL, np.sin(2 * np.pi * np.cumsum(900 - 2200 * d) / RATE) * np.exp(-d * 5) + 0.4 * rng.standard_normal(len(d)) * np.exp(-d * 10), 0.15)
    for i, hz in enumerate([523.25, 659.25, 783.99]):
        add(mix, REVEAL + 0.4 + 0.12 * i, pluck(hz, 0.7, rng, 0.99), 0.14)
    # Flashback swooshes.
    for at in [10.6, 12.6]:
        d = np.arange(int(0.6 * RATE)) / RATE
        add(mix, at, lowpass(rng.standard_normal(len(d)), 5) * np.sin(np.pi * d / 0.6) ** 2, 0.15)
    # Lottery jackpot bells, then bank "ka-chings" for the monthly payments.
    for i in range(10):
        d = np.arange(int(0.4 * RATE)) / RATE
        add(mix, LOTO + 0.08 * i, np.sin(2 * np.pi * (1800 + 200 * (i % 3)) * d) * np.exp(-d * 10), 0.06)
    for at in PAYS:
        for off, hz in [(0.0, 1318.5), (0.09, 1760.0)]:
            d = np.arange(int(0.4 * RATE)) / RATE
            add(mix, at + off, np.sin(2 * np.pi * hz * d) * np.exp(-d * 9), 0.1)
    # Curtain opening, then the pizza oven roaring.
    d = np.arange(int((CURTAIN[1] - CURTAIN[0]) * RATE)) / RATE
    add(mix, CURTAIN[0], lowpass(rng.standard_normal(len(d)), 4) * np.sin(np.pi * d / d[-1]), 0.1)
    oven = window(t, CURTAIN[1], RUN[1], 0.5)
    mix += oven * (lowpass(noise, 8) * 0.06 + np.sin(2 * np.pi * 70 * t) * 0.02)
    # Marc runs: fast cartoon footsteps and a "zoom" whoosh.
    for at in np.arange(RUN[0] + 0.1, RUN[1], 0.11):
        d = np.arange(int(0.04 * RATE)) / RATE
        add(mix, float(at), np.sin(2 * np.pi * 160 * d) * np.exp(-d * 80), 0.18)
    d = np.arange(int(0.8 * RATE)) / RATE
    add(mix, RUN[0] + 0.8, np.sin(2 * np.pi * np.cumsum(400 + 1600 * d) / RATE) * np.sin(np.pi * d / 0.8) ** 2, 0.08)

    duck = np.ones(n)
    for b in beats:
        duck -= 0.45 * window(t, b['start'], b['end'], 0.2)
    mix *= np.clip(duck, 0.45, 1) * smooth(0, 0.15, t) * (1 - smooth(length - 1.0, length, t))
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
    run(SLUG, ambience, seed_base=22000, description=__doc__)
