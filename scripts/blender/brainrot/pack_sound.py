from pathlib import Path
import bpy
out=Path(__file__).resolve().parents[3]/'out/blender/brainrot'
file=out/'Gravite.blend'
bpy.ops.wm.open_mainfile(filepath=str(file),use_scripts=False)
bpy.context.preferences.filepaths.save_version=0
s=bpy.context.scene
v=s.sequence_editor_create()
if not v.strips:
    st=v.strips.new_sound('Musique et bruitages',str(out/'Mix-gravite.wav'),1,1)
    bpy.ops.file.pack_all()
s.render.use_sequencer=False
for t in bpy.data.texts:
    if t.name.startswith('Mode d'):
        t.clear()
        t.write('Marc a supprimé la gravité • 24 i/s • images 1 à 1440. Son de référence intégré au séquenceur. Lecture de la vue 3D avec le mix dès la première image. Le séquenceur est ignoré lors du rendu des images 3D. Les dialogues et l’écran du téléphone sont ajoutés au montage. Les repères de la timeline identifient les changements de réplique.')
assert v.strips[0].sound.packed_file
assert v.strips[0].frame_start==1 and v.strips[0].frame_duration==1440
bpy.ops.wm.save_as_mainfile(filepath=str(file),compress=True)
bpy.ops.wm.open_mainfile(filepath=str(file),load_ui=False,use_scripts=False)
st=bpy.context.scene.sequence_editor.strips[0]
print(st.name,st.frame_start,st.frame_duration,st.sound.packed_file.size)
