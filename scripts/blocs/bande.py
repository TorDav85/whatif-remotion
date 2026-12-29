"""Bande-son d'une vidéo « blocs » : voix, musique baissée sous la voix, effets calés sur les mots.

node scripts/audio/python.mjs scripts/blocs/bande.py <slug>

Lit   src/videos/<slug>/{mots,sons}.json et public/<slug>/voix.wav
Écrit public/<slug>/bande.wav (48 kHz stéréo, ≈ −16 LUFS, crête ≤ −1 dB).
sons.json : {musique: {fichier, gain, coupes: [[repère début, repère fin, gain]]}, effets: [[repère, nom, gain dB, options?]]}
sousVoix (0 à 1, 0 par défaut) : part des effets retirée pendant la parole, quand ils couvrent des mots.
Repères : « ligne », « ligne:2 », « ligne+0.4 », « ligne>0.1 » (voir src/blocs/montage.ts).
Noms : un fichier de src/blocs/sons, « sfx:<nom> » (npm run sfx -- --list) ou « syn:<nom> » (fonctions ci-dessous).
Options : {"d": durée en s, "pan": -1..1, "n": répétitions, "pas": écart en s, "vitesse": 1}
"""
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

import imageio_ffmpeg
import numpy as np
import soundfile as sf
from scipy.signal import butter, lfilter, resample, sosfilt

ROOT = Path(__file__).resolve().parents[2]
SR = 48000
hasard = np.random.default_rng(7)
temps = lambda d: np.arange(int(d * SR)) / SR
bruit = lambda d: hasard.standard_normal(int(d * SR))


def filtre(x, bas=None, haut=None, ordre=2):
    if bas:
        x = sosfilt(butter(ordre, bas, 'highpass', fs=SR, output='sos'), x)
    if haut:
        x = sosfilt(butter(ordre, haut, 'lowpass', fs=SR, output='sos'), x)
    return x


def pose(sortie, x, t, g=1.0):
    a = int(t * SR)
    n = min(len(x), len(sortie) - a)
    if n > 0:
        sortie[a:a + n] += g * x[:n]


def toc(d=.2):  # poing sur une porte en bois
    t = temps(d)
    corps = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, a, k in [(118, 1, 30), (196, .6, 42), (331, .3, 60), (540, .15, 80)])
    return corps + .5 * filtre(bruit(d), 300, 2400) * np.exp(-t * 130)


def grondement(d=2.0):  # la ville tremble
    t = temps(d)
    x = filtre(bruit(d), 28, 110) * 5 + .5 * np.sin(2 * np.pi * (43 + 4 * np.sin(t * 9)) * t)
    x += 1.6 * filtre(bruit(d), 160, 480) * (.5 + .5 * np.sin(2 * np.pi * 11 * t)) ** 2
    return x * np.minimum(1, t / .12) * np.minimum(1, (d - t) / .5)


def croc(d=.42):  # croûte qui casse
    x = np.zeros(int(d * SR))
    for t0 in np.concatenate([[0], np.sort(hasard.uniform(.02, d * .7, 26))]):
        e = .02 + hasard.random() * .02
        pose(x, filtre(bruit(e), 900 + hasard.random() * 1200, 7000) * np.exp(-temps(e) * 170), t0, 1.6 if t0 == 0 else .3 + .7 * hasard.random())
    return x


def roucoule(d=1.0):  # roucoulement : note grave, roulée
    t = temps(d)
    f = 1 + .16 * np.sin(np.pi * t / d)
    phase = 2 * np.pi * np.cumsum(215 * f) / SR
    env = np.sin(np.pi * np.clip(t / d, 0, 1)) ** .6 * (.45 + .55 * np.abs(np.sin(2 * np.pi * 12 * t)))
    return (np.sin(phase) + .22 * np.sin(2 * phase) + .06 * np.sin(3 * phase)) * env


def geant(d=1.8):  # le même, une octave et demie plus bas
    x = roucoule(d / 2.6)
    return resample(x, int(len(x) * 2.6)) + .25 * grondement(d)[:int(len(x) * 2.6)]


def aile(d=.9):  # un battement d'aile immense
    t = temps(d)
    e = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2
    return (filtre(bruit(d), 60, 420) * 3 + filtre(bruit(d), 500, 1800) * .5 * e) * e


def cloche(d=2.6):  # coup de minuit
    t = temps(d)
    return sum(a * np.sin(2 * np.pi * 196 * r * t) * np.exp(-t * k) for r, a, k in [(.5, .5, 1), (1, 1, 1.4), (1.19, .6, 1.9), (1.5, .35, 2.4), (2, .5, 2.8), (2.74, .22, 4), (3.76, .12, 6)])


