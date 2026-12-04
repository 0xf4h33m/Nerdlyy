"""Export the baked Nerdlyy classroom room as a single, lit GLB.

Bake/update the texture-pass source with:
  blender -b assets/3d/room/room_working_2026-12-04_texture-pass.blend \
    --python dev/classroom-color-review/build_baked_room_glb.py

Export the saved baked scene with:
  blender -b assets/3d/room/room_working_2026-12-04_gltf-baked.blend \
    --python assets/3d/room/scripts/export_room_runtime.py

The room contains baked base-colour, roughness and tangent-normal textures.
The five glTF punctual spotlights are exported; the original editable Blender
Area-light rig is retained in the .blend but is not included in the web GLB.
Teacher stays in the separate animated teacher-room-v2.glb.
"""
from pathlib import Path
import bpy
import hashlib
import json
import os
import shutil
import struct
import tempfile

ROOM_ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = ROOM_ROOT.parents[2]
DESTINATION = REPO_ROOT / 'web/frontend/public/generated/room-v3.glb'
REPORT_PATH = ROOM_ROOT / 'reports/room-v3-export-report.json'
REQUIRED = {
    'NERDLLY_WALL_LOGO', 'BOARD_SCREEN_SURFACE', 'BOARD_BEZEL',
    'HOLO_TABLE_BASE', 'FLOOR_SLAB', 'REAR_WALL_SHELL',
}
EXPECTED_BAKED_MATERIALS = 42
EXPECTED_RUNTIME_LIGHTS = 5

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

baked_materials = sorted({
    material for obj in room_meshes for material in obj.data.materials
    if material is not None and material.get('nerdlyy_glb_baked') is True
}, key=lambda material: material.name)
if len(baked_materials) != EXPECTED_BAKED_MATERIALS:
    raise RuntimeError(
        f'Expected {EXPECTED_BAKED_MATERIALS} baked materials; found {len(baked_materials)}. '
        'Use the baked working .blend, not room.blend.'
    )
for material in baked_materials:
    if not material.use_nodes or not material.node_tree:
        raise RuntimeError(f'Baked material {material.name} has no node tree')
    required_nodes = {
        'NERDLLY_BAKED_BASE_COLOR',
        'NERDLLY_BAKED_ROUGHNESS',
        'NERDLLY_BAKED_NORMAL',
    }
    found_nodes = {
        node.name for node in material.node_tree.nodes
        if node.type == 'TEX_IMAGE' and node.image is not None
    }
    if required_nodes - found_nodes:
        raise RuntimeError(
            f'Baked material {material.name} is missing image nodes: '
            f'{sorted(required_nodes - found_nodes)}'
        )

runtime_lights = [
    obj for obj in bpy.data.objects
    if obj.type == 'LIGHT' and (obj.name == 'LIGHT_TABLE_DOWN' or obj.name.startswith('WEB_'))
]
if len(runtime_lights) != EXPECTED_RUNTIME_LIGHTS:
    raise RuntimeError(f'Expected {EXPECTED_RUNTIME_LIGHTS} export spotlights; found {len(runtime_lights)}')
if any(obj.data.type != 'SPOT' for obj in runtime_lights):
    raise RuntimeError('Only glTF-compatible SPOT lights should be in the runtime lighting set')

logo = bpy.data.objects['NERDLLY_WALL_LOGO']
logo_transform = {
    'location': list(logo.location),
    'rotation': list(logo.rotation_euler),
    'scale': list(logo.scale),
}
bpy.ops.object.select_all(action='DESELECT')
for obj in room_meshes + runtime_lights:
    obj.select_set(True)
bpy.context.view_layer.objects.active = logo

