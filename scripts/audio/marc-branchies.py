"""Voice-over (XTTS) and procedural sound design for MarcBranchies, fitted to fixed visual slots."""
import wave

from episode import RATE, ROOT, add, lowpass, pluck, run, smooth, thud, window


SLUG = 'marc-branchies'


# Story events (seconds) mirrored from src/videos/marc-branchies/Scene3D.tsx.
PLUNGE = 4.8
JUMP = 7.2
SPLASH = 8.3
DIVE = 8.9
GILLS_OPEN = 9.4
OXYGEN = 10.8
LITRES = 18.0
BATH = 25.8
HEAVY = 31.0
SWIM = 37.8
COLD = 43.8
HYPO = 51.0
FISH = 57.8
PUNCH = 64.4
END = 69.8


def ambience(length, beats):
    import numpy as np
    rng = np.random.default_rng(75)
    n = int(length * RATE)
    t = np.arange(n) / RATE
    noise = rng.standard_normal(n)
    mix = np.zeros(n)

    under = window(t, 0, PLUNGE, 0.1) + window(t, DIVE, OXYGEN, 0.1) + window(t, LITRES, BATH, 0.2) + window(t, HEAVY, PUNCH, 0.2)

    # Music: a slow, watery plucked line (D minor); muffled (low-passed) underwater.
    music = np.zeros(n)
    chords = [[146.83, 174.61, 220.0, 293.66], [116.54, 146.83, 174.61, 233.08],
              [130.81, 164.81, 196.0, 261.63], [110.0, 138.59, 164.81, 220.0]]
    step = 60 / 88 / 2
    for k, at in enumerate(np.arange(0.3, END - 0.3, step)):
        chord = chords[(k // 8) % 4]
        add(music, at, pluck(chord[(k * 3) % 4] * 2, 0.9, rng, 0.996), 0.05)
        if k % 4 == 0:
            add(music, at, pluck(chord[0] / 2, 1.2, rng, 0.995), 0.11)
    muffled = lowpass(music, 18)
    mix += (music * (1 - under) + muffled * 1.6 * under) * smooth(0, 1.0, t)

    # Underwater: deep rumble, bubbles.
    mix += under * (lowpass(noise, 120) * 0.25 + 0.02 * np.sin(2 * np.pi * 40 * t))
    for at in rng.uniform(0, length, 70):
        if under[min(n - 1, int(at * RATE))] < 0.5:
            continue
        d = np.arange(int(0.08 * RATE)) / RATE
        add(mix, float(at), np.sin(2 * np.pi * (300 + 1400 * d / 0.08) * d) * np.exp(-d * 35), 0.04)
    # Gills: soft rhythmic whoosh, faster when he works harder.
    rate = np.where((t >= LITRES) & (t < BATH), 16, np.where((t >= HEAVY) & (t < COLD), 24, 8)) / (2 * np.pi)
    gill = (0.5 + 0.5 * np.sin(2 * np.pi * np.cumsum(rate) / RATE)) ** 4
    mix += under * gill * lowpass(noise, 25) * 0.06 * smooth(GILLS_OPEN, GILLS_OPEN + 0.5, t + (t < PLUNGE) * 100)

    # The bridge: city, wind, gulls; the jump and the splash.
    city = window(t, PLUNGE, DIVE, 0.1) + window(t, PUNCH, length, 0.3)
    mix += city * (lowpass(noise, 15) * 0.06)
    for at in (PLUNGE + 0.5, PUNCH + 1.0):
        d = np.arange(int(0.5 * RATE)) / RATE
        add(mix, at, np.sin(2 * np.pi * (1800 - 600 * d) * d) * np.sin(np.pi * d / 0.5), 0.03)
    d = np.arange(int(1.0 * RATE)) / RATE
    add(mix, JUMP + 0.1, lowpass(rng.standard_normal(len(d)), 6) * np.sin(np.pi * d / 1.0) * d, 0.08)
    d = np.arange(int(1.2 * RATE)) / RATE
    add(mix, SPLASH, lowpass(rng.standard_normal(len(d)), 3) * np.exp(-d * 4) + np.sin(2 * np.pi * 70 * d) * np.exp(-d * 8), 0.45)

    # Compare cubes: a ping per oxygen dot.
    for i in range(30):
        d = np.arange(int(0.06 * RATE)) / RATE
        add(mix, OXYGEN + 0.8 + i * 2.8 / 30, np.sin(2 * np.pi * 1800 * d) * np.exp(-d * 40), 0.025)
    d = np.arange(int(0.6 * RATE)) / RATE
    add(mix, OXYGEN + 4.2, np.sin(2 * np.pi * 330 * d) * np.exp(-d * 5), 0.06)

    # Bath: running tap.
    tap = window(t, BATH + 0.6, HEAVY - 1.0, 0.2)
    mix += tap * lowpass(noise, 4) * 0.12

    # Heartbeat slowing as he gets cold.
    for at in np.arange(COLD, PUNCH - 0.5, 1.0 + 0.6 * 0):
        slow = float(smooth(COLD, FISH, at))
        add(mix, float(at), thud(rng, 55, 0.18, 0.1), 0.15 * (0.6 + 0.4 * slow))
    # The fish swims by: a little swish.
    d = np.arange(int(0.8 * RATE)) / RATE
    add(mix, FISH + 1.5, lowpass(rng.standard_normal(len(d)), 10) * np.sin(np.pi * d / 0.8), 0.08)

    duck = np.ones(n)
    for b in beats:
        duck -= 0.7 * window(t, b['start'], b['end'], 0.2)
    mix *= np.clip(duck, 0.3, 1) * smooth(0, 0.2, t) * (1 - smooth(min(END + 4.0, length - 0.6), length, t))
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
    run(SLUG, ambience, seed_base=30000, fix_gain=True, description=__doc__)