def foule(d=1.4):  # cris : voyelles désaccordées qui montent puis retombent
    t, x = temps(d), np.zeros(int(d * SR))
    for _ in range(18):
        f0, dep = hasard.uniform(280, 760), hasard.uniform(0, .18)
        k = np.clip((t - dep) / (d - dep), 0, 1)
        f = f0 * (1 + .3 * np.sin(np.pi * k ** .6)) * (1 + .02 * np.sin(2 * np.pi * hasard.uniform(5, 8) * t))
        p = 2 * np.pi * np.cumsum(f) / SR
        source = sum(np.sin(h * p) / h for h in range(1, 9))
        voyelle = filtre(source, 700, 1500, 1) + .5 * filtre(source, 2300, 3300, 1)
        x += voyelle * np.sin(np.pi * k) ** .5 * hasard.uniform(.5, 1)
    return x


def roulettes(d=1.2):  # rollers sur le trottoir
    t = temps(d)
    x = filtre(bruit(d), 250, 1600) * (.6 + .4 * np.sin(2 * np.pi * 27 * t))
    for t0 in np.arange(.08, d - .1, .24):
        pose(x, toc(.06), t0, .5)
    return x * np.sin(np.pi * np.clip(t / d, 0, 1)) ** .5


def pas(d=1.6):  # course
    x = np.zeros(int(d * SR))
    for i, t0 in enumerate(np.arange(0, d - .1, .185)):
        pose(x, filtre(bruit(.08), 120, 900 + 200 * (i % 2)) * np.exp(-temps(.08) * 60), t0)
    return x


def vent(d=3.0):
    t = temps(d)
    x = filtre(bruit(d), 120, 700, 1)
    return x * (.6 + .4 * np.sin(2 * np.pi * .35 * t + 1)) * np.minimum(1, t / .4) * np.minimum(1, (d - t) / .6)


def voyelle_glissee(d, f0, f1, tremble=0.0):  # voix de la lune : une seule voyelle qui glisse
    t = temps(d)
    k = np.clip(t / d, 0, 1)
    f = f0 * (f1 / f0) ** k * (1 + .018 * np.sin(2 * np.pi * 5.5 * t))
    p = 2 * np.pi * np.cumsum(f) / SR
    source = sum(np.sin(h * p) / h ** 1.2 for h in range(1, 9))
    x = filtre(source, 180, 900, 1) + .35 * filtre(source, 900, 1600, 1)
    return x * np.sin(np.pi * k) ** .5 * (1 - tremble * (.5 + .5 * np.sin(2 * np.pi * 6.5 * t)))


def soupir(d=1.0):  # la lune est charmée : elle monte puis retombe
    n = int(d * SR)
    a, b = voyelle_glissee(d * .55, 300, 470), voyelle_glissee(d * .7, 470, 250)
    x = np.zeros(n)
    pose(x, a, 0)
    pose(x, b, d * .3)
    return x


def sanglot(d=1.4):  # la lune pleure : descente tremblée
    return voyelle_glissee(d, 460, 210, .8)


def bisou(d=.34):  # baiser : aspiration aiguë puis claquement
    t = temps(d)
    x = .5 * np.sin(2 * np.pi * np.cumsum(700 + 1500 * np.clip(t / .16, 0, 1) ** 2) / SR) * np.clip(t / .16, 0, 1) ** 2 * (t < .16)
    pose(x, (np.sin(2 * np.pi * 520 * temps(.12)) + .8 * filtre(bruit(.12), 700, 4000)) * np.exp(-temps(.12) * 55), .165, 1.5)
    return x


def moteur(d=2.0, f0=46, f1=78):  # petite décapotable : explosions régulières qui accélèrent
    t = temps(d)
    f = f0 + (f1 - f0) * np.clip(t / d, 0, 1) ** .7 + 1.5 * np.sin(2 * np.pi * 6 * t)
    p = np.cumsum(f) / SR
    coups = np.exp(-(p % 1) * 7) * np.sin(2 * np.pi * (p % 1) * 2.5)
    x = filtre(coups, 45, 1100) + .35 * np.sin(2 * np.pi * p) + .12 * filtre(bruit(d), 300, 1500) * np.exp(-(p % 1) * 5)
    return x * np.minimum(1, t / .12) * np.minimum(1, (d - t) / .25)


