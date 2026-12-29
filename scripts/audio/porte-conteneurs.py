"""Voice-over and procedural sound design for PorteConteneurs (holo style), fitted to fixed visual slots.

Two voice engines:
  --engine xtts     (default) XTTS v2 with a voice profile, like the other Marc episodes (needs .venv + voice-samples).
  --engine windows  the French Windows voice (Microsoft Hortense, System.Speech) — a stand-in when XTTS is not set up.
Both go through the same cleaning, slot fitting (≤ ×1.3) and loudness steps, and write voice.json + captions.json
(captions timed proportionally to the text when Whisper is not run; `npm run captions -- porte-conteneurs` replaces them).
"""
import wave

from episode import RATE, ROOT, add, lowpass, run, smooth, window


SLUG = 'porte-conteneurs'


# Story events (seconds) mirrored from src/videos/porte-conteneurs/Scene3D.tsx.
STEEL = 5.0
DROP = 6.6
SPLASH = 7.3
SEABED_HIT = 9.4
PUSH = 10.8
AIR = 16.4
LOAD = 22.8
LOAD_RUN = (23.4, 28.2)
LINE = 29.0
TOUCH = 31.4
OVER = 32.4
BACK = 33.6
LEAK = 34.8
BREACH = 35.9
FLOOD = (36.2, 39.2)
SINK = (37.6, 41.6)
END = 41.0
BLIPS = [STEEL + 0.4, STEEL + 1.3, PUSH + 0.3, PUSH + 1.9, PUSH + 4.3, AIR + 0.4, AIR + 2.7, AIR + 3.2, LOAD + 0.4, LINE + 0.7, END + 0.1]


def env(t, at, attack, decay):
    import numpy as np
    x = t - at
    return np.where(x < 0, 0, np.minimum(1, x / attack) * np.exp(-np.maximum(0, x) / decay))


