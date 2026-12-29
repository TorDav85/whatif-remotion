from pathlib import Path
import sys
ROOT=Path(__file__).resolve().parents[3]
cache=ROOT/'.cache/pain2'
out=ROOT/'out/blender/brainrot'
if 'bpy' in sys.modules:
    sys.path.insert(0,str(Path(__file__).resolve().parent))
    from gravity import *
    test=sys.argv[-1]=='test'
    setup(s,288 if test else 1080,3 if test else 20)
    stamp(43)
    freeze(0)
    # Affiche de l’épisode, mise en scène indépendante de la timeline.
    actor(marc,-.013,2.53,pi+.37,.19,y=-.17,shock=.71,turn=.06,wave=.22)
    actor(momo,.157,.92,.28,-.43,y=.04,point=.42,wave=.24,turn=.33,shock=.62)
    camera(0,1.682,3.54,.02,.08,.008,focus=-.21,lens=53)
    cam.data.dof.aperture_fstop=8
    place(cup,.302,-.56,1.882,.31,.68,.39,1.23)
    for i,o in enumerate(drops):
        place(o,.292+.071*cos(i*3.86),-.61-.019*i,2.01+.034*i,scale=.48+.056*i)
    place(mobile,-.322,-.37,.924,0,-.214,0,1.92)
    place(toast,-.322,-.01,1.405,.34,-.53,.1,1.04)
    s.view_settings.exposure=-.87
    render(s,cache/('cover-test.png' if test else 'cover.png'))
else:
    from edition import *
    p=cache/('cover-test.png' if sys.argv[-1]=='test' else 'cover.png')
    im=Image.open(p).convert('RGB').resize((1080,1920),Image.Resampling.LANCZOS)
    im=ImageEnhance.Contrast(ImageEnhance.Color(im).enhance(1.16)).enhance(1.093)
    d=ImageDraw.Draw(im)
    def banner(x,y,txt,size,color,limit=926):
        write(d,(x,y+11),txt,size,ink,'impact',edge=14,limit=limit)
        write(d,(x,y),txt,size,color,'impact',edge=10,limit=limit)
    banner(541,291,'J’AI SUPPRIMÉ',143,white)
    banner(541,456,'LA GRAVITÉ',180,yellow)
    pill(d,540,152,425,77,ink,'MARC   ×   MOMO',aqua,39)
    icon=Image.new('RGBA',(193,306))
    di=ImageDraw.Draw(icon)
    orbit(di,96,81,66,0)
    write(di,(95,192),'9,81 Go',37,white)
    pill(di,96,254,178,54,red,'EFFACER',ink,28)
    icon=icon.rotate(12.1,Image.Resampling.BICUBIC,expand=True)
    im.paste(icon,(240-icon.width//2,1609-icon.height//2),icon)
    im.save((cache/'montage-test.jpg') if sys.argv[-1]=='test' else (out/'Couverture.jpg'),quality=96,subsampling=0)
