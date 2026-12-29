"""Voice-over (XTTS) and procedural ambience for InternetOffV1, fitted to fixed visual slots."""
import wave

from episode import RATE, ROOT, add, lowpass, pluck, run, smooth, window


SLUG = 'internet-off'


def ambience(length, beats):
    import numpy as np
    rng = np.random.default_rng(85)
    n = int(length * RATE)
    t = np.arange(n) / RATE
    noise = rng.standard_normal(n)
    rumble = lowpass(noise, 400)
    hiss = noise - lowpass(noise, 6)
    mix = np.zeros(n)

    # 0-5s: busy street (traffic rumble, horns, footsteps), cut short when the network drops.
    city = window(t, 0, 5.2, 0.4) * (1 - smooth(5.0, 7.0, t))
    mix += city * rumble * 1.2
    for at, hz in [(1.2, 415), (3.4, 349), (6.1, 392)]:
        d = np.arange(int(0.45 * RATE)) / RATE
        horn = (np.sign(np.sin(2 * np.pi * hz * d)) * 0.5 + np.sin(2 * np.pi * hz * 1.26 * d)) * np.minimum(1, d / 0.02) * np.minimum(1, (0.45 - d) / 0.05)
        add(mix, at, lowpass(horn, 6), 0.09)
    step = np.exp(-np.arange(int(0.08 * RATE)) / RATE * 60) * rng.standard_normal(int(0.08 * RATE))
    for at in np.arange(0.2, 9.0, 0.29):
        add(mix, at + rng.uniform(-0.04, 0.04), lowpass(step, 8), 0.12 * float(1 - smooth(5, 9, at)))

    # 5-15s: error beeps that thin out into silence.
    for k, at in enumerate([5.2, 5.6, 6.3, 6.6, 7.4, 8.1, 9.0, 10.2, 11.8, 13.6]):
        d = np.arange(int(0.16 * RATE)) / RATE
        hz = 880 if k % 2 == 0 else 660
        beep = np.sign(np.sin(2 * np.pi * hz * d)) * np.minimum(1, d / 0.004) * np.minimum(1, (0.16 - d) / 0.01)
        add(mix, at, lowpass(beep, 4), 0.05 * (1 - k / 12))
    d = np.arange(int(0.6 * RATE)) / RATE
    add(mix, 5.0, np.sin(2 * np.pi * (520 - 300 * d) * d) * np.exp(-d * 4), 0.06)

    # 15-25s: a few distant, deep gusts rather than a constant wind bed.
    for at in [16.5, 20.0, 23.0]:
        g = np.exp(-((t - at) / 0.9) ** 2)
        mix += g * rumble * 0.6

    # 25-70s: occasional laughter, campfire crackle, warm acoustic guitar. No noise bed.
    for at in [36.2, 41.8, 46.9, 50.7, 52.3, 53.8, 58.3, 62.0, 63.4, 66.4]:
        for p in range(4):
            dd = np.arange(int(0.12 * RATE)) / RATE
            vowel = np.sin(2 * np.pi * 240 * dd) * (0.6 + 0.4 * np.sin(2 * np.pi * 750 * dd)) * np.sin(np.pi * dd / 0.12)
            add(mix, at + p * 0.17, lowpass(vowel + 0.15 * rng.standard_normal(len(dd)), 3), 0.03 * (1 - p * 0.2))
    fire = window(t, 45.0, 50.0, 0.4)
    for at in rng.uniform(45.0, 50.0, 45):
        dd = np.arange(int(0.03 * RATE)) / RATE
        add(mix, float(at), rng.standard_normal(len(dd)) * np.exp(-dd * 160), 0.05 * float(fire[int(at * RATE)]))
    guitar = np.zeros(n)
    # Gentle I-V-vi-IV in G, one strum every two seconds, arpeggiated.
    chords = [[196.0, 246.94, 293.66, 392.0], [146.83, 220.0, 293.66, 369.99],
              [164.81, 246.94, 329.63, 392.0], [130.81, 196.0, 261.63, 329.63]]
    for k, at in enumerate(np.arange(28.0, 69.0, 2.0)):
        for j, hz in enumerate(chords[k % 4]):
            add(guitar, at + j * 0.07, pluck(hz, 2.4, rng), 0.11)
    mix += guitar * window(t, 28.5, 69.5, 2.0)

    # 70-80s: sudden silence, low tension drone, a single phone chime.
    tension = window(t, 70.3, 79.5, 0.6)
    mix += tension * (np.sin(2 * np.pi * 55 * t) + 0.5 * np.sin(2 * np.pi * 58.3 * t)) * 0.012
    for j, hz in enumerate([1318.5, 1760.0]):
        dd = np.arange(int(0.9 * RATE)) / RATE
        add(mix, 70.2 + j * 0.13, np.sin(2 * np.pi * hz * dd) * np.exp(-dd * 5), 0.09)

    # 80-85s: total silence. Duck the bed under the voice.
    duck = np.ones(n)
    for b in beats:
        duck -= 0.45 * window(t, b['start'], b['end'], 0.25)
    mix *= np.clip(duck, 0.4, 1) * (1 - smooth(79.6, 80.3, t)) * smooth(0, 0.3, t)
    peak = np.max(np.abs(mix)) or 1
    mix = np.tanh(mix / peak * 1.4) * 0.5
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