def recule(d=2.0):  # le même moteur qui descend, avec le bip de recul
    x, t = .8 * moteur(d, 74, 50), temps(d)
    return x + .3 * np.sin(2 * np.pi * 1050 * t) * ((t % .5) < .22) * np.minimum(1, (t % .5) / .01) * np.minimum(1, (d - t) / .1)


def klaxon(d=.5):  # deux notes en tierce
    t = temps(d)
    x = sum(np.sin(2 * np.pi * f * h * t) / h for f in (392, 494) for h in (1, 2, 3, 5))
    return filtre(x, 250, 3800) * np.minimum(1, t / .012) * np.minimum(1, (d - t) / .05)


def cubes(d=1.4):  # la matière se défait : pluie de petits blocs de bois, de plus en plus aigus
    x = np.zeros(int(d * SR))
    for t0 in np.sort(hasard.uniform(0, d - .12, int(34 * d))):
        e, f = temps(.09), (420 + 900 * t0 / d) * 2 ** (hasard.integers(-2, 3) * 2 / 12)
        pose(x, (np.sin(2 * np.pi * f * e) + .35 * np.sin(2 * np.pi * 2.76 * f * e)) * np.exp(-e * 60), t0, hasard.uniform(.35, 1))
    return x * np.minimum(1, (d - temps(d)) / .2)


SYN = {f.__name__: f for f in (toc, grondement, croc, roucoule, geant, aile, cloche, foule, roulettes, pas, vent, soupir, sanglot, bisou, moteur, recule, klaxon, cubes)}


def lire(chemin):
    x, sr = sf.read(chemin, always_2d=True)
    if sr != SR:
        x = resample(x, int(len(x) * SR / sr))
    return x if x.shape[1] == 2 else np.repeat(x[:, :1], 2, axis=1)


def sonie(x):
    """LUFS intégré (ITU-R BS.1770-4) d'un signal 48 kHz stéréo."""
    y = lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585], x, axis=0)
    y = lfilter([1, -2, 1], [1, -1.99004745483398, .99007225036621], y, axis=0)
    n, h = int(.4 * SR), int(.1 * SR)
    p = np.array([(y[i:i + n] ** 2).mean(axis=0).sum() for i in range(0, len(y) - n, h)])
    l = -.691 + 10 * np.log10(p + 1e-12)
    p, l = p[l > -70], l[l > -70]
    return -.691 + 10 * np.log10(p[l > -.691 + 10 * np.log10(p.mean()) - 10].mean())


def limiteur(x, plafond):
    """Gain lissé (attaque 3 ms anticipée, retour 80 ms) : pas d'écrêtage."""
    bloc = SR // 1000
    n = len(x) // bloc + 1
    crete = np.array([np.abs(x[i * bloc:(i + 1) * bloc]).max(initial=0) for i in range(n)])
    g = np.minimum(1, plafond / np.maximum(crete, 1e-9))
    g = np.array([g[max(0, i - 1):i + 4].min() for i in range(n)])
    for i in range(1, n):
        g[i] = min(g[i], g[i - 1] + (1 - g[i - 1]) * (1 - np.exp(-1 / 80)))
    g = np.minimum(g, np.append(g[1:], 1))
    return x * np.interp(np.arange(len(x)), (np.arange(n) + .5) * bloc, g)[:, None]


