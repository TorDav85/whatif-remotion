"""Voice-over (XTTS) and procedural sound design for MarcGeant, fitted to fixed visual slots."""
import wave

from episode import RATE, ROOT, add, lowpass, pluck, run, smooth, window


SLUG = 'marc-geant'


# Growth events (seconds) mirrored from src/videos/marc-geant/Scene3D.tsx.
GROWTH = [6.0, 12.0, 18.0, 25.0, 33.0, 40.2, 41.6, 43.0, 47.6, 49.4, 54.4, 55.8, 57.2, 61.3, 64.0,
          69.2, 70.8, 72.4, 75.4, 76.4, 77.4, 78.3]


def ambience(length, beats):
    import numpy as np
    rng = np.random.default_rng(83)
    n = int(length * RATE)
    t = np.arange(n) / RATE
    noise = rng.standard_normal(n)
    mix = np.zeros(n)

    # Music: plucked arpeggio, one octave higher once Marc leaves the city, fading before the end card.
    music = np.zeros(n)
    chords = [[110.0, 164.81, 220.0, 261.63], [87.31, 130.81, 174.61, 220.0],
              [130.81, 196.0, 261.63, 329.63], [98.0, 146.83, 196.0, 246.94]]
    step = 60 / 104 / 2
    for k, at in enumerate(np.arange(0.4, 79.0, step)):
        chord = chords[(k // 8) % 4]
        hz = chord[k % 4] * (2 if at > 61 else 1)
        music_gain = 0.05 + 0.05 * min(1, at / 60)
        add(music, at, pluck(hz, 1.2, rng, 0.994), music_gain)
    for k, at in enumerate(np.arange(0.4, 79.0, step * 8)):
        add(music, at, pluck(chords[k % 4][0] / 2, 3.0, rng, 0.998), 0.12)
    mix += music * smooth(0, 1.5, t) * (1 - smooth(78.8, 79.4, t))

    # A soft clock tick every second: the minutes keep running.
    for at in np.arange(0.5, 79.0, 1.0):
        d = np.arange(int(0.03 * RATE)) / RATE
        add(mix, at, np.sin(2 * np.pi * 2400 * d) * np.exp(-d * 180), 0.05)

    # Each doubling: a rising whoosh into a low thump.
    for at in GROWTH:
        d = np.arange(int(0.9 * RATE)) / RATE
        w = lowpass(rng.standard_normal(len(d)), 10) * np.sin(np.pi * d / 0.9) ** 2
        add(mix, at - 0.3, w, 0.35)
        d = np.arange(int(0.6 * RATE)) / RATE
        add(mix, at + 0.55, np.sin(2 * np.pi * (70 - 30 * d) * d) * np.exp(-d * 7), 0.45)

    # 0-12s: street life, short swells only.
    rumble = lowpass(lowpass(noise, 300), 300)
    rumble /= np.max(np.abs(rumble)) or 1
    for at in [1.0, 5.0, 9.5]:
        mix += np.exp(-((t - at) / 0.8) ** 2) * rumble * 0.3
    for at, hz in [(8.6, 392)]:
        d = np.arange(int(0.4 * RATE)) / RATE
        horn = np.sign(np.sin(2 * np.pi * hz * d)) * np.minimum(1, d / 0.02) * np.minimum(1, (0.4 - d) / 0.05)
        add(mix, at, lowpass(horn, 6), 0.05)
    # 13-18s: crowd murmur and camera shutters.
    for at in rng.uniform(13.5, 17.5, 14):
        d = np.arange(int(0.05 * RATE)) / RATE
        add(mix, float(at), rng.standard_normal(len(d)) * np.exp(-d * 90), 0.06)

    # 34.5-40s: giant footsteps, one per second.
    for at in np.arange(35.2, 40.0, 1.0):
        d = np.arange(int(1.2 * RATE)) / RATE
        add(mix, at, np.sin(2 * np.pi * (48 - 14 * d) * d) * np.exp(-d * 3.5), 0.8)
        add(mix, at, lowpass(rng.standard_normal(len(d)), 30) * np.exp(-d * 5), 0.5)

    # 40-61s: high-altitude wind, swelling with his size. Plane at 57-61s.
    wind = lowpass(noise, 60) - lowpass(noise, 600)
    mix += wind * smooth(40, 50, t) * (1 - smooth(60.5, 61.5, t)) * 0.5
    plane = lowpass(noise, 25) * np.exp(-((t - 59.2) / 1.1) ** 2)
    mix += plane * 0.9

    # 61-79s: space. Low drone, no wind.
    space = window(t, 61.3, 78.8, 1.0)
    mix += space * (np.sin(2 * np.pi * 55 * t) + 0.6 * np.sin(2 * np.pi * 82.4 * t)) * 0.03

    # Duck under the voice.
    duck = np.ones(n)
    for b in beats:
        duck -= 0.45 * window(t, b['start'], b['end'], 0.2)
    mix *= np.clip(duck, 0.45, 1) * smooth(0, 0.2, t) * (1 - smooth(82.4, 83, t))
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
    run(SLUG, ambience, seed_base=21000, description=__doc__)
