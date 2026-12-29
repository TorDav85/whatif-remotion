from pathlib import Path
import math,wave,subprocess
import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageEnhance
import imageio_ffmpeg as ff
from functools import lru_cache
root=Path(__file__).resolve().parents[3]
cache=root/'.cache/acteurs'
out=root/'out/blender/acteurs'
cues=[
(0,'MARC','CE SINGE M’A PRIS','MON PERMIS DE PAIN.'),
(2,'MARC','JE VOULAIS JUSTE','UNE TRADITION.'),
(4.6,'MARC','LÀ, J’ENTENDS','DES ROLLERS.'),
(7,'MOMO','BRIGADE','DU GLUTEN !'),
(9.5,'MOMO','MONSIEUR,','COUPEZ LA CROÛTE.'),
(12,'MOMO','VOUS ÉTIEZ À 130','EN ZONE MIE.'),
(14.5,'MARC','MA BAGUETTE ?','À 130 ?'),
(16.5,'MARC','ELLE A MÊME PAS','DE ROUES.'),
(18.5,'MARC','AH.','ELLE EN A MIS.'),
(21,'MOMO','VOTRE PERMIS','DE PAIN ?'),
(23.5,'MARC','MON','QUOI ?'),
(25.5,'MOMO','EXAMEN SURPRISE.','EN CROISSANT.'),
(28,'MARC','J’AI CALÉ','TROIS FOIS.'),
(30,'MARC','IL ÉTAIT','PUR BEURRE.'),
(32,'MOMO','AU ROND-POINT,','DEUXIÈME SORTIE.'),
(35,'MARC','J’AI PRIS','LA TROISIÈME.'),
(38,'MARC','C’ÉTAIT','SATURNE.'),
(41.5,'MARC','FEU ROUGE.','JE PILE.'),
(44.4,'MARC','LA LUNE ME RENTRE','DEDANS.'),
(47,'MOMO','ZÉRO FAUTE.','PERMIS VALIDÉ !'),
(50,'LA LUNE','ON FAIT PAS','DE CONSTAT ?'),
(53,'MOMO','LA TRADITION ?','UN EURO VINGT.'),
(55.5,'MARC','JE LUI DONNE','DEUX EUROS.'),
(57.6,'MARC','IL ME REND','80 SINGES.')]
def stamp(t):
    m=round(t*1000);return f'00:{m//60000:02d}:{m//1000%60:02d},{m%1000:03d}'
srt=[];txt=[]
for i,(t,role,a,b) in enumerate(cues):
    end=cues[i+1][0] if i+1<len(cues) else 60
    srt.append(f'{i+1}\n{stamp(t)} --> {stamp(end)}\n{role} — {a}\n{b}\n')
    txt.append(f'{t:05.1f} s    {role}    {a} {b}')
(out/'Permis-de-pain.srt').write_text('\n'.join(srt),encoding='utf8')
(out/'Scenario.txt').write_text('LE PERMIS DE PAIN\nMarc et Momo  /  Comédie muette  /  60 secondes\n\n'+'\n'.join(txt),encoding='utf8')
def read(d):
    with wave.open(str(next(cache.glob('music-'+str(d)+'s-*.wav')))) as f:
        return np.frombuffer(f.readframes(f.getnframes()),'<i2').astype('f').reshape(-1,2)/32768
rate=48000
song=read(60)*.78;fx=read(24)
# Synchronisation des prises de bruitages originales.
def sound(t,start,end,gain=1,speed=1):
    a=fx[round(start*rate):round(end*rate)]
    a=a[np.arange(0,len(a),speed).astype(int)]
    a*=gain*.78/max(.001,np.max(abs(a)))
    a[:400]*=np.linspace(0,1,400)[:,None];a[-600:]*=np.linspace(1,0,600)[:,None]
    p=round(t*rate);length=min(len(a),len(song)-p)
    song[p:p+length]+=a[:length]
