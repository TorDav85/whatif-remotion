"""Voice-over (XTTS) and procedural flight sound design for AvionPortance (holo style), fitted to fixed visual slots."""
import wave

from episode import RATE, ROOT, run, smooth, window


SLUG = 'avion-portance'


# Story clock, copied from src/videos/avion-portance/Scene3D.tsx (drives the sound events).
WEIGHT = 6.2
WING = 13.2
RUNWAY = 22.4
LIFTOFF = 27.4
STALL = 31.2
RECOVER = 33.6
RULE = 34.2
END = 41.2
RADAR = [0.3, 2.2, 4.1]
BLIPS = [3.4, WEIGHT + 0.6, WEIGHT + 3.4, WING + 0.6, LIFTOFF, 36.0, 38.0, END]


def env(t, at, attack, decay):
    """Percussive envelope starting at `at`."""
    import numpy as np
    x = t - at
    return np.where(x < 0, 0.0, np.minimum(1.0, x / max(attack, 1e-4)) * np.exp(-np.maximum(0.0, x - attack) / decay))


def lowpass(x, cutoff):
    """One-pole low-pass, cutoff (Hz) may vary per sample."""
    import numpy as np
    a = 1 - np.exp(-2 * np.pi * np.asarray(cutoff, dtype=float) / RATE)
    a = np.broadcast_to(a, x.shape)
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc += a[i] * (x[i] - acc)
        y[i] = acc
    return y


def ambience(length, beats):
    """Flight sound design: hum of the hologram, wind in the wind tunnel, engines on the runway, stall horn."""
    import numpy as np
    rng = np.random.default_rng(32)
    n = int(length * RATE)
    t = np.arange(n) / RATE
    out = np.zeros((n, 2))
    noise = rng.standard_normal(n)

    # Engines: filtered noise + a turbine whine; full power on the runway, cruise elsewhere, off at the end.
    power = (0.25 * window(t, 0, WING, 0.6) + 1.0 * window(t, RUNWAY, LIFTOFF + 1.5, 0.3)
             + 0.6 * window(t, LIFTOFF + 1.5, STALL, 0.5) + 0.35 * window(t, RECOVER, END + 2, 0.6))
    cutoff = 300 + 1500 * power
    roar = lowpass(noise, cutoff) * 0.35 * power
    whine_f = 900 + 1400 * power
    whine = np.sin(2 * np.pi * np.cumsum(whine_f) / RATE) * 0.015 * power
    out += np.stack([roar + whine, np.roll(roar, 29) + whine], 1)

    # Wind tunnel: airy noise during the wing cross-section.
    wind = lowpass(rng.standard_normal(n), 900) * 0.25 * window(t, WING, RUNWAY - 0.3, 0.5)
    out += np.stack([wind, np.roll(wind, 113)], 1)

    # Radar pings (hook).
    for i, at in enumerate(RADAR):
        x = t - at
        f = 1500 - 500 * np.clip(x / 0.25, 0, 1)
        ping = np.sin(2 * np.pi * np.cumsum(f) / RATE) * env(t, at, 0.004, 0.22) * 0.16
        echo = np.roll(ping, int(0.18 * RATE)) * 0.4
        pan = 0.65 if i % 2 else 0.35
        out[:, 0] += (ping + echo) * (1 - pan)
        out[:, 1] += (ping + echo) * pan

    # HUD blips.
    for at in BLIPS:
        blip = (np.sin(2 * np.pi * 880 * t) + 0.5 * np.sin(2 * np.pi * 1320 * t)) * env(t, at, 0.003, 0.08) * 0.1
        out += np.stack([blip, blip], 1)

    # Stall horn: repeated two-tone beeps while the wing stalls, plus a short glitch stutter.
    horn = np.zeros(n)
    for at in np.arange(STALL - 0.4, RECOVER - 0.3, 0.32):
        horn += np.sign(np.sin(2 * np.pi * 740 * t)) * window(t, at, at + 0.16, 0.01)
    out += np.stack([horn, horn], 1) * 0.05
    stutter = np.sign(np.sin(2 * np.pi * 30 * t)) * noise * window(t, STALL - 0.05, STALL + 0.25, 0.02) * 0.12
    out += np.stack([stutter, -stutter], 1)

    # Rule: two soft chimes.
    for at, f0 in [(36.0, 660), (38.0, 520)]:
        chime = (np.sin(2 * np.pi * f0 * t) + 0.4 * np.sin(2 * np.pi * f0 * 2.01 * t)) * env(t, at, 0.005, 0.6) * 0.09
        out += np.stack([chime, chime], 1)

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
    run(SLUG, ambience, seed_base=32000, even=True, description=__doc__)
