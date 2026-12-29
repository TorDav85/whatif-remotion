"""Voice-over and procedural sound design for MarcPercer, fitted to fixed visual slots.

Two voice engines:
  --engine xtts     (default) XTTS v2 with a voice profile, like the other Marc episodes (needs .venv + voice-samples).
  --engine windows  the French Windows voice (Microsoft Hortense, System.Speech) — a stand-in when XTTS is not set up.
Both go through the same cleaning, slot fitting (≤ ×1.3) and loudness steps, and write voice.json + captions.json
(captions timed proportionally to the text when Whisper is not run; `npm run captions -- marc-percer` replaces them).
"""
import wave

from episode import RATE, ROOT, add, lowpass, pluck, run, smooth, tone, whoosh, window


SLUG = 'marc-percer'


# Story events (seconds) mirrored from src/videos/marc-percer/Scene3D.tsx.
BLAME = 5.0
BLAME_POPS = (5.9, 7.4, 8.9)
OPEN = 10.6
SWIPE = 15.6
FAST_SWIPES = (18.4, 19.3, 20.1, 20.8)
SIGNAL = 21.8
GOOD_CURVE = 24.6
BUY = 27.6
BOTS_IN = (28.4, 30.2)
NOTHING = 31.2
FAKE = 38.0
BOTS_TURN = 38.6
BANNED = 41.6
BOTS_OUT = 42.8
JULIEN = 43.8
ADVICE = 46.4
REDO = 48.8
DOMINO_START = 49.4
DOMINO_COUNT = 26
DOMINO_STEP = 0.075
CLIMB = 56.0
PUNCH = 62.0
END = 71.0


def ambience(length, beats):
    import numpy as np
    rng = np.random.default_rng(91)
    n = int(length * RATE)
    t = np.arange(n) / RATE
    mix = np.zeros(n)

    # Music: a light lo-fi plucked loop (A minor), stuck while Marc fails, brighter from the redo on.
    music = np.zeros(n)
    sad = [[220.0, 261.63, 329.63, 392.0], [174.61, 220.0, 261.63, 349.23],
           [196.0, 246.94, 293.66, 392.0], [164.81, 207.65, 246.94, 329.63]]
    bright = [[261.63, 329.63, 392.0, 523.25], [196.0, 246.94, 293.66, 392.0],
              [220.0, 261.63, 329.63, 440.0], [174.61, 220.0, 261.63, 349.23]]
    step = 60 / 92 / 2
    for k, at in enumerate(np.arange(0.3, END - 0.3, step)):
        happy = at >= REDO
        chord = bright[(k // 8) % 4] if happy else sad[(k // 8) % 4]
        add(music, at, pluck(chord[(k * 3) % 4] * 2, 0.7, rng, 0.995), 0.05 if not happy else 0.06)
        if k % 4 == 0:
            add(music, at, pluck(chord[0] / 2, 1.1, rng, 0.995), 0.11)
    # Lo-fi kick on the beat, louder once the video takes off.
    for k, at in enumerate(np.arange(0.3, END - 0.3, step * 2)):
        gain = 0.08 if at < CLIMB else 0.14
        add(music, at, tone(55, 0.25, 18), gain)
    mix += music * smooth(0, 1.0, t)

    # Hook: a sad "12 views" notification blip.
    add(mix, 1.4, tone(660, 0.18, 20), 0.08)
    add(mix, 1.55, tone(520, 0.25, 14), 0.08)
    # Blame: a question "boing" per pop.
    for at in BLAME_POPS:
        d = np.arange(int(0.3 * RATE)) / RATE
        add(mix, at, np.sin(2 * np.pi * np.cumsum(300 + 500 * d) / RATE) * np.exp(-d * 8), 0.07)
    # Feed: ticking seconds, then swipe whooshes.
    for s in range(4):
        add(mix, OPEN + 1.5 + s, tone(1800, 0.05, 60), 0.05)
    add(mix, SWIPE, whoosh(rng, 0.45), 0.35)
    for at in FAST_SWIPES:
        add(mix, at, whoosh(rng, 0.3), 0.25)
    # Retention bars: rising blips, then a bright chord for the good curve.
    for i in range(14):
        add(mix, SIGNAL + 0.3 + i * 0.12, tone(900 - i * 35, 0.08, 40), 0.04)
    for i in range(14):
        add(mix, GOOD_CURVE + i * 0.09, tone(700 + i * 40, 0.08, 40), 0.04)
    # Bought followers: a cash register, then pops as the bots appear.
    add(mix, BUY + 2.2, tone(2400, 0.4, 10) + tone(3200, 0.4, 12), 0.06)
    for at in np.sort(rng.uniform(BOTS_IN[0], BOTS_IN[1] + 0.4, 24)):
        add(mix, float(at), tone(rng.uniform(500, 900), 0.06, 50), 0.035)
    # Nothing: a flat "womp womp".
    for k, f in enumerate((300, 280, 260)):
        d = np.arange(int(0.45 * RATE)) / RATE
        add(mix, NOTHING + 1.4 + k * 0.45, np.sign(np.sin(2 * np.pi * (f - 30 * d) * d)) * lowpass(np.ones(len(d)), 1) * np.exp(-d * 4), 0.03)
    # Bots turn away (shuffle), banned buzzer, bots vanish.
    add(mix, BOTS_TURN, whoosh(rng, 0.6, up=False), 0.18)
    d = np.arange(int(0.5 * RATE)) / RATE
    add(mix, BANNED, np.sign(np.sin(2 * np.pi * 110 * d)) * np.exp(-d * 3), 0.05)
    add(mix, BOTS_OUT, whoosh(rng, 0.5), 0.2)
    # Advice: a light "ding".
    add(mix, ADVICE, tone(1320, 0.6, 6) + 0.5 * tone(1980, 0.6, 8), 0.06)
    # Dominoes: one clack per domino.
    for i in range(DOMINO_COUNT):
        d = np.arange(int(0.05 * RATE)) / RATE
        add(mix, DOMINO_START + i * DOMINO_STEP + 0.1, rng.standard_normal(len(d)) * np.exp(-d * 120) + 0.5 * np.sin(2 * np.pi * 2200 * d) * np.exp(-d * 90), 0.08)
    # Climb: notification pings that speed up.
    pings = np.cumsum(np.maximum(0.06, 0.5 * np.exp(-np.arange(40) * 0.09)))
    for at in CLIMB + 0.4 + pings:
        if at < PUNCH - 0.3:
            add(mix, float(at), tone(rng.choice([1320, 1568, 1760]), 0.12, 25), 0.04)
    # Punch: a happy chord.
    for f in (523.25, 659.25, 783.99):
        add(mix, PUNCH + 0.6, pluck(f, 1.6, rng, 0.997), 0.08)

    duck = np.ones(n)
    for b in beats:
        duck -= 0.7 * window(t, b['start'], b['end'], 0.2)
    mix *= np.clip(duck, 0.3, 1) * smooth(0, 0.2, t) * (1 - smooth(min(END + 3.0, length - 0.6), length, t))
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
    run(SLUG, ambience, seed_base=41000, fix_gain=True, engines=True, description=__doc__)
