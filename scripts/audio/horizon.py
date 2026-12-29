"""Voix XTTS active et mix de l'instrumental original généré pour Horizon."""
import os
os.environ.setdefault('OMP_NUM_THREADS', '4')
from episode import ROOT, ffmpeg, run


def ambience(length, beats):
    source = ROOT / 'out/horizon/music-40s-eff645637d3d.wav'
    track = 'horizon/ambience.wav'
    # Décaler la retombée du crescendo sur la fin du trajet, à 33 s.
    ffmpeg('-y', '-i', source, '-af',
           f'atempo=0.908,atrim=duration={length},loudnorm=I=-24:TP=-5:LRA=12,afade=t=out:st=39:d=1',
           '-ar', '48000', ROOT / 'public' / track)
    return track


if __name__ == '__main__':
    run('horizon', ambience, seed_base=47110, fix_gain=True, measure=True)
