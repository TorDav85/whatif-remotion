import bpy,math
from math import sin,cos,pi
from mathutils import Vector,Euler,Quaternion,Matrix
from functools import lru_cache

def rgb(c):return tuple((int(c[i:i+2],16)/255)**2.2 for i in (0,2,4))
@lru_cache(None)
def material(c):
    m=bpy.data.materials.new('WhatIf '+c)
    m.diffuse_color=(*rgb(c),1)
    if not m.node_tree:m.use_nodes=True
    p=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    p.inputs['Base Color'].default_value=m.diffuse_color
    p.inputs['Roughness'].default_value=.58
    return m

class Model:
    def __init__(self,lite=False):
        self.v=[];self.f=[];self.ids=[];self.colors=[];self.groups={};self.b='Root';self.lite=lite
    def loft(self,c,rings):
        if c not in self.colors:self.colors.append(c)
        slot=self.colors.index(c)
        first=len(self.v);n=len(rings[0])
        def face(ids):self.f.append(tuple(ids));self.ids.append(slot)
        for j,ring in enumerate(rings):
            base=len(self.v)
            for p in ring:
                self.groups.setdefault(self.b,[]).append(len(self.v))
                self.v.append(tuple(p))
            if j:
                for i in range(n):
                    a,b=base+i,base+(i+1)%n
                    face((a-n,b-n,b,a))
        face(range(first+n-1,first-1,-1));face(range(base,base+n))
    def form(self,c,x,rows,q=.65,n=20):
        if self.lite:n=10
        def a(t):return math.copysign(abs(t)**q,t)
        self.loft(c,[[(x+w*a(cos(i*2*pi/n)),y+d*a(sin(i*2*pi/n)),z) for i in range(n)] for z,w,d,y in rows])
    def ball(self,c,p,r,rot=(0,0,0),n=16):
        if isinstance(r,(int,float)):r=(r,r,r)
        if self.lite:n=8
        m=Euler(rot).to_matrix()
        self.loft(c,[[Vector(p)+m@Vector((r[0]*cos(a)*cos(t),r[1]*sin(a)*cos(t),r[2]*sin(t))) for a in [i*2*pi/n for i in range(n)]] for t in [(2*j/n-.5)*(pi-.03) for j in range(n//2+1)]])
    def tube(self,c,points,r,n=10):
        if self.lite:n=6
        axis=Vector((0,1,0));rings=[];ps=list(map(Vector,points))
        for i,p in enumerate(ps):
            d=(ps[min(i+1,len(ps)-1)]-ps[max(i-1,0)]).normalized()
            if abs(d.dot(axis))>.97:axis=Vector((1,0,0))
            axis=(axis-d*axis.dot(d)).normalized()
            cross=d.cross(axis)
            rad=r[i] if isinstance(r,list) else r
            w,h=rad if isinstance(rad,tuple) else (rad,rad)
            rings.append([p+w*cos(t*2*pi/n)*axis+h*sin(t*2*pi/n)*cross for t in range(n)])
        self.loft(c,rings)
    def box(self,c,p,size,r=.01):
        x,y,z=p;w,d,h=[a/2 for a in size];r=min(r,h*.85,w*.55,d*.55)
        self.form(c,x,[(z-h,w-r,d-r,y),(z-h+r,w,d,y),(z+h-r,w,d,y),(z+h,w-r,d-r,y)],.23,16)
    def build(self,name,col,rig=None):
        me=bpy.data.meshes.new(name)
        me.from_pydata(self.v,[],self.f)
        for c in self.colors:me.materials.append(material(c))
        me.polygons.foreach_set('material_index',self.ids)
        for f in me.polygons:f.use_smooth=len(f.vertices)==4
        me.update()
        assert not me.validate(),name
        o=bpy.data.objects.new(name,me);col.objects.link(o)
        if rig:
            o.parent=rig
            for b,idx in self.groups.items():
                assert b in rig.data.bones,b
                o.vertex_groups.new(name=b).add(idx,1,'REPLACE')
            o.modifiers.new('Squelette','ARMATURE').object=rig
        return o

looks=[
 ('faf0d7','40515b','efbd96','583e30','court','644536'),
 ('b8322a','2b3a55','f1c9a5','6b4a2c','court','282733'),
 ('e8e2d2','3a3f47','a8704a','2a1c19','long','322b30'),
 ('3f6b4a','d9cfb8','e8b894','c9a46a','chignon','774536'),
 ('d9a23a','292831','794d36','271e1e','court','282429'),
 ('2b3a55','6a7f8c','d9a07a','888582','chauve','573e34'),
 ('8a5a8a','2b3a55','f1c9a5','b0402a','long','573b38'),
 ('c86a3a','3a3f47','e8b894','3a2a1e','court','342a29'),
 ('2b3a55','3a3f47','e8b894','3a2a1e','court','272629')]
sizes=[.89,.927,.927,.927,.927,.90,.86,.557,.927]
sides=[(1,'.L'),(-1,'.R')]
fingers=['Index','Majeur','Annulaire','Auriculaire']
ink='241927';cream='fff3d2';gold='f4ae3b'
def armature(name,col,monkey=False):
    a=bpy.data.armatures.new(name)
    rig=bpy.data.objects.new(name,a);col.objects.link(rig)
    bpy.context.view_layer.objects.active=rig;rig.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    def bone(n,p,q,parent=None):
        b=a.edit_bones.new(n);b.head=p;b.tail=q
        if parent:b.parent=a.edit_bones[parent]
    bone('Root',(0,0,0),(0,-.25,0))
    bone('Bassin',(0,0,.94),(0,0,1.08),'Root')
    bone('Dos',(0,0,1.08),(0,0,1.52),'Bassin')
    bone('Cou',(0,0,1.52),(0,0,1.66),'Dos')
    bone('Tête',(0,0,1.66),(0,0,1.98),'Cou')
    bone('Bouche',(0,-.151,1.705),(0,-.151,1.74),'Tête')
    for k,s in sides:
        x=k*.115;u=k*.284
        for n,z,t,parent in [('Cuisse',.94,.505,'Bassin'),('Tibia',.505,.09,'Cuisse'+s)]:
            bone(n+s,(x,0,z),(x,0,t),parent)
        bone('Pied'+s,(x,0,.09),(x,-.18,.05),'Tibia'+s)
        bone('Clavicule'+s,(k*.07,0,1.49),(u,0,1.49),'Dos')
        bone('Bras'+s,(u,0,1.49),(u,0,1.2),'Clavicule'+s)
        bone('Avant-bras'+s,(u,0,1.2),(u,0,.96),'Bras'+s)
        bone('Main'+s,(u,0,.96),(u,0,.88),'Avant-bras'+s)
        for j,n in enumerate(fingers):
            q=u+k*(j-1.5)*.026
            bone(n+s,(q,0,.884),(q,0,.811),'Main'+s)
        bone('Pouce'+s,(u-.046*k,0,.93),(u-.072*k,-.018,.866),'Main'+s)
        for n,z in [('Œil',1.814),('Sourcil',1.877)]:
            bone(n+s,(k*.069,-.161,z),(k*.069,-.161,z+.025),'Tête')
    if monkey:
        for i in range(4):bone('Queue'+str(i),(0,.1+i*.24,1),(0,.34+i*.24,1),'Bassin' if i==0 else 'Queue'+str(i-1))
    bpy.ops.object.mode_set(mode='OBJECT');rig.select_set(False)
    a.display_type='STICK';rig.show_in_front=False
    for cat,keys,color in [('Visage',['Œil','Bouche','Sourcil'],'THEME04'),('Doigts',fingers+['Pouce'],'THEME03'),('Jambes',['Cuisse','Tibia','Pied'],'THEME09'),('Corps',[],'THEME01')]:
        group=a.collections.new(cat)
        for b in a.bones:
            if not any(b.name.startswith(key) for key in keys) and keys:continue
            if len(b.collections):continue
            group.assign(b);b.color.palette=color
    return rig

def face(g,look,monkey):
    shirt,pants,skin,hair,style,shoe=looks[look];g.b='Tête'
    if monkey:
        hair='6f3624';skin='f2a967'
        g.ball(hair,(0,0,1.82),(.31,.26,.31),n=24)
        for k,s in sides:
            g.ball(hair,(k*.302,0,1.811),(.122,.074,.13))
            g.ball('ee9070',(k*.322,-.047,1.811),(.079,.045,.086))
            g.ball(skin,(k*.086,-.176,1.838),(.127,.094,.148))
        g.ball(skin,(0,-.216,1.693),(.19,.109,.096))
        g.ball(ink,(0,-.312,1.748),(.054,.031,.029))
        g.ball('16b8c8',(0,.016,2.035),(.303,.264,.17),n=24)
        g.ball('087787',(-.074,-.228,2.015),(.297,.19,.026),(0,-.1,.24))
        g.ball('fc514e',(0,0,2.2),.034)
    else:
        g.form(skin,0,[(1.63,.059,.069,-.035),(1.643,.098,.106,-.031),(1.68,.136,.132,-.016),
            (1.73,.152,.149,-.005),(1.8,.165,.159,0),(1.88,.165,.159,.003),(1.94,.155,.143,.007),(1.99,.105,.108,.012),(2,.06,.06,.01)],.68,36)
        for k,s in sides:
            g.ball(skin,(k*.162,0,1.772),(.036,.035,.053))
            g.ball('c17a59' if look==0 else skin,(k*.177,-.022,1.77),(.018,.014,.032))
            g.ball(skin,(k*.17,-.034,1.759),(.011,.009,.017))
        g.form(skin,0,[(1.737,.015,.013,-.162),(1.747,.03,.021,-.17),(1.765,.031,.026,-.172),
                          (1.782,.022,.021,-.166),(1.82,.013,.008,-.155)],.85,20)
        if style!='chauve':
            g.form(hair,0,[(1.76,.126,.045,.118),(1.846,.166,.095,.078),(1.921,.176,.153,.019),
                 (1.975,.167,.162,.008),(2.007,.142,.144,.006),(2.03,.095,.112,0),(2.035,.051,.056,0)],.74,32)
            g.tube(hair,[(-.11,-.082,1.98),(-.081,-.123,1.991),(-.028,-.138,1.991),(.036,-.142,1.973),(.108,-.129,1.943),(.158,-.085,1.935),(.182,-.044,1.945)],
                [.018,(.042,.05),(.053,.067),(.057,.066),(.048,.048),(.028,.029),.003],16)
            g.tube(hair,[(-.066,-.118,1.986),(-.119,-.12,1.963),(-.154,-.083,1.93),(-.161,-.065,1.884)],[.018,.046,.036,.007],14)
            if look==0:
                g.tube('79513a',[(-.085,-.15,1.995),(-.034,-.18,2.008),(.023,-.196,1.993),(.076,-.19,1.965),(.116,-.17,1.949),(.153,-.121,1.94)],[.001,.004,.006,.005,.004,.001])
                g.tube(hair,[(-.081,-.154,1.984),(-.054,-.182,1.961),(.006,-.183,1.932),(.067,-.162,1.908)],[.002,.015,.018,.002])
        for k,s in sides:g.ball(hair,(k*.151,-.025,1.88),(.024,.068,.084))
        if style=='long':
            g.form(hair,0,[(1.486,.154,.078,.122),(1.59,.195,.093,.102),(1.85,.181,.108,.07),(1.954,.145,.113,.055)])
            for k,s in sides:g.ball(hair,(k*.162,-.041,1.734),(.031,.07,.19))
        if style=='chignon':g.ball(hair,(0,.153,1.989),.11)
    for k,s in sides:
        x=.069*k;y=-.267 if monkey else -.155
        g.b='Œil'+s
        g.ball('fff7e8',(x,y,1.815),(.049 if monkey else .041,.014,.039),n=20)
        g.ball('63412c',(x-.003*k,y-.013,1.814),(.024,.007,.029))
        g.ball('211923',(x-.003*k,y-.019,1.815),(.016,.0045,.022))
        g.ball('ffffff',(x-.009,y-.024,1.827),.006)
        g.tube(ink,[(x+.04*t,y-.004+.005*t*k,1.815+.036*math.sqrt(max(0,1-t*t))) for t in [-1,-.8,-.4,0,.4,.8,1]],[.001,.003,.004,.004,.004,.003,.001])
        g.b='Sourcil'+s
        g.tube('412b23' if look==0 else hair,[(k*a,y+b,z) for a,b,z in [(.028,-.005,1.872),(.042,-.006,1.879),(.074,-.003,1.885),(.099,.004,1.881),(.117,.015,1.873)]],[.005,.011,.011,.008,.002])
    g.b='Bouche';y=-.325 if monkey else -.15
    g.ball('632f29',(0,y,1.704),(.053,.005,.005))
    g.tube('632f29',[(.052*t,y-.002+.006*t*t,1.704+.005*t*t) for t in [-1,-.75,-.5,-.25,0,.25,.5,.75,1]],.0033)


def body(look=0,monkey=False,lite=False):
    g=Model(lite)
    shirt,pants,skin,hair,style,shoe=looks[look];band='dbc9a7' if not look else shirt
    if monkey:shirt,pants,skin,shoe,band='ff493d','163859','793b25','19c6c7','ffbc38'
    g.b='Bassin';g.box(pants,(0,0,.958),(.416,.276,.159),.04)
    g.box('2d3843',(0,0,1.015),(.424,.284,.052),.01)
    g.box(gold,(0,-.146,1.014),(.073,.017,.041),.006)
    g.b='Dos'
    g.form(shirt,0,[(1.026,.208,.134,0),(1.05,.222,.153,0),(1.13,.207,.142,0),(1.37,.236,.158,0),(1.498,.231,.14,0),(1.541,.195,.122,0),(1.572,.094,.084,0)])
    g.form(band,0,[(1.035,.224,.151,0),(1.069,.222,.152,0)])
    g.b='Cou';g.tube(skin,[(0,0,1.52),(0,0,1.71)],.081,18)
    g.b='Dos'
    g.form(band,0,[(1.545,.112,.098,0),(1.588,.093,.092,0)])
    if not look and not monkey:
        g.box(shirt,(0,-.152,1.447),(.04,.023,.174),.004)
        for z in [1.393,1.443,1.493]:g.ball('ac7940',(0,-.166,z),.008)
        for k,s in sides:
            g.tube(cream,[(k*.105,-.069,1.551),(k*.071,-.125,1.512),(k*.056,-.156,1.466)],[.026,(.022,.052),.005])
        g.box(band,(.127,-.149,1.344),(.102,.019,.106))
        g.box(shirt,(.127,-.157,1.349),(.099,.018,.099))
        g.box('b05b38',(.15,-.168,1.381),(.026,.007,.015))
    if monkey:
        for i in range(4):
            g.b='Queue'+str(i);g.tube(skin,[(0,.097+.24*i,1),(0,.342+.24*i,1)],.038);g.ball(skin,(0,.34+.24*i,1),.038)
        g.b='Dos';g.ball(cream,(0,-.158,1.323),(.113,.02,.113))
        g.tube(gold,[(-.07,-.184,1.36),(-.035,-.185,1.297),(.02,-.185,1.29),(.076,-.185,1.33)],[.006,.026,.026,.004])
    if look==3:
        g.tube('7a2e2a',[(-.184,-.118,1.516),(.046,-.175,1.24),(.222,-.11,1.034)],.02)
        g.box('873838',(.227,-.108,1.01),(.134,.187,.241))
    for k,s in sides:
        x=k*.115;u=k*.284
        g.b='Cuisse'+s
        g.form(pants,x,[(.47,.063,.071,0),(.51,.083,.086,0),(.78,.093,.102,0),(.92,.104,.121,0),(.988,.087,.104,0)])
        g.b='Tibia'+s;g.ball(pants,(x,0,.504),(.082,.083,.079))
        g.form(pants,x,[(.114,.07,.075,0),(.157,.077,.081,0),(.348,.08,.092,.008),(.499,.079,.084,0)])
        g.box('344357' if not look else pants,(x,0,.161),(.164,.175,.057))
        g.b='Pied'+s
        g.form(shoe,x,[(.026,.092,.156,-.051),(.081,.095,.152,-.05),(.105,.09,.135,-.031),(.14,.08,.091,0),(.15,.077,.08,0)])
        g.form(cream,x,[(.002,.087,.149,-.052),(.013,.096,.159,-.052),(.04,.096,.157,-.052)])
        if not lite:
            for j in range(3):g.tube(cream,[(x-.051,-.128+j*.022,.103+j*.009),(x+.051,-.128+j*.022,.103+j*.009)],.005)
        if monkey:
            g.box(ink,(x,-.045,-.017),(.105,.32,.052))
            for dy in [-.166,-.044,.078]:
                g.tube('ff5340',[(x-.06,dy,-.085),(x+.06,dy,-.085)],.058,16)
                for side in [-1,1]:g.ball(gold,(x+side*.061,dy,-.085),(.008,.028,.028))
        g.b='Bras'+s;g.ball(shirt,(u,0,1.484),(.085,.093,.08))
        g.form(shirt,u,[(1.235,.074,.079,0),(1.26,.084,.085,0),(1.477,.087,.093,0),(1.523,.073,.071,0)])
        g.box(band,(u,0,1.275),(.176,.181,.044),.012)
        g.tube(skin,[(u,0,1.275),(u,0,1.2)],.067)
        g.b='Avant-bras'+s;g.ball(skin,(u,0,1.2),.068)
        g.tube(skin,[(u,0,1.2),(u,0,1.126),(u,0,.938)],[.068,.068,.045],16)
        if k==1 and not look:
            g.tube('59321e',[(u,0,.982),(u,0,1.022)],.056,16)
            g.ball(gold,(u,-.054,1.002),(.032,.015,.032));g.ball('143848',(u,-.062,1.002),(.026,.012,.026))
        g.b='Main'+s;g.ball(skin,(u,0,.91),(.062,.044,.077))
        for j,n in enumerate(fingers):
            g.b=n+s;q=u+k*(j-1.5)*.026;end=.806+[.009,0,.006,.02][j]
            g.tube(skin,[(q,0,.886),(q,-.005,end+.02),(q,-.013,end)],[.016,.014,.012])
            g.ball(skin,(q,-.013,end),.012,n=10)
        g.b='Pouce'+s;g.ball(skin,(u-.058*k,-.015,.898),(.021,.022,.049),(0,.44*k,0))
    face(g,look,monkey)
    return g

def pose(r,t,walk=0,wave=0,shock=0,point=0,sit=0,turn=0,monkey=False,phase=0,blink=0,lean=0):
    bones=r.pose.bones
    def rotate(name,x=0,y=0,z=0):
        b=bones[name];q=b.bone.matrix_local.to_quaternion()
        b.rotation_mode='QUATERNION'
        b.rotation_quaternion=q.inverted()@Euler((x,y,z)).to_quaternion()@q
    a=t*2*pi+phase
    bones['Bassin'].location.y=-.018*walk*(1+cos(2*a))-.395*sit
    rotate('Dos',.018*sin(t*4)+.11*walk-.18*shock+lean,.045*walk*sin(a)-.09*wave,-.11*walk*cos(a))
    rotate('Tête',-.05*walk-.12*shock+.05*sin(5*t),.1*wave+.022*sin(4*t),turn+.04*sin(t*3))
    bones['Bouche'].scale=(1-.39*shock,1+3.4*shock+.28*wave,1)
    for k,s in sides:
        step=k*cos(a)*walk
        knee=max(0,k*sin(a))*.65*walk
        rotate('Cuisse'+s,-.43*step-.53*knee-1.5*sit)
        rotate('Tibia'+s,knee+1.5*sit)
        rotate('Pied'+s,.43*step-.47*knee)
        w=wave if k==-1 else 0
        reach=point if k==1 else 0
        rotate('Bras'+s,.39*step-.09-.46*w-.98*shock-1.29*reach,-k*(.12+1.39*w+.98*shock+.22*reach),k*.08)
        rotate('Avant-bras'+s,-.17-.23*walk-.5*shock-.34*reach,-k*w*(1.13+.34*sin(t*12)),0)
        rotate('Main'+s,0,-k*.24*w*sin(t*12),0)
        for n in fingers:rotate(n+s,-.28*(1-w-shock)-1.21*reach*(n!='Index'))
        bones['Œil'+s].scale.y=max(.055,1-blink)
        bones['Sourcil'+s].location.y=.023*shock+.01*w
        rotate('Sourcil'+s,0,k*(.13*wave+.32*shock))
    if monkey:
        for i in range(4):rotate('Queue'+str(i),.4-.2*i,.1,.32*sin(4*t+i))
def attach(name,col,look=0,monkey=False,lite=False):
    r=armature(name,col,monkey);g=body(look,monkey,lite);o=g.build(name+' • Peau',col,r)
    r.scale=(sizes[look],)*3
    return r,o



def key_pose(r,f):
    for b in r.pose.bones:
        if b.name=='Root':continue
        if b.name=='Bassin' or b.name.startswith('Sourcil'):b.keyframe_insert(data_path='location',frame=f,group=b.name)
        if b.name=='Bouche' or b.name.startswith('Œil'):b.keyframe_insert(data_path='scale',frame=f,group=b.name)
        else:b.keyframe_insert(data_path='rotation_quaternion',frame=f,group=b.name)
def action(r,name,kind,monkey=False):
    a=bpy.data.actions.new(name);a.use_fake_user=True
    r.animation_data_create().action=a
    for f in range(31):
        t=f/30
        amount=min(1,min(t,1-t)*5);kw={}
        if kind=='Marche':kw.update(walk=1)
        if kind=='Salut':kw.update(wave=amount)
        if kind=='Surprise':kw.update(shock=amount)
        if kind=='Pousser':kw.update(point=amount,lean=.19*amount)
        if kind=='Assis':kw.update(sit=amount)
        if kind=='Rollers':kw.update(walk=.52,lean=.25,wave=.41)
        pose(r,t,monkey=monkey,blink=max(0,1-abs(f-21)/2),**kw)
        key_pose(r,f+1)
    return a

