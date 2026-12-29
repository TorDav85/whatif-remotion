"""Voice-over (XTTS) and procedural sound design for MarcFour, fitted to fixed visual slots."""
import wave

from episode import RATE, ROOT, add, lowpass, pluck, run, smooth, window


SLUG = 'marc-four'


# Story events (seconds) mirrored from src/videos/marc-four/Scene3D.tsx.
DOOR_CLOSE = 8.0
MINUTES = [21.0, 32.0, 39.0, 46.4, 57.6]  # temperature doubles
KNOCKS = [22.2, 22.6, 23.0, 24.4, 24.8, 25.2]
FIRE = 40.2
POPCORN = (53.4, 57.0)
CRUMBLE = (60.6, 64.0)
DOOR_OPEN = 69.8
SNEEZE = 72.6
END = 80.8


def ambience(length, beats):
    import numpy as np
    rng = np.random.default_rng(47)
    n = int(length * RATE)
    t = np.arange(n) / RATE
    noise = rng.standard_normal(n)
    mix = np.zeros(n)

    # Music: bouncy plucked bass and arpeggio, cartoon style; it stops dead when Marc crumbles.
    music = np.zeros(n)
    chords = [[130.81, 164.81, 196.0, 261.63], [174.61, 220.0, 261.63, 349.23],
              [196.0, 246.94, 293.66, 392.0], [130.81, 164.81, 196.0, 261.63]]
    step = 60 / 116 / 2
    for k, at in enumerate(np.arange(0.3, CRUMBLE[0] - 0.4, step)):
        chord = chords[(k // 8) % 4]
        add(music, at, pluck(chord[(k * 3) % 4] * 2, 0.6, rng, 0.99), 0.06)
    for k, at in enumerate(np.arange(0.3, CRUMBLE[0] - 0.4, step * 2)):
        add(music, at, pluck(chords[(k // 4) % 4][0] / 2, 0.8, rng, 0.993), 0.13)
    for k, at in enumerate(np.arange(75.0, END - 0.6, step)):
        chord = chords[(k // 8) % 4]
        add(music, at, pluck(chord[(k * 3) % 4] * 2, 0.6, rng, 0.99), 0.06)
        if k % 2 == 0:
            add(music, at, pluck(chord[0] / 2, 0.8, rng, 0.993), 0.13)
    mix += music * smooth(0, 1.0, t)

    # Oven hum and fan from the door closing until it opens: pitch and level rise with the heat.
    heat = np.zeros(n)
    for i, at in enumerate(MINUTES):
        heat += smooth(at, at + 1.2, t)
    hz = 70 * (1 + 0.18 * heat)
    phase = 2 * np.pi * np.cumsum(hz) / RATE
    oven = window(t, DOOR_CLOSE, DOOR_OPEN, 0.4)
    fan = lowpass(lowpass(noise, 40), 40)
    fan /= np.max(np.abs(fan)) or 1
    mix += oven * (np.sin(phase) + 0.4 * np.sin(2 * phase)) * (0.03 + 0.012 * heat)
    mix += oven * fan * (0.05 + 0.04 * heat)

    # Door slam, then a timer ding at each doubling.
    d = np.arange(int(0.3 * RATE)) / RATE
    add(mix, DOOR_CLOSE, np.sin(2 * np.pi * 90 * d) * np.exp(-d * 18) + lowpass(rng.standard_normal(len(d)), 3) * np.exp(-d * 30), 0.35)
    for at in MINUTES:
        d = np.arange(int(1.2 * RATE)) / RATE
        ding = (np.sin(2 * np.pi * 1568 * d) + 0.4 * np.sin(2 * np.pi * 3136 * d)) * np.exp(-d * 4)
        add(mix, at, ding, 0.12)
    # Knocks on the glass.
    for at in KNOCKS:
        d = np.arange(int(0.12 * RATE)) / RATE
        add(mix, at, np.sin(2 * np.pi * 220 * d) * np.exp(-d * 45) + 0.4 * rng.standard_normal(len(d)) * np.exp(-d * 120), 0.3)
    # Sizzle and steam from minute 2, fire crackle from minute 3.
    sizzle = noise - lowpass(noise, 4)
    mix += window(t, 32.0, CRUMBLE[1], 0.6) * sizzle * 0.025 * (0.5 + 0.5 * smooth(32, 50, t))
    d = np.arange(int(0.9 * RATE)) / RATE
    add(mix, FIRE, lowpass(rng.standard_normal(len(d)), 2) * np.sin(np.pi * d / 0.9) ** 0.5, 0.25)  # whoomp
    for at in rng.uniform(FIRE, CRUMBLE[0], 140):
        d = np.arange(int(0.02 * RATE)) / RATE
        add(mix, float(at), rng.standard_normal(len(d)) * np.exp(-d * 250), 0.08)
    # Popcorn pops.
    for at in rng.uniform(*POPCORN, 26):
        d = np.arange(int(0.05 * RATE)) / RATE
        add(mix, float(at), lowpass(rng.standard_normal(len(d)), 2) * np.exp(-d * 90), 0.18)
    # Crumbling into dust: a long sandy hiss.
    sand = lowpass(noise, 3)
    mix += window(t, CRUMBLE[0], CRUMBLE[1], 0.3) * sand * 0.12
    for at in rng.uniform(*CRUMBLE, 50):
        d = np.arange(int(0.03 * RATE)) / RATE
        add(mix, float(at), rng.standard_normal(len(d)) * np.exp(-d * 120), 0.06)
    # Door creak, then a cartoon sneeze: a rising "ah" and a sharp "tchoum".
    d = np.arange(int(1.0 * RATE)) / RATE
    creak = np.sin(2 * np.pi * np.cumsum(300 + 150 * np.sin(2 * np.pi * 3 * d)) / RATE) * np.sin(np.pi * d) ** 2
    add(mix, DOOR_OPEN, creak, 0.05)
    d = np.arange(int(0.9 * RATE)) / RATE
    ah = np.sin(2 * np.pi * np.cumsum(220 + 260 * d) / RATE) * np.sin(np.pi * d / 0.9) ** 2
    add(mix, SNEEZE - 1.0, ah, 0.08)
    d = np.arange(int(0.35 * RATE)) / RATE
    add(mix, SNEEZE, (rng.standard_normal(len(d)) - lowpass(rng.standard_normal(len(d)), 3)) * np.exp(-d * 12), 0.45)

    duck = np.ones(n)
    for b in beats:
        duck -= 0.45 * window(t, b['start'], b['end'], 0.2)
    mix *= np.clip(duck, 0.45, 1) * smooth(0, 0.2, t) * (1 - smooth(END + 2.5, length, t))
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
