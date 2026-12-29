"""Voice-over (XTTS) and procedural sound design for MarcNoix, fitted to fixed visual slots."""
import wave

from episode import RATE, ROOT, add, lowpass, pluck, run, smooth, thud, window


SLUG = 'marc-noix'


# Story events (seconds) mirrored from src/videos/marc-noix/Scene3D.tsx.
SHRINK = (1.0, 3.4)
SKULL = 4.8
WALNUT = 6.2
NEURONS = 11.0
CULL = (13.4, 15.6)
WORDS = 17.8
LOST = 20.4
BALANCE = 24.4
FALL = 28.6
CROW = 30.8
HOOK_TOOL = 32.6
LOOK = 34.6
DENSE = 37.8
CASE = 44.4
VENTRICLES = (46.2, 48.4)
FAMILY = 52.4
TIME = 58.4
PUNCH = 64.0
END = 66.4


def ambience(length, beats):
    import numpy as np
    rng = np.random.default_rng(74)
    n = int(length * RATE)
    t = np.arange(n) / RATE
    noise = rng.standard_normal(n)
    mix = np.zeros(n)

    # Music: a curious, light plucked pattern (E minor), brighter for the crow and the family.
    music = np.zeros(n)
    chords = [[164.81, 196.0, 246.94, 329.63], [130.81, 164.81, 196.0, 261.63],
              [146.83, 185.0, 220.0, 293.66], [123.47, 155.56, 185.0, 246.94]]
    bright = [[196.0, 246.94, 293.66, 392.0], [146.83, 185.0, 220.0, 293.66]]
    step = 60 / 100 / 2
    for k, at in enumerate(np.arange(0.3, END - 0.3, step)):
        happy = CROW <= at < CASE or FAMILY <= at < TIME or at >= PUNCH
        chord = bright[(k // 8) % 2] if happy else chords[(k // 8) % 4]
        add(music, at, pluck(chord[(k * 3) % 4] * 2, 0.7, rng, 0.995), 0.05)
        if k % 4 == 0:
            add(music, at, pluck(chord[0] / 2, 1.1, rng, 0.995), 0.11)
    mix += music * smooth(0, 1.0, t)

    # Shrinking: a falling, squeezing tone; then fluid bubbles while it floats.
    d = np.arange(int(2.4 * RATE)) / RATE
    add(mix, SHRINK[0], np.sin(2 * np.pi * np.cumsum(600 * np.exp(-d * 1.2) + 80) / RATE) * np.sin(np.pi * d / 2.4), 0.06)
    for at in rng.uniform(SKULL, NEURONS - 0.3, 10):
        d = np.arange(int(0.12 * RATE)) / RATE
        add(mix, float(at), np.sin(2 * np.pi * (500 + 900 * d) * d) * np.exp(-d * 30), 0.04)
    d = np.arange(int(0.3 * RATE)) / RATE
    add(mix, WALNUT, np.sin(2 * np.pi * 880 * d) * np.exp(-d * 12), 0.05)

    # Neurons going dark: little falling blips.
    for at in np.linspace(CULL[0], CULL[1], 18):
        d = np.arange(int(0.08 * RATE)) / RATE
        add(mix, float(at), np.sin(2 * np.pi * (1600 - 4000 * d) * d) * np.exp(-d * 40), 0.035)

    # Living room tone; the lost-word "hmm"; wobble and fall.
    room = window(t, WORDS, CROW, 0.3) + window(t, FAMILY, length, 0.3)
    mix += room * lowpass(noise, 60) * 0.03
    d = np.arange(int(0.6 * RATE)) / RATE
    add(mix, LOST + 0.6, np.sin(2 * np.pi * (440 - 120 * d) * d) * np.sin(np.pi * d / 0.6), 0.05)
    wob = window(t, BALANCE, FALL, 0.3) * np.sin(2 * np.pi * 70 * t) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.5 * t))
    mix += wob * 0.03
    add(mix, FALL + 0.4, thud(rng, 70, 0.7, 1.0), 0.4)

    # Outside: birds, wind; caws for the crow.
    out = window(t, CROW, DENSE, 0.3)
    mix += out * lowpass(noise, 20) * 0.04
    for at in (CROW + 0.6, LOOK + 0.2, LOOK + 0.7):
        d = np.arange(int(0.35 * RATE)) / RATE
        f = 520 + 120 * np.sin(np.pi * d / 0.35)
        caw = np.sign(np.sin(2 * np.pi * np.cumsum(f) / RATE)) * lowpass(np.abs(rng.standard_normal(len(d))), 3) * np.sin(np.pi * d / 0.35)
        add(mix, at, caw, 0.06)
    d = np.arange(int(0.15 * RATE)) / RATE
    add(mix, HOOK_TOOL, rng.standard_normal(len(d)) * np.exp(-d * 30), 0.06)
    # Punch: the crow at the window.
    d = np.arange(int(0.35 * RATE)) / RATE
    caw = np.sign(np.sin(2 * np.pi * 560 * d)) * np.sin(np.pi * d / 0.35)
    add(mix, PUNCH + 0.3, caw, 0.05)

    # Dense cubes: sparkles filling up.
    for at in np.linspace(DENSE + 0.6, DENSE + 2.4, 16):
        d = np.arange(int(0.1 * RATE)) / RATE
        add(mix, float(at), np.sin(2 * np.pi * rng.uniform(1500, 2600) * d) * np.exp(-d * 30), 0.03)

    # MRI: the machine's knocking rhythm.
    mri = window(t, CASE, FAMILY, 0.2)
    knock = (np.sin(2 * np.pi * 6 * t) > 0.9) * np.sin(2 * np.pi * 900 * t)
    mix += mri * knock * 0.04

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
    run(SLUG, ambience, seed_base=29000, fix_gain=True, description=__doc__)
