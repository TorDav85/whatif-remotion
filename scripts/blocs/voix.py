"""Voix d'une vidéo « blocs » : une prise par ligne, contrôlée par transcription, puis calage au mot.

node scripts/audio/python.mjs scripts/blocs/voix.py prises    <slug> [--essais 2] [--lignes id,id]
node scripts/audio/python.mjs scripts/blocs/voix.py assembler <slug>

Lit   src/videos/<slug>/recit.json   {voix, vitesse, graine, lignes: [{id, texte, dit?, pause?, graine?}]}
Écrit public/<slug>/voix.wav et src/videos/<slug>/mots.json (début et fin de chaque mot).
Les deux étapes sont des processus séparés : XTTS et Whisper ne partagent pas les mêmes bibliothèques CUDA.
« voix » : un nom de voix XTTS, ou « piper:tom » (voix française, rapide sur processeur ; modèle et bibliothèque dans .cache/piper,
à reprendre de huggingface.co/rhasspy/piper-voices fr/fr_FR/tom/medium et de `pip install --target .cache/piper/deps piper-tts`).
XTTS v2 est sous licence CPML : usage non commercial du modèle et des voix produites. Piper « tom » : AGPL v3.
"""
import argparse
import difflib
import hashlib
import json
import os
import re
import sys
import unicodedata
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parents[2]
sys.path[:0] = [str(ROOT / 'scripts/audio'), str(ROOT / 'scripts/audio/xtts')]
SR = 48000
REGLAGES = {'temperature': .55, 'repetition_penalty': 2.0, 'top_k': 40, 'top_p': .85}
PAUSE = .24
PIPER = {'length_scale': .88, 'noise_scale': .52, 'noise_w_scale': .5}


def dossier(slug):
    d = ROOT / '.cache/blocs' / slug
    d.mkdir(parents=True, exist_ok=True)
    return d


def lire(slug):
    return json.loads((ROOT / f'src/videos/{slug}/recit.json').read_text(encoding='utf-8'))


def a_dire(l):
    """Texte envoyé à la voix : sans guillemets ni deux-points, qu'XTTS prononce mal."""
    t = l.get('dit') or l['texte']
    return re.sub(r'\s+', ' ', re.sub(r'[«»]', '', t).replace(' : ', ', ')).replace(' ?', '?').strip()


def fichier(slug, recit, l, k):
    graine = l.get('graine', recit['graine'] + 97 * k)
    cle = hashlib.sha1(json.dumps([a_dire(l), recit['voix'], graine, REGLAGES], ensure_ascii=False).encode()).hexdigest()[:12]
    return dossier(slug) / f"{l['id']}-{cle}.wav", graine


def prises(slug, essais, choix):
    recit = lire(slug)
    a_faire = [(l, *fichier(slug, recit, l, k)) for k in range(essais) for l in recit['lignes'] if (not choix or l['id'] in choix) and not (k and 'graine' in l)]
    a_faire = [x for x in a_faire if not x[1].exists()]
    print(len(a_faire), 'prises à produire', flush=True)
    if not a_faire:
        return
    if recit['voix'].startswith('piper:'):
        return prises_piper(recit['voix'][6:], a_faire)
    if not json.loads((ROOT / '.cache/xtts-cpml-accepted.json').read_text(encoding='utf-8')):
        raise SystemExit('Licence CPML non acceptée : npm run voice:prepare')
    os.environ['COQUI_TOS_AGREED'] = '1'
    os.environ.setdefault('TTS_HOME', str(ROOT / '.cache'))
    os.environ.setdefault('HF_HOME', str(ROOT / '.cache/huggingface'))
    import torch
    from TTS.api import TTS
    tts = TTS('tts_models/multilingual/multi-dataset/xtts_v2').to('cuda' if torch.cuda.is_available() else 'cpu')
    for n, (l, f, graine) in enumerate(a_faire, 1):
        torch.manual_seed(graine)
        np.random.seed(graine % 2**32)
        w = np.asarray(tts.tts(text=a_dire(l), speaker=recit['voix'], language='fr', split_sentences=False, **REGLAGES), np.float32)
        sf.write(f, w, 24000)
        print(f'{n}/{len(a_faire)}', l['id'], graine, round(len(w) / 24000, 2), 's', flush=True)


def prises_piper(nom, a_faire):
    sys.path.insert(0, str(ROOT / '.cache/piper/deps'))
    from piper_tts import PiperVoice, SynthesisConfig
    voix = PiperVoice.load(ROOT / f'.cache/piper/{nom}.onnx')
    for l, f, _ in a_faire:
        w = np.concatenate([c.audio_float_array for c in voix.synthesize(a_dire(l), SynthesisConfig(**PIPER))])
        sf.write(f, w, voix.config.sample_rate)


def simple(m):
    m = unicodedata.normalize('NFD', m.lower().replace('œ', 'oe'))
    return re.sub(r'[^a-z0-9]', '', ''.join(c for c in m if unicodedata.category(c) != 'Mn'))


def mots_affiches(texte):
    """Les mots tels qu'ils s'affichent, sans ponctuation isolée."""
    return [m for m in texte.split() if simple(m)]


def parole(w, sr):
    """Bornes de la voix (énergie par tranches de 10 ms)."""
    n = sr // 100
    e = np.sqrt(np.convolve(w**2, np.ones(n) / n, 'same')[::n] + 1e-12)
    ok = np.flatnonzero(e > max(e.max() * .035, 1e-3))
    return max(0, ok[0] * n - int(.02 * sr)), min(len(w), (ok[-1] + 1) * n + int(.05 * sr))


