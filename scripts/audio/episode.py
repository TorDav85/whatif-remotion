"""Shared pipeline of the per-video audio scripts (scripts/audio/<slug>.py).

A script keeps what is its own — the story clock and its `ambience(length, beats)` — and ends with:

    if __name__ == '__main__':
        run(SLUG, ambience, seed_base=29000, fix_gain=True, description=__doc__)

`run` generates the voice takes fitted to the slots of narration.json, calls `ambience`, and writes voice.json.
"""
import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'scripts/audio/xtts'))
from audio import duration, ffmpeg

MODEL = 'tts_models/multilingual/multi-dataset/xtts_v2'
SETTINGS = {'split_sentences': False, 'temperature': 0.5, 'repetition_penalty': 2.0, 'top_k': 40, 'top_p': 0.85,
            'gpt_cond_len': 6, 'gpt_cond_chunk_len': 3}
WINDOWS_VOICE = 'Microsoft Hortense Desktop'
WINDOWS_RATE = 1
MAX_SPEED = 1.3
RATE = 44100


# ---------- Sound helpers (numpy arrays at RATE) ----------
def smooth(a, b, x):
    import numpy as np
    f = np.clip((x - a) / (b - a), 0, 1)
    return f * f * (3 - 2 * f)


def window(t, a, b, fade=1.0):
    return smooth(a - fade, a, t) * (1 - smooth(b, b + fade, t))


def lowpass(x, n):
    import numpy as np
    return np.convolve(x, np.ones(n) / n, mode='same')


def pluck(hz, length, rng, decay=0.996):
    """Karplus-Strong string: a warm, dry acoustic guitar note."""
    import numpy as np
    period = int(RATE / hz)
    buf = rng.uniform(-1, 1, period)
    out = np.empty(int(length * RATE))
    for i in range(len(out)):
        j = i % period
        out[i] = buf[j]
        buf[j] = decay * 0.5 * (buf[j] + buf[(j + 1) % period])
    return out


def add(track, at, sound, gain):
    i = int(at * RATE)
    if i >= len(track):
        return
    n = min(len(sound), len(track) - i)
    track[i:i + n] += sound[:n] * gain


def thud(rng, f0=90, length=0.5, noise=0.8):
    import numpy as np
    d = np.arange(int(length * RATE)) / RATE
    return np.sin(2 * np.pi * f0 * d) * np.exp(-d * 12) + noise * lowpass(rng.standard_normal(len(d)), 5) * np.exp(-d * 18)


def tone(hz, length, decay=12.0):
    import numpy as np
    d = np.arange(int(length * RATE)) / RATE
    return np.sin(2 * np.pi * hz * d) * np.exp(-d * decay)


def whoosh(rng, length=0.35, up=True):
    import numpy as np
    n = int(length * RATE)
    d = np.arange(n) / RATE
    env = np.sin(np.pi * d / length) ** 2
    k = np.linspace(2, 30, n) if up else np.linspace(30, 2, n)
    noise = rng.standard_normal(n)
    out = np.zeros(n)
    for i in range(0, n, 512):
        out[i:i + 512] = lowpass(noise[i:i + 512 + 64], max(2, int(k[i])))[:len(out[i:i + 512])]
    return out * env


# ---------- Loudness ----------
def loudness(path):
    """Integrated loudness (LUFS) and peak (dBFS) with ffmpeg's ebur128 filter."""
    import imageio_ffmpeg
    err = subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-hide_banner', '-nostats', '-i', str(path), '-af', 'ebur128=peak=true', '-f', 'null', '-'],
                         capture_output=True, text=True, encoding='utf-8', errors='replace').stderr
    summary = err[err.rfind('Summary:'):]
    lufs = re.search(r'I:\s+(-?[\d.]+) LUFS', summary)
    peak = re.search(r'Peak:\s+(-?[\d.]+) dBFS', summary)
    return (float(lufs.group(1)) if lufs else None, float(peak.group(1)) if peak else None)


def even_out(beats, target=-16.0):
    """Second pass: single-pass loudnorm is loose on short lines, so measure each line and fix its gain."""
    import imageio_ffmpeg
    exe = imageio_ffmpeg.get_ffmpeg_exe()
    for b in beats:
        path = ROOT / 'public' / b['audio']
        log = subprocess.run([exe, '-hide_banner', '-nostats', '-i', str(path), '-af', 'ebur128', '-f', 'null', '-'],
                             capture_output=True, text=True, encoding='utf-8', errors='replace').stderr
        lufs = float(re.search(r'I:\s+(-?[\d.]+) LUFS', log[log.rfind('Summary:'):]).group(1))
        gain = target - lufs
        if abs(gain) > 0.3:
            tmp = path.with_suffix('.tmp.wav')
            ffmpeg('-y', '-i', path, '-af', f'volume={gain:.2f}dB,alimiter=limit=0.89:level=false', '-ac', '1', '-ar', '24000', tmp)
            tmp.replace(path)
            b['sha256'] = hashlib.sha256(path.read_bytes()).hexdigest()
        print(f"{b['id']:10s} {lufs:6.1f} LUFS -> gain {gain:+.1f} dB", flush=True)


