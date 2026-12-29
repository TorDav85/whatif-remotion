"""Titres des affiches 02 et 03, à partir des deux rendus Cycles."""
from edition import Image,ImageEnhance,ImageDraw,cache,out,ink,white,yellow,aqua,write,pill
for f,first,second,sz1,sz2 in [
    ('02-Nino','MON DERNIER NEURONE','DÉMISSIONNE',112,147),
    ('03-Colis','MON COLIS','M’A COMMANDÉ',121,139),
]:
    im=Image.open(cache/(f+'.png')).convert('RGB')
    assert im.size==(1080,1920)
    im=ImageEnhance.Contrast(ImageEnhance.Color(im).enhance(1.16)).enhance(1.093)
    d=ImageDraw.Draw(im)
    pill(d,540,114,425,77,ink,'MARC   ×   MOMO',aqua,39)
    for t,y,sz,c in [(first,220,sz1,white),(second,354,sz2,yellow)]:
        write(d,(540,y+10),t,sz,ink,'impact',edge=14,limit=965)
        write(d,(540,y),t,sz,c,'impact',edge=10,limit=965)
    im.save(out/'Affiches'/(f+'.jpg'),quality=96,subsampling=0)
