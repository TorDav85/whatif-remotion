"""Montage vertical de Marc. Les écrans, dialogues et effets sont composés après la 3D."""
import json,math,sys,subprocess,wave
from pathlib import Path
from functools import lru_cache
import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageEnhance,ImageFilter
import imageio_ffmpeg as ff
root=Path(__file__).resolve().parents[3]
cache=root/'.cache/pain2'
out=root/'out/blender/brainrot'
timeline=json.loads((out/'scripts/01-gravite.json').read_text(encoding='utf-8-sig'))['plans']
fps=24
ink='#13162b';white='#fff9ee';yellow='#ffda47';aqua='#64ffdc';red='#ff5a62'
def clamp(x):return max(0,min(1,x))
def smooth(x):
    v=clamp(x);return v*v*(3-2*v)
@lru_cache(None)
def font(size,f='impact'):
    return ImageFont.truetype(f'C:/Windows/Fonts/{f}.ttf',int(size))
def write(d,xy,string,size,fill=white,f='seguibl',anchor='mm',edge=0,limit=636):
    while font(size,f).getlength(string)>limit:size-=1
    d.text(xy,string,font=font(size,f),fill=fill,anchor=anchor,stroke_width=edge,stroke_fill=ink)
def pill(d,x,y,w,h,c,word,fg=ink,size=25,stroke=0):
    d.rounded_rectangle((x-w/2,y-h/2,x+w/2,y+h/2),radius=h*.46,fill=c,outline=ink,width=stroke)
    write(d,(x,y-2),word,size,fg,limit=w-18)
def orbit(d,x,y,r,t):
    d.ellipse((x-r,y-r,x+r,y+r),fill='#5666ec')
    for j in range(10):
        a=math.pi*2*j/10+1.5*t
        px=x+.81*r*math.cos(a);py=y+.81*r*math.sin(a)
        d.ellipse((px-2,py-2,px+2,py+2),fill='#aeb8ff')
    v=r*.44
    d.line([(x,y-v),(x,y+v*.63)],fill=white,width=8)
    d.line([(x-v*.68,y+.17*v),(x,y+.84*v),(x+v*.68,y+.17*v)],fill=white,width=8,joint='curve')
def screen(t):
    im=Image.new('RGB',(440,864),ink);d=ImageDraw.Draw(im)
    write(d,(32,35),'09:41',20,white,'arialbd','lm')
    d.rounded_rectangle((160,18,280,50),radius=18,fill='#050819')
    for j in range(4):d.rectangle((332+j*7,42-4*(j+1),336+j*7,42),fill=white)
    d.rounded_rectangle((371,26,408,43),radius=4,outline=white,width=2)
    d.rectangle((375,30,382,39),fill=red)
    d.line((32,74,408,74),fill='#34364d',width=2)
    if t<9:
        gone=smooth((t-8.28)/.43)
        write(d,(220,135),'Stockage',43)
        write(d,(220,202),'128 Go sur 128' if not gone else '118,19 Go sur 128',27,'#c7c9e6','arialbd')
        d.rounded_rectangle((36,243,404,273),14,fill='#313a51')
        d.rounded_rectangle((36,243,404-int(29*gone),273),14,fill=red if not gone else aqua)
        pill(d,220,329,301,59,red if not gone else aqua,'SATURÉ' if not gone else '9,81 GO LIBÉRÉS',ink,25)
        for i,(name,weight,ic,col) in enumerate([('Photos','92 Go','P','#548cf8'),('Vidéos','26,19 Go','V','#f5527d'),('Gravité','9,81 Go','G','#535cf9')]):
            y=433+94*i
            if i==2 and gone>=1:continue
            if i==2 and t>=6:
                d.rounded_rectangle((19,y-46,421,y+46),18,fill='#443b29',outline=yellow,width=3)
            if i==2:orbit(d,65,y,32,t)
            else:
                d.rounded_rectangle((34,y-31,96,y+31),16,fill=col)
                write(d,(65,y-3),ic,34)
            write(d,(112,y-1),name,27,white,'seguibl','lm')
            write(d,(393,y-1),weight,26,yellow if i==2 else '#c7c9e6','arialbd','rm')
        if t>=6:
            pill(d,220,747,351 if not 8.18<t<8.34 else 312,78,aqua if gone else red,'SUPPRIMÉ' if gone else 'SUPPRIMER',ink,30)
            if 8<t<8.45:
                r=round((t-8)*134);d.ellipse((301-r,741-r,301+r,741+r),outline=white,width=4)
    else:
        orbit(d,220,217,89,t)
        write(d,(220,360),'Gravité',51)
        write(d,(220,426),'9,81 Go',29,'#c7c9e6')
        write(d,(220,523),'Réinstaller ?',35)
        pill(d,220,636,358,77,aqua,'VOIR LA PUB' if t<29.4 else 'CHARGEMENT…',size=30)
        write(d,(220,702),'0 € avec publicité',27,'#dee6ff','arialbd')
        write(d,(220,780),'Non merci, je flotte',24,'#989dbc','arialbd')
    d.rounded_rectangle((150,833,290,842),radius=5,fill=white)
    return im