# ---------- Voice takes ----------
def _accept_license():
    os.environ.setdefault('TTS_HOME', str(ROOT / '.cache'))
    os.environ.setdefault('HF_HOME', str(ROOT / '.cache/huggingface'))
    accepted = json.loads((ROOT / '.cache/xtts-cpml-accepted.json').read_text(encoding='utf-8'))
    if accepted.get('model') != MODEL:
        raise RuntimeError('XTTS license acceptance does not match this model.')
    os.environ['COQUI_TOS_AGREED'] = '1'


def _xtts_take(beat, seed, raw, state, check_license):
    import torch
    if state.get('tts') is None:
        if check_license:
            _accept_license()
        from TTS.api import TTS
        device = 'cuda' if torch.cuda.is_available() else 'cpu'
        print(f'Voix : {state["profile"]} ; XTTS sur {device}', flush=True)
        state['tts'] = TTS(MODEL).to(device)
    torch.manual_seed(seed)
    state['tts'].tts_to_file(text=beat['text'], speaker_wav=str(state['reference']), language='fr', file_path=str(raw), **SETTINGS)


def _windows_take(beat, raw):
    """System.Speech, French voice, 24 kHz mono WAV."""
    text = beat['text'].replace('...', '…')
    with tempfile.TemporaryDirectory() as tmp:
        src = Path(tmp) / 'text.txt'
        src.write_text(text, encoding='utf-8')
        script = (
            "Add-Type -AssemblyName System.Speech;"
            "$s = New-Object System.Speech.Synthesis.SpeechSynthesizer;"
            f"$s.SelectVoice('{WINDOWS_VOICE}'); $s.Rate = {WINDOWS_RATE}; $s.Volume = 100;"
            "$f = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(24000, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono);"
            f"$s.SetOutputToWaveFile('{raw}', $f);"
            f"$s.Speak([IO.File]::ReadAllText('{src}', [Text.Encoding]::UTF8)); $s.SetOutputToNull(); $s.Dispose()"
        )
        subprocess.run(['powershell.exe', '-NoProfile', '-Command', script], check=True)


def voice(story, args, slug, seed_base, fix_gain=False, engines=False):
    """One take per beat, cached by text + voice + seed, cleaned, fitted to its slot (≤ ×MAX_SPEED), at -16 LUFS.

    `engines`: the script offers --engine xtts|windows. Its cache keys are laid out differently from the
    XTTS-only scripts; both layouts are kept so existing caches stay valid.
    `fix_gain`: measure each take after loudnorm and correct its gain (one pass undershoots on short takes).
    """
    engine = args.engine if engines else 'xtts'
    state = {}
    if engine == 'xtts':
        if not engines:
            _accept_license()
        from profiles import resolve_reference
        reference, profile = resolve_reference(args.voice)
        state.update(reference=reference, profile=profile)
        ref_hash = hashlib.sha256(reference.read_bytes()).hexdigest()
    else:
        profile = 'windows-hortense'
    cache = ROOT / '.cache' / slug
    cache.mkdir(parents=True, exist_ok=True)
    folder = ROOT / 'public' / slug
    folder.mkdir(parents=True, exist_ok=True)
    out = []
    for i, beat in enumerate(story['beats']):
        seed = beat.get('seed', seed_base + i)
        if not engines:
            identity = json.dumps([beat['text'], ref_hash, seed, SETTINGS, MODEL])
        elif engine == 'xtts':
            identity = json.dumps([beat['text'], seed, ref_hash, SETTINGS, MODEL], ensure_ascii=False)
        else:
            identity = json.dumps([beat['text'], seed, WINDOWS_VOICE, WINDOWS_RATE], ensure_ascii=False)
        key = hashlib.sha256(identity.encode()).hexdigest()
        raw = cache / f'{key}.wav'
        if args.force or not raw.exists():
            if engine == 'xtts':
                _xtts_take(beat, seed, raw, state, check_license=engines)
            else:
                _windows_take(beat, raw)
        clean = cache / f'{key}-clean.wav'
        if args.force or not clean.exists():
            ffmpeg('-y', '-i', raw, '-af',
                   'silenceremove=start_periods=1:start_duration=0.02:start_threshold=-42dB,areverse,'
                   'silenceremove=start_periods=1:start_duration=0.04:start_threshold=-42dB,areverse,'
                   'silenceremove=stop_periods=-1:stop_duration=0.5:stop_threshold=-38dB:stop_silence=0.22',
                   '-ac', '1', '-ar', '24000', clean)
        start, end = beat['slot']
        natural = duration(clean)
        # XTTS répète parfois une phrase : la prise brute dure alors plusieurs fois la prise détourée,
        # et le détourage de silence masque la répétition (phrase tronquée, débit impossible). On le dit.
        raw_duration = duration(raw)
        if raw_duration > max(8.0, 1.8 * natural):
            print(f"RÉPÉTITION {beat['id']:10s} brut {raw_duration:5.2f} s -> détouré {natural:5.2f} s : changer la seed", flush=True)
        speed = max(1.0, natural / (end - start))
        if speed > MAX_SPEED and getattr(args, 'measure', False):
            print(f"TROP LONG {beat['id']:10s} {natural:5.2f} s pour {end - start:4.1f} s (x{speed:.2f})", flush=True)
            speed = MAX_SPEED
        if speed > MAX_SPEED:
            raise RuntimeError(f'{beat["id"]} : {natural:.2f} s pour un créneau de {end - start:.2f} s '
                               f'(×{speed:.2f}). Raccourcis le texte ou change la seed.')
        dest = folder / f'{beat["id"]}.wav'
        ffmpeg('-y', '-i', clean, '-af', f'atempo={speed:.6f},loudnorm=I=-16:TP=-1.5:LRA=7',
               '-ac', '1', '-ar', '24000', dest)
        if fix_gain:
            lufs, peak = loudness(dest)
            if lufs is not None and abs(lufs + 16) > 0.6:
                # Peak kept under -1 dB.
                gain = min(-16 - lufs, -1.0 - (peak if peak is not None else -1.5))
                fixed = cache / f'{key}-gain.wav'
                ffmpeg('-y', '-i', dest, '-af', f'volume={gain:.2f}dB', '-ac', '1', '-ar', '24000', fixed)
                fixed.replace(dest)
        measured = duration(dest)
        out.append({'id': beat['id'], 'text': beat['text'], 'start': start, 'duration': round(measured, 4),
                    'end': round(start + measured, 4), 'speed': round(speed, 4), 'seed': seed,
                    'audio': f'{slug}/{beat["id"]}.wav', 'sha256': hashlib.sha256(dest.read_bytes()).hexdigest()})
        print(f'{beat["id"]:10s} {measured:5.2f} s  (créneau {end - start:4.1f} s, ×{speed:.2f})', flush=True)
    return out, profile


