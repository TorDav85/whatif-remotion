"""Voice-over (XTTS) and procedural sound design for MarcNoir, fitted to fixed visual slots."""
import wave

from episode import RATE, ROOT, add, lowpass, pluck, run, smooth, thud, window


SLUG = 'marc-noir'


# Story events (seconds) mirrored from src/videos/marc-noir/Scene3D.tsx.
HOOK_DAY = 2.4
NIGHT = 4.8
POWER_OFF = 5.4
BUMP = 7.4
VIEW_MARC = 8.3
PHONE = 10.8
TORCH = 11.5
SHINE = 12.2
SCREAM = 12.9
EYE = 16.4
EYE_MARC = 19.4
RODS = 23.6
RODS_MARC = 26.9
GRAY = 30.6
GRAY_POV = 33.2
BLUR = 36.6
BLUR_POV = 39.2
DAWN = 42.4
DAZZLE = 49.2
DAZZLE_POV = 51.0
DAZZLE_BACK = 53.4
GLASSES = 56.0
OWL = 61.8
OWL_NIGHT = 64.2
HOOT = 65.1
PUNCH = 67.0
CURTAIN = (67.6, 69.2)
END = 70.4


def shimmer(rng, length=1.4, down=True):
    """Glassy sparkle (eyeshine, mirror)."""
    import numpy as np
    d = np.arange(int(length * RATE)) / RATE
    k = -0.35 if down else 0.35
    return sum(np.sin(2 * np.pi * f * d * (1 + k * d)) for f in (1320, 1760, 2640)) * np.sin(np.pi * d / length) ** 2


def chirp(rng, at, track):
    """A small bird: two or three quick falling whistles."""
    import numpy as np
    for k in range(int(rng.integers(2, 4))):
        d = np.arange(int(0.09 * RATE)) / RATE
        f0 = rng.uniform(3200, 4200)
        add(track, at + k * 0.12, np.sin(2 * np.pi * np.cumsum(f0 - 9000 * d) / RATE) * np.sin(np.pi * d / 0.09), 0.035)


def hoot(at, track):
    """Owl: hoo... hoo-hoo, a soft low whistle."""
    import numpy as np
    for off, length in ((0.0, 0.45), (0.7, 0.2), (0.95, 0.5)):
        d = np.arange(int(length * RATE)) / RATE
        f = 390 - 25 * d / length
        add(track, at + off, np.sin(2 * np.pi * np.cumsum(f) / RATE) * np.sin(np.pi * d / length) ** 1.5, 0.12)


