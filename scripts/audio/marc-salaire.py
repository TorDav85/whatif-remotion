"""Voice-over (XTTS) and procedural sound design for MarcSalaire, fitted to fixed visual slots."""
import wave

from episode import RATE, ROOT, add, lowpass, pluck, run, smooth, window


SLUG = 'marc-salaire'


# Story events (seconds) mirrored from src/videos/marc-salaire/Scene3D.tsx.
PAYMENTS = [0.6, 6.4, 17.0, 29.0, 48.0]  # bank notifications
RING = (12.0, 15.0)
TV = 24.2
NIGHT = 34.2
CAR = 35.0
MSG = [53.6, 59.0]
BELL = 66.6
DOOR_OPEN = 68.6
END = 76.8


def ambience(length, beats):
    import numpy as np
    rng = np.random.default_rng(61)
    n = int(length * RATE)
    t = np.arange(n) / RATE
    noise = rng.standard_normal(n)
    mix = np.zeros(n)

    # Music: light and bouncy while the money rains, then a low pulsing thriller bed from the black car on.
    music = np.zeros(n)
    happy = [[130.81, 164.81, 196.0, 261.63], [174.61, 220.0, 261.63, 349.23],
             [196.0, 246.94, 293.66, 392.0], [130.81, 164.81, 196.0, 261.63]]
    step = 60 / 118 / 2
    for k, at in enumerate(np.arange(0.3, NIGHT - 0.3, step)):
        chord = happy[(k // 8) % 4]
        add(music, at, pluck(chord[(k * 3) % 4] * 2, 0.6, rng, 0.99), 0.055)
        if k % 2 == 0:
            add(music, at, pluck(chord[0] / 2, 0.8, rng, 0.993), 0.11)
    mix += music * smooth(0, 0.8, t)
    # Thriller: a minor drone and a heartbeat-like pulse that speeds up toward midnight.
    tense = window(t, NIGHT, DOOR_OPEN + 0.3, 1.0)
    mix += tense * (np.sin(2 * np.pi * 55 * t) + 0.5 * np.sin(2 * np.pi * 65.41 * t) + 0.3 * np.sin(2 * np.pi * 82.41 * t)) * (0.03 + 0.03 * smooth(NIGHT, BELL, t))
    at = NIGHT + 0.5
    while at < DOOR_OPEN:
        bpm = 70 + 60 * smooth(NIGHT, BELL, at)
        d = np.arange(int(0.2 * RATE)) / RATE
        add(mix, at, np.sin(2 * np.pi * 50 * d) * np.exp(-d * 20), 0.25)
        at += 60 / bpm
    # Rising strings into the doorbell, then silence.
    riser = window(t, 60.0, BELL, 0.3) * smooth(60.0, BELL, t)
    mix += riser * np.sin(2 * np.pi * np.cumsum(220 + 220 * smooth(60.0, BELL, t)) / RATE) * 0.04

    # Bank notification: a two-note "ka-ching" with a coin shimmer.
    for at in PAYMENTS:
        for off, hz in [(0.0, 1318.5), (0.09, 1760.0)]:
            d = np.arange(int(0.5 * RATE)) / RATE
            add(mix, at + off, np.sin(2 * np.pi * hz * d) * np.exp(-d * 8), 0.14)
        for c in rng.uniform(at, at + 0.4, 8):
            d = np.arange(int(0.05 * RATE)) / RATE
            add(mix, float(c), np.sin(2 * np.pi * rng.uniform(3000, 5000) * d) * np.exp(-d * 60), 0.03)
    # Phone ringing out, nobody answers.
    for at in np.arange(*RING, 1.5):
        d = np.arange(int(0.8 * RATE)) / RATE
        ring = (np.sin(2 * np.pi * 440 * d) + np.sin(2 * np.pi * 480 * d)) * 0.5 * (d < 0.7)
        add(mix, float(at), ring, 0.05)
    # The TV switches on: a whoosh and a little fanfare.
    d = np.arange(int(0.6 * RATE)) / RATE
    add(mix, TV - 0.3, lowpass(rng.standard_normal(len(d)), 6) * np.sin(np.pi * d / 0.6) ** 2, 0.18)
    for i, hz in enumerate([523.25, 659.25, 783.99, 1046.5]):
        add(mix, TV + 0.1 * i, pluck(hz, 0.6, rng, 0.99), 0.12)
    # Night: the car idling below.
    idle = window(t, CAR, 52.0, 0.8)
    mix += idle * lowpass(noise, 60) * (0.6 + 0.4 * np.sin(2 * np.pi * 14 * t)) * 0.25
    # Message notifications: a sharp double blip.
    for at in MSG:
        for off in (0.0, 0.12):
            d = np.arange(int(0.08 * RATE)) / RATE
            add(mix, at + off, np.sin(2 * np.pi * 1500 * d) * np.exp(-d * 30), 0.2)
    # Midnight: clock chime, doorbell, then the door creaks open.
    for i in range(3):
        d = np.arange(int(1.2 * RATE)) / RATE
        add(mix, 64.8 + 0.55 * i, (np.sin(2 * np.pi * 392 * d) + 0.4 * np.sin(2 * np.pi * 784 * d)) * np.exp(-d * 3), 0.06)
    for off, hz in [(0.0, 659.25), (0.45, 523.25)]:
        d = np.arange(int(0.8 * RATE)) / RATE
        add(mix, BELL + off, np.sin(2 * np.pi * hz * d) * np.exp(-d * 4), 0.22)
    d = np.arange(int(1.2 * RATE)) / RATE
    add(mix, DOOR_OPEN, np.sin(2 * np.pi * np.cumsum(260 + 120 * np.sin(2 * np.pi * 2.5 * d)) / RATE) * np.sin(np.pi * d / 1.2) ** 2, 0.06)
    # A bright sting on the end card.
    for i, hz in enumerate([392.0, 523.25, 659.25]):
        add(mix, END + 0.1 + 0.08 * i, pluck(hz * 2, 0.8, rng, 0.993), 0.12)

    duck = np.ones(n)
    for b in beats:
        duck -= 0.45 * window(t, b['start'], b['end'], 0.2)
    mix *= np.clip(duck, 0.45, 1) * smooth(0, 0.15, t) * (1 - smooth(length - 1.0, length, t))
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