def assembler(slug):
    from audio import ffmpeg
    import tempfile
    from whisper_device import load_whisper
    recit = lire(slug)
    whisper, ou = load_whisper('small', Path.home() / '.cache/huggingface/hub')
    memoire = dossier(slug) / 'ecoute.json'
    ecoutes = json.loads(memoire.read_text(encoding='utf-8')) if memoire.exists() else {}
    sons, mots, t, ratees = [], [], .12, []
    sons.append(np.zeros(int(t * SR), np.float32))
    for l in recit['lignes']:
        voulus = mots_affiches(l['texte'])
        cible = ''.join(map(simple, voulus))
        notes = []
        # seulement les prises du texte et de la voix actuels : le cache garde aussi les anciennes
        actuelles = {fichier(slug, recit, l, k)[0] for k in range(40)}
        for f in sorted(x for x in dossier(slug).glob(f"{l['id']}-*.wav") if x in actuelles):
            if f.name not in ecoutes:
                segs, _ = whisper.transcribe(str(f), language='fr', word_timestamps=True, beam_size=5, condition_on_previous_text=False, vad_filter=False)
                ecoutes[f.name] = [[w.word.strip(), w.start, w.end] for s in segs for w in s.words]
            entendu = ''.join(simple(w[0]) for w in ecoutes[f.name])
            w, sr = sf.read(f, dtype='float32')
            a, b = parole(w, sr)
            score = difflib.SequenceMatcher(None, cible, entendu).ratio()
            debit = (b - a) / sr / max(1, len(cible))
            notes.append((round(score, 3) - max(0, debit - .1) * 2, f, a, b, entendu, score))
        if not notes:
            raise SystemExit(f"Aucune prise pour « {l['id']} » : lancer d'abord « prises ».")
        note, f, a, b, entendu, score = max(notes, key=lambda x: x[0])
        if score < .93:
            ratees.append((l['id'], round(score, 2), cible, entendu))
        with tempfile.TemporaryDirectory() as tmp:
            w, sr = sf.read(f, dtype='float32')
            sr0 = sr
            sf.write(f'{tmp}/a.wav', w[a:b], sr)
            ffmpeg('-y', '-i', f'{tmp}/a.wav', '-af', f"atempo={recit.get('vitesse', 1)},highpass=f=70,aresample={SR}", '-ar', SR, f'{tmp}/b.wav')
            v, _ = sf.read(f'{tmp}/b.wav', dtype='float32')
        actif = v[np.abs(v) > .01]
        v = v * (.11 / np.sqrt((actif**2).mean()))
        v = np.tanh(v / .8) * .8
        k = min(len(v) // 4, int(.008 * SR))
        v[:k] *= np.linspace(0, 1, k)
        v[-k:] *= np.linspace(1, 0, k)
        # aligner les mots entendus sur les mots voulus, caractère par caractère
        vit = recit.get('vitesse', 1)
        temps = []
        for m, d, e in ecoutes[f.name]:
            s = simple(m)
            temps += [d + (e - d) * i / max(1, len(s)) for i in range(len(s))]
        bloc = {}
        for x, y, n in difflib.SequenceMatcher(None, cible, entendu, autojunk=False).get_matching_blocks():
            for i in range(n):
                bloc[x + i] = temps[y + i]
        duree, pos, debuts = len(v) / SR, 0, []
        for m in voulus:
            i = next((q for q in range(pos, pos + len(simple(m))) if q in bloc), None)
            debuts.append(None if i is None else (bloc[i] - a / sr0) / vit)
            pos += len(simple(m))
        debuts[0] = 0.0
        for i, d in enumerate(debuts):
            if d is None:
                j = next((q for q in range(i + 1, len(debuts)) if debuts[q] is not None), None)
                fin = debuts[j] if j else duree
                debuts[i] = debuts[i - 1] + (fin - debuts[i - 1]) / ((j or len(debuts)) - i + 1)
            debuts[i] = min(duree - .05, max(debuts[i], debuts[i - 1] + .04 if i else 0))
        for i, m in enumerate(voulus):
            fin = debuts[i + 1] if i + 1 < len(voulus) else duree
            mots.append({'m': m, 'l': l['id'], 't': round(t + debuts[i], 3), 'f': round(t + fin, 3)})
        pause = l.get('pause', PAUSE)
        sons += [v, np.zeros(int(pause * SR), np.float32)]
        t += (len(v) + int(pause * SR)) / SR
    memoire.write_text(json.dumps(ecoutes, ensure_ascii=False), encoding='utf-8')
    sortie = ROOT / 'public' / slug
    sortie.mkdir(parents=True, exist_ok=True)
    sf.write(sortie / 'voix.wav', np.concatenate(sons), SR, subtype='PCM_16')
    (ROOT / f'src/videos/{slug}/mots.json').write_text(json.dumps({'duree': round(t, 3), 'mots': mots}, ensure_ascii=False, indent=0) + '\n', encoding='utf-8')
    print(f'{slug} : {len(mots)} mots, {t:.2f} s, Whisper {ou}')
    for r in ratees:
        print('  à vérifier', *r)


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('etape', choices=['prises', 'assembler'])
    p.add_argument('slug')
    p.add_argument('--essais', type=int, default=2)
    p.add_argument('--lignes', default='')
    a = p.parse_args()
    if a.etape == 'prises':
        prises(a.slug, a.essais, set(filter(None, a.lignes.split(','))))
    else:
        assembler(a.slug)
