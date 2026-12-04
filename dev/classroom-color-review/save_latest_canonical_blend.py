from pathlib import Path
import bpy, json, os, time
ROOT=Path('/home/kali/Nerdlyy')
ROOM=ROOT/'assets/3d/room'
ARCHIVE=ROOT/'backups/room/pre-bake-2026-12-04/source-scenes'
ARCHIVE.mkdir(parents=True,exist_ok=True)
SOURCES=[
 (ROOM/'room.blend', ARCHIVE/'room-original-pre-bake.blend'),
 (ROOM/'room_working_2026-12-04.blend', ARCHIVE/'room_working_2026-12-04.blend'),
 (ROOM/'room_working_2026-12-04_texture-pass.blend', ARCHIVE/'room_working_2026-12-04_texture-pass.blend'),
]

def pack_and_save(src,dst):
 if not src.exists():
  raise RuntimeError(f'Missing source scene: {src}')
 bpy.ops.wm.open_mainfile(filepath=str(src))
 bpy.ops.file.pack_all()
 bpy.context.preferences.filepaths.save_version=0
 bpy.ops.wm.save_as_mainfile(filepath=str(dst))
 images=list(bpy.data.images)
 unpacked=[im.name for im in images if im.source=='FILE' and im.filepath and not im.packed_file]
 print('[NERDLLY_SCENE_ARCHIVE]',json.dumps({'source':str(src),'destination':str(dst),'bytes':dst.stat().st_size,'images':len(images),'packed_images':sum(1 for im in images if im.packed_file),'unpacked_file_images':unpacked[:20]}),flush=True)
 if unpacked:
  raise RuntimeError(f'Could not pack file images for archived source: {unpacked}')

for src,dst in SOURCES:
 pack_and_save(src,dst)

latest=ROOM/'room_working_2026-12-04_gltf-baked.blend'
canonical=ROOM/'room.blend'
if not latest.exists(): raise RuntimeError(f'Missing latest baked scene: {latest}')
bpy.ops.wm.open_mainfile(filepath=str(latest))
bpy.ops.file.pack_all()
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(canonical))

room_meshes=[o for o in bpy.data.objects if o.type=='MESH' and not ((o.name.startswith('NOVA_') and not o.name.startswith('NOVA_STAGE_')) or o.name=='H_head_dome')]
teacher_meshes=[o.name for o in bpy.data.objects if o.type=='MESH' and ((o.name.startswith('NOVA_') and not o.name.startswith('NOVA_STAGE_')) or o.name=='H_head_dome')]
baked=sorted({m.name for o in room_meshes for m in o.data.materials if m and m.get('nerdlyy_glb_baked') is True})
images=list(bpy.data.images)
unpacked=[im.name for im in images if im.source=='FILE' and im.filepath and not im.packed_file]
spots=[o.name for o in bpy.data.objects if o.type=='LIGHT' and (o.name=='LIGHT_TABLE_DOWN' or o.name.startswith('WEB_'))]
report={'result':'PASS','canonical_blend':str(canonical),'bytes':canonical.stat().st_size,'room_meshes':len(room_meshes),'teacher_meshes_excluded_from_glb':len(teacher_meshes),'baked_materials':len(baked),'images':len(images),'packed_images':sum(1 for im in images if im.packed_file),'unpacked_file_images':unpacked,'web_spotlights':spots,'color_management_look':bpy.context.scene.view_settings.look,'texture_images_all_packed':not unpacked}
print('[NERDLLY_LATEST_BLEND]',json.dumps(report,indent=2),flush=True)
if len(room_meshes)!=63 or len(baked)!=42 or len(spots)!=5 or unpacked:
 raise RuntimeError(f'Canonical blend verification failed: {report}')
Path(ROOT/'assets/3d/room/reports/room-v3-canonical-blend-report.json').write_text(json.dumps(report,indent=2))
