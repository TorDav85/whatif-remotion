"""Voice-over (XTTS) and procedural electric sound design for OiseauHauteTension (holo style), fitted to fixed visual slots."""
import wave

from episode import RATE, ROOT, run, smooth, window


SLUG = 'oiseau-haute-tension'


# Story clock, copied from src/videos/oiseau-haute-tension/Scene3D.tsx (drives the sound events).
FLOW = 6.2
FEET = 12.2
WING_UP = 18.4
CONTACT = 20.8
CLIMAX = 24.2
ARC_END = 31.4
RULE = 32.2
END = 41.2
RADAR = [0.3, 2.2, 4.1]
BLIPS = [3.4, FEET + 0.5, FEET + 0.8, 16.3, 34.6, 36.3, END]


def env(t, at, attack, decay):
    """Percussive envelope starting at `at`."""
    import numpy as np
    x = t - at
    return np.where(x < 0, 0.0, np.minimum(1.0, x / max(attack, 1e-4)) * np.exp(-np.maximum(0.0, x - attack) / decay))


def ambience(length, beats):
    """Electric sound design: mains hum, radar pings, HUD blips, the short circuit (zap, crackle, boom)."""
    import numpy as np
    rng = np.random.default_rng(31)
    n = int(length * RATE)
    t = np.arange(n) / RATE
    out = np.zeros((n, 2))

    # Mains hum (50 Hz and harmonics), louder during the fault, gone for the end.
    hum_level = 0.02 + 0.05 * window(t, CONTACT, ARC_END, 0.3) + 0.01 * window(t, FLOW, WING_UP, 1.0)
    hum = (np.sin(2 * np.pi * 50 * t) + 0.6 * np.sin(2 * np.pi * 100 * t) + 0.35 * np.sin(2 * np.pi * 150 * t)
           + 0.15 * np.sin(2 * np.pi * 250 * t))
    hum *= hum_level * (1 - smooth(END - 0.5, END + 1.5, t)) * smooth(0, 0.6, t)
    out += np.stack([hum, hum], 1)

    # Radar pings (hook): falling sine with a short echo, slightly right then left.
    for i, at in enumerate(RADAR):
        x = t - at
        f = 1500 - 500 * np.clip(x / 0.25, 0, 1)
        ping = np.sin(2 * np.pi * np.cumsum(f) / RATE) * env(t, at, 0.004, 0.22) * 0.16
        echo = np.roll(ping, int(0.18 * RATE)) * 0.4
        pan = 0.65 if i % 2 else 0.35
        out[:, 0] += (ping + echo) * (1 - pan)
        out[:, 1] += (ping + echo) * pan

    # Current pulses while the flow is shown: soft ticks every 0.25 s.
    for at in np.arange(FLOW + 0.3, WING_UP, 0.25):
        tick = np.sin(2 * np.pi * 2400 * t) * env(t, at, 0.001, 0.012) * 0.035
        out += np.stack([tick, tick], 1)

    # HUD blips (reticles, readouts, rule lines, question).
    for at in BLIPS:
        blip = (np.sin(2 * np.pi * 880 * t) + 0.5 * np.sin(2 * np.pi * 1320 * t)) * env(t, at, 0.003, 0.08) * 0.1
        out += np.stack([blip, blip], 1)

    # Rising tension as the wing closes in.
    rise = window(t, WING_UP + 0.4, CONTACT, 0.4)
    f = 200 + 600 * smooth(WING_UP + 0.4, CONTACT, t)
    whine = np.sin(2 * np.pi * np.cumsum(f) / RATE) * rise * 0.05
    out += np.stack([whine, whine], 1)

    # Short circuit: bright zap, low boom, then crackle until the arcs die.
    noise = rng.standard_normal(n)
    zap = noise * env(t, CONTACT, 0.002, 0.18) * 0.5
    boom = np.sin(2 * np.pi * (55 - 25 * np.clip((t - CONTACT) / 0.6, 0, 1)) * t) * env(t, CONTACT, 0.005, 0.5) * 0.45
    out += np.stack([zap + boom, zap * 0.85 + boom], 1)
    crackle_level = window(t, CONTACT + 0.1, ARC_END - 0.8, 0.6) * 0.32
    clicks = np.zeros(n)
    for at in np.sort(rng.uniform(CONTACT, ARC_END, 900)):
        i = int(at * RATE)
        k = min(n - i, int(0.004 * RATE))
        clicks[i:i + k] += rng.uniform(-1, 1) * np.exp(-np.arange(k) / (0.0008 * RATE))
    out += np.stack([clicks, np.roll(clicks, 37)], 1) * crackle_level[:, None]

    # Glitch stutter at the cut to the far shot.
    stutter = np.sign(np.sin(2 * np.pi * 30 * t)) * noise * window(t, CLIMAX - 0.1, CLIMAX + 0.2, 0.02) * 0.12
    out += np.stack([stutter, -stutter], 1)

    # Rule: two soft chimes.
    for at, f0 in [(34.6, 660), (36.3, 520)]:
        chime = (np.sin(2 * np.pi * f0 * t) + 0.4 * np.sin(2 * np.pi * f0 * 2.01 * t)) * env(t, at, 0.005, 0.6) * 0.09
        out += np.stack([chime, chime], 1)

    # Peak-normalise the bed before mixing, so the zap cannot clip the final mix with the voice.
    out *= 0.5 / max(1e-6, np.abs(out).max())
    duck = np.ones(n)
    for b in beats:
        duck -= 0.7 * window(t, b['start'], b['end'], 0.2)
    # The short circuit itself stays loud for a moment: the image comes first.
    duck = np.maximum(duck, window(t, CONTACT - 0.03, CONTACT + 0.25, 0.05))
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
    run(SLUG, ambience, seed_base=31000, even=True, description=__doc__)