def ambience(length, beats):
    """Sea and sonar: slow swells, sonar pings, HUD blips, splash, container clanks, alarm, breach, bubbles."""
    import numpy as np
    rng = np.random.default_rng(57)
    n = int(length * RATE)
    t = np.arange(n) / RATE
    out = np.zeros((n, 2))
    noise = rng.standard_normal(n)

    # Swells: low filtered noise that rises and falls every ~5 s (not a constant hiss), muffled underwater at the end.
    swell = lowpass(lowpass(noise, 40), 40) * (0.5 + 0.5 * np.sin(2 * np.pi * t / 5.3) ** 2)
    out += np.stack([swell, np.roll(swell, 900)], 1) * 0.5 * smooth(0, 1.0, t)[:, None] * (1 - 0.6 * smooth(SINK[0], SINK[1], t))[:, None]
    # Deep drone that tells it is a "scan".
    drone = (np.sin(2 * np.pi * 55 * t) + 0.5 * np.sin(2 * np.pi * 82.5 * t)) * 0.02 * smooth(0, 1.5, t) * (1 - smooth(END, END + 2, t))
    out += np.stack([drone, drone], 1)

    # Sonar pings (hook, then while sinking).
    for i, at in enumerate([0.4, 2.6, LEAK + 0.5, SINK[0] + 0.8]):
        f = 1200 - 300 * np.clip((t - at) / 0.3, 0, 1)
        ping = np.sin(2 * np.pi * np.cumsum(f) / RATE) * env(t, at, 0.004, 0.35) * 0.14
        echo = np.roll(ping, int(0.3 * RATE)) * 0.35
        out[:, 0] += (ping + echo) * (0.6 if i % 2 else 0.4)
        out[:, 1] += (ping + echo) * (0.4 if i % 2 else 0.6)

    for at in BLIPS:
        blip = (np.sin(2 * np.pi * 880 * t) + 0.5 * np.sin(2 * np.pi * 1320 * t)) * env(t, at, 0.003, 0.08) * 0.08
        out += np.stack([blip, blip], 1)

    # Steel block: whistle as it falls, splash, gurgle down, thud on the seabed.
    fall = np.sin(2 * np.pi * np.cumsum(900 + 1400 * np.clip((t - DROP) / (SPLASH - DROP), 0, 1)) / RATE) * ((t > DROP) & (t < SPLASH)) * 0.03
    out += np.stack([fall, fall], 1)
    splash = lowpass(noise, 3) * env(t, SPLASH, 0.005, 0.35) * 0.5
    out += np.stack([splash, np.roll(splash, 300)], 1)
    for at in np.sort(rng.uniform(SPLASH + 0.2, SEABED_HIT, 25)):
        d = np.arange(int(0.08 * RATE)) / RATE
        bub = np.sin(2 * np.pi * (300 + 1200 * d) * d) * np.exp(-d * 40)
        add(out[:, 0], float(at), bub, 0.05)
        add(out[:, 1], float(at) + 0.01, bub, 0.05)
    thud = np.sin(2 * np.pi * (60 - 20 * np.clip((t - SEABED_HIT) / 0.5, 0, 1)) * t) * env(t, SEABED_HIT, 0.005, 0.4) * 0.35
    out += np.stack([thud, thud], 1)

    # Forces appear: rising sweep for the buoyancy arrow.
    rise = np.sin(2 * np.pi * np.cumsum(200 + 500 * smooth(PUSH + 3.4, PUSH + 4.4, t)) / RATE) * window(t, PUSH + 3.4, PUSH + 4.6, 0.2) * 0.04
    out += np.stack([rise, rise], 1)
    # Air: soft twinkles.
    for at in np.sort(rng.uniform(AIR + 0.3, AIR + 4.5, 16)):
        tw = np.sin(2 * np.pi * rng.uniform(1800, 2600) * t) * env(t, float(at), 0.002, 0.1) * 0.025
        out += np.stack([tw, tw], 1)

    # Loading: a metallic clank per bay, hull creak as it settles.
    for at in np.linspace(LOAD_RUN[0], LOAD_RUN[1], 24):
        d = np.arange(int(0.25 * RATE)) / RATE
        clank = (np.sin(2 * np.pi * 180 * d) + 0.6 * np.sin(2 * np.pi * 431 * d) + 0.3 * np.sin(2 * np.pi * 987 * d)) * np.exp(-d * 18)
        add(out[:, 0], float(at), clank, 0.06)
        add(out[:, 1], float(at) + 0.005, clank, 0.06)
    creak = np.sin(2 * np.pi * np.cumsum(70 + 20 * np.sin(2 * np.pi * 0.7 * t)) / RATE) * window(t, LOAD_RUN[0], LOAD_RUN[1], 0.5) * 0.025
    out += np.stack([creak, creak], 1)

    # Overload: alarm (two tones) while the hull is past the line.
    alarm = np.sign(np.sin(2 * np.pi * np.where((t * 2.5) % 1 < 0.5, 740, 580) * t)) * window(t, OVER - 0.2, BACK - 0.2, 0.05) * 0.04
    out += np.stack([alarm, alarm], 1)

    # Breach: metal tearing, rushing water, then bubbles and a deep impact on the seabed.
    groan = np.sin(2 * np.pi * np.cumsum(90 - 40 * np.clip((t - BREACH) / 1.2, 0, 1)) / RATE) * env(t, BREACH, 0.01, 0.9) * 0.2
    crack = noise * env(t, BREACH, 0.001, 0.12) * 0.45
    out += np.stack([groan + crack, groan + crack * 0.8], 1)
    rush = lowpass(noise, 6) * window(t, BREACH + 0.1, FLOOD[1], 0.4) * 0.22
    out += np.stack([rush, np.roll(rush, 500)], 1)
    for at in np.sort(rng.uniform(FLOOD[0], SINK[1], 70)):
        d = np.arange(int(0.1 * RATE)) / RATE
        bub = np.sin(2 * np.pi * (200 + rng.uniform(400, 1400) * d) * d) * np.exp(-d * 30)
        add(out[:, 0], float(at), bub, 0.05)
        add(out[:, 1], float(at) + 0.007, bub, 0.05)
    impact = np.sin(2 * np.pi * (45 - 20 * np.clip((t - SINK[1]) / 0.8, 0, 1)) * t) * env(t, SINK[1] - 0.15, 0.01, 0.7) * 0.4
    out += np.stack([impact, impact], 1)

    # Question: a soft chime.
    chime = (np.sin(2 * np.pi * 660 * t) + 0.4 * np.sin(2 * np.pi * 1327 * t)) * env(t, END + 0.3, 0.005, 0.8) * 0.08
    out += np.stack([chime, chime], 1)

    duck = np.ones(n)
    for b in beats:
        duck -= 0.55 * window(t, b['start'], b['end'], 0.2)
    out *= (np.clip(duck, 0.4, 1) * (1 - smooth(length - 1.2, length, t)))[:, None]
    peak = np.max(np.abs(out)) or 1
    out = np.tanh(out / peak * 1.4) * 0.5
    pcm = (out * 32767).astype('<i2')
    dest = ROOT / 'public' / SLUG / 'ambience.wav'
    with wave.open(str(dest), 'wb') as f:
        f.setnchannels(2)
        f.setsampwidth(2)
        f.setframerate(RATE)
        f.writeframes(pcm.tobytes())
    return f'{SLUG}/ambience.wav'


if __name__ == '__main__':
    run(SLUG, ambience, seed_base=52000, fix_gain=True, engines=True, description=__doc__)