DESTINATION.parent.mkdir(parents=True, exist_ok=True)
REPORT_PATH.parent.mkdir(parents=True, exist_ok=True)
with tempfile.TemporaryDirectory(prefix='nerdlyy-room-export-') as temp_dir:
    temp_glb = Path(temp_dir) / 'room-v3.glb'
    export_kwargs = dict(
        filepath=str(temp_glb), export_format='GLB', use_selection=True,
        export_apply=True, export_texcoords=True, export_normals=True,
        export_materials='EXPORT', export_cameras=False, export_lights=True,
        export_animations=False, export_image_format='JPEG', export_image_quality=94,
        export_keep_originals=False,
    )
    properties = bpy.ops.export_scene.gltf.get_rna_type().properties
    if 'export_lighting_mode' in properties:
        export_kwargs['export_lighting_mode'] = 'SPEC'
    result = bpy.ops.export_scene.gltf(**export_kwargs)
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
    if 'NERDLLY_WALL_LOGO' not in node_names:
        raise RuntimeError('NERDLLY_WALL_LOGO is missing from the room GLB')

    gltf_materials = document.get('materials', [])
    baked_gltf_materials = [m for m in gltf_materials if '__BAKED_' in m.get('name', '')]
    if len(baked_gltf_materials) != EXPECTED_BAKED_MATERIALS:
        raise RuntimeError(
            f'Expected {EXPECTED_BAKED_MATERIALS} baked glTF materials; '
            f'found {len(baked_gltf_materials)}'
        )
    missing_map_materials = []
    for material in baked_gltf_materials:
        pbr = material.get('pbrMetallicRoughness', {})
        if not pbr.get('baseColorTexture') or not pbr.get('metallicRoughnessTexture') or not material.get('normalTexture'):
            missing_map_materials.append(material.get('name', '<unnamed>'))
    if missing_map_materials:
        raise RuntimeError(f'Baked glTF materials missing PBR maps: {missing_map_materials}')

    extensions = document.get('extensions', {})
    lights = extensions.get('KHR_lights_punctual', {}).get('lights', [])
    if 'KHR_lights_punctual' not in document.get('extensionsUsed', []) or len(lights) != EXPECTED_RUNTIME_LIGHTS:
        raise RuntimeError(f'Expected {EXPECTED_RUNTIME_LIGHTS} punctual lights; found {len(lights)}')
    if len(document.get('images', [])) < EXPECTED_BAKED_MATERIALS * 3:
        raise RuntimeError('Embedded baked texture images are missing')
    image_mime_types = sorted({image.get('mimeType', 'unknown') for image in document.get('images', [])})
    baked_map_mime_types = []
    for material in baked_gltf_materials:
        pbr = material.get('pbrMetallicRoughness', {})
        for texture_info in (pbr.get('baseColorTexture'), pbr.get('metallicRoughnessTexture'), material.get('normalTexture')):
            source_index = document['textures'][texture_info['index']]['source']
            baked_map_mime_types.append(document['images'][source_index].get('mimeType', 'unknown'))
    if len(baked_map_mime_types) != EXPECTED_BAKED_MATERIALS * 3 or any(mime != 'image/jpeg' for mime in baked_map_mime_types):
        raise RuntimeError(f'Expected 126 JPEG-compressed baked PBR maps; found {len(baked_map_mime_types)} refs with MIME types {sorted(set(baked_map_mime_types))}')

    staged = DESTINATION.with_suffix('.glb.new')
    shutil.copy2(temp_glb, staged)
    os.replace(staged, DESTINATION)

report = {
    'source_blend': str(bpy.data.filepath),
    'destination': str(DESTINATION),
    'bytes': DESTINATION.stat().st_size,
    'sha256': hashlib.sha256(DESTINATION.read_bytes()).hexdigest(),
    'nodes': len(document.get('nodes', [])),
    'meshes': len(document.get('meshes', [])),
    'materials': len(gltf_materials),
    'baked_materials': len(baked_gltf_materials),
    'base_color_textures': len(baked_gltf_materials),
    'roughness_textures': len(baked_gltf_materials),
    'normal_textures': len(baked_gltf_materials),
    'images': len(document.get('images', [])),
    'image_mime_types': image_mime_types,
    'baked_pbr_map_mime_types': sorted(set(baked_map_mime_types)),
    'textures': len(document.get('textures', [])),
    'animations': len(document.get('animations', [])),
    'room_meshes': len(room_meshes),
    'teacher_meshes_excluded': len(teacher_meshes),
    'teacher_kept_separate': True,
    'gltf_lights': [{'name': light.get('name'), 'type': light.get('type'), 'intensity': light.get('intensity')} for light in lights],
    'color_management_look': bpy.context.scene.view_settings.look,
    'logo_transform': logo_transform,
    'validation': 'passed',
}
REPORT_PATH.write_text(json.dumps(report, indent=2))
print('[NERDLLY_ROOM_EXPORT]', json.dumps(report, indent=2))
