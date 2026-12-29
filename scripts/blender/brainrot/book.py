from pathlib import Path
import sys,json,textwrap,math
root=Path(__file__).resolve().parents[3]
cache=root/'.cache/pain2'
sys.path.append(str(cache/'pdfdeps'))
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics as fm
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import simpleSplit
from PIL import Image,ImageOps
out=root/'out/blender/brainrot'
for n,file in [('Bold','seguibl'),('Text','segoeui'),('Semi','seguisb'),('Poster','impact')]:
    fm.registerFont(TTFont(n,'C:/Windows/Fonts/'+file+'.ttf'))
episodes=[]
for path in sorted((out/'scripts').glob('*.json')):
    ep=json.loads(path.read_text(encoding='utf-8-sig'))
    episodes.append(ep)
assert len(episodes)==12
def ts(t):
    return f'00:{int(t)//60:02d}:{int(t)%60:02d},{round(t%1*1000):03d}'
def at(t):
    return ('%02d'%int(t))+(',5' if t%1 else '')
def doc():
    lines=['# Marc & Momo • Douze courts métrages','', 'Chaque épisode dure une minute. Les noms identifient les répliques à afficher. Les indications de jeu et de son sont séparées des sous-titres.','']
    for i,ep in enumerate(episodes,1):
        eptext=[f"## {i:02d} • {ep['titre']}",'',ep['accroche'],'','| Secondes | Personnage | Réplique | À l’image | Son |','|---|---|---|---|---|']
        prev=0;srt=[]
        for j,r in enumerate(ep['plans'],1):
            a,b=r['debut'],r['fin']
            assert a==prev and b>a and len(r['texte'])/(b-a)<21,(ep['slug'],a)
            prev=b
            eptext.append(f"| {at(a)} – {at(b)} | {r['role']} | {r['texte'].replace(' / ',' ')} | {r['plan']} | {r['son']} |")
            line=r['texte'].replace(' / ','\n')
            srt.append(f'{j}\n{ts(a)} --> {ts(b)}\n{line}\n')
        assert prev==60
        eptext.extend(['',ep['fin'],''])
        lines+=eptext
        (out/'scripts'/(ep['slug']+'.md')).write_text('\n'.join(eptext),encoding='utf8')
        (out/'scripts'/(ep['slug']+'.srt')).write_text('\n'.join(srt),encoding='utf8')
    (out/'12-scenarios.md').write_text('\n'.join(lines),encoding='utf8')
doc()
template=Path(__file__).with_name('lecture.html').read_text(encoding='utf-8-sig')
payload=json.dumps(episodes,ensure_ascii=False).replace('<','\\u003c')
(out/'Lecture.html').write_text(template.replace('__DATA__',payload),encoding='utf8')
W,H=595,842
navy='#102037';grey='#526477';paper='#fffcf4';yellow='#ffda47';mint='#5aead1';teal='#00695e';red='#b53528'
book=out/'12-scenarios.pdf'
c=canvas.Canvas(str(book),pagesize=(W,H))
c.setTitle('Marc & Momo — 12 scénarios pour une minute')
c.setAuthor('WhatIf')
def box(x,y,w,h,fill,r=0):
    c.setFillColor(HexColor(fill));c.roundRect(x,H-y-h,w,h,r,stroke=0,fill=1)
def line(x,y,txt,size,font='Text',color=navy,limit=None):
    if limit:
        while fm.stringWidth(txt,font,size)>limit:size-=.2
    c.setFillColor(HexColor(color));c.setFont(font,size);c.drawString(x,H-y,txt)
def wrap(x,y,txt,width,size,font,color,step,maxlines=3):
    pieces=simpleSplit(txt,font,size,width)
    while len(pieces)>maxlines:
        size-=.2;pieces=simpleSplit(txt,font,size,width)
    for i,ln in enumerate(pieces):line(x,y+step*i,ln,size,font,color)
    return len(pieces)
def still(path,x,y,w,h):
    img=Image.open(path).convert('RGB')
    dest=cache/('page-'+path.stem+'.jpg')
    ImageOps.fit(img,(round(w*3),round(h*3)),method=Image.Resampling.LANCZOS).save(dest,quality=95)
    c.drawImage(str(dest),x,H-y-h,w,h)
def footer(page):
    box(32,793,531,1,'#c7c9c4')
    line(32,816,'WHATIF     /     MARC & MOMO',8.5,'Bold',grey)
    line(425,816,'SOMMAIRE',8.5,'Bold',teal)
    c.linkRect('', 'sommaire',(415,16,495,44),relative=0,thickness=0)
    line(532,816,f'{page:02d}',11,'Bold')
