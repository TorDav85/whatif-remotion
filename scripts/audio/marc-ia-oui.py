"""Voice-over (XTTS) and procedural sound design for MarcIaOui, fitted to fixed visual slots."""
import wave

from episode import RATE, ROOT, add, pluck, run, smooth, thud, whoosh, window


SLUG = 'marc-ia-oui'

# Story events (seconds) mirrored from src/videos/marc-ia-oui/Scene3D.tsx.
THEORY = 4.8
GENIUS = 10.4
FIRST_YES = 11.6
CHECK = 15.8
DOPAMINE = 21.4
WHY = 27.0
NAME = 32.8
JULIEN = 38.2
WRONG = 40.6
END = 42.4


def ambience(length, beats):
    import numpy as np
    rng = np.random.default_rng(36000)
    n = int(length * RATE)
    t = np.arange(n) / RATE
    mix = np.zeros(n)

    # Music: plucked arpeggio, quieter during the night.
    music = np.zeros(n)
    chords = [[146.83, 185.0, 220.0, 293.66], [123.47, 146.83, 185.0, 246.94],
              [130.81, 164.81, 196.0, 261.63], [110.0, 146.83, 185.0, 220.0]]
    step = 60 / 120 / 2
    for k, at in enumerate(np.arange(0.3, END - 0.4, step)):
        octave = 2
        chord = chords[(k // 8) % 4]
        add(music, float(at), pluck(chord[(k * 3) % 4] * octave, 0.6, rng, 0.995), 0.06)
    mix += music * (1 - 0.5 * window(t, DOPAMINE, NAME, 1.0))

    # Yes sound at FIRST_YES.
    add(mix, FIRST_YES, whoosh(rng, 0.6), 0.25)
    for i, note in enumerate([1046.5, 1318.5, 1568.0]):
        add(mix, FIRST_YES + i * 0.12, pluck(note, 0.5, rng, 0.998), 0.08)

    # Chained yes sounds.
    for at in np.arange(CHECK + 0.8, NAME, 0.35):
        add(mix, float(at), pluck(1567.98, 0.25, rng, 0.99), 0.035)

    # Pendulum tics at night.
    for at in np.arange(DOPAMINE, JULIEN, 0.5):
        add(mix, float(at), thud(rng, 1800, 0.05, 0.3), 0.02)

    # Julien entry sound.
    for at in np.arange(JULIEN, JULIEN + 1.4, 0.45):
        add(mix, float(at), thud(rng, 110, 0.25, 0.6), 0.12)

    # Error buzz at WRONG.
    mix += window(t, WRONG, WRONG + 0.6, 0.05) * np.sign(np.sin(2 * np.pi * 110 * t)) * 0.03

    duck = np.ones(n)
    for b in beats:
        duck -= 0.65 * window(t, b['start'], b['end'], 0.2)
    mix *= np.clip(duck, 0.35, 1) * smooth(0, 0.2, t) * (1 - smooth(END + 2.0, length, t))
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
    run(SLUG, ambience, seed_base=36000, fix_gain=True, description=__doc__)
