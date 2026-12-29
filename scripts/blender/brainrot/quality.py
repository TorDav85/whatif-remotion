from pathlib import Path
import numpy as np
from PIL import Image
import sys,subprocess,re,json,collections,wave
import imageio_ffmpeg as ff
root=Path(__file__).resolve().parents[3];cache=root/'.cache/pain2';out=root/'out/blender/brainrot'
sizes=collections.Counter()
for f in range(1440):
    p=cache/f'frames/{f:04d}.png'
    with Image.open(p) as im:
        sizes[im.size]+=1
        assert im.width*16==im.height*9
print('Formats de calcul',sizes)
for log in cache.glob('batch-*.log'):
    for idx in re.findall(r'^HOLD (\d+)',log.read_text(errors='replace'),re.M):
        n=int(idx)
        assert (cache/f'frames/{n:04d}.png').read_bytes()!=(cache/f'frames/{n-1:04d}.png').read_bytes(),n
for name in ['Marc-a-supprime-la-gravite','Gravite-sans-texte']:
    src=out/(name+'.mp4')
    r=subprocess.run([ff.get_ffmpeg_exe(),'-hide_banner','-nostats','-i',str(src),'-af','volumedetect','-f','null','-'],capture_output=True,encoding='utf8',errors='replace',check=True)
    err=r.stderr
    assert 'Duration: 00:01:00.00' in err and '720x1280' in err and '24 fps' in err and '48000 Hz, stereo' in err
    assert re.search(r'frame=\s*1440 ',err)
    print(name,src.stat().st_size,re.findall(r'(?:mean|max)_volume: (.+)',err))
    if name.startswith('Marc'):
        seq=ff.read_frames(str(src),pix_fmt='rgb24',output_params=['-vf','scale=90:160'])
        next(seq);frame_count=0;changes=[];last=None
        for f,raw in enumerate(seq):
            a=np.frombuffer(raw,'uint8').astype(float)
            assert np.std(a)>10,f
            if last is not None:changes.append((np.mean(abs(last-a)),f))
            last=a;frame_count+=1
        assert frame_count==1440
        print('Images',frame_count,'Plus fortes coupes',[(int(f),round(float(a))) for a,f in sorted(changes,reverse=True)[:6]])
for jf in (out/'scripts').glob('*.json'):
    p=json.loads(jf.read_text(encoding='utf-8-sig'))['plans'];r=jf.with_suffix('.srt').read_text(encoding='utf-8')
    assert r.count('-->')==len(p) and '00:01:00,000' in r
    assert not any('\ufffd' in v for v in (r,jf.read_text(encoding='utf8')))
print('Validation terminée')
