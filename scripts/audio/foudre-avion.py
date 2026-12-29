"""Voice-over (XTTS) and procedural storm sound design for FoudreAvion (holo style), fitted to fixed visual slots."""
import wave

from episode import RATE, ROOT, lowpass, run, smooth, window


SLUG = 'foudre-avion'


# Story clock, copied from src/videos/foudre-avion/Scene3D.tsx (drives the sound events).
STRIKE = 0.6
STROKES = [0.6, 1.25, 1.85]
FREQ = 5.2
POWER = 10.8
SKIN = 17.4
ATTACH = 18.0
PATH = 23.0
EXIT = 26.4
CAGE = 28.4
FUEL = 34.4
BOOM = 39.6
FIX = 41.4
END = 44.4
BLIPS = [3.4, FREQ + 0.6, POWER + 0.5, 14.2, ATTACH + 0.6, EXIT + 0.6, CAGE + 0.8, 31.4, FUEL + 0.6, END]


def env(t, at, attack, decay):
    """Percussive envelope starting at `at`."""
    import numpy as np
    x = t - at
    return np.where(x < 0, 0.0, np.minimum(1.0, x / max(attack, 1e-4)) * np.exp(-np.maximum(0.0, x - attack) / decay))


def ambience(length, beats):
    """Storm sound design: cabin air, thunder cracks, the buzzing channel, current ticks, the 1963 blast."""
    import numpy as np
    rng = np.random.default_rng(84)
    n = int(length * RATE)
    t = np.arange(n) / RATE
    out = np.zeros((n, 2))
    noise = rng.standard_normal(n)

    def both(x, left=1.0, right=1.0):
        out[:, 0] += x * left
        out[:, 1] += x * right

    # Flight: a soft air bed with a low engine drone; muffled inside the cabin (Faraday cage), gone at the end.
    air = lowpass(noise, 90) * 0.9 + lowpass(noise, 400) * 1.6
    drone = np.sin(2 * np.pi * 82 * t) + 0.5 * np.sin(2 * np.pi * 123.5 * t)
    flight = 1 - window(t, POWER, SKIN, 0.3)
    both((air * 0.16 + drone * 0.012) * flight * (1 - 0.45 * window(t, CAGE, FUEL, 0.4)) * smooth(0, 0.5, t) * (1 - smooth(END, END + 2.5, t)))

    def thunder(at, gain):
        """Sharp crack, then a rolling low boom."""
        crack = noise * env(t, at, 0.001, 0.07)
        roll = lowpass(noise, 160) * 6 * env(t, at + 0.02, 0.03, 0.9)
        sub = np.sin(2 * np.pi * (60 - 22 * np.clip((t - at) / 0.8, 0, 1)) * t) * env(t, at, 0.004, 0.6)
        both((crack * 0.55 + roll * 0.5 + sub * 0.5) * gain, 1.0, 0.9)

    # Hook: three return strokes.
    for at, gain in zip(STROKES, [1.0, 0.55, 0.75]):
        thunder(at, gain)

    # The channel on its own: a harsh electric buzz, with crackle.
    buzz = np.sign(np.sin(2 * np.pi * 100 * t)) * 0.5 + np.sin(2 * np.pi * 50 * t)
    both(buzz * lowpass(np.abs(noise), 30) * window(t, POWER, SKIN - 0.3, 0.25) * 0.11)

    # Slow motion: the attachment (stretched zap), then the current held on the skin.
    zap = noise * env(t, ATTACH, 0.02, 0.5)
    both(zap * 0.35 + np.sin(2 * np.pi * 70 * t) * env(t, ATTACH, 0.02, 0.9) * 0.3)
    held = window(t, ATTACH + 0.2, FUEL - 0.6, 0.4) * (1 - 0.55 * window(t, CAGE, FUEL, 0.4))
    both(buzz * lowpass(np.abs(noise), 50) * held * 0.035)
    clicks = np.zeros(n)
    for at in np.sort(rng.uniform(ATTACH, FUEL - 0.4, 700)):
        i = int(at * RATE)
        k = min(n - i, int(0.004 * RATE))
        clicks[i:i + k] += rng.uniform(-1, 1) * np.exp(-np.arange(k) / (0.0008 * RATE))
    out += np.stack([clicks, np.roll(clicks, 37)], 1) * (held * 0.2)[:, None]

    # The current running from nose to tail: rising ticks, then the exit stroke.
    for i, at in enumerate(np.arange(PATH + 0.2, EXIT, 0.15)):
        tick = np.sin(2 * np.pi * (1800 + 90 * i) * t) * env(t, at, 0.001, 0.014) * 0.05
        pan = i / 12
        both(tick, 1 - 0.6 * pan, 0.4 + 0.6 * pan)
    thunder(EXIT, 0.45)

    # 1963: tension, the strike on the wing, the blast.
    rise = window(t, BOOM - 2.2, BOOM - 0.35, 0.5)
    f = 180 + 520 * smooth(BOOM - 2.2, BOOM - 0.35, t)
    both(np.sin(2 * np.pi * np.cumsum(f) / RATE) * rise * 0.045)
    thunder(BOOM - 0.35, 0.6)
    blast = lowpass(noise, 220) * 7 * env(t, BOOM, 0.004, 0.7) + np.sin(2 * np.pi * (48 - 18 * np.clip((t - BOOM) / 0.9, 0, 1)) * t) * env(t, BOOM, 0.004, 0.9)
    both(blast * 0.55)
    stutter = np.sign(np.sin(2 * np.pi * 30 * t)) * noise * window(t, BOOM, BOOM + 0.3, 0.02) * 0.1
    both(stutter, 1.0, -1.0)

    # Tanks made safe: two soft chimes. HUD blips on each new label.
    for at, f0 in [(FIX + 0.4, 660), (FIX + 1.1, 880)]:
        both((np.sin(2 * np.pi * f0 * t) + 0.4 * np.sin(2 * np.pi * f0 * 2.01 * t)) * env(t, at, 0.005, 0.6) * 0.09)
    for at in BLIPS:
        both((np.sin(2 * np.pi * 880 * t) + 0.5 * np.sin(2 * np.pi * 1320 * t)) * env(t, at, 0.003, 0.08) * 0.09)

    # Peak-normalise the bed before mixing, so the thunder cannot clip the final mix with the voice.
    out *= 0.5 / max(1e-6, np.abs(out).max())
    duck = np.ones(n)
    for b in beats:
        duck -= 0.7 * window(t, b['start'], b['end'], 0.2)
    # The first strike and the blast stay loud for a moment: the image comes first.
    duck = np.maximum(duck, window(t, STRIKE - 0.03, STRIKE + 0.25, 0.05))
    duck = np.maximum(duck, 0.8 * window(t, BOOM - 0.03, BOOM + 0.3, 0.05))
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
    run(SLUG, ambience, seed_base=84000, even=True, description=__doc__)