box(0,0,W,H,navy)
line(33,49,'WHATIF      /      SÉRIE VERTICALE',11,'Bold',mint)
box(474,27,88,31,yellow,15)
line(492,48,'12 × 60 s',12,'Bold')
line(29,158,'MARC',110,'Poster',paper)
line(29,261,'& MOMO',110,'Poster',yellow)
line(34,304,'Douze courts métrages brainrot',21,'Semi',paper)
for j,(f,backup) in enumerate(zip(['cover','02-Nino','03-Colis'],['0','18','33.25'])):
    art=cache/(f+'.png')
    still(art if art.exists() else cache/f'tests/v{backup}.png',j*199,348,197,344)
box(34,734,51,5,mint)
line(34,775,'CARNET DE TOURNAGE',22,'Bold',paper)
line(34,802,'Dialogues à l’écran, actions et bruitages à la seconde près.',13,'Text',paper)
c.showPage()
box(0,0,W,H,paper);c.bookmarkPage('sommaire');c.addOutlineEntry('Sommaire','sommaire')
line(32,53,'MARC & MOMO    /    12 SCÉNARIOS',11,'Bold',teal)
line(32,114,'Quel épisode tourner ?',40,'Poster')
line(32,149,'Un clic sur un titre ouvre son découpage. Chaque épisode tient sur deux pages.',11,'Text')
for i,ep in enumerate(episodes):
    y=182+i*48.8
    box(32,y,531,45,'#f1efe6' if i%2 else '#fff9e6',5)
    box(37,y+5,35,35,yellow if i%2==0 else mint,5)
    line(45,y+27,f'{i+1:02d}',13,'Bold')
    line(83,y+26,ep['titre'],12,'Semi',navy,418)
    line(522,y+27,f'{3+2*i:02d}',12,'Bold',teal)
    c.linkRect('',ep['slug'],(32,H-y-45,563,H-y),relative=0,thickness=0)
footer(2);c.showPage()
for i,ep in enumerate(episodes):
    sections=[ep['plans'][:math.ceil(len(ep['plans'])/2)],ep['plans'][math.ceil(len(ep['plans'])/2):]]
    for half,rows in enumerate(sections):
        if not half:
            c.bookmarkPage(ep['slug']);c.addOutlineEntry(ep['titre'],ep['slug'])
        box(0,0,W,H,paper)
        box(32,24,89,25,mint if half else yellow,5)
        line(42,41,f'ÉPISODE   {i+1:02d}',10,'Bold')
        line(137,41,'SUITE ET CHUTE' if half else 'OUVERTURE',10,'Bold',teal)
        line(470,41,f"{at(rows[0]['debut'])} – {at(rows[-1]['fin'])} s",11,'Bold')
        line(32,88,ep['titre'],28,'Poster',navy,528)
        line(32,114,ep['fin'] if half else ep['accroche'],11,'Semi',grey,525)
        box(32,134,531,28,navy,4)
        for x,t in [(39,'SEC.'),(84,'TEXTE À L’ÉCRAN'),(276,'ACTION'),(461,'SON')]:line(x,152,t,8.5,'Bold',paper)
        rowh=613/len(rows)
        for j,r in enumerate(rows):
            y=162+rowh*j
            if j%2==0:box(32,y,531,rowh,'#f1f0e9')
            line(39,y+18,at(r['debut']),10.2,'Bold')
            line(84,y+12.6,r['role'],7.9,'Bold',teal if r['role']=='MOMO' else red if r['role']=='MARC' else grey)
            wrap(84,y+26,r['texte'].replace(' / ',' '),177,10.45,'Semi',navy,12,2)
            wrap(276,y+14,r['plan'],174,9.5,'Text',navy,10.5,3 if rowh<51 else 4)
            wrap(461,y+14,r['son'],98,9.4,'Text',grey,10.5,3 if rowh<51 else 4)
        footer(i*2+3+half);c.showPage()
c.save()
import pymupdf as fitz
file=fitz.open(book)
assert len(file)==26 and len(file[1].get_links())>=12
thumbs=Image.new('RGB',(800,8*142),(215,215,215))
for i,page in enumerate(file):
    assert '\ufffd' not in page.get_text()
    for block in page.get_text('blocks'):
        assert block[0]>=0 and block[2]<=W+.5 and block[3]<=H
    if i in (0,1,2,12,25):page.get_pixmap().save(cache/('proof%d.png'%i))
    p=page.get_pixmap(matrix=fitz.Matrix(.165,.165))
    thumbs.paste(Image.frombytes('RGB',(p.width,p.height),p.samples),((i%8)*100,(i//8)*142))
thumbs.crop((0,0,800,568)).save(cache/'contact.png')
print(len(file),'pages',sum(len(e['plans']) for e in episodes),'répliques')

