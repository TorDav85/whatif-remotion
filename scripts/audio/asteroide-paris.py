"""Voice-over (XTTS) and procedural sound design for AsteroideParis, fitted to fixed visual slots."""
import wave

from episode import RATE, ROOT, add, lowpass, run, smooth, window


SLUG = 'asteroide-paris'
IMPACT = 25.0


def ambience(length, beats):
    import numpy as np
    rng = np.random.default_rng(40)
    n = int(length * RATE)
    t = np.arange(n) / RATE
    noise = rng.standard_normal(n)
    rumble = lowpass(lowpass(noise, 300), 300)
    rumble /= np.max(np.abs(rumble)) or 1
    mix = np.zeros(n)

    # 0-14s: a calm Paris street. Short traffic swells, two horns, footsteps. No noise bed.
    for at in [0.8, 4.6, 9.2, 12.4]:
        mix += np.exp(-((t - at) / 0.8) ** 2) * rumble * 0.35
    for at, hz in [(2.2, 415), (8.4, 349)]:
        d = np.arange(int(0.35 * RATE)) / RATE
        horn = (np.sign(np.sin(2 * np.pi * hz * d)) * 0.5 + np.sin(2 * np.pi * hz * 1.26 * d)) * np.minimum(1, d / 0.02) * np.minimum(1, (0.35 - d) / 0.05)
        add(mix, at, lowpass(horn, 6), 0.06)
    step = np.exp(-np.arange(int(0.07 * RATE)) / RATE * 60) * rng.standard_normal(int(0.07 * RATE))
    for at in np.arange(3.3, 6.9, 0.4):
        add(mix, at, lowpass(step, 8), 0.12)

    # 0-25s: a low tension drone that rises in pitch and level until the impact.
    k = smooth(0, IMPACT, t)
    hz = 46 + 40 * k ** 2
    phase = 2 * np.pi * np.cumsum(hz) / RATE
    drone = (np.sin(phase) + 0.5 * np.sin(phase * 1.5) + 0.25 * np.sin(phase * 2.02)) * (0.02 + 0.1 * k ** 2)
    mix += drone * (1 - smooth(IMPACT - 0.05, IMPACT, t))

    # 7-11s: space whoosh as the rock passes the camera.
    whoosh = lowpass(noise, 12) * np.exp(-((t - 7.6) / 0.5) ** 2)
    mix += whoosh * 0.5

    # 14.8-18.5s: emergency alert (two-tone, every phone at once).
    for i, at in enumerate(np.arange(14.8, 18.4, 0.5)):
        d = np.arange(int(0.24 * RATE)) / RATE
        f = 853 if i % 2 == 0 else 960
        tone = (np.sin(2 * np.pi * f * d) + 0.4 * np.sin(2 * np.pi * f * 2 * d)) * np.minimum(1, d / 0.01) * np.minimum(1, (0.24 - d) / 0.02)
        add(mix, at, tone, 0.07)

    # 18.4-25s: heartbeat speeding up, then countdown ticks.
    beat = 18.4
    while beat < IMPACT - 0.3:
        for off, g in [(0, 0.35), (0.18, 0.22)]:
            d = np.arange(int(0.15 * RATE)) / RATE
            add(mix, beat + off, np.sin(2 * np.pi * 52 * d) * np.exp(-d * 28), g)
        beat += 0.85 - 0.4 * (beat - 18.4) / 6.6
    for at in [22.2, 23.2, 24.2]:
        d = np.arange(int(0.12 * RATE)) / RATE
        add(mix, at, np.sin(2 * np.pi * 1760 * d) * np.exp(-d * 40), 0.12)

    # 25s: the impact. A sharp crack, a huge low boom, then a long decaying rumble.
    d = np.arange(int(0.08 * RATE)) / RATE
    add(mix, IMPACT, rng.standard_normal(len(d)) * np.exp(-d * 50), 0.9)
    d = np.arange(int(4.0 * RATE)) / RATE
    add(mix, IMPACT, np.sin(2 * np.pi * (60 - 30 * d / 4) * d) * np.exp(-d * 1.1), 1.0)
    after = smooth(IMPACT, IMPACT + 0.3, t) * np.exp(-np.maximum(0, t - IMPACT) * 0.22)
    mix += after * rumble * 1.1

    # 29-37s: the blast wind, swelling as the dust wall reaches Marc. Metal creak on the tower.
    wind = lowpass(noise, 40) - lowpass(noise, 400)
    mix += wind * smooth(29, 36.5, t) * (1 - smooth(37.0, 37.4, t)) * 0.9
    for at in [29.8, 31.0]:
        d = np.arange(int(1.2 * RATE)) / RATE
        add(mix, at, np.sin(2 * np.pi * (180 - 60 * d) * d) * np.sin(2 * np.pi * 7 * d) * np.exp(-d * 2.5), 0.12)

    # 37.4s: cut to silence, one low hit on the end card.
    d = np.arange(int(1.5 * RATE)) / RATE
    add(mix, 37.6, np.sin(2 * np.pi * 55 * d) * np.exp(-d * 2.5), 0.35)

    # Duck the bed under the voice.
    duck = np.ones(n)
    for b in beats:
        duck -= 0.45 * window(t, b['start'], b['end'], 0.2)
    mix *= np.clip(duck, 0.45, 1) * smooth(0, 0.2, t) * (1 - smooth(39.4, 40, t))
    peak = np.max(np.abs(mix)) or 1
    mix = np.tanh(mix / peak * 1.6) * 0.55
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
