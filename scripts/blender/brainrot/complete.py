"""Remplacer les poses tenues du premier passage par des images calculées individuellement."""
from pathlib import Path
import sys,re,os
sys.path.insert(0,str(Path(__file__).parent))
from gravity import CACHE,s,stamp,render,setup
paths=sorted(CACHE.glob('batch-*.log'))
schedule=(CACHE/'queue.log').read_text(errors='replace')
for path in paths:
    ids=[int(f) for f in re.findall(r'^HOLD (\d+)',path.read_text(errors='replace'),re.M)]
    if not ids:continue
    index=int(path.stem.split('-')[-1])
    match=re.search(fr' {index} \d+ taille (\d+) spp (\d+)',schedule)
    w,quality=map(int,match.groups())
    setup(s,w,quality)
    for f in ids:
        stamp(f)
        temp=CACHE/'frames'/f'add-{f:04d}.png'
        dest=CACHE/'frames'/f'{f:04d}.png'
        if dest.read_bytes()!=(dest.parent/f'{f-1:04d}.png').read_bytes():continue
        render(s,temp);os.replace(temp,dest)
print('Toutes les poses ont été recalculées.',flush=True)