def ambience(length, beats):
    import numpy as np
    rng = np.random.default_rng(91)
    n = int(length * RATE)
    t = np.arange(n) / RATE
    noise = rng.standard_normal(n)
    mix = np.zeros(n)

    # Music: a slow nocturnal plucked line (D minor), muted in the glare.
    music = np.zeros(n)
    chords = [[146.83, 174.61, 220.0, 293.66], [116.54, 146.83, 174.61, 233.08],
              [130.81, 164.81, 196.0, 261.63], [110.0, 138.59, 164.81, 220.0]]
    step = 60 / 92 / 2
    for k, at in enumerate(np.arange(0.3, END - 0.3, step)):
        if DAZZLE_POV < at < DAZZLE_BACK + 0.5:
            continue
        chord = chords[(k // 8) % 4]
        if k % 2 == 0:
            add(music, at, pluck(chord[(k * 3) % 4] * 2, 0.9, rng, 0.996), 0.05)
        if k % 4 == 0:
            add(music, at, pluck(chord[0] / 2, 1.3, rng, 0.996), 0.1)
    mix += music * smooth(0, 1.0, t)

    # Room tone at night, street hum by day, crickets at night outside.
    room = window(t, 0, HOOK_DAY, 0.2) + window(t, NIGHT, EYE, 0.3) + window(t, GRAY, DAWN, 0.3) + window(t, OWL, OWL_NIGHT, 0.3) + window(t, PUNCH, length, 0.3)
    mix += room * lowpass(noise, 80) * 0.025
    street = window(t, HOOK_DAY, NIGHT, 0.2) + window(t, DAWN + 3, OWL, 0.5)
    mix += street * (lowpass(noise, 25) * 0.06 + 0.01 * np.sin(2 * np.pi * 70 * t))
    crickets = window(t, OWL_NIGHT, PUNCH, 0.3) * (np.sin(2 * np.pi * 4.5 * t) > 0.3) * np.sin(2 * np.pi * 4300 * t)
    mix += crickets * 0.012

    # Lamp hum, power cut clunk.
    mix += window(t, NIGHT, POWER_OFF, 0.05) * np.sin(2 * np.pi * 100 * t) * 0.012
    add(mix, POWER_OFF, thud(rng, 140, 0.25, 0.6), 0.3)
    # Julien bumps the coffee table: thud and rattling cup.
    add(mix, BUMP, thud(rng, 95, 0.5), 0.35)
    for c in rng.uniform(BUMP + 0.05, BUMP + 0.4, 6):
        d = np.arange(int(0.05 * RATE)) / RATE
        add(mix, float(c), np.sin(2 * np.pi * rng.uniform(1800, 2600) * d) * np.exp(-d * 60), 0.05)
    # Torch click, eyeshine sparkle, Julien's scream (rising squeak).
    d = np.arange(int(0.03 * RATE)) / RATE
    add(mix, TORCH, rng.standard_normal(len(d)) * np.exp(-d * 120), 0.2)
    add(mix, SHINE, shimmer(rng, 1.2, down=False), 0.06)
    d = np.arange(int(0.45 * RATE)) / RATE
    add(mix, SCREAM, np.sin(2 * np.pi * np.cumsum(500 + 900 * d) / RATE) * np.sin(np.pi * d / 0.45), 0.06)

    # The eye: rays travelling, ping on the retina, a second (mirrored) ping in Marc's eye.
    for at in (EYE + 0.6, EYE_MARC + 0.5):
        d = np.arange(int(1.8 * RATE)) / RATE
        add(mix, at, np.sin(2 * np.pi * (300 + 200 * d) * d) * np.sin(np.pi * d / 1.8) ** 2, 0.035)
    d = np.arange(int(0.8 * RATE)) / RATE
    add(mix, EYE + 0.6 + 8.23 / 4.5, np.sin(2 * np.pi * 1568 * d) * np.exp(-d * 6), 0.06)
    add(mix, EYE_MARC + 0.5 + 8.23 / 4.5, np.sin(2 * np.pi * 1568 * d) * np.exp(-d * 6), 0.06)
    add(mix, EYE_MARC + 0.5 + 10.0 / 4.5, np.sin(2 * np.pi * 2093 * d) * np.exp(-d * 6), 0.06)
    # Cones turning into rods: a soft swish.
    add(mix, RODS_MARC, shimmer(rng, 1.4), 0.05)

    # Phone buzz before he squints at it.
    for k in range(2):
        d = np.arange(int(0.25 * RATE)) / RATE
        add(mix, BLUR + 0.3 + k * 0.4, np.sin(2 * np.pi * 180 * d) * (np.sin(2 * np.pi * 30 * d) > 0), 0.05)

    # Dawn: a rising pad and birds waking up.
    pad = window(t, DAWN, DAZZLE, 0.8) * smooth(DAWN, DAZZLE, t)
    mix += pad * (np.sin(2 * np.pi * 293.66 * t) + 0.6 * np.sin(2 * np.pi * 440 * t) + 0.4 * np.sin(2 * np.pi * 587.3 * t)) * 0.012
    for at in rng.uniform(DAWN + 1.5, GLASSES, 14):
        chirp(rng, float(at), mix)
    # Glare: a high whine swelling into white noise.
    glare = window(t, DAZZLE_POV, DAZZLE_BACK, 0.4) * smooth(DAZZLE_POV, DAZZLE_POV + 1.6, t)
    mix += glare * (np.sin(2 * np.pi * 3400 * t) * 0.02 + lowpass(noise, 2) * 0.04)

    # Asleep (soft snore), then the owl.
    for at in np.arange(OWL + 0.4, OWL_NIGHT - 0.4, 1.6):
        d = np.arange(int(0.9 * RATE)) / RATE
        add(mix, float(at), lowpass(rng.standard_normal(len(d)), 40) * np.sin(np.pi * d / 0.9) ** 2, 0.12)
    hoot(HOOT, mix)

    # Curtains swishing closed, then a last low chord.
    d = np.arange(int(1.5 * RATE)) / RATE
    add(mix, CURTAIN[0], lowpass(rng.standard_normal(len(d)), 8) * np.sin(np.pi * d / 1.5), 0.08)
    for f in (73.42, 146.83, 220.0, 293.66):
        d = np.arange(int(3.0 * RATE)) / RATE
        add(mix, CURTAIN[1] + 0.2, np.sin(2 * np.pi * f * d) * np.exp(-d * 1.2), 0.03)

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
    run(SLUG, ambience, seed_base=31000, fix_gain=True, measure=True, description=__doc__)
