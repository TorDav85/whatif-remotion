"""Voice-over (XTTS) and procedural sound design for MarcCongel, fitted to fixed visual slots."""
import wave

from episode import RATE, ROOT, add, lowpass, pluck, run, smooth, window


SLUG = 'marc-congel'


# Story events (seconds) mirrored from src/videos/marc-congel/Scene3D.tsx.
DOOR_CLOSE = 8.0
MINUTES = [21.0, 32.0, 39.0, 46.4, 57.6]  # 40 degrees colder each time
SIP = 28.6
SELFIE = 55.6
ICE = (55.0, 62.0)
DOOR_OPEN = 69.8
DRYER = (71.0, 75.8)
SNEEZE = 76.4
END = 82.4


def ambience(length, beats):
    import numpy as np
    rng = np.random.default_rng(53)
    n = int(length * RATE)
    t = np.arange(n) / RATE
    noise = rng.standard_normal(n)
    mix = np.zeros(n)

    # Music: plucked arpeggio, higher and sparser as it gets colder (a music box); back after the thaw.
    music = np.zeros(n)
    chords = [[146.83, 185.0, 220.0, 293.66], [123.47, 146.83, 185.0, 246.94],
              [130.81, 164.81, 196.0, 261.63], [110.0, 146.83, 185.0, 220.0]]
    step = 60 / 112 / 2
    for k, at in enumerate(np.arange(0.3, 63.6, step)):
        cold = min(1.0, max(0.0, (at - 21) / 40))
        if cold > 0.5 and k % 2:
            continue
        chord = chords[(k // 8) % 4]
        add(music, at, pluck(chord[(k * 3) % 4] * (4 if cold > 0.6 else 2), 0.8, rng, 0.995), 0.06)
    for k, at in enumerate(np.arange(0.3, 46.0, step * 2)):
        add(music, at, pluck(chords[(k // 4) % 4][0] / 2, 0.8, rng, 0.993), 0.12)
    for k, at in enumerate(np.arange(76.8, END - 0.4, step)):
        chord = chords[(k // 8) % 4]
        add(music, at, pluck(chord[(k * 3) % 4] * 2, 0.6, rng, 0.99), 0.06)
        if k % 2 == 0:
            add(music, at, pluck(chord[0] / 2, 0.8, rng, 0.993), 0.13)
    mix += music * smooth(0, 1.0, t)

    # Compressor hum and an icy wind inside the freezer, growing with the cold.
    cold = np.zeros(n)
    for at in MINUTES:
        cold += smooth(at, at + 1.2, t)
    inside = window(t, DOOR_CLOSE, DOOR_OPEN, 0.4)
    mix += inside * np.sin(2 * np.pi * 55 * t) * 0.03
    wind = lowpass(noise, 12) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.31 * t))
    mix += inside * wind * (0.02 + 0.03 * cold)

    # Door slam, then an icy "ting" and a crackle at each drop.
    d = np.arange(int(0.3 * RATE)) / RATE
    add(mix, DOOR_CLOSE, np.sin(2 * np.pi * 90 * d) * np.exp(-d * 18) + lowpass(rng.standard_normal(len(d)), 3) * np.exp(-d * 30), 0.35)
    for at in MINUTES:
        d = np.arange(int(1.4 * RATE)) / RATE
        ting = (np.sin(2 * np.pi * 2093 * d) + 0.5 * np.sin(2 * np.pi * 3136 * d) + 0.3 * np.sin(2 * np.pi * 4186 * d)) * np.exp(-d * 3.5)
        add(mix, at, ting, 0.09)
        for c in rng.uniform(at, at + 0.6, 10):
            d = np.arange(int(0.02 * RATE)) / RATE
            add(mix, float(c), rng.standard_normal(len(d)) * np.exp(-d * 200), 0.08)
    # Teeth chattering, minutes 1 to 3, in bursts.
    for at in np.arange(21.5, 45.0, 0.07):
        if (at % 2.0) < 1.3:
            d = np.arange(int(0.012 * RATE)) / RATE
            add(mix, float(at), np.sin(2 * np.pi * 1800 * d) * np.exp(-d * 300), 0.05)
    # Julien sips his hot chocolate; the selfie shutter.
    d = np.arange(int(0.6 * RATE)) / RATE
    slurp = rng.standard_normal(len(d))
    add(mix, SIP, (slurp - lowpass(slurp, 3)) * np.sin(np.pi * d / 0.6) ** 2, 0.12)
    d = np.arange(int(0.08 * RATE)) / RATE
    add(mix, SELFIE, rng.standard_normal(len(d)) * np.exp(-d * 60), 0.3)
    add(mix, SELFIE + 0.09, rng.standard_normal(len(d)) * np.exp(-d * 80), 0.2)
    # Ice forming: crackles and creaks.
    for at in rng.uniform(*ICE, 120):
        d = np.arange(int(0.03 * RATE)) / RATE
        add(mix, float(at), rng.standard_normal(len(d)) * np.exp(-d * 150), 0.07)
    for at in [56.0, 58.5, 61.0]:
        d = np.arange(int(0.6 * RATE)) / RATE
        add(mix, at, np.sin(2 * np.pi * np.cumsum(180 + 120 * d) / RATE) * np.sin(np.pi * d / 0.6) ** 2, 0.06)
    # Door creak, hair dryer, drips, then Marc's sneeze.
    d = np.arange(int(1.0 * RATE)) / RATE
    add(mix, DOOR_OPEN, np.sin(2 * np.pi * np.cumsum(300 + 150 * np.sin(2 * np.pi * 3 * d)) / RATE) * np.sin(np.pi * d) ** 2, 0.05)
    dryer = window(t, DRYER[0], DRYER[1], 0.2)
    mix += dryer * (lowpass(noise, 2) * 0.12 + np.sin(2 * np.pi * 210 * t) * 0.03)
    for at in np.arange(73.0, 80.0, 0.55):
        d = np.arange(int(0.08 * RATE)) / RATE
        add(mix, float(at + rng.uniform(0, 0.2)), np.sin(2 * np.pi * (900 + 2500 * d) * d) * np.exp(-d * 50), 0.08)
    d = np.arange(int(0.9 * RATE)) / RATE
    add(mix, SNEEZE - 1.0, np.sin(2 * np.pi * np.cumsum(200 + 240 * d) / RATE) * np.sin(np.pi * d / 0.9) ** 2, 0.08)
    d = np.arange(int(0.35 * RATE)) / RATE
    add(mix, SNEEZE, (rng.standard_normal(len(d)) - lowpass(rng.standard_normal(len(d)), 3)) * np.exp(-d * 12), 0.45)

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
    run(SLUG, ambience, seed_base=22000, description=__doc__)
