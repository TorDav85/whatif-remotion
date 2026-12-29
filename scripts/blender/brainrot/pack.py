from pathlib import Path
import zipfile,json,os
root=Path(__file__).resolve().parents[3]
base=root/'out/blender'
out=base/'brainrot'
scripts=list((out/'scripts').glob('*.srt'))+list((out/'scripts').glob('*.json'))+list((out/'scripts').glob('*.md'))
assert len(scripts)==36
core=[out/f for f in ['12-scenarios.pdf','12-scenarios.md','Lecture.html']]+scripts
film=[out/f for f in ['Marc-a-supprime-la-gravite.mp4','Gravite-sans-texte.mp4','Mix-gravite.wav','Remonter.py','Couverture.jpg','Gravite.blend','Lire-moi.txt','Permis-de-pain-Studio.blend']]+list((out/'Plans-Studio').glob('*.png'))
film.extend(out/'Affiches'/(stem+ext) for stem in ('02-Nino','03-Colis') for ext in ('.jpg','.blend'))
def pack(name,files):
    path=base/(name+'.zip')
    tmp=base/(name+'.tmp.zip')
    with zipfile.ZipFile(tmp,'w') as archive:
        for f in files:
            assert f.stat().st_size>100,f
            archive.write(f,Path(name)/f.relative_to(out),compress_type=zipfile.ZIP_DEFLATED if f.suffix in ['.md','.html','.py','.json','.txt','.srt','.wav'] else zipfile.ZIP_STORED)
    with zipfile.ZipFile(tmp,'r') as z:
        assert len(z.infolist())==len(files)
        assert z.testzip() is None
    os.replace(tmp,path)
    print(path.name,len(files),path.stat().st_size)
pack('12-scenarios-Marc-Momo',core)
if all(f.is_file() for f in film):
    pack('Marc-Momo-Brainrot',core+film)
