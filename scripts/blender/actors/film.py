from pathlib import Path
import sys
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE))
from model import *
OUT=HERE.parents[2]/'out/blender/acteurs'
CACHE=HERE.parents[2]/'.cache/acteurs'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
def collection(name):
    col=bpy.data.collections.new(name);scene.collection.children.link(col);return col
actors=collection('01 • Personnages')
stage=collection('02 • Rue des Miches')
props=collection('03 • Accessoires')
marc,skin=attach('Marc',actors)
momo,fur=attach('Momo',actors,0,True)
def camera(p,target,lens=54):
    cam.location=p;cam.rotation_euler=(Vector(target)-Vector(p)).to_track_quat('-Z','Y').to_euler()
    cam.data.lens=lens
cam=bpy.data.objects.new('Caméra',bpy.data.cameras.new('Caméra'))
scene.collection.objects.link(cam);scene.camera=cam
scene.render.engine='BLENDER_WORKBENCH'
scene.display.render_aa='5'
scene.view_settings.view_transform='Standard'
scene.world=bpy.data.worlds.new('Azur');scene.world.color=rgb('9cd8f0')
scene.render.resolution_x=540;scene.render.resolution_y=960;scene.render.resolution_percentage=100
for d in [scene.display.shading]+[a.spaces.active.shading for a in bpy.context.screen.areas if a.type=='VIEW_3D']:
    d.light='STUDIO';d.studio_light='paint.sl';d.color_type='MATERIAL';d.show_specular_highlight=False
    d.show_cavity=True;d.cavity_type='SCREEN';d.curvature_ridge_factor=.34;d.curvature_valley_factor=.6
scene.display.shading.show_shadows=True
scene.display.light_direction=(.55,-.33,.81)
scene.display.shading.shadow_intensity=.32
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.compression=12
def render(name):
    scene.render.filepath=str(CACHE/(name+'.png'));bpy.ops.render.render(write_still=True)
if sys.argv[-1]=='test':
    marc.location.x=-.58;momo.location=(.55,0,.114);momo.scale=(.8,)*3
    pose(marc,.1,wave=1);pose(momo,.1,monkey=True,point=1)
    g=Model();g.box('c8ad94',(0,0,-.055),(40,40,.1));g.build('sol',stage)
    camera((.2,-4.4,1.3),(0,0,1.03),35)
    render('duo')
    camera((-.12,-1.3,1.58),(-.58,0,1.51),57)
    for i in range(3):pose(marc,.1*i,shock=i*.5);render('test'+str(i))
    sys.exit(0)

def label(text,pos,size,colour=cream):
    curve=bpy.data.curves.new(text,'FONT');curve.body=text;curve.align_x='CENTER';curve.align_y='CENTER'
    curve.size=size;curve.extrude=.004;curve.materials.append(material(colour))
    ob=bpy.data.objects.new(text,curve);stage.objects.link(ob)
    ob.location=pos;ob.rotation_euler.x=pi/2
    return ob
# Façades de la bibliothèque de la ville originale
with bpy.data.libraries.load(str(OUT.parent/'whatif-ville/Bibliotheque/WhatIf.blend')) as (src,dst):
    dst.objects=['Magasin','Magasin • Enseigne cafe','Magasin • Enseigne fleuriste','Arbre','Lampadaire parisien','Banc']
for ob,pos,sz in zip(dst.objects,[(0,5.92,0),(-6,5.92,0),(6,5.92,0),(3.36,.98,0),(-2.51,.94,0),(2.07,1.14,0)],[.75,.75,.75,.8,.7,.75]):
    stage.objects.link(ob);ob.location=pos;ob.rotation_euler.z=pi;ob.scale=(sz,)*3;ob.asset_clear()
g=Model()
g.box('62647a',(0,-3,-.127),(48,32,.08))
for i in range(-18,19):
    for j in range(5):g.box(['d5bba0','ddc4aa','e3ccb1'][(i+j*7)%3],(i*.76,-1.13+.76*j,-.05),(.758,.758,.10),.004)
    g.box('fff2da',(i*1.6,-2.36,-.084),(.86,.111,.008),.001)
