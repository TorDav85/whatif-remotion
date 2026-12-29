"""Voice-over (XTTS) and procedural helicopter sound design for Helicoptere (holo style), fitted to fixed visual slots."""
import wave

from episode import RATE, ROOT, run, smooth, window


SLUG = 'helicoptere'


# Story clock, copied from src/videos/helicoptere/Scene3D.tsx (drives the sound events).
ROTOR = 5.9
SPEED = 12.7
DISSYM = 19.5
CYCLIC = 26.3
TORQUE = 33.1
AUTOROT = 40.0
RADAR = [0.3, 2.1, 3.9]
BLIPS = [3.0, ROTOR + 0.4, SPEED + 0.4, DISSYM + 0.4, CYCLIC + 0.4, TORQUE + 0.4]

# Blade-pass frequency: 3 blades at 394 rpm -> 394/60*3 ≈ 19.7 whumps per second.
BLADE_PASS = 394 / 60 * 3
# The picture turns slower than a real rotor (readable at 30 fps); the sound keeps the real rate,
# then slows down with the rotor in autorotation.
AUTOROT_BLADE_PASS = 12.0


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


def blade_hits(t, rate, attack=0.02, decay=0.28):
    """One envelope per blade passage (fast attack, exponential decay), rate in Hz, possibly varying."""
    import numpy as np
    phase = np.cumsum(np.broadcast_to(np.asarray(rate, dtype=float), t.shape)) / RATE
    frac = phase - np.floor(phase)
    shape = (1 - np.exp(-frac / max(attack, 1e-6))) * np.exp(-frac / max(decay, 1e-6))
    return np.where(frac < 0.95, shape, 0.0)


def ambience(length, beats):
    """Rotor whump, turbine whine, tail-rotor buzz, radar pings and the engine cut in autorotation."""
    import numpy as np
    rng = np.random.default_rng(41)
    n = int(length * RATE)
    t = np.arange(n) / RATE
    out = np.zeros((n, 2))
    noise = rng.standard_normal(n)

    # Blade-pass rate: real 19.7 Hz while the engine drives the rotor, then decaying in autorotation.
    rate = np.full(n, BLADE_PASS)
    if AUTOROT < length:
        k = np.clip((t - AUTOROT) / 2.2, 0, 1)
        rate = BLADE_PASS + (AUTOROT_BLADE_PASS - BLADE_PASS) * (k * k * (3 - 2 * k))

    # Rotor: periodic low thump + chopped air, the "whup-whup" of a blade passing over you.
    hits = blade_hits(t, rate)
    thump = np.sin(2 * np.pi * 72 * t) * hits
    chop = lowpass(noise, 700) * hits * 1.6
    rotor = (0.42 * thump + 0.3 * chop) * (1 - smooth(length - 0.7, length - 0.1, t))
    # Turbine whine + tail-rotor buzz (about five times the main rotor rate).
    whine = np.sin(2 * np.pi * np.cumsum(1180 + 220 * hits) / RATE) * 0.012 * (1 - 0.85 * smooth(AUTOROT, AUTOROT + 1.2, t))
    buzz = np.sin(2 * np.pi * np.cumsum(rate * 5.1) / RATE) * 0.008 * window(t, 0.4, AUTOROT, 0.5)
    out += np.stack([rotor + whine + buzz, np.roll(rotor, 37) + whine * 0.8 + buzz], 1)

    # Wind: slight rush from the rotor, then the real thing once the engine stops (descent airflow).
    gust = lowpass(rng.standard_normal(n), 1400) * (0.05 + 0.3 * window(t, AUTOROT, length, 0.6))
    out += np.stack([gust, np.roll(gust, 211)], 1)

    # Radar pings (hook).
    for i, at in enumerate(RADAR):
        x = t - at
        f = 1500 - 500 * np.clip(x / 0.25, 0, 1)
        ping = np.sin(2 * np.pi * np.cumsum(f) / RATE) * env(t, at, 0.004, 0.22) * 0.15
        echo = np.roll(ping, int(0.18 * RATE)) * 0.4
        pan = 0.65 if i % 2 else 0.35
        out[:, 0] += (ping + echo) * (1 - pan)
        out[:, 1] += (ping + echo) * pan

    # HUD blips at each change of subject.
    for at in BLIPS:
        blip = (np.sin(2 * np.pi * 880 * t) + 0.5 * np.sin(2 * np.pi * 1320 * t)) * env(t, at, 0.003, 0.08) * 0.09
        out += np.stack([blip, blip], 1)

    # Cyclic branch: a short servo sweep while the disc tilts forward.
    sweep = np.sin(2 * np.pi * np.cumsum(160 + 900 * np.clip((t - CYCLIC) / 2.6, 0, 1)) / RATE) * 0.02 * window(t, CYCLIC + 0.3, CYCLIC + 1.6, 0.15)
    out += np.stack([sweep, -sweep], 1)

    # Tail rotor: two short puffs of thrust at the close-up.
    for at in (TORQUE + 0.5, TORQUE + 2.0):
        puff = lowpass(noise, 2200) * env(t, at, 0.02, 0.18) * 0.09
        out[:, 0] += puff * 1.2
        out[:, 1] += puff * 0.6

    # Engine cut: a falling "whoomp" then the rotor alone.
    cut = np.sin(2 * np.pi * np.cumsum(520 * np.exp(-(t - AUTOROT) * 1.6) + 60) / RATE) * env(t, AUTOROT, 0.01, 0.55) * 0.16
    out += np.stack([cut, cut * 0.9], 1)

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
    run(SLUG, ambience, seed_base=41000, even=True, description=__doc__)
