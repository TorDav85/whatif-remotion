from edition import *
import os

def portable():
    # Montage autonome pour les modifications du texte après livraison.
    original=Path(__file__).with_name('edition.py').read_text(encoding='utf-8-sig')
    body=original[original.index('timeline='):original.index('def grade(')]
    intro="""# Windows • python -m pip install Pillow imageio-ffmpeg
# python Remonter.py [mon-episode.json]
from pathlib import Path
import math,json,sys,subprocess
from PIL import Image,ImageFont,ImageDraw
from functools import lru_cache
import imageio_ffmpeg as ff
out=Path(__file__).resolve().parent
"""
    body=body.replace("out/'scripts/01-gravite.json'","Path(sys.argv[1]) if len(sys.argv)>1 else out/'scripts/01-gravite.json'")
    final="""
def run():
    target=out/'Gravite-remontee.mp4'
    if target.exists():
        raise FileExistsError('Déplace la version Gravite-remontee.mp4 avant de créer un nouveau montage.')
    if len(timeline)!=26 or timeline[0]['debut']!=0 or timeline[-1]['fin']!=60:
        raise ValueError('Utilise le JSON du premier épisode.')
    proc=subprocess.Popen([ff.get_ffmpeg_exe(),'-loglevel','error','-n','-f','rawvideo','-pix_fmt','rgb24','-s','720x1280','-r','24','-i','-','-i',str(out/'Mix-gravite.wav'),'-c:v','libx264','-preset','veryfast','-crf','15','-pix_fmt','yuv420p','-c:a','aac','-b:a','224k','-movflags','+faststart',str(target)],stdin=subprocess.PIPE)
    stream=ff.read_frames(str(out/'Gravite-sans-texte.mp4'),pix_fmt='rgb24')
    try:
        meta=next(stream)
        if tuple(meta['size'])!=(720,1280):raise ValueError('Dimensions de la vidéo inattendues.')
        for j,data in enumerate(stream):
            proc.stdin.write(overlay(Image.frombytes('RGB',(720,1280),data),j).tobytes())
        if j!=1439:raise ValueError('Le film doit faire une minute.')
    finally:
        stream.close()
        proc.stdin.close()
        if proc.wait():raise RuntimeError('Échec du montage')
    print(target)
if __name__=='__main__':run()
"""
    (out/'Remonter.py').write_text(intro+body+final,encoding='utf8')
def encode_both():
    procs=[]
    for name in ['Gravite-sans-texte','Marc-a-supprime-la-gravite']:
        cmd=[ff.get_ffmpeg_exe(),'-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','720x1280','-r','24','-i','-','-i',str(out/'Mix-gravite.wav'),'-c:v','libx264','-threads','3','-preset','veryfast','-crf','15','-pix_fmt','yuv420p','-c:a','aac','-b:a','224k','-movflags','+faststart',str(cache/(name+'.mp4'))]
        procs.append((name,subprocess.Popen(cmd,stdin=subprocess.PIPE)))
    try:
        import time
        for j in range(1440):
            if j%120==0:print(time.strftime('%H:%M:%S'),j,flush=True)
            file=cache/f'frames/{j:04d}.png'
            start=time.monotonic()
            while not file.exists() and time.monotonic()-start<1800:time.sleep(2)
            im=grade(Image.open(file),j/24)
            procs[0][1].stdin.write(im.tobytes())
            procs[1][1].stdin.write(overlay(im,j).tobytes())
    finally:
        for name,proc in procs:proc.stdin.close()
        if any(proc.wait() for name,proc in procs):raise RuntimeError('Encodage')
    for name,_ in procs:os.replace(cache/(name+'.mp4'),out/(name+'.mp4'))
if __name__=='__main__':
    portable()
    if 'render' in sys.argv:encode_both()