g.box('672b21',(0,2.38,2.445),(5.4,.09,.46))
label('B O U L A N G E R I E',(0,2.319,2.45),.345)
for x in [-1.12,-.33,.46,1.25,2.04]:
    g.box('512f25',(x,2.38,1.15),(.055,.058,1.8))
for i in range(12):
    x=-.97+i*.25
    g.tube('f2a542',[(x,2.24,.39),(x+.14,2.21,1.05)],[.048,.058])
g.box('a55734',(.47,2.19,.46),(3.23,.26,.44))
g.build('Rue',stage)
def prop(g,name):return g.build(name,props)
g=Model()
g.form('dc812b',0,[(-.58,.018,.016,0),(-.54,.065,.065,0),(-.42,.09,.086,0),(.41,.088,.087,0),(.53,.063,.065,0),(.58,.011,.014,0)],.94)
for j in range(6):g.ball('ffe399',(0,-.077,-.368+j*.145),(.071,.018,.022),(0,.55,0))
bread=prop(g,'La tradition')
g=Model()
for k,s in sides:
    for x in [-.316,.316]:
        g.tube(ink,[(x,k*.06,-.103),(x,k*.127,-.103)],.095,18)
        g.tube('eae3bf',[(x,k*.129,-.103),(x,k*.135,-.103)],.053,18)
g.box('e22a35',(0,0,-.07),(.87,.175,.057))
wheels=prop(g,'Train roulant')
g=Model()
for i in range(-4,5):
    u=i*.31
    g.ball(['e9902a','ffaa32'][i%2],(.93*sin(u),0,.76*(1-cos(u))),(.245-.018*abs(i),.37-.052*abs(i),.345-.057*abs(i)),(0,-u,0),24)
for k,s in sides:
    x=k*.51
    g.tube(ink,[(x,-.15,-.29),(x,.15,-.29)],.255,24)
    g.tube('ef543b',[(x,-.167,-.29),(x,.167,-.29)],.156,24)
    g.tube(cream,[(x,-.183,-.29),(x,.183,-.29)],.071,16)
g.box('2a3848',(0,0,.291),(.682,.442,.105))
croiss=prop(g,'Croissant 50 cm³')
g=Model();g.ball('f8bb4f',(0,0,0),.9,n=32)
for r in [1.13,1.21,1.36,1.45]:
    g.tube(cream if r<1.3 else 'ff6956',[(r*cos(a*.062832),r*sin(a*.062832),0) for a in range(101)],.042)
saturn=prop(g,'Saturne')
g=Model();g.ball('d8d6cb',(0,0,0),.49,n=28)
for k,s in sides:
    g.ball('ffffff',(.17*k,-.444,.05),(.126,.071,.156));g.ball(ink,(.17*k,-.519,.063),.065)
    g.ball('b3ac9d',(.315*k,-.306,.191),.071)
g.ball(ink,(0,-.458,-.153),(.106,.021,.051));moon=prop(g,'Lune')
g=Model();g.box(ink,(0,0,.6),(.27,.2,.77))
for j,c in enumerate(['175548','774326','ff2424']):g.ball(c,(0,-.114,.356+.24*j),(.098,.034,.098))
g.tube('374358',[(0,0,.265),(0,0,-.9)],.041)
signal=prop(g,'Feu')
g=Model();g.tube('edb139',[(0,-.034,0),(0,.034,0)],.27,32);g.tube('eee4c9',[(0,-.038,0),(0,.038,0)],.197,32)
coin=prop(g,'Pièce')
digit=label('2 €',(0,-.041,0),.155,'955122');digit.parent=coin
import random
rng=random.Random(44)
g=Model();g.box('211a47',(0,18,22),(55,.35,40))
for i in range(310):
    g.ball(rng.choice(['fff6cc','aaacff','ffffff']),(rng.uniform(-13,13),17.6,rng.uniform(12,31)),rng.uniform(.009,.051),n=6)
space=prop(g,'Espace')
drop=[bread,wheels,croiss,saturn,moon,signal,coin]
def place(o,x=0,y=0,z=0,rz=0,sc=1,ry=0,rx=0):
    o.location=(x,y,z);o.rotation_euler=(rx,ry,rz);o.scale=(sc,)*3