def proportional_captions(beats, max_words=5, max_chars=26):
    """Caption groups of ≤ 5 words, timed by character count over each take (no Whisper)."""
    segments, words = [], []
    for b in beats:
        tokens = b['text'].replace('...', '…').split()
        weights = [len(w) + 1.5 + (3 if w[-1] in '.,:;?!…' else 0) for w in tokens]
        total = sum(weights)
        clock = b['start']
        timed = []
        for w, k in zip(tokens, weights):
            d = b['duration'] * k / total
            timed.append({'start': round(clock, 3), 'end': round(clock + d * 0.85, 3), 'text': w, 'beat': b['id']})
            clock += d
        words += timed
        group = []
        for w in timed:
            text = ' '.join(x['text'] for x in group + [w])
            if group and (len(group) >= max_words or len(text) > max_chars):
                segments.append({'start': group[0]['start'], 'end': group[-1]['end'], 'text': ' '.join(x['text'] for x in group), 'beat': b['id']})
                group = []
            group.append(w)
            if w['text'][-1] in '.:?!…':
                segments.append({'start': group[0]['start'], 'end': group[-1]['end'], 'text': ' '.join(x['text'] for x in group), 'beat': b['id']})
                group = []
        if group:
            segments.append({'start': group[0]['start'], 'end': group[-1]['end'], 'text': ' '.join(x['text'] for x in group), 'beat': b['id']})
    return {'source': 'voice.json', 'method': 'proportionnel-au-texte', 'maxWords': max_words, 'maxChars': max_chars,
            'segments': segments, 'words': words}


# ---------- Entry point ----------
def run(slug, ambience, seed_base, description=None, fix_gain=False, even=False, engines=False, measure=False):
    """Command line of a video's audio script: voice takes, ambience, voice.json.

    `seed_base`: default XTTS seed of beat i is seed_base + i (unique per video).
    `even`: second loudness pass over the finished takes (`even_out`).
    `engines`: add --engine xtts|windows and write proportional captions when Whisper has not run.
    `measure`: add --measure, which reports takes too long for their slot instead of failing.
    """
    parser = argparse.ArgumentParser(description=description)
    if engines:
        parser.add_argument('--engine', choices=['xtts', 'windows'], default='xtts')
        parser.add_argument('--voice', help='profil vocal XTTS (par défaut : profil actif)')
    else:
        parser.add_argument('--voice', help='profil vocal (par défaut : profil actif)')
    parser.add_argument('--force', action='store_true', help='régénère toutes les prises')
    if measure:
        parser.add_argument('--measure', action='store_true', help='signale les prises trop longues sans échouer')
    args = parser.parse_args()
    story = json.loads((ROOT / 'src/videos' / slug / 'narration.json').read_text(encoding='utf-8'))
    beats, profile = voice(story, args, slug, seed_base, fix_gain=fix_gain, engines=engines)
    if even:
        even_out(beats)
    amb = ambience(story['duration'], beats)
    result = {'voice': profile, 'ambience': amb, 'beats': beats}
    (ROOT / 'src/videos' / slug / 'voice.json').write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    if engines:
        captions = ROOT / 'src/videos' / slug / 'captions.json'
        if args.engine == 'windows' or not captions.exists():
            captions.write_text(json.dumps(proportional_captions(beats), ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(f'OK : {len(beats)} répliques + ambiance -> public/{slug}/', flush=True)
