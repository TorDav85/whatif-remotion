"""Marc a supprimé la gravité. Blender 5.2 en mode arrière-plan."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from studio import *
import random,os
from math import radians as rad
OUT=ROOT/'out/blender/brainrot'
CACHE=ROOT/'.cache/pain2'
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
def group(name):
    c=bpy.data.collections.new(name);s.collection.children.link(c);return c
room=group('01   Appartement • 7e ciel')
actors=group('02   Marc et Momo')
things=group('03   En apesanteur')
ad=group('04   Pub • Momo Air')
tech=group('05   Caméra et éclairage')
cam=bpy.data.objects.new('Caméra',bpy.data.cameras.new('35 mm'));tech.objects.link(cam);s.camera=cam
setup(s,720,5)
s.camera.data.dof.aperture_fstop=4.8
s.frame_start=1;s.frame_end=1440
marc,skin=attach('Marc',actors)
momo,fur=attach('Momo',actors,0,True)
def setmat(c,rough=.52,metal=0,emit=0):
    m=material(c)
    p=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
    if emit:
        p.inputs['Emission Color'].default_value=m.diffuse_color;p.inputs['Emission Strength'].default_value=emit
for c in ['211923','63412c','fff7e8']:setmat(c,.24)
setmat('ffffff',.24,0,.42);setmat('f4ae3b',.35,.48)
setmat('f3c655',.27,.64);setmat('b7edff',.51,0,1.8);setmat('fff4cd',.5,0,2.4)
setmat('70decd',.36,0,.33);setmat('e14f34',.3)
def text(c,name,word,x,y,z,size,color,par=None):
    f=bpy.data.curves.new(name,'FONT');f.body=word;f.align_x='CENTER';f.align_y='CENTER'
    f.size=size;f.extrude=.0015;f.bevel_depth=.00055;f.materials.append(material(color))
    o=bpy.data.objects.new(name,f);c.objects.link(o);o.parent=par
    o.location=(x,y,z);o.rotation_euler.x=pi/2
    return o
def ring(g,c,x,y,z,r,thick,axis=0):
    g.tube(c,[(x+r*cos(a*pi/24),y+(r*sin(a*pi/24) if axis else 0),z+(0 if axis else r*sin(a*pi/24))) for a in range(49)],thick,8)
def pot(g,x,y,z,r):
    g.form('e7854d',x,[(z,r*.7,r*.7,y),(z+1.23*r,r,r,y),(z+1.32*r,r*1.04,r*1.04,y)],1)
    g.ball('432530',(x,y,z+1.31*r),(r,.91*r,.105*r))
    for j in range(9):
        a=j*2.39
        p=Vector((x,y,z+1.35*r))
        d=Vector((cos(a),sin(a),.73+.26*j))
        g.tube('397359',[p,p+d*r*.94],.01)
        g.ball(['357e62','69a765','2e5e48'][j%3],p+d*r*1.23,(.45*r,.17*r,1.14*r),(.12,.75+.24*cos(j),a))
g=Model()
for i in range(-13,15):
    for j in range(-2,3):
        g.box(['ac6b50','a9674a','bb785a','b27854'][(i*3+j)%4],(j*2.09+(i%2)*1.045,i*.212,-.055),(2.087,.211,.108),.002)
g.box('f0b788',(0,2.71,2.5),(16,.16,6))
g.box('287077',(0,2.57,.51),(16,.115,1.02))
for i in range(-16,17):
    g.box('358084',(i*.31,2.497,.52),(.028,.052,.96))
for z in [.07,.99,1.06]:g.box('235661',(0,2.475,z),(14,.12,.064))
g.box('f8d3a6',(0,.8,3.8),(15,5.1,.09))
for z in [3.58,3.65,3.71]:g.box('fae0b8',(0,2.46,z),(15,.19,.075))
# Fenêtre, moulures et façades vues depuis le salon
g.box('ffd9ac',(-1.27,2.41,2.08),(1.72,.19,2.65),.04)
g.box('b7edff',(-1.27,2.307,2.08),(1.55,.02,2.47))
for j in range(8):
    x=-1.96+j*.19;h=.32+(j*313%7)*.09
    g.box(['81acbf','8dbbc7','6a93aa'][j%3],(x,2.274,.87+h/2),(.18,.022,h))
    for r in range(3):g.box('e5f6e8',(x,2.25,.931+r*.098),(.068,.023,.052))
for x in [-2.04,-1.27,-.49]:
    g.box('fff1ce',(x,2.219,2.08),(.055,.107,2.51))
for z in [1.01,2.18,3.32]:g.box('fff1ce',(-1.27,2.218,z),(1.62,.105,.052))
g.box('f7dec5',(-1.27,2.16,.85),(1.89,.45,.089))
for i in range(5):g.tube('d86744',[(-2.31+i*.107,2.16,.291),(-2.35+i*.098,2.12,3.48)],.082)
pot(g,-1.78,2.04,.91,.107)
# Affiche et étagères
g.box('532e28',(.653,2.502,2.292),(1.138,.118,1.46))
g.box('fae7be',(.653,2.425,2.292),(1.06,.044,1.395))
g.box('18656e',(.653,2.395,2.31),(.95,.02,1.24))
g.ball('f8ac3f',(.655,2.366,2.43),(.345,.023,.345),n=32)
g.tube('ff674a',[(.28,2.334,2.28),(.42,2.334,2.14),(.64,2.334,2.09),(.84,2.334,2.157),(1.03,2.334,2.38)],[.01,.058,.081,.063,.01])
text(room,'Illustration','BANANA CLUB',.65,2.33,1.87,.102,'fff1ce')
for z in [1.18,2,2.81]:
    g.box('8c492c',(2.33,2.29,z),(1.43,.452,.089))
    for j in range(5):
        h=.24+.036*(j*17%5)
        g.box(['23636a','ffc850','e8623e','fce5b2','357777'][j],(2+j*.089,2.26,z+.054+h/2),(.079,.21,h))
    pot(g,2.78,2.23,z+.054,.128)
for k in [-1,1]:
    g.box('663f36',(k*1.04,1.05,.17),(.11,.54,.32),.025)
    g.box('ca492d',(k*1.09,1,.54),(.212,.89,.54),.083)
g.box('bc422e',(0,1.12,.331),(2.32,.81,.29),.088)
g.box('d95736',(0,1.427,.724),(2.33,.266,.786),.103)
for x in [-.5,.5]:
    g.box('ee7643',(x,.982,.563),(.983,.729,.19),.08)
    g.box('e8653f',(x,1.318,.865),(.979,.263,.521),.087)
for x,c in [(-.824,'13757d'),(.805,'f6b331')]:
    g.box(c,(x,1.115,.862),(.342,.29,.377),.13)
    g.ball('ffecb7',(x,.96,.856),.024)
for r,c,z in [(1.74,'235663',.004),(1.65,'5b9b93',.008),(1.59,'236776',.012),(1.38,'39928e',.016)]:
    g.form(c,0,[(z,r,.68*r,-.14),(z+.004,r,.68*r,-.14)],1,72)
g.build('Salon • lumière du matin',room)
g=Model();g.tube('754632',[(0,0,0),(0,0,-.31)],.012)
g.form('f8af30',0,[(-.54,.258,.258,0),(-.49,.253,.253,0),(-.36,.146,.146,0),(-.307,.06,.06,0)],1)
g.ball('fff4cd',(0,0,-.535),.071)
lamp=g.build('Suspension',room);lamp.location=(-.62,.85,3.75)
rig(tech)
light(tech,'Fenêtre',(-2.3,1.49,2.94),(0,0,.85),275,1.51,(.56,.84,1))
light(tech,'Bounce',(0,-3.1,3.0),(0,0,2.45),295,3.4,(1,.93,.8))
# Plateau pub émeraude
g=Model();g.box('0f777d',(0,2.3,22),(22,.18,12))
for i in range(24):
    a=2*pi*i/24
    g.tube('2baba7',[(0,2.16,21.2),(5*sin(a),2.16,21.2+5*cos(a))],[.008,.41])
g.ball('f5b534',(0,2.07,21.2),(1.51,.045,1.51),n=48)
g.box('128689',(0,0,19.94),(15,12,.12))
g.build('Soleil de plateau',ad)
rig(tech,20)
g=Model();g.box('126878',(0,0,.25),(.62,.85,.39),.148);g.box('ff663a',(0,.22,.46),(.62,.494,.5),.145)
for j in range(3):
    g.tube('ffe5a7',[(-.21,-.37+j*.111,.412+j*.037),(.21,-.37+j*.111,.412+j*.037)],.021)
g.box(ink,(0,0,.06),(.54,1,.13))
for x in [-.25,.25]:
    for y in [-.361,0,.361]:
        for w,r,c in [(.09,.174,'fa6032'),(.096,.099,'ffc43e'),(.109,.041,'422733')]:
            g.tube(c,[(x-w,y,-.149),(x+w,y,-.149)],r,24)
roller=g.build('Momo Air • Série zéro',ad)
# Accessoires au centre local pour les pirouettes
def phone():
    g=Model()
    g.box('172839',(0,0,0),(.129,.024,.249),.012)
    g.box('57c4c0',(0,.011,0),(.12,.012,.233),.009)
    g.box('0f3149',(0,-.012,0),(.115,.006,.226),.003)
    g.box('5c998f',(.032,.016,.076),(.046,.016,.063))
    for z in [.065,.091]:g.ball('14232d',(.032,.024,z),(.011,.005,.011))
    g.box('eafff7',(0,-.015,-.104),(.039,.003,.003))
    return g.build('Portable',things)
mobile=phone()
g=Model()
g.form('f7ad32',0,[(-.108,.06,.06,0),(-.09,.079,.079,0),(.086,.098,.098,0),(.1,.098,.098,0),(.102,.087,.087,0),(.07,.087,.087,0)],1,28)
g.tube('f7ad32',[(.08+.076*sin(t*pi/14),0,.068*cos(t*pi/14)) for t in range(15)],.017)
g.ball('422018',(0,0,.084),(.087,.087,.008))
g.ball('fff3c7',(0,-.087,.005),(.045,.009,.045))
for k in [-1,1]:g.ball(ink,(k*.017,-.097,.011),.005)
g.tube(ink,[(-.014,-.098,-.004),(0,-.098,-.012),(.014,-.098,-.004)],.003)
cup=g.build('Café',things)
g=Model();g.box('b46126',(0,0,0),(.208,.055,.199),.023)
g.box('f7b959',(0,-.023,0),(.181,.019,.178),.008)
g.ball('b46126',(0,0,.082),(.122,.032,.066))
g.ball('f7b959',(0,-.018,.083),(.108,.018,.052))
g.box('ffdf58',(0,-.04,.016),(.072,.019,.059))
toast=g.build('Tartine',things)
g=Model();g.tube('eeb637',[(-.14,0,.058),(-.094,0,-.004),(0,0,-.048),(.099,0,-.01),(.17,0,.08)],[.009,.035,.044,.034,.012])
g.tube('835125',[(.17,0,.079),(.18,0,.103)],.011)
banana=g.build('Banane',things)
g=Model();g.box('83b8bb',(0,0,0),(.44,.145,.427),.14)
for i in range(3):g.box('488595',(0,-.074,-.1+i*.047),(.245,.011,.014))
for j in range(2):g.tube('28354a',[(.072*j-.052,0,.18),(.072*j-.052,0,.272)],.017)
plug=g.build('Prise géante',things)
drops=[]
for j in range(12):
    g=Model();g.ball('653021',(0,0,0),.018+.016*(j%3==0),n=10)
    drops.append(g.build('Goutte',things))
setmat('653021',.19)


def sat(t):return min(1,max(0,t))
def ease(t):
    x=sat(t);return x*x*(3-2*x)
def place(o,x,y,z,yaw=0,roll=0,pitch=0,scale=1):
    o.location=(x,y,z);o.rotation_euler=(pitch,roll,yaw);o.scale=(scale,)*3
def actor(r,x,z,roll=0,yaw=0,y=0,pitch=0,**params):
    monkey=r==momo
    scale=.75 if monkey else .89
    place(r,x,y,z,yaw,roll,pitch,scale)
    r.location-=r.rotation_euler.to_matrix()@Vector((0,0,.91))
    t=now
    blink=max(0,1-abs((t+(.62 if monkey else 0))%3.1-1.6)*11)
    pose(r,t,monkey=monkey,blink=blink,**params)
    bs=r.pose.bones
    if monkey==speaking:
        bs['Bouche'].scale.y+=1.46*max(0,sin(t*23)+.23*sin(t*34))
    if not monkey and 9<=t<52:
        # Des genoux repliés, chaque pied dérive indépendamment.
        for k,side in sides:
            for n,angle in [('Cuisse',-.49+.32*k*sin(t*2.7)),('Tibia',.65+.37*k*cos(2*t))]:
                b=bs[n+side];q=b.bone.matrix_local.to_quaternion()
                b.rotation_quaternion=q.inverted()@Quaternion((1,0,0),angle)@q
def camera(x,z,d,dy=0,h=0,tilt=0,focus=0,y=0,lens=50):
    p=Vector((x,y,z));cam.location=(x+dy,y-d,z+h)
    cam.rotation_euler=(p-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.rotation_euler.rotate_axis('Z',tilt)
    cam.data.lens=lens;cam.data.dof.focus_distance=max(.12,(cam.location-p).length+focus)
def bob(t):return .08*sin(t*2.34)
floating=[mobile,cup,toast,banana,plug,roller]+drops
def freeze(t):
    for o in floating+[marc,momo]:place(o,0,0,-12)
    # Réinitialiser également les squelettes hors champ pour les rendus non séquentiels.
    pose(marc,0)
    pose(momo,0,monkey=True)
    lamp.rotation_euler.y=.032*sin(1.7*t)
def floaters(t):
    p=t-9
    amount=ease(p*.52)
    place(cup,-.64+.1*sin(p*2),-.26,1.05+amount*(1.55+.18*cos(p*2)),roll=.57*p,pitch=.41)
    place(toast,.53+.21*cos(p*1.1),-.41,1.04+amount*(1.55+.34*sin(p*1.7)),.43*p,-1.7*p)
    place(banana,.69+.13*sin(p),.16,1.21+amount*(.63+.26*cos(p*2)),.24*p,1.56*p)
    for i,o in enumerate(drops):
        place(o,cup.location.x+.32*amount*sin(i*7+p),-.22+.27*amount*sin(i+p),cup.location.z+.16+amount*(.22+.33*cos(i*2-p*.76)),roll=p,scale=max(.03,amount))
def frame(t):
    global now,speaking
    now=t
    speaking=any(a<=t<b for a,b in [(13.5,16),(18,24),(30,36),(38,40),(43,45),(48,50)])
    freeze(t)
    w=sin(t*5);v=sin(t*2.9)
    if 9<=t<52:floaters(t)
    if t<2.5:
        u=t/2.5
        floaters(t+11)
        actor(marc,-.06,2.4+.091*v,pi-.16+.32*u,.12,shock=.8+.14*w,point=.24,turn=-.16)
        camera(0,1.81,1.72+u*1.09,.27,-.11,.07*w,focus=-.09)
        place(toast,.38-.86*u,-.56,1.11+.06*w,.18,2*pi*u)
    elif t<4.5:
        u=(t-2.5)/2
        actor(marc,0,.933,yaw=.07,point=.79,turn=.15,lean=.16)
        place(cup,-.29,-.508,1.025,roll=.1,pitch=.24,scale=1.2)
        place(mobile,.24,-.568,1.293,-.31,-.07,-.18)
        camera(0,1.31,2.38-.43*u,.62,.2,focus=-.31)
    elif t<9:
        # L'écran de stockage est incrusté au montage.
        place(mobile,0,-.17,1.38)
        camera(0,1.38,.466,focus=-.014,y=-.17)
    elif t<11.5:
        u=(t-9)/2.5
        actor(marc,.14,1+.84*ease(u),-.1*u,-.24,shock=.86,turn=-.1)
        camera(cup.location.x+.018,cup.location.z+.069,.98+u*.44,.2,.26,focus=-.19)
    elif t<13.5:
        u=(t-11.5)/2
        actor(marc,.05,1.83+.73*ease(u),-.12-.55*u,.26,shock=.8,turn=.1)
        camera(0,1.88+.53*u,4.52-.82*u,.29,-.4,-.14*u)
    elif t<16:
        u=(t-13.5)/2.5
        x=-1.52+2.01*(1-(1-u)**3)
        actor(momo,x,2.731,pi,.95*(1-u),point=.84,turn=-.34,lean=.23)
        camera(x,2.58+.14*v,3.98-u*1.15,.42,-.19)
    elif t<18:
        actor(marc,.36,2.1,.71,-.25,shock=.3,turn=-.44)
        camera(.63,2.52,1.91+.14*v,-.24,.13,focus=-.16)
    elif t<21:
        u=(t-18)/3
        actor(momo,-.06,2.731,pi+.04*v,-.22,point=.8,wave=.13,turn=.31)
        camera(0,2.29,2.19-.26*u,.154,.14,.13,focus=-.21)
    elif t<24:
        u=(t-21)/3
        actor(marc,.5,1.77,.22,-.58,shock=.39,turn=-.15)
        actor(momo,-.5,2.731,pi+.055*v,.34,point=1,turn=.26)
        camera(0,2.32,4.28-.68*u,-.19,.08)
    elif t<27:
        u=(t-24)/3
        actor(marc,.01,2.05,.15*w,.15,point=.83,turn=-.17,lean=.16)
        place(mobile,.33,-.55,2.46,.22,.21)
        camera(.116,2.58,2.47-.43*u,.37,.11,focus=-.21)
    elif t<30:
        place(mobile,0,-.17,1.38)
        camera(0,1.38,.466,focus=-.014,y=-.17)
    elif t<33:
        u=(t-30)/3
        actor(momo,0,21.02,.024*w,-.24+.32*u,wave=.91,turn=.06,shock=.23)
        camera(0,21.22,3.58-1.68*ease(min(1,u*2)),.21,-.19,focus=-.2)
    elif t<36:
        u=(t-33)/3
        place(roller,0,0,21.17+.083*w,1.21+u*2*pi,.24*v,-.2,1.13)
        camera(0,21.36,3.95+.12*v,-.15,.23,.09*w)
    elif t<38:
        actor(marc,0,2.01,.26,-.12,point=.11,shock=.78,turn=.28)
        camera(.29,2.74,1.68+.13*v,.09,-.07,focus=-.12)
    elif t<40:
        actor(momo,0,21.02,0,.11,point=.86,shock=.31)
        camera(0,21.465,1.66+.16*v,-.27,-.11,focus=-.2)
    elif t<43:
        u=(t-40)/3
        actor(marc,.04,1.93+.26*v,.26*w,-.05,point=.84,turn=.14)
        camera(0,2.41,2.15+.4*u,-.27,.05,.04*v,focus=-.22)
    elif t<45:
        actor(momo,.004,21.02,0,.14,point=1,turn=-.23)
        place(roller,-.42,-.29,20.87,-1.1,-.23,-.17,.54)
        camera(0,21.2,2.55,-.33,.16)
    elif t<48:
        u=(t-45)/3
        actor(marc,.05,2.18,-.46+.82*u,.21,point=1,turn=-.28,shock=.6)
        camera(.09,2.64,2.27-.47*u,-.21,.21,focus=-.28)
    elif t<50:
        actor(momo,0,2.731,pi,-.22,wave=.64,turn=.17,shock=.66)
        camera(0,2.24,2.11+.12*w,.29,.15,focus=-.21)
    elif t<52:
        u=(t-50)/2
        actor(marc,0,2.46+.088*v,.04,.04,shock=.8,turn=.12)
        camera(0,2.14,4.96-.8*u,.26,-.04,.02*w)
        place(cup,0,-.04,3.53,roll=pi)
    elif t<54:
        u=t-52;fall=min(1,4.905*u*u/1.49)
        bounce=max(0,u-.55)
        z=2.42-1.49*fall+.13*abs(sin(bounce*12))*math.exp(-bounce*2)
        actor(marc,.02,z,0,.04,shock=.74-.59*min(1,u*.63),lean=.14*sin(16*bounce)*math.exp(-2*bounce))
        place(cup,0,-.035,3.54-1.664*min(1,2.15*max(0,u-.31)**2),roll=pi)
        camera(0,2.04-.89*ease(u*1.5),4.68-1.89*ease(u*.89),.17,.07,.07*sin(33*bounce)*math.exp(-bounce*6))
    elif t<57.5:
        actor(marc,0,.934,0,.05,turn=-.063)
        place(cup,-.013,-.024,1.862,roll=pi-.12)
        camera(0,1.628,1.51-.16*ease((t-54)/2),.15,.02,focus=-.1)
    else:
        u=(t-57.5)/2.5;p=ease(u)
        actor(marc,-.06*p,.934+1.466*p,(pi-.16)*p,.12*p,shock=.84*p)
        place(cup,-.01-.75*p,0,1.86+1.11*p,roll=pi-.12+7*u)
        place(toast,.38,-.56,.04+1.07*p,roll=4*pi*u)
        camera(0,1.12+.69*p,4.56-2.84*p+2.42*sin(pi*p),.27,-.11)
    if 30<=t<36 or 38<=t<40 or 43<=t<45:
        for o in [cup,toast,banana]+drops:place(o,0,0,-12)
    # Attacher les objets aux paumes. Les gros plans de l'écran restent fixes.
    if 2.5<=t<4.5 or 24<=t<27:
        bones=marc.pose.bones
        for side in ['.L','.R']:
            b=bones['Avant-bras'+side];q=b.bone.matrix_local.to_quaternion()
            b.rotation_quaternion=q.inverted()@Euler((-1.12 if side=='.L' else -1.43,0,0)).to_quaternion()@q
        bpy.context.view_layer.update()
        def grip(side):
            return marc.matrix_world @ bones['Main'+side].matrix @ Vector((0,.062,0))
        mobile.location=grip('.L')+Vector((-.034,-.042,.071))
        mobile.rotation_euler.z=pi+.32
        if t<4.5:
            cup.location=grip('.R')+Vector((-.141,-.031,.02))
            camera(-.109,1.30,2.885,.65,.25,focus=-.26)
    if 16<=t<18 or 36<=t<38 or 40<=t<43 or 45<=t<48:
        bpy.context.view_layer.update()
        mid=marc.matrix_world @ marc.pose.bones['Tête'].matrix @ Vector((0,.137,0))
        camera(mid.x,mid.z-(.15 if t>40 else .036),1.945 if t<40 else 2.51,.12,.02,focus=-.105,y=mid.y)
    # Dégager l'axe du regard des accessoires les plus proches.
    if 13.5<=t<27 or 36<=t<50:
        for o in [toast,banana,cup]+drops:
            if o.location.x>0:o.location.x+=.66 if 16<=t<18 else .163
def stamp(f):
    frame(f/24)
    s.view_settings.exposure=-.25 if cam.location.z>10 else -.88
    bpy.context.view_layer.update()
if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:]
    if args[0]=='test':
        setup(s,int(args[1]),int(args[2]))
        for val in args[3:]:
            stamp(int(float(val)*24));render(s,CACHE/'tests'/('v'+val+'.png'))



    if args[0]=='render':
        first,last=map(int,args[1:3])
        setup(s,int(args[3]),int(args[4]))
        import shutil,statistics
        recent=[]
        # Si un budget est fourni, privilégier les gros plans en animation sur deux images
        # lorsque le temps mesuré ne permettrait pas de finir la séquence.
        budget_file=CACHE/'deadline.txt'
        deadline=float(budget_file.read_text().strip()) if budget_file.exists() else None
        for f in range(first,last):
            dest=CACHE/'frames'/('%04d.png'%f)
            if dest.exists() and dest.stat().st_size>5000:continue
            # Les deux inserts du téléphone utilisent le même plan fixe.
            if (108<f<216 or 648<=f<720) and (dest.parent/'0108.png').exists():
                shutil.copyfile(dest.parent/'0108.png',dest)
                continue
            if deadline and f%2 and f>first and len(recent)>=5:
                left=1440-f-(72 if f<648 else 0)
                per_frame=(deadline-time.time())/left
                fast=720<=f<864 or 960<=f<1032 or 1080<=f<1152 or 1200<=f<1296 or f>=1380
                if statistics.median(recent[-9:])>max(0,per_frame)*(1.55 if fast else 1.15):
                    shutil.copyfile(dest.parent/('%04d.png'%(f-1)),dest)
                    print('HOLD',f,flush=True)
                    continue
            start=time.perf_counter()
            stamp(f)
            tmp=dest.with_name('temp-%04d.png'%f)
            render(s,tmp);os.replace(tmp,dest)
            recent.append(time.perf_counter()-start)


    if args[0]=='save':
        # Échantillonner les poses avant de créer les courbes pour ne pas modifier la pose évaluée.
        import collections
        tracks=collections.defaultdict(list)
        def record(o,prop):
            v=getattr(o,prop)
            tracks[o,prop].append(v if isinstance(v,float) else tuple(v))
        marks=json.loads((OUT/'scripts/01-gravite.json').read_text(encoding='utf-8-sig'))['plans']
        for mark in marks:
            s.timeline_markers.new(mark['texte'].replace(' / ',' '),frame=int(mark['debut']*24)+1)
        for f in range(1440):
            stamp(f)
            for o in [marc,momo,cam,lamp]+floating:
                for p in ['location','rotation_euler','scale']:record(o,p)
            for r in (marc,momo):
                for b in r.pose.bones:
                    record(b,'rotation_quaternion')
                    if b.name.startswith('Sourcil') or b.name=='Bassin':record(b,'location')
                    if b.name.startswith('Œil') or b.name=='Bouche':record(b,'scale')
            record(cam.data.dof,'focus_distance')
            record(s.view_settings,'exposure')
            if f%240==0:print(f,flush=True)
        for (ob,prop),vs in tracks.items():
            if all(v==vs[0] for v in vs):continue
            for i,v in enumerate(vs):
                if i>0 and i<1439 and vs[i-1]==v==vs[i+1]:continue
                setattr(ob,prop,v)
                ob.keyframe_insert(data_path=prop,frame=i+1)
        s.frame_set(1)
        for area in bpy.context.screen.areas:
            if area.type=='VIEW_3D':
                space=area.spaces.active
                space.overlay.show_overlays=False
                space.shading.light='STUDIO';space.shading.color_type='MATERIAL'
                space.region_3d.view_perspective='CAMERA'
        s.render.filepath='//rendu-gravite/'
        bpy.data.texts.new('Mode d’emploi').write('Marc a supprimé la gravité • 24 i/s • 1 à 1440. Les répliques, les écrans du téléphone et les sons sont montés après le rendu. Le son commence à l’image 1. Les repères de la timeline donnent les changements de réplique.')
        bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'Gravite.blend'),compress=True)