def drive(x,z=0):
    place(bread,x,0,z+.199,ry=pi/2)
    place(wheels,x,0,z+.199)
def look(x,z,dist,side=0,h=0,lens=50):
    camera((x+side,-dist,z+h),(x,0,z),lens)
FPS=15
scene.render.fps=FPS;scene.frame_start=1;scene.frame_end=900
def shot(t):
    for ob in drop+[marc,momo]:place(ob,0,0,-50)
    w=sin(t*9);beat=sin(t*2*pi)
    blink=max(0,1-abs((t+.3)%2.61-1.305)*9)
    def M(x=0,z=0,yaw=0,**kw):
        place(marc,x,0,z,yaw,.89)
        pose(marc,t,blink=blink,**kw)
    def S(x=0,z=0,yaw=0,**kw):
        place(momo,x,0,z+.108,yaw,.75)
        pose(momo,t,blink=blink,monkey=True,**kw)
    if t<2:
        S(yaw=.14,point=1,shock=.18+.16*w)
        look(0,1.37,2.1-.48*min(1,t*3)-.12*t,.32+.1*w,-.19)
    elif t<4.6:
        x=-.66+(t-2)*.48
        M(x,0,.67,walk=.88,turn=-.43)
        look(x,1.08,4.26-.26*(t-2),.15,.095)
    elif t<7:
        x=(t-5.8)*1.75;S(x,0,1.22,walk=.66,lean=.24)
        look(x,.262,1.39+.29*beat,.36,-.132)
    elif t<9.5:
        u=(t-7)/2.5;x=-1.24+1.6*(1-(1-u)**3)
        S(x,0,1.18*(1-u)**2,walk=.66*(1-u),wave=.77,lean=.14*sin(6*u))
        look(x,.91,3.54-.68*u,.42,-.33)
    elif t<12:
        S(yaw=-.17,point=1,shock=.21+.16*w)
        look(0,1.34,1.75-(t-9.5)*.145,-.37,-.24)
    elif t<14.5:
        M(-.43,0,.51,shock=.28,turn=.37);S(.45,0,-.6,point=.9,turn=-.43)
        look(0,1,4.14-.13*(t-12),.4,.028)
    elif t<16.5:
        M(turn=-.14+.24*beat,shock=.17+.12*w)
        place(bread,-.37,-.14,1.21,ry=.18)
        look(-.147,1.445,2.12-.25*(t-14.5),-.19)
    elif t<18.5:
        place(bread,0,0,1+.07*beat,ry=pi/2)
        look(0,1,2.83,.56*beat,.24)
    elif t<21:
        u=(t-18.5)/2.5;x=4*u*u-1
        drive(x,.015*abs(w))
        look(x,.23,3.2-.26*u,.45-.8*u,-.08)
    elif t<23.5:
        S(point=.82,shock=.32+.3*w)
        look(0,1.245,1.91-.17*(t-21),-.48,-.19)
    elif t<25.5:
        M(shock=min(1,(t-23.5)*4),turn=-.18)
        look(0,1.605,1.32-.46*min(1,(t-23.5)*3),-.24,-.05)
    elif t<28:
        S(0,0,.4,point=1,wave=.6)
        place(croiss,0,-.596,.437,sc=.79,ry=.035*w)
        look(0,.92,4.67-.32*(t-25.5),.44,.36)


def ground_shadows():
    for obj,source in zip(shadows,[marc,momo]):
        obj.location=(source.location.x,0,.001 if 0<=source.location.z<.26 else -55)
shadows=[]
for i in range(2):
    g=Model();g.ball('957e6e',(0,0,0),(.38,.193,.002));shadows.append(prop(g,'Ombre'))
if sys.argv[-1]=='part1':
    for i in range(420):
        shot(i/FPS);ground_shadows();render('frames/%04d'%i)
    sys.exit(0)
if sys.argv[-1]=='proof':
    for i,f in enumerate([.7,3,5.2,8.2,13,15.4,19,24,27]):
        shot(f);render('p'+str(i))
    sys.exit(0)