for args in [(0,6.04,7.3,.73),(2,12.85,13.8,.46),(4.5,.1,3.8,.77,1.25),(7,7.94,9.95,.68),(9.5,11.67,12.2,.7),(12,12.85,13.9,.55,1.3),(14.6,14.18,14.7,.76),(18.5,16.9,17.4,.74),(19.1,0,2.4,.58,1.7),(21,6,6.94,.72,.83),(23.55,11.6,12.2,.75,.68),(25.5,12.86,13.95,.61),(28,17,17.44,.72),(28.69,17,17.44,.75,.91),(29.36,17,17.44,.72,.76),(32,6,7.52,.62),(35,16.86,19.74,.81),(38,14.14,14.76,.7,.5),(41.55,12.85,13.75,.54,.79),(44.8,16.96,17.48,.85,.66),(45.57,18.1,18.6,1,.54),(47,12.84,13.86,.68),(50.04,11.6,12.26,.85,.7),(53,6.02,6.98,.59),(55.5,12.85,13.64,.52,1.55),(57.65,6,8.5,.69,1.24),(58,8,10.48,.65,1.39),(58.29,6,7.27,.45,.8)]:
    sound(*args)
song[-2000:]*=np.linspace(1,0,2000)[:,None]
with wave.open(str(cache/'mix.wav'),'wb') as f:
    f.setparams((2,2,rate,0,'NONE',''));f.writeframes((np.tanh(song*1.14)*31800).astype('<i2').tobytes())

@lru_cache(None)
def font(size,bold=False):return ImageFont.truetype('C:/Windows/Fonts/'+('arialbd' if bold else 'impact')+'.ttf',size)
@lru_cache(None)
def overlay(i):
    _,who,a,b=cues[i]
    layer=Image.new('RGBA',(900,300))
    d=ImageDraw.Draw(layer)
    color={'MARC':'#ffdc42','MOMO':'#55f6e1','LA LUNE':'#e9baff'}[who]
    ink='#151027'
    def line(s,y,size,fill):
        while font(size).getlength(s)>755:size-=1
        face=font(size)
        d.text((450,y+6),s,font=face,anchor='mm',fill=ink,stroke_width=8,stroke_fill=ink)
        d.text((450,y),s,font=face,anchor='mm',fill=fill,stroke_width=6,stroke_fill=ink)
    w=font(28,True).getlength(who)/2+24
    d.rounded_rectangle((450-w,3,450+w,51),radius=13,fill=color,outline=ink,width=4)
    d.text((450,26),who,font=font(28,True),anchor='mm',fill=ink)
    line(a,106,77,'#ffffff')
    line(b,206,107 if len(b)<13 else 93,color)
    return layer
def composite(j):
    t=j/15
    i=max(k for k,cue in enumerate(cues) if t>=cue[0])
    age=t-cues[i][0]
    im=Image.open(cache/f'frames/{j:04d}.png').convert('RGB')
    im=ImageEnhance.Color(im).enhance(1.14)
    im=im.point(lambda p:min(255,max(0,int((p-65)*1.078+73))))
    if j in [278,570,684,864]:im=Image.blend(im,Image.new('RGB',im.size,'white'),.53)
    im=im.resize((810,1440),Image.Resampling.BICUBIC)
    s=.9*(1+.07*math.exp(-age*9)*math.sin(age*31))
    top=4.6<=t<7 or 18.5<=t<21 or t>=57.6
    y=255 if top else 1114
    if 23.5<=t<25.5:y=1170
    ov=overlay(i).resize((int(s*900),int(s*300)),Image.Resampling.LANCZOS)
    im.paste(ov,((810-ov.width)//2,y-ov.height//2),ov)
    return im
if __name__=='__main__':
    cmd=[ff.get_ffmpeg_exe(),'-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','810x1440','-r','15','-i','-','-i',str(cache/'mix.wav'),'-c:v','libx264','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart',str(out/'Le-permis-de-pain.mp4')]
    p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
    for j in range(900):
        frame=composite(j)
        if j in [8,45,79,115,148,193,238,285,367,446,589,678,766,848,895]:frame.save(cache/f'cut{j}.png')
        p.stdin.write(frame.tobytes())
    p.stdin.close();assert p.wait()==0

