from pathlib import Path
import bpy
out=Path(__file__).resolve().parents[3]/'out/blender/acteurs'
for name in ['Marc-et-Momo','Permis-de-pain','Villes-articulees']:
    bpy.ops.wm.open_mainfile(filepath=str(out/(name+'.blend')),load_ui=False,use_scripts=False)
    rigs=[o for o in bpy.data.objects if o.type=='ARMATURE']
    assert len(rigs)==(178 if name.startswith('Villes') else 2)
    if name.startswith('Marc'):assert len(bpy.data.actions)==13
    for r in rigs:
        assert r.animation_data and (r.animation_data.action or r.animation_data.nla_tracks)
        assert any(o.type=='MESH' and any(m.type=='ARMATURE' and m.object==r for m in o.modifiers) for o in r.children)
    print(name,len(rigs),len(bpy.data.actions),len(rigs[0].pose.bones),len(rigs[-1].pose.bones))
    for s in bpy.data.scenes:
        bpy.context.window.scene=s
        r=next(o for o in s.objects if o.type=='ARMATURE')
        def sample(f):
            s.frame_set(f)
            return [b.matrix.copy() for b in r.pose.bones]
        vals=list(zip(sample(1),sample(10),sample(36),sample(45)))
        changed=sum(a!=b or c!=d for a,b,c,d in vals)
        print(s.name,r.name,changed,'os en mouvement')
        assert changed>0
        if name=='Permis-de-pain':
            assert s.frame_end==900
            for f in [1,40,120,489,640,810,897]:
                s.frame_set(f)
                assert any(o.location.z>-.01 for o in rigs)