swarm=[]
mini=body(0,True,True).build('Centime 01',props)
for i in range(80):
    ob=mini if i==0 else bpy.data.objects.new('Centime %02d'%(i+1),mini.data)
    if i:props.objects.link(ob)
    swarm.append(ob);place(ob,z=-75)
def move(t):
    shot(t);ground_shadows()
    if t<28:return
    rush=t*2*pi;w=sin(t*11)
    def ride(x,z,rot,bob=0,surprise=.06):
        place(croiss,x,0,z+.55+bob,rot,1)
        place(marc,x,0,z+.515+bob,rot+pi/2,.854)
        pose(marc,t,walk=.02,sit=1,point=.98,wave=.03,shock=surprise,lean=.13+.072*sin(t*9),turn=-.44)
    if t<32:
        u=(t-28)/4
        x=-2.6+u*5.2
        ride(x,0,-.38+.14*w,.038*abs(sin(t*7)))
        look(x,1.08,5.24-.35*sin(u*pi),1.31-u*1.52,.04+.18*w)
    elif t<35:
        place(momo,0,0,.108,-.45,.75);pose(momo,t,point=1,turn=.35,monkey=True,shock=.18+.15*w)
        look(0,1.24,2.52-.31*(t-32),.59,-.3)
    elif t<38:
        u=(t-35)/3
        z=3.45*u**5
        ride(.12*sin(t*6),z,-.4+u*u*5*pi,.041,1)
        look(0,1+z*.84,5.33+.75*u,.56,.45-2*u)
        cam.rotation_euler.rotate_axis('Z',.19*sin(u*pi*5))
    elif t<41.5:
        u=(t-38)/3.5
        place(saturn,-.29+u*.44,2.45,21.92,sc=1.05,ry=.34,rx=.2+.33*u)
        ride(.52*cos(t*3),19.78+.23*w,t*4.3,.02,.78)
        look(0,21.44,6.51-1.42*u,.1,.4)
        cam.rotation_euler.rotate_axis('Z',-.25+.51*u)
    elif t<44.4:
        u=(t-41.5)/2.9
        place(saturn,-1.62,3.8,21.62,sc=1.4,ry=-.5,rx=.44)
        ride(-1.7+1.57*min(1,u*2.7),19.77,0,.03,.87)
        place(signal,.77,-.32,20.86,sc=.92)
        look(.03,20.95,5.4-.49*u,.21,-.28)
    elif t<47:
        u=(t-44.4)/2.6
        hit=max(0,u-.45)
        ride(-.1+hit*7,20+.32*sin(hit*15),hit*15,0,1)
        place(moon,-2.62+min(u,.45)*3.66+hit*1.74,-.08,20.97+.1*w,sc=1+1.28*hit,ry=.22*w)
        look(0,21,5.25-2.55*u,.1,.1)
        cam.rotation_euler.rotate_axis('Z',sin(50*hit)*.26*math.exp(-hit*6))
    elif t<50:
        place(momo,0,0,.108,-.15,.75)
        pose(momo,t,wave=1,shock=.17+.16*w,monkey=True)
        look(0,1.25,2.8-.28*(t-47),-.17,-.23)
    elif t<53:
        place(moon,.04,0,1+.06*sin(t*5),.17,1.02,ry=.24*sin(t*6))
        place(bread,-.35,-.19,.96,.08,.91,.26)
        look(0,1,3.18-.21*(t-50),.45)
    elif t<55.5:
        place(marc,-.46,0,0,.51,.89);pose(marc,t,turn=.37)
        place(momo,.48,0,.108,-.67,.75);pose(momo,t,point=1,monkey=True,shock=.14+.12*w)
        place(bread,.04,-.33,1.15,ry=1.21)
        look(0,1.15,4.34-.43*(t-53),.14,.28)
    elif t<57.6:
        u=(t-55.5)/2.1
        place(marc,0,0,0,.08,.89);pose(marc,t,point=1,turn=.08)
        place(coin,.15-.3*u,-.82,1.16+.11*sin(pi*u),pi*4*u,sc=.56)
        look(0,1.28,2.66-.33*u,.24,.14)
    else:
        u=(t-57.6)/2.4
        place(marc,0,0,.035*abs(w),0,.89)
        pose(marc,t,shock=1,wave=.37,turn=.25*w)
        for i,ob in enumerate(swarm):
            row=i//10;k=i%10
            v=max(0,u-.028*row)
            place(ob,(k-4.5)*.212+.08*sin(i+6*t),-.28-.247*row,
                  .036+max(0,1-2*v)*(-1 if not v else (2.76-.11*row))+.1*abs(sin(i+8*t)),.36*sin(t*6+i),.231)
        look(0,1.04,4.03+2.72*u,.09,.62+1.78*u)
