"""Voice-over (XTTS) and procedural tunnelling sound design for Tunnelier (holo style), fitted to fixed visual slots."""
import wave

from episode import RATE, ROOT, run, smooth, window


SLUG = 'tunnelier'


# Story clock, copied from src/videos/tunnelier/Scene3D.tsx (drives the sound events).
WHEEL = 6.2
PRESSURE = 13.0
COLLAPSE = 17.6
RESTORE = 19.4
SCREW = 21.2
THRUST = 27.2
RING = 34.0
END = 41.2
RADAR = [0.3, 2.2, 4.1]
BLIPS = [3.4, WHEEL + 0.6, PRESSURE + 0.6, RESTORE, SCREW + 0.6, THRUST + 0.6, END]
SEGMENTS = [34.8 + 0.7 * i for i in range(7)]


def env(t, at, attack, decay):
    """Percussive envelope starting at `at`."""
    import numpy as np
    x = t - at
    return np.where(x < 0, 0.0, np.minimum(1.0, x / max(attack, 1e-4)) * np.exp(-np.maximum(0.0, x - attack) / decay))


def lowpass(x, cutoff):
    """One-pole low-pass with a fixed cutoff (Hz)."""
    import numpy as np
    a = 1 - np.exp(-2 * np.pi * cutoff / RATE)
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc += a * (x[i] - acc)
        y[i] = acc
    return y


def ambience(length, beats):
    """Underground sound design: rumble of the cutter head, grinding, collapse alarm, hydraulics, segment clunks."""
    import numpy as np
    rng = np.random.default_rng(33)
    n = int(length * RATE)
    t = np.arange(n) / RATE
    out = np.zeros((n, 2))
    noise = rng.standard_normal(n)

    turning = 1 - 0.6 * window(t, RING, END, 0.6)
    rumble = lowpass(noise, 120) * 1.2 * turning * (0.6 + 0.4 * np.sin(2 * np.pi * 3 * t) ** 2)
    grind = lowpass(rng.standard_normal(n), 900) * 0.12 * window(t, WHEEL, PRESSURE, 0.5)
    out += np.stack([rumble + grind, np.roll(rumble, 61) + grind], 1)

    for i, at in enumerate(RADAR):
        x = t - at
        f = 1500 - 500 * np.clip(x / 0.25, 0, 1)
        ping = np.sin(2 * np.pi * np.cumsum(f) / RATE) * env(t, at, 0.004, 0.22) * 0.16
        echo = np.roll(ping, int(0.18 * RATE)) * 0.4
        pan = 0.65 if i % 2 else 0.35
        out[:, 0] += (ping + echo) * (1 - pan)
        out[:, 1] += (ping + echo) * pan
    for at in BLIPS:
        blip = (np.sin(2 * np.pi * 880 * t) + 0.5 * np.sin(2 * np.pi * 1320 * t)) * env(t, at, 0.003, 0.08) * 0.1
        out += np.stack([blip, blip], 1)

    # Collapse demo: alarm, falling debris, low thud; a hiss when the pressure comes back.
    gates = sum(window(t, a, a + 0.18, 0.01) for a in np.arange(COLLAPSE, RESTORE, 0.36))
    alarm = np.sign(np.sin(2 * np.pi * 620 * t)) * gates * 0.05
    debris = np.zeros(n)
    for at in np.sort(rng.uniform(COLLAPSE, RESTORE, 160)):
        i = int(at * RATE)
        k = min(n - i, int(0.01 * RATE))
        debris[i:i + k] += rng.uniform(-1, 1) * np.exp(-np.arange(k) / (0.002 * RATE))
    thud = np.sin(2 * np.pi * 45 * t) * env(t, COLLAPSE, 0.005, 0.5) * 0.4
    hiss = lowpass(rng.standard_normal(n), 2500) * 0.25 * env(t, RESTORE, 0.05, 0.6)
    stutter = np.sign(np.sin(2 * np.pi * 30 * t)) * noise * window(t, COLLAPSE - 0.05, COLLAPSE + 0.25, 0.02) * 0.12
    left = alarm + debris * 0.3 + thud + hiss + stutter
    right = alarm + np.roll(debris, 41) * 0.3 + thud + hiss - stutter
    out += np.stack([left, right], 1)

    # Conveyor rattle, then hydraulics while the cylinders push.
    rattle = np.sign(np.sin(2 * np.pi * 14 * t)) * lowpass(rng.standard_normal(n), 400) * 0.08 * window(t, SCREW, THRUST + 1, 0.5)
    hyd_f = 90 + 60 * np.clip((t - THRUST) / 6, 0, 1)
    hyd = np.sin(2 * np.pi * np.cumsum(hyd_f) / RATE) * 0.05 * window(t, THRUST, RING - 0.4, 0.4)
    out += np.stack([rattle + hyd, rattle + hyd], 1)

    # Segments set in place: metallic clunks.
    for at in SEGMENTS:
        clunk = (np.sin(2 * np.pi * 180 * t) + 0.5 * np.sin(2 * np.pi * 410 * t)) * env(t, at, 0.002, 0.12) * 0.18
        out += np.stack([clunk, clunk], 1)

    out *= 0.5 / max(1e-6, np.abs(out).max())
    duck = np.ones(n)
    for b in beats:
        duck -= 0.7 * window(t, b['start'], b['end'], 0.2)
    out *= (np.clip(duck, 0.3, 1) * (1 - smooth(length - 0.8, length - 0.1, t)))[:, None]
    stereo = (np.clip(out, -1, 1) * 32767).astype('<i2')
    dest = ROOT / 'public' / SLUG / 'ambience.wav'
    dest.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(dest), 'wb') as f:
        f.setnchannels(2)
        f.setsampwidth(2)
        f.setframerate(RATE)
        f.writeframes(stereo.tobytes())
    return f'{SLUG}/ambience.wav'


if __name__ == '__main__':
    run(SLUG, ambience, seed_base=33000, even=True, description=__doc__)
