"""Voice-over (XTTS) and procedural sound design for MarcGeantCourt (pilot 1.11), fitted to fixed visual slots."""
import json
import wave

from episode import RATE, ROOT, run, smooth, window


SLUG = 'marc-geant-court'


def source_ambience():
    """MarcGeant's sound design on its own timeline, without its voice ducking."""
    import importlib.util
    spec = importlib.util.spec_from_file_location('marc_geant', ROOT / 'scripts/audio/marc-geant.py')
    geant = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(geant)
    geant.SLUG = f'{SLUG}/source'
    (ROOT / 'public' / SLUG / 'source').mkdir(parents=True, exist_ok=True)
    path = ROOT / 'public' / geant.ambience(83, [])
    with wave.open(str(path), 'rb') as f:
        import numpy as np
        data = np.frombuffer(f.readframes(f.getnframes()), dtype='<i2').reshape(-1, 2).astype(float) / 32767
    path.unlink()
    path.parent.rmdir()
    return data


def ambience(length, beats):
    """Cut the source ambience like the picture (editorial.json), then duck it under the new voice."""
    import numpy as np
    edit = json.loads((ROOT / 'src/videos' / SLUG / 'editorial.json').read_text(encoding='utf-8'))['edit']
    src = source_ambience()
    n = int(length * RATE)
    out = np.zeros((n, 2))
    fade = int(0.03 * RATE)
    for seg in edit:
        a = int(seg['src'] * RATE)
        k = int(seg['dur'] * RATE)
        piece = src[a:a + k].copy()
        ramp = np.linspace(0, 1, fade)[:, None]
        piece[:fade] *= ramp
        piece[-fade:] *= ramp[::-1]
        at = int(seg['at'] * RATE)
        out[at:at + len(piece)] += piece[:max(0, n - at)]
    t = np.arange(n) / RATE
    duck = np.ones(n)
    for b in beats:
        duck -= 0.45 * window(t, b['start'], b['end'], 0.2)
    out *= (np.clip(duck, 0.45, 1) * (1 - smooth(length - 0.6, length, t)))[:, None]
    stereo = (np.clip(out, -1, 1) * 32767).astype('<i2')
    dest = ROOT / 'public' / SLUG / 'ambience.wav'
    with wave.open(str(dest), 'wb') as f:
        f.setnchannels(2)
        f.setsampwidth(2)
        f.setframerate(RATE)
        f.writeframes(stereo.tobytes())
    return f'{SLUG}/ambience.wav'


if __name__ == '__main__':
    run(SLUG, ambience, seed_base=27000, even=True, description=__doc__)