def main(slug):
    dossier = ROOT / f'src/videos/{slug}'
    recit, plan = json.loads((dossier / 'mots.json').read_text(encoding='utf-8')), json.loads((dossier / 'sons.json').read_text(encoding='utf-8'))

    def instant(r):
        if isinstance(r, (int, float)):
            return float(r)
        m = re.fullmatch(r'([\w-]+?)(?::(\d+))?(?:([+>])(-?[\d.]+))?', r)
        ligne = [w for w in recit['mots'] if m and w['l'] == m[1]]
        if not ligne:
            raise SystemExit(f'Repère inconnu : {r}')
        return ligne[-1]['f'] + float(m[4]) if m[3] == '>' else ligne[int(m[2] or 0)]['t'] + float(m[4] or 0)

    n = int(recit['duree'] * SR)
    voix = lire(ROOT / f'public/{slug}/voix.wav')[:n]
    voix = np.pad(voix, ((0, n - len(voix)), (0, 0)))

    # effets de la bibliothèque du projet, produits une seule fois
    sfx = sorted({e[1][4:] for e in plan['effets'] if e[1].startswith('sfx:')})
    sons = {}
    with tempfile.TemporaryDirectory() as tmp:
        if sfx:
            feuille, sortie = Path(tmp) / 'cues.json', Path(tmp) / 'sfx.wav'
            feuille.write_text(json.dumps({'duration': 3 * len(sfx), 'cues': [{'t': 3 * i, 'sfx': s} for i, s in enumerate(sfx)]}))
            subprocess.run(['node', str(ROOT / 'scripts/audio/sfx/render.mjs'), str(feuille), str(sortie)], check=True, stdout=subprocess.DEVNULL, cwd=ROOT)
            x = lire(sortie)
            for i, s in enumerate(sfx):
                sons['sfx:' + s] = x[3 * i * SR:3 * (i + 1) * SR]
    effets = np.zeros((n, 2))
    for r, nom, db, *reste in plan['effets']:
        o = reste[0] if reste else {}
        if nom.startswith('syn:'):
            f = SYN[nom[4:]]
            x = f(o['d']) if 'd' in o else f()
            x = np.repeat(x[:, None], 2, axis=1)
        else:
            x = sons[nom] if nom in sons else lire(ROOT / f'src/blocs/sons/{nom}.wav')
        if 'vitesse' in o:
            x = resample(x, int(len(x) / o['vitesse']))
        x = x / max(1e-6, np.abs(x).max()) * 10 ** (db / 20)
        p = o.get('pan', 0)
        x = x * [min(1, 1 - p), min(1, 1 + p)]
        for i in range(o.get('n', 1)):
            t = instant(r) + i * o.get('pas', .25)
            if t < 0:
                x, t = x[int(-t * SR):], 0
            pose(effets, x, t)

    # musique : bouclée en fondu, coupée où le récit le demande, baissée sous la voix
    m = plan['musique']
    x, fondu = lire(ROOT / m['fichier']), 2 * SR
    while len(x) < n:
        rampe = np.linspace(0, 1, fondu)[:, None]
        x = np.concatenate([x[:-fondu], x[-fondu:] * (1 - rampe) + x[:fondu] * rampe, x[fondu:]])
    x = x[:n]
    enveloppe = np.ones(n)
    for a, b, g in m.get('coupes', []):
        enveloppe[int(instant(a) * SR):int(instant(b) * SR)] = g
    lisse = np.ones(int(.12 * SR)) / int(.12 * SR)
    enveloppe = np.convolve(np.pad(enveloppe, len(lisse), mode='edge'), lisse, 'same')[len(lisse):-len(lisse)]
    parole = np.zeros(n)
    for w in recit['mots']:
        parole[max(0, int((w['t'] - .12) * SR)):int((w['f'] + .2) * SR)] = 1
    parole = np.convolve(np.pad(parole, len(lisse), mode='edge'), lisse, 'same')[len(lisse):-len(lisse)]
    effets *= (1 - plan.get('sousVoix', 0) * parole)[:, None]
    fin = np.minimum(1, (n - np.arange(n)) / (.35 * SR))
    musique = x * (enveloppe * (1 - .45 * parole) * fin)[:, None]

    lv = sonie(voix)
    musique *= 10 ** ((lv + m['gain'] - sonie(musique)) / 20)
    mix = voix * 10 ** ((-17 - lv) / 20) + musique * 10 ** ((-17 - lv) / 20) + effets * .5
    for _ in range(3):
        mix = limiteur(mix * 10 ** ((-16 - sonie(mix)) / 20), 10 ** (-1.5 / 20))
    sortie = ROOT / f'public/{slug}/bande.wav'
    sf.write(sortie, mix, SR, subtype='PCM_16')
    muet = parole < .01
    rms = lambda y, q: 20 * np.log10(np.sqrt((y[q] ** 2).mean()) + 1e-9)
    print(f'{sortie.relative_to(ROOT)} : {n / SR:.2f} s, {sonie(mix):.1f} LUFS, crête {20 * np.log10(np.abs(mix).max()):.1f} dB')
    print(f'voix {lv:.1f} LUFS ; musique sous la voix {rms(musique, ~muet) - rms(voix, ~muet):.1f} dB, pendant les pauses {rms(musique, muet) - rms(voix, ~muet):.1f} dB')
    r = subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-hide_banner', '-i', str(sortie), '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True, encoding='utf-8', errors='replace').stderr
    print('ffmpeg :', ' '.join(re.findall(r'(?:I:\s+\S+ LUFS|Peak:\s+\S+ dBFS|LRA:\s+\S+ LU)', r[r.rfind('Summary'):])))


if __name__ == '__main__':
    main(sys.argv[1])
