"""Fast, single-GLB export from the saved Nerdlyy classroom scene.

Run:
  blender -b assets/3d/room/room.blend --python assets/3d/room/scripts/export_room_runtime.py

The room is exported without Teacher's character meshes/rig. Teacher stays in the
separate animated teacher-room-v2.glb loaded by ModelViewer's extra-model.
The stage ring remains part of the room. No rebake, theme conversion, or
lightmap/material colour edits are performed here.
"""
from pathlib import Path
import bpy
import hashlib
import json
import shutil
import struct
import tempfile

ROOM_ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = ROOM_ROOT.parents[2]
DESTINATION = REPO_ROOT / 'web/frontend/public/generated/room-v3.glb'
REQUIRED = {
    'NERDLLY_WALL_LOGO', 'BOARD_SCREEN_SURFACE', 'BOARD_BEZEL',
    'HOLO_TABLE_BASE', 'FLOOR_SLAB', 'REAR_WALL_SHELL',
}

room_meshes = []
teacher_meshes = []
for obj in bpy.data.objects:
    if obj.type != 'MESH':
        continue
    if (obj.name.startswith('NOVA_') and not obj.name.startswith('NOVA_STAGE_')) or obj.name == 'H_head_dome':
        teacher_meshes.append(obj.name)
        continue
    room_meshes.append(obj)

names = {obj.name for obj in room_meshes}
missing = REQUIRED - names
if missing:
    raise RuntimeError(f'Missing required room meshes: {sorted(missing)}')

logo = bpy.data.objects['NERDLLY_WALL_LOGO']
logo_transform = {
    'location': list(logo.location),
    'rotation': list(logo.rotation_euler),
    'scale': list(logo.scale),
}
bpy.ops.object.select_all(action='DESELECT')
for obj in room_meshes:
    obj.select_set(True)
bpy.context.view_layer.objects.active = logo

DESTINATION.parent.mkdir(parents=True, exist_ok=True)
with tempfile.TemporaryDirectory(prefix='nerdlyy-room-export-') as temp_dir:
    temp_glb = Path(temp_dir) / 'room-v3.glb'
    result = bpy.ops.export_scene.gltf(
        filepath=str(temp_glb), export_format='GLB', use_selection=True,
        export_apply=True, export_texcoords=True, export_normals=True,
        export_materials='EXPORT', export_cameras=False, export_lights=False,
        export_animations=False, export_image_format='AUTO',
    )
    if 'FINISHED' not in result or not temp_glb.exists():
        raise RuntimeError('Blender GLB export failed')
    blob = temp_glb.read_bytes()
    if blob[:4] != b'glTF' or struct.unpack_from('<I', blob, 4)[0] != 2:
        raise RuntimeError('Exported file is not a valid GLB 2.0')
    json_length = struct.unpack_from('<I', blob, 12)[0]
    document = json.loads(blob[20:20 + json_length].decode().rstrip(' \0'))
    node_names = {node.get('name') for node in document.get('nodes', [])}
    if REQUIRED - node_names:
        raise RuntimeError(f'Export lost required nodes: {sorted(REQUIRED - node_names)}')
    leaked_teacher = [
        name for name in node_names
        if name and ((name.startswith('NOVA_') and not name.startswith('NOVA_STAGE_')) or name == 'H_head_dome')
    ]
    if leaked_teacher or document.get('animations'):
        raise RuntimeError('Teacher character/animation leaked into room GLB')
    if 'NERDLLY_WALL_LOGO' not in node_names or not document.get('images'):
        raise RuntimeError('Logo or embedded textures missing from room GLB')
    shutil.copy2(temp_glb, DESTINATION)

report = {
    'source_blend': str(bpy.data.filepath),
    'destination': str(DESTINATION),
    'bytes': DESTINATION.stat().st_size,
    'sha256': hashlib.sha256(DESTINATION.read_bytes()).hexdigest(),
    'nodes': len(document.get('nodes', [])),
    'meshes': len(document.get('meshes', [])),
    'materials': len(document.get('materials', [])),
    'images': len(document.get('images', [])),
    'animations': len(document.get('animations', [])),
    'room_meshes': len(room_meshes),
    'teacher_meshes_excluded': len(teacher_meshes),
    'teacher_kept_separate': True,
    'logo_transform': logo_transform,
    'validation': 'passed',
}
print('[NERDLLY_ROOM_EXPORT]', json.dumps(report, indent=2))