if sys.argv[-1]=='proof2':
    for i,t in enumerate([29.3,34,36.4,39,43.3,45.61,46.6,48,51,54,56.5,59.7]):
        move(t);render('q'+str(i))
    sys.exit(0)
other=label('2 €',(0,.041,0),.155,'955122');other.parent=coin;other.rotation_euler.z=pi
if sys.argv[-1]=='part2':
    for i in range(420,900):
        move(i/FPS);render('frames/%04d'%i)
    sys.exit(0)



def openview(target,distance):
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            v=area.spaces.active;v.overlay.show_extras=False;v.overlay.show_floor=False;v.overlay.show_axis_x=False;v.overlay.show_axis_y=False
            v.region_3d.view_rotation=cam.rotation_euler.to_quaternion();v.region_3d.view_location=target;v.region_3d.view_distance=distance
def save(name):
    scene.render.filepath='//rendu/'
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT/name),compress=True)
if sys.argv[-1]=='actors':
    for c in [props,stage]:
        for ob in list(c.objects):bpy.data.objects.remove(ob,do_unlink=True)
        bpy.data.collections.remove(c)
    scene.frame_end=30;scene.render.fps=30
    place(marc,-.56,0,0,.13,.89);place(momo,.54,0,.109,-.15,.75)
    for r in [marc,momo]:
        acts={}
        for k in ['Repos','Marche','Salut','Surprise','Pousser','Assis']+(['Rollers'] if r==momo else []):
            acts[k]=action(r,r.name+' • '+k,k,r==momo)
        r.animation_data.action=acts['Salut' if r==marc else 'Rollers']
    scene.frame_set(9)
    camera((.26,-5.07,1.52),(0,0,.97),53)
    scene.render.resolution_x=1440;scene.render.resolution_y=1080
    openview((0,0,.98),3.12)
    bpy.context.view_layer.objects.active=marc;marc.select_set(True)
    bpy.data.texts.new('Mode d’emploi').write('Choisir Marc ou Momo → Mode Pose. Alt Z pour voir les os. Dans Dope Sheet > Éditeur d’actions, sélectionner une action au nom du personnage. Déplacer Root pour la trajectoire. Les cycles sont sur place. Les doigts, yeux, sourcils et bouche sont animables séparément.')
    scene.render.filepath=str(OUT/'Duo.png');bpy.ops.render.render(write_still=True)
    save('Marc-et-Momo.blend')
if sys.argv[-1]=='bake':
    for f in range(900):
        move(f/FPS)
        for o in [cam,marc,momo]+drop+shadows+(swarm if f>=863 or f==0 else []):
            for path in ['location','rotation_euler','scale']:o.keyframe_insert(data_path=path,frame=f+1)
        for r in [marc,momo]:key_pose(r,f+1)
    for sec,title in [(0,'Contrôle'),(2,'Marc'),(4.6,'Rollers'),(9.5,'La brigade'),(18.5,'La fuite'),(25.5,'Examen'),(28,'Croissant'),(35,'Sortie'),(38,'Saturne'),(44.4,'Accident'),(50,'Témoin'),(55.5,'Monnaie'),(57.6,'80 singes')]:
        scene.timeline_markers.new(title,frame=math.ceil(sec*15)+1)
    scene.frame_set(1)
    openview((0,0,1),3.2)
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':area.spaces.active.region_3d.view_perspective='CAMERA'
    save('Permis-de-pain.blend')

