"""Voice-over (XTTS) and procedural sound design for MarcMini, fitted to fixed visual slots."""
import wave

from episode import RATE, ROOT, add, lowpass, pluck, run, smooth, window


SLUG = 'marc-mini'


# Shrink events (seconds) mirrored from src/videos/marc-mini/Scene3D.tsx.
SHRINK = [6.0, 12.0, 18.0, 25.0, 33.0, 40.2, 41.4, 47.4, 48.4, 49.4, 54.4, 55.6, 56.8, 61.3, 64.0,
          69.2, 70.8, 72.4, 75.4, 76.4, 77.4, 78.3, 79.1]
END = 80.6


def ambience(length, beats):
    import numpy as np
    rng = np.random.default_rng(84)
    n = int(length * RATE)
    t = np.arange(n) / RATE
    noise = rng.standard_normal(n)
    mix = np.zeros(n)

    # Music: plucked arpeggio that climbs one octave as Marc enters the micro world, fading before the end card.
    music = np.zeros(n)
    chords = [[110.0, 164.81, 220.0, 261.63], [87.31, 130.81, 174.61, 220.0],
              [130.81, 196.0, 261.63, 329.63], [98.0, 146.83, 196.0, 246.94]]
    step = 60 / 104 / 2
    for k, at in enumerate(np.arange(0.4, END - 1.6, step)):
        chord = chords[(k // 8) % 4]
        hz = chord[k % 4] * (2 if at > 40 else 1)
        add(music, at, pluck(hz, 1.2, rng, 0.994), 0.05 + 0.05 * min(1, at / 60))
    for k, at in enumerate(np.arange(0.4, END - 1.6, step * 8)):
        add(music, at, pluck(chords[k % 4][0] / 2, 3.0, rng, 0.998), 0.12)
    mix += music * smooth(0, 1.5, t) * (1 - smooth(END - 1.8, END - 1.2, t))

    # A soft clock tick every second: the minutes keep running.
    for at in np.arange(0.5, END - 1.6, 1.0):
        d = np.arange(int(0.03 * RATE)) / RATE
        add(mix, at, np.sin(2 * np.pi * 2400 * d) * np.exp(-d * 180), 0.05)

    # Each halving: a falling whoosh into a small bright "pop".
    for at in SHRINK:
        d = np.arange(int(0.9 * RATE)) / RATE
        sweep = np.sin(2 * np.pi * np.cumsum(900 - 700 * d / 0.9) / RATE) * np.sin(np.pi * d / 0.9) ** 2
        add(mix, at - 0.2, sweep, 0.12)
        add(mix, at - 0.3, lowpass(rng.standard_normal(len(d)), 6) * np.sin(np.pi * d / 0.9) ** 2, 0.2)
        d = np.arange(int(0.12 * RATE)) / RATE
        add(mix, at + 0.6, np.sin(2 * np.pi * (1400 + 2600 * d) * d) * np.exp(-d * 45), 0.25)

    # 0-12s: street life, short swells only. A horn and the bus.
    rumble = lowpass(lowpass(noise, 300), 300)
    rumble /= np.max(np.abs(rumble)) or 1
    for at in [1.0, 5.0, 9.5]:
        mix += np.exp(-((t - at) / 0.8) ** 2) * rumble * 0.3
    d = np.arange(int(0.4 * RATE)) / RATE
    horn = np.sign(np.sin(2 * np.pi * 392 * d)) * np.minimum(1, d / 0.02) * np.minimum(1, (0.4 - d) / 0.05)
    add(mix, 8.6, lowpass(horn, 6), 0.05)
    # 12-18s: pigeon coos and wing flaps.
    for at in [13.3, 15.6, 17.0]:
        d = np.arange(int(0.5 * RATE)) / RATE
        coo = np.sin(2 * np.pi * (330 + 40 * np.sin(2 * np.pi * 7 * d)) * d) * np.sin(np.pi * d / 0.5) ** 2
        add(mix, at, coo, 0.12)
    for at in [12.4, 12.9, 13.4, 13.9, 14.4]:
        d = np.arange(int(0.04 * RATE)) / RATE
        add(mix, at, rng.standard_normal(len(d)) * np.exp(-d * 120), 0.05)

    # 40-47s: the ant's tiny legs ticking.
    for at in np.arange(40.4, 45.2, 0.09):
        d = np.arange(int(0.012 * RATE)) / RATE
        add(mix, float(at + rng.uniform(0, 0.03)), rng.standard_normal(len(d)) * np.exp(-d * 400), 0.04)
    # 47-61s: grains crunching as the world grows.
    for at in rng.uniform(47.4, 60.5, 40):
        d = np.arange(int(0.06 * RATE)) / RATE
        add(mix, float(at), lowpass(rng.standard_normal(len(d)), 3) * np.exp(-d * 60), 0.05)

    # 61-80s: the micro world. Watery bubbles, then a shimmering atom tone.
    for at in rng.uniform(61.3, 75.0, 30):
        d = np.arange(int(0.15 * RATE)) / RATE
        hz = rng.uniform(300, 700)
        add(mix, float(at), np.sin(2 * np.pi * (hz + 900 * d) * d) * np.exp(-d * 30), 0.05)
    micro = window(t, 61.3, END - 1.4, 1.0)
    mix += micro * (np.sin(2 * np.pi * 55 * t) + 0.6 * np.sin(2 * np.pi * 82.4 * t)) * 0.025
    atom = window(t, 76.0, END - 1.4, 1.0)
    mix += atom * (np.sin(2 * np.pi * 880 * t) + np.sin(2 * np.pi * 1318.5 * t)) * (0.5 + 0.5 * np.sin(2 * np.pi * 3 * t)) * 0.02

    # Duck under the voice; the end card keeps only the voice.
    duck = np.ones(n)
    for b in beats:
        duck -= 0.45 * window(t, b['start'], b['end'], 0.2)
    mix *= np.clip(duck, 0.45, 1) * smooth(0, 0.2, t) * (1 - smooth(END - 0.6, END, t))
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
