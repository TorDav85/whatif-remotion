"""Images clés des scénarios 02 et 03. Blender -b -P affiches.py -- 02 [test]."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
from gravity import *
ep=sys.argv[sys.argv.index('--')+1]
test=sys.argv[-1]=='test'
assert ep in ('02','03')
name={'02':'02-Nino','03':'03-Colis'}[ep]
folder=OUT/'Affiches'
folder.mkdir(exist_ok=True)
stamp(69)
freeze(0)
for o in list(things.objects)+[fur]+list(ad.objects):
    bpy.data.objects.remove(o,do_unlink=True)
for o in list(tech.objects):
    if o.location.z>10:bpy.data.objects.remove(o,do_unlink=True)
setup(s,324 if test else 1080,4 if test else 22)
s.view_settings.exposure=-.87
s.frame_end=1
cam.data.dof.aperture_fstop=10
hero=group('06   '+name)
black='222039';pink='fc739f';coral='ed4883';cream='fff7e8';gold='f4ae3b'
setmat(pink,.44);setmat(coral,.52);setmat(black,.3)
def limb(g,p,q,color=black,r=.011):
    g.tube(color,[p,q],r,16)
    g.ball(color,p,r)
    g.ball(color,q,r)
def nino():
    g=Model()
    g.ball(coral,(0,0,.196),(.148,.107,.099),n=32)
    for k in (-1,1):
        x=k*.071
        g.ball(pink,(x,-.027,.192),(.091,.091,.094),n=32)
        for i in range(5):
            a=(i-2)*.61
            g.ball(pink,(k*(.087+.035*cos(a)),.067*sin(a),.234+.018*cos(a)),(.052,.047,.052),n=24)
            g.ball(pink,(k*(.054+.013*sin(2*a)),.083*sin(a),.256+.021*cos(a)),(.049,.044,.052),n=24)
        g.ball(pink,(k*.072,-.085,.134),(.071,.044,.05),n=24)
        g.ball(pink,(k*.117,-.061,.166),(.059,.047,.054),n=24)
        g.ball(pink,(k*.062,-.075,.222),(.074,.05,.058),n=24)
        g.ball(cream,(k*.061,-.12,.191),(.045,.018,.042),n=24)
        g.ball(black,(k*.06+.004,-.14,.186),(.022,.007,.024),n=24)
        g.ball('ffffff',(k*.06-.005,-.147,.192),.006)
        ring(g,black,k*.061,-.146,.19,.052,.006)
        limb(g,(k*.11,-.145,.191),(k*.158,-.053,.202),black,.005)
        limb(g,(k*.032,-.137,.24),(k*.091,-.135,.257),black,.006)
        limb(g,(k*.052,0,.12),(k*.073,-k*.071,.038))
        g.ball(black,(k*.073,-k*.071-.015,.028),(.035,.056,.022),(.31*-k,0,k*.26))
    limb(g,(-.012,-.149,.192),(.012,-.149,.192),black,.004)
    limb(g,(-.02,-.133,.128),(.02,-.133,.127),black,.004)
    limb(g,(.139,-.01,.16),(.179,-.046,.102))
    limb(g,(.179,-.046,.102),(.221,-.096,.154))
    g.ball(cream,(.221,-.096,.154),.021)
    limb(g,(-.145,-.024,.171),(-.199,-.049,.135))
    limb(g,(-.199,-.049,.135),(-.202,-.09,.106))
    g.ball(cream,(-.202,-.09,.106),.021)
    g.box('cf233d',(0,-.091,.084),(.038,.03,.032),.008)
    g.tube('ec3449',[(0,-.091,.075),(.013,-.092,.031),(.016,-.089,.01)],[.01,.021,.001])
    return g.build('Nino • Ressources humaines',hero)
def valise():
    g=Model()
    g.box('087883',(0,0,0),(.164,.084,.124),.017)
    g.box('12a8ae',(0,-.029,0),(.158,.044,.115),.012)
    for k in (-1,1):
        g.box('196067',(k*.052,-.001,0),(.019,.106,.129),.006)
        g.box(gold,(k*.052,-.055,.024),(.02,.009,.023))
        limb(g,(k*.053,0,-.072),(k*.053,0,-.058),black,.009)
        limb(g,(k*.029,0,.061),(k*.029,0,.093),gold,.005)
    limb(g,(-.029,0,.093),(.029,0,.093),black,.008)
    g.box('ffdd91',(0,-.055,.002),(.065,.007,.032))
    o=g.build('Bagage cabine',hero)
    text(hero,'Étiquette','NINO',0,-.06,.002,.021,black,o)
    return o
def carton():
    g=Model()
    for k in (-1,1):
        g.box('b97137',(0,.29*k,0),(.74,.023,.47))
        g.box('c98647',(.366*k,0,0),(.023,.6,.47))
    g.box('d09253',(0,0,-.225),(.73,.58,.02))
    g.box('f7bf68',(0,-.306,0),(.122,.013,.46))
    base=g.build('Carton de retour',hero)
    for k in (-1,1):
        for j in (0,1):
            g=Model()
            g.box('df9c50',(0,.105*k,0) if j==0 else (.12*k,0,0),(.736,.213,.016) if j==0 else (.241,.580,.016))
            o=g.build('Rabat',hero);o.parent=base
            o.location=(0,.29*k,.234) if j==0 else (.366*k,0,.234)
            o.rotation_euler=(-.74*k,0,0) if j==0 else (0,.29*k,0)
    return base
def etiquette():
    g=Model()
    g.box(cream,(0,0,0),(.193,.009,.073))
    x=-.084
    for j in range(31):
        w=[.0015,.003,.004,.002,.005][j*7%5]
        g.box(black,(x,-.0055,.009),(w,.004,.035))
        x+=w+.00245
    o=g.build('Code-barres',hero)
    text(hero,'Référence','M A R C    0 0 1',0,-.008,-.017,.014,black,o)
    return o
def colis():
    g=Model()
    g.box('c37c3a',(0,0,0),(.339,.252,.296),.015)
    g.box('e79f51',(0,-.006,.007),(.348,.249,.274),.013)
    g.box('f8d67c',(0,0,.013),(.058,.271,.28))
    g.box('e79f51',(0,-.139,.004),(.327,.005,.186))
    for k in (-1,1):
        g.ball(cream,(k*.074,-.143,.029),(.043,.013,.042),n=24)
        g.ball(black,(k*.074-.004,-.155,.031),(.02,.006,.026))
        g.ball('ffffff',(k*.074-.009,-.162,.041),.005)
        limb(g,(k*.039,-.149,.062),(k*.11,-.146,.093),black,.007)
        limb(g,(k*.164,-.045,.012),(k*.214,-.089,-.094),'f8cf77',.016)
        limb(g,(k*.214,-.089,-.094),(k*.166,-.191,-.137),'f8cf77',.016)
        g.ball(cream,(k*.17,-.193,-.136),.028)
    limb(g,(-.03,-.148,-.043),(.029,-.148,-.037),black,.006)
    g.box(black,(0,-.187,-.146),(.347,.021,.092))
    for i in range(5):
        x=(i-2)*.064
        pts=[(x+(.029 if j%2==0 else .014)*sin(j*pi/5),-.201,-.147+(.029 if j%2==0 else .014)*cos(j*pi/5)) for j in range(10)]
        g.loft('ffc12e' if i==0 else '787b92',[pts,[(x,y-.005,z) for x,y,z in pts]])
    return g.build('Client • 1 étoile',hero)
if ep=='02':
    actor(marc,-.168,.92,.16,.22,shock=.49,turn=.12,lean=.37)
    guy=nino()
    place(guy,.096,-.49,1.199,.21,-.105,0,.76)
    bag=valise()
    bag.parent=guy
    place(bag,-.216,-.091,.013,.08,-.14)
    camera(0,1.546,2.073,-.023,.074,.022,focus=-.34,lens=53)
else:
    actor(marc,-.037,.94,-.09,-.13,shock=.57,wave=.26,lean=.24)
    place(carton(),0,0,.889,.14)
    place(colis(),.126,-.568,1.056,-.27,.1,scale=.96)
    place(etiquette(),-.158,-.254,1.689,-.05,-.136,scale=.66)
    camera(0,1.353,2.79,.118,.41,-.04,focus=-.4,lens=53)
bpy.data.objects.remove(momo,do_unlink=True)
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        v=area.spaces.active
        v.overlay.show_overlays=False;v.shading.color_type='MATERIAL'
        v.region_3d.view_perspective='CAMERA'
s.render.filepath='//'+name
if not test:bpy.ops.wm.save_as_mainfile(filepath=str(folder/(name+'.blend')),compress=True)
render(s,CACHE/(name+('-test' if test else '')+'.png'))