@lru_cache(None)
def title(index):
    row=timeline[index];who=row['role']
    col={'MOMO':aqua,'MARC':yellow,'TÉLÉPHONE':'#c8afff'}[who]
    words=[v.strip().upper() for v in row['texte'].split('/')]
    layer=Image.new('RGBA',(720,253));d=ImageDraw.Draw(layer)
    pos=24 if len(words)==2 else 54
    width=max(119,font(24,'seguibl').getlength(who)+50)
    pill(d,360,pos,width,46,col,who,size=24,stroke=4)
    for i,word in enumerate(words):
        y=pos+69+i*78+(12 if len(words)==1 else 0)
        size=84 if i or len(words)==1 else 65
        write(d,(360,y+5),word,size,ink,'impact',edge=8,limit=589)
        write(d,(360,y),word,size,col if i or len(words)==1 else white,'impact',edge=5,limit=589)
    return layer
def overlay(im,j):
    t=j/fps
    index=max(i for i,row in enumerate(timeline) if row['debut']<=t)
    age=t-timeline[index]['debut']
    phone=4.5<=t<9 or 27<=t<30
    if phone:
        im.paste(screen(t),(140,208))
    d=ImageDraw.Draw(im)
    if 30<=t<36 or 38<=t<40 or 43<=t<45:
        pill(d,125,133,164,45,ink,'PUB  •  '+str(max(1,math.ceil(48-t)))+' s',white,23)
        if 33<=t<36:
            write(d,(358,285),'MOMO AIR',81,white,'seguibli',edge=5)
            pill(d,514,777,200,64,yellow,'999,99 €',size=33,stroke=4)
    if 40<=t<43 or 45<=t<47.66:
        v=int((t%1)*3)
        x,y=[(162,306),(515,292),(195,778)][v] if t<47 else (399,556)
        if t>=47:y+=round(111*(1-smooth((t-47)*2.1)))
        pressed=t>=47.47
        pill(d,x,y,218 if not pressed else 164,68 if not pressed else 50,
             ink if not pressed else aqua,'PASSER   >' if not pressed else 'OK !',white if not pressed else ink,26)
    if 47.5<=t<47.93:
        p=smooth((t-47.5)/.43)
        for n in range(10):
            a=(n/5+.04)*math.pi
            x,y=399+(95+110*p)*math.cos(a),556+(45+135*p)*math.sin(a)
            d.line((x,y,x+math.cos(a)*25*(1-p),y+math.sin(a)*25*(1-p)),fill=yellow if n%2 else white,width=max(1,int(10*(1-p))))
    if 52.56<=t<56:
        pill(d,360,145,293,59,ink,'ESSAI   00:0'+str(max(0,math.ceil(56-t))),aqua,28)
    if 56<=t<57.5:
        pill(d,360,153,307,64,ink,'REVOIR LA PUB ?',white,28)
    if phone and not (6<=t<9):return im
    if phone:
        write(d,(360,1124),timeline[index]['texte'].replace(' / ',' ').upper(),57,yellow,'impact',edge=5)
        return im
    top=t<2.5 or 13.5<=t<16 or 18<=t<21 or 48<=t<50 or t>=57.5
    y=263 if top else 962
    if 21<=t<24:y=996
    if 11.5<=t<13.5:y=977
    z=.97+.069*math.sin(min(1,age*4)*math.pi)
    ov=title(index).resize((int(720*z),int(253*z)),Image.Resampling.LANCZOS)
    im.paste(ov,((720-ov.width)//2,y-ov.height//2),ov)
    return im
def grade(im,t):
    if im.size!=(720,1280):im=im.resize((720,1280),Image.Resampling.LANCZOS)
    im=ImageEnhance.Color(im.convert('RGB')).enhance(1.22)
    im=ImageEnhance.Contrast(im).enhance(1.063)
    im=im.filter(ImageFilter.UnsharpMask(1.1,43,3))
    if t in [9,30,52.625,57.5]:
        im=Image.blend(im,Image.new('RGB',im.size,'#ffffdf'),.42)
    return im
def renderedit(j):
    frame=Image.open(cache/f'frames/{j:04d}.png')
    return overlay(grade(frame,j/24),j)
if __name__=='__main__' and sys.argv[-1]=='boards':
    for name in ['0','3','6','10','12.5','14.7','17','18','22','25','32','33.25','36.3','39','40.3','44','46.5','49','51','52.9','54','57','59']:
        im=Image.open(cache/f'tests/v{name}.png')
        overlay(grade(im,float(name)),int(float(name)*24)).save(cache/f'boards/{name}.png')


def soundtrack():
    sr=48000
    def read(path):
        with wave.open(str(path)) as f:
            assert f.getframerate()==sr and f.getsampwidth()==2 and f.getnchannels()==2
            return np.frombuffer(f.readframes(f.getnframes()),'<i2').astype('f').reshape(-1,2)/32768
    fx=read(next(cache.glob('music-22s-*.wav')))
    skates=read(next((root/'.cache/acteurs').glob('music-24s-*.wav')))
    track=read(next(cache.glob('music-60s-*.wav')))
    dest=np.zeros_like(track)
    def mix(src,t,a,b,level,speed=1,fade=.022,pan=0):
        v=src[int(a*sr):int(b*sr)]
        v=v[np.arange(0,len(v),abs(speed)).astype(int)]
        if speed<0:v=v[::-1].copy()
        n=min(len(v)//2,int(fade*sr));ramp=np.linspace(0,1,n)[:,None]
        v[:n]*=ramp;v[-n:]*=ramp[::-1]
        v*=level/max(.0001,np.abs(v).max())
        v[:,0]*=min(1,1-pan);v[:,1]*=min(1,1+pan)
        p=round(t*sr);dest[p:p+len(v)]+=v[:len(dest)-p]
    # Couper la musique avant les deux réactions sèches, recaler les changements sur les coupes.
    mix(track,0,1.53,10.64,.65)
    mix(track,9,10.51,20.72,.59)
    mix(track,18.86,23,30.66,.53)
    mix(track,26.83,37.53,40.86,.46)
    mix(track,29.93,31.12,35.81,.68,.783)
    mix(track,35.98,44.82,46.6,.47)
    mix(track,39.82,38.17,46.37,.64)
    mix(track,48.4,47.51,51.57,.61)
    mix(track,55.76,55.78,60,.63)
    for at,a,b,vol,speed,pan in [
        (0,12.19,12.67,.65,-.84,.12),(1.54,7,7.36,.42,.99,-.26),
        (2.52,2.29,2.7,.58,1,0),(4.5,13.54,14,.28,.86,0),(4.82,13.54,14,.25,.75,0),
        (5.99,7.36,8.25,.44,1,0),(8.2,7.9,8.3,.52,.86,0),(8.67,12.22,12.68,.74,-.63,0),
        (9.17,8.72,10.1,.69,.79,-.18),(10.9,8.73,10,.63,1.31,.24),
        (11.54,15.2,18.49,.53,-1.63,0),(13.8,1.15,1.67,.47,.77,0),
        (16.21,12.17,12.66,.54,1.11,.2),(18.13,7.82,8.32,.42,.59,0),
        (21.05,4.87,5.51,.57,.79,0),(24.12,2.29,2.65,.42,1.09,.15),
        (26.98,7.35,7.84,.58,1,0),(29.45,7.98,8.28,.6,.86,0),
        (32.91,12.22,12.61,.44,-.7,.2),(35.92,4.26,4.76,.49,1,0),
        (38.03,13.55,14.01,.36,.78,0),(43.01,8.72,9.78,.42,1.19,0),
        (47.52,4.89,5.72,.78,.9,0),(50.02,15.15,18.33,.68,1.24,0),
        (52.54,1.87,2.21,.84,.69,0),(52.94,4.87,5.84,.83,1.12,-.06),
        (55.96,13.56,14.02,.29,.88,0),(57.48,12.23,12.63,.65,-.65,0),
        (57.94,15.2,18.46,.63,-1.65,0)]:
        mix(fx,at,a,b,vol,speed,pan=pan)
    for j in [40,45]:
        for k in range(9 if j==40 else 6):
            mix(fx,j+k/3,7.41,7.66,.34,.75+k*.098,pan=(-1)**k*.19)
    mix(skates,13.34,.19,2.77,.57,1.34)
    mix(skates,14.1,6.03,7.32,.5,.88)
    mix(skates,20.97,12.89,13.83,.47,1.16)
    mix(skates,30,12.9,14.04,.55,1.1)
    mix(skates,33.05,16.9,19.74,.44)
    mix(skates,43.04,8,9.28,.56,1.25)
    mix(skates,48.34,11.67,12.27,.53,.76)
    dest[-1740:]*=np.linspace(1,0,1740)[:,None]
    with wave.open(str(out/'Mix-gravite.wav'),'wb') as f:
        f.setparams((2,2,sr,0,'NONE',''));f.writeframes((np.tanh(dest*1.42)*30200).astype('<i2').tobytes())
def encode(a=0,b=1440,raw=False):
    name=('Gravite-sans-texte' if raw else 'Marc-a-supprime-la-gravite') if (a,b)==(0,1440) else f'Essai-{a}-{b}'
    video=out/(name+'.mp4') if b-a==1440 else cache/(name+'.mp4')
    cmd=[ff.get_ffmpeg_exe(),'-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','720x1280','-r','24','-i','-','-ss',str(a/24),'-t',str((b-a)/24),'-i',str(out/'Mix-gravite.wav'),'-c:v','libx264','-preset','veryfast','-threads','4','-crf','15','-pix_fmt','yuv420p','-c:a','aac','-b:a','224k','-movflags','+faststart',str(video)]
    p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
    try:
        for j in range(a,b):
            im=grade(Image.open(cache/f'frames/{j:04d}.png'),j/24) if raw else renderedit(j)
            if j%120==0:print(j,flush=True)
            p.stdin.write(im.tobytes())
    finally:
        p.stdin.close()
        if p.wait()!=0:raise RuntimeError('Encodage interrompu')
if __name__=='__main__':
    if sys.argv[-1]=='mix':soundtrack()
    if 'encode' in sys.argv:encode(*map(int,sys.argv[2:]))
    if 'clean' in sys.argv:encode(raw=True)

