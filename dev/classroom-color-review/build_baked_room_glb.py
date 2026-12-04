"""Bake Nerdlyy room procedural PBR shaders and export a validation GLB.

This script starts from the separate texture-pass blend. It does not overwrite
room.blend, the texture-pass source, or the production room-v3.glb.
"""
from pathlib import Path
import bpy, os, math, json, hashlib, struct, time, shutil
from mathutils import Vector

ROOT = Path('/home/kali/Nerdlyy')
SOURCE = ROOT / 'backups/room/pre-bake-2026-12-04/source-scenes/room_working_2026-12-04_texture-pass.blend'
WORKING = ROOT / 'assets/3d/room/room.blend'
BAKE_ROOT = ROOT / 'assets/3d/room/baked/room-v3-2026-12-04'
TEST_GLB = ROOT / 'dev/classroom-color-review/room-v3-baked-test.glb'
REPORT = ROOT / 'dev/classroom-color-review/baked-room-glb-build.json'
LOG_PREFIX = '[NERDLLY_GLB_BAKE]'
BAKE_ROOT.mkdir(parents=True, exist_ok=True)
TEST_GLB.parent.mkdir(parents=True, exist_ok=True)


def log(*args):
    print(LOG_PREFIX, *args, flush=True)


def sha256(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b''):
            h.update(chunk)
    return h.hexdigest()


def room_object(obj):
    if obj.type != 'MESH':
        return False
    if (obj.name.startswith('NOVA_') and not obj.name.startswith('NOVA_STAGE_')) or obj.name == 'H_head_dome':
        return False
    return True


def socket_value(socket):
    value = socket.default_value
    try:
        return tuple(float(v) for v in value)
    except TypeError:
        return float(value)


def save_pack_image(image):
    image.file_format = 'PNG'
    image.filepath_raw = str(BAKE_ROOT / (image.name.replace('/', '_') + '.png'))
    image.save()
    image.pack()
    return image.filepath_raw


def make_bake_image(name, size, colorspace):
    image = bpy.data.images.new(name=name, width=size, height=size, alpha=False, float_buffer=False)
    image.colorspace_settings.name = colorspace
    image.file_format = 'PNG'
    image.filepath_raw = str(BAKE_ROOT / (name.replace('/', '_') + '.png'))
    return image


def create_emission_from_socket(nt, socket, label):
    emission = nt.nodes.new('ShaderNodeEmission')
    emission.label = label
    if socket.is_linked:
        nt.links.new(socket.links[0].from_socket, emission.inputs['Color'])
    else:
        v = socket_value(socket)
        if isinstance(v, tuple):
            if len(v) == 4:
                emission.inputs['Color'].default_value = v
            else:
                emission.inputs['Color'].default_value = (*v[:3], 1.0)
        else:
            emission.inputs['Color'].default_value = (v, v, v, 1.0)
    emission.inputs['Strength'].default_value = 1.0
    return emission


def set_surface_link(nt, output, from_socket):
    for link in list(output.inputs['Surface'].links):
        nt.links.remove(link)
    nt.links.new(from_socket, output.inputs['Surface'])


def build_gltf_material(material, maps, captured, source_name):
    nt = material.node_tree
    nt.nodes.clear()
    nodes = nt.nodes
    links = nt.links

    output = nodes.new('ShaderNodeOutputMaterial')
    output.location = (360, 40)
    shader = nodes.new('ShaderNodeBsdfPrincipled')
    shader.location = (80, 40)
    shader.inputs['Base Color'].default_value = (1.0, 1.0, 1.0, 1.0)
    shader.inputs['Metallic'].default_value = captured['metallic']
    shader.inputs['Roughness'].default_value = 1.0
    shader.inputs['IOR'].default_value = captured['ior']
    shader.inputs['Alpha'].default_value = captured['alpha']
    for key in ['Specular IOR Level', 'Coat Weight', 'Coat Roughness', 'Sheen Weight', 'Sheen Roughness']:
        if key in shader.inputs and key in captured:
            shader.inputs[key].default_value = captured[key]
    if 'Emission Color' in shader.inputs:
        shader.inputs['Emission Color'].default_value = captured['emission_color']
    if 'Emission Strength' in shader.inputs:
        shader.inputs['Emission Strength'].default_value = captured['emission_strength']

    bake_uv = nodes.new('ShaderNodeUVMap')
    bake_uv.name = 'NERDLLY_BAKE_UV'
    bake_uv.label = 'Dedicated glTF bake UV · TEXCOORD_1'
    bake_uv.uv_map = 'NERDLLY_BAKE_UV'
    bake_uv.location = (-900, -560)

    base = nodes.new('ShaderNodeTexImage')
    base.name = 'NERDLLY_BAKED_BASE_COLOR'
    base.label = 'Baked base colour · sRGB'
    base.image = maps['base']
    base.location = (-600, 240)
    base.interpolation = 'Linear'
    links.new(bake_uv.outputs['UV'], base.inputs['Vector'])
    links.new(base.outputs['Color'], shader.inputs['Base Color'])

    rough = nodes.new('ShaderNodeTexImage')
    rough.name = 'NERDLLY_BAKED_ROUGHNESS'
    rough.label = 'Baked roughness · Non-Color'
    rough.image = maps['roughness']
    rough.location = (-600, -40)
    rough.interpolation = 'Linear'
    links.new(bake_uv.outputs['UV'], rough.inputs['Vector'])
    links.new(rough.outputs['Color'], shader.inputs['Roughness'])

    normal_tex = nodes.new('ShaderNodeTexImage')
    normal_tex.name = 'NERDLLY_BAKED_NORMAL'
    normal_tex.label = 'Baked tangent normal · Non-Color'
    normal_tex.image = maps['normal']
    normal_tex.location = (-600, -320)
    normal_tex.interpolation = 'Linear'
    links.new(bake_uv.outputs['UV'], normal_tex.inputs['Vector'])
    normal_map = nodes.new('ShaderNodeNormalMap')
    normal_map.space = 'TANGENT'
    normal_map.inputs['Strength'].default_value = 1.0
    normal_map.location = (-260, -300)
    links.new(normal_tex.outputs['Color'], normal_map.inputs['Color'])
    links.new(normal_map.outputs['Normal'], shader.inputs['Normal'])
    links.new(shader.outputs['BSDF'], output.inputs['Surface'])

    material['nerdlyy_glb_baked'] = True
    material['nerdlyy_source_material'] = source_name
    material['nerdlyy_bake_channels'] = 'baseColor,roughness,tangentNormal'


def add_spot(name, location, target, energy, color, angle_degrees, blend, distance):
    data = bpy.data.lights.new(name=name, type='SPOT')
    data.energy = energy
    data.color = color
    data.spot_size = math.radians(angle_degrees)
    data.spot_blend = blend
    data.use_shadow = False
    data.use_custom_distance = True
    data.cutoff_distance = distance
    obj = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = location
    obj.rotation_euler = (Vector(target) - Vector(location)).to_track_quat('-Z', 'Y').to_euler()
    obj['nerdlyy_export_light'] = True
    return obj


start = time.time()
source_hash = sha256(SOURCE)
bpy.ops.wm.open_mainfile(filepath=str(SOURCE))
scene = bpy.context.scene
room_meshes = [o for o in bpy.data.objects if room_object(o)]
if len(room_meshes) != 63:
    raise RuntimeError(f'Unexpected room mesh count {len(room_meshes)} (expected 63)')

# Lower the scene's presentation contrast slightly without redesigning geometry.
scene.view_settings.view_transform = 'AgX'
look_set = False
for look in ['AgX - Medium Low Contrast', 'AgX - Base Contrast']:
    try:
        scene.view_settings.look = look
        if scene.view_settings.look == look:
            look_set = True
            break
    except Exception:
        pass
log('SCENE_LOOK', scene.view_settings.look, 'look_adjusted', look_set)

# Slightly deepen architectural neutrals from Blender-pale toward the web palette.
# This is a restrained midpoint: bright surfaces stay bright, but walls/floor
# separate better in the browser under the web-calibrated softbox HDR.
neutral_color_scale = {
    'MAT_WALL_WHITE':      (0.955, 0.965, 0.979),
    'MAT_WALL_WARM':       (0.966, 0.954, 0.956),
    'MAT_WALL_SOFTGREY':   (0.968, 0.980, 0.990),
    'MAT_CEILING':         (0.954, 0.960, 0.970),
    'MAT_FLOOR_PORCELAIN': (0.964, 0.976, 0.991),
    'MAT_FLOOR_STAGE':     (0.930, 0.963, 0.995),
    'MAT_PEARL':           (0.956, 0.970, 0.979),
    'MAT_BOARD_SCREEN':    (0.970, 0.975, 0.980),
}
for name, scale in neutral_color_scale.items():
    material = bpy.data.materials.get(name)
    if not material or not material.node_tree:
        continue
    for node in material.node_tree.nodes:
        if node.type == 'MIX_RGB' and 'pigment variation × base color' in node.label.lower():
            color = node.inputs['Color1'].default_value
            node.inputs['Color1'].default_value = tuple(
                min(1.0, max(0.0, float(color[i]) * scale[i])) for i in range(3)
            ) + (float(color[3]),)
# Keep aluminium and navy more satin/less metallic.
for name, value in [('MAT_ALU_BRUSHED', 0.32), ('MAT_NAVY', 0.22), ('MAT_FLOOR_STAGE', 0.04), ('MAT_ROOM_PLANT_POT', 0.015)]:
    material = bpy.data.materials.get(name)
    if material and material.node_tree:
        bsdf = next((n for n in material.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if bsdf:
            bsdf.inputs['Metallic'].default_value = value

# Six existing foliage/pot meshes lack UVs. Add UVs only on this export copy.
missing_uv = [o for o in room_meshes if not o.data.uv_layers]
for obj in missing_uv:
    obj.data.uv_layers.new(name='UVMap')
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(
        angle_limit=math.radians(66), island_margin=0.015,
        area_weight=0.0, correct_aspect=True, scale_to_bounds=True,
    )
    bpy.ops.object.mode_set(mode='OBJECT')
    log('UV_UNWRAPPED', obj.name, 'loops', len(obj.data.uv_layers.active.data))

# Identify the existing shader graphs carrying the Nerdlyy procedural pass.
procedural = {
    m.name for m in bpy.data.materials
    if m.node_tree and any(bool(n.get('nerdlyy_texture_pass')) for n in m.node_tree.nodes)
}
objects_to_bake = [
    o for o in room_meshes
    if any(m and m.name in procedural for m in o.data.materials)
]
slots_to_bake = sum(sum(1 for m in o.data.materials if m) for o in objects_to_bake)
log('BAKE_PLAN', 'procedural_materials', len(procedural), 'objects', len(objects_to_bake), 'material_slots', slots_to_bake, 'uv_missing_before', len(missing_uv))

# Every exported baked texture uses its own non-overlapping UV set. Existing
# source UVs stay intact for the image-based normal maps / authored textures.
source_uv_names = {}
for obj in objects_to_bake:
    if obj.data.users > 1:
        obj.data = obj.data.copy()
    original_uv = obj.data.uv_layers.active_render or obj.data.uv_layers.active or (obj.data.uv_layers[0] if obj.data.uv_layers else None)
    source_uv_names[obj.name] = original_uv.name if original_uv else None
    existing = obj.data.uv_layers.get('NERDLLY_BAKE_UV')
    if existing:
        obj.data.uv_layers.remove(existing)
    bake_uv = obj.data.uv_layers.new(name='NERDLLY_BAKE_UV')
    obj.data.uv_layers.active = bake_uv
    obj.data.uv_layers.active_render = bake_uv
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(
        angle_limit=math.radians(68), island_margin=0.018,
        area_weight=0.0, correct_aspect=True, scale_to_bounds=True,
    )
    # Smart Project creates clean islands but does not guarantee unit-square
    # coordinates; explicitly pack them so exported glTF samples stay inside
    # the baked texture instead of reading black outside UV bounds.
    bpy.ops.uv.pack_islands(
        rotate=True, scale=True, margin=0.018,
        margin_method='SCALED', shape_method='CONCAVE',
    )
    bpy.ops.object.mode_set(mode='OBJECT')
    obj.data.uv_layers.active = obj.data.uv_layers.get('NERDLLY_BAKE_UV')
    obj.data.uv_layers.active_render = obj.data.uv_layers.get('NERDLLY_BAKE_UV')
    bake_coords = [loop.uv for loop in obj.data.uv_layers.active.data]
    uv_bounds = (min(v.x for v in bake_coords), max(v.x for v in bake_coords), min(v.y for v in bake_coords), max(v.y for v in bake_coords))
    if uv_bounds[0] < -1e-5 or uv_bounds[1] > 1.00001 or uv_bounds[2] < -1e-5 or uv_bounds[3] > 1.00001:
        raise RuntimeError(f'Bake UV for {obj.name} was not packed into 0..1: {uv_bounds}')
    log('BAKE_UV', obj.name, 'source_uv', source_uv_names[obj.name], 'bake_loops', len(bake_coords), 'bounds', tuple(round(v,5) for v in uv_bounds))

# Bake settings. These are texture bakes, not a high-cost full-room lightmap.
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 4
scene.render.bake.use_clear = True
scene.render.bake.margin = 16
scene.render.bake.margin_type = 'EXTEND'
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.render.image_settings.color_depth = '8'
scene.render.image_settings.compression = 15

bake_records = []
for object_index, obj in enumerate(objects_to_bake, 1):
    if not obj.data.uv_layers.get('NERDLLY_BAKE_UV'):
        raise RuntimeError(f'Object {obj.name} is missing the dedicated BakeUV map')
    obj.data.uv_layers.active = obj.data.uv_layers.get('NERDLLY_BAKE_UV')
    obj.data.uv_layers.active_render = obj.data.uv_layers.get('NERDLLY_BAKE_UV')

    # Image sizes follow visible surface scale / face detail.
    if obj.name in {
        'FLOOR_SLAB', 'REAR_WALL_SHELL', 'LEFT_WALL_SHELL', 'RIGHT_WALL_SHELL',
        'CEILING_SLAB', 'BOARD_SCREEN_SURFACE', 'HOLO_TABLE_BASE',
        'RIGHT_WALL_FLUTE_BANK', 'ROOM_WAVE_LED_WALL',
    }:
        size = 1024
    elif obj.name.startswith('ROOM_CORNER_PLANT'):
        size = 512 if 'FOLIAGE' in obj.name else 256
    elif len(obj.data.polygons) <= 40:
        size = 512
    else:
        size = 1024

    slot_info = []
    # Duplicate every slot on a procedural object so a slot can own a unique
    # per-object bake; source materials remain intact in the earlier blend.
    for slot_index, slot in enumerate(obj.material_slots):
        original = slot.material
        if original is None:
            continue
        baked_material = original.copy()
        baked_material.name = f'{original.name}__BAKED_{obj.name}'
        slot.material = baked_material
        baked_material.use_nodes = True
        nt = baked_material.node_tree
        source_uv_name = source_uv_names.get(obj.name)
        if source_uv_name:
            source_uv_node = nt.nodes.new('ShaderNodeUVMap')
            source_uv_node.name = 'NERDLLY_SOURCE_UV'
            source_uv_node.label = 'Original authored UVs · source textures'
            source_uv_node.uv_map = source_uv_name
            for image_node in [n for n in nt.nodes if n.type == 'TEX_IMAGE']:
                vector_input = image_node.inputs.get('Vector')
                if vector_input and not vector_input.is_linked:
                    nt.links.new(source_uv_node.outputs['UV'], vector_input)
        bsdf = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        output = next((n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL' and n.is_active_output), None)
        if bsdf is None or output is None:
            raise RuntimeError(f'Cannot bake non-Principled material {original.name} on {obj.name}')

        captured = {
            'metallic': float(bsdf.inputs['Metallic'].default_value),
            'ior': float(bsdf.inputs['IOR'].default_value),
            'alpha': float(bsdf.inputs['Alpha'].default_value),
            'emission_color': tuple(float(v) for v in bsdf.inputs['Emission Color'].default_value),
            'emission_strength': float(bsdf.inputs['Emission Strength'].default_value),
        }
        for key in ['Specular IOR Level', 'Coat Weight', 'Coat Roughness', 'Sheen Weight', 'Sheen Roughness']:
            if key in bsdf.inputs:
                captured[key] = float(bsdf.inputs[key].default_value)

        stem = f'{obj.name}_{slot_index}_{original.name}'
        maps = {
            'base': make_bake_image(f'{stem}_BaseColor', size, 'sRGB'),
            'roughness': make_bake_image(f'{stem}_Roughness', size, 'Non-Color'),
            'normal': make_bake_image(f'{stem}_Normal', size, 'Non-Color'),
        }
        targets = {}
        for channel, image in maps.items():
            node = nt.nodes.new('ShaderNodeTexImage')
            node.name = f'NERDLLY_BAKE_TARGET_{channel.upper()}'
            node.label = f'NERDLLY bake target · {channel}'
            node.image = image
            targets[channel] = node

        # Keep all original output links so the original node graph can be
        # restored for the tangent-space normal bake.
        original_output_links = [
            (link.from_socket, link.to_socket)
            for link in nt.links if link.to_node == output and link.to_socket == output.inputs['Surface']
        ]
        if not original_output_links:
            raise RuntimeError(f'Material {original.name} has no active surface output')
        base_emission = create_emission_from_socket(nt, bsdf.inputs['Base Color'], 'NERDLLY bake · Base Color')
        rough_emission = nt.nodes.new('ShaderNodeEmission')
        rough_emission.label = 'NERDLLY bake · Roughness'
        rough_emission.inputs['Strength'].default_value = 1.0
        slot_info.append({
            'original_name': original.name,
            'material': baked_material,
            'nodes': nt.nodes,
            'tree': nt,
            'bsdf': bsdf,
            'output': output,
            'original_output_links': original_output_links,
            'base_emission': base_emission,
            'rough_emission': rough_emission,
            'targets': targets,
            'maps': maps,
            'captured': captured,
        })

    if not slot_info:
        continue

    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

    # Pass 1: full evaluated Principled base colour, preserving all shader-node
    # detail in a glTF-compatible sRGB texture.
    for info in slot_info:
        nt, output = info['tree'], info['output']
        nt.nodes.active = info['targets']['base']
        set_surface_link(nt, output, info['base_emission'].outputs['Emission'])
    bpy.ops.object.bake(type='EMIT', use_clear=True, margin=16, margin_type='EXTEND')

    # Pass 2: final procedural roughness as a grayscale Non-Color texture.
    for info in slot_info:
        nt, output = info['tree'], info['output']
        bsdf = info['bsdf']
        emission = info['rough_emission']
        for link in list(emission.inputs['Color'].links):
            nt.links.remove(link)
        rough_socket = bsdf.inputs['Roughness']
        if rough_socket.is_linked:
            nt.links.new(rough_socket.links[0].from_socket, emission.inputs['Color'])
        else:
            v = float(rough_socket.default_value)
            emission.inputs['Color'].default_value = (v, v, v, 1.0)
        nt.nodes.active = info['targets']['roughness']
        set_surface_link(nt, output, emission.outputs['Emission'])
    bpy.ops.object.bake(type='EMIT', use_clear=True, margin=16, margin_type='EXTEND')

    # Pass 3: evaluated tangent-space normal including the original image normal
    # and the new procedural micro-bump stack.
    for info in slot_info:
        nt, output = info['tree'], info['output']
        for link in list(output.inputs['Surface'].links):
            nt.links.remove(link)
        for from_socket, to_socket in info['original_output_links']:
            nt.links.new(from_socket, to_socket)
        nt.nodes.active = info['targets']['normal']
    bpy.ops.object.bake(type='NORMAL', normal_space='TANGENT', use_clear=True, margin=16, margin_type='EXTEND')

    # Save/pack images then collapse the material graph to portable glTF PBR.
    for info in slot_info:
        for channel, image in info['maps'].items():
            save_pack_image(image)
        build_gltf_material(info['material'], info['maps'], info['captured'], info['original_name'])
        # The source metallic values are retained; baked maps hold roughness.
        record = {
            'object': obj.name,
            'source_material': info['original_name'],
            'export_material': info['material'].name,
            'resolution': size,
            'channels': list(info['maps'].keys()),
            'uv_set': 'NERDLLY_BAKE_UV',
            'metallic_factor': info['captured']['metallic'],
            'images': {k: {'name': v.name, 'packed': bool(v.packed_file), 'path': v.filepath, 'size': list(v.size)} for k, v in info['maps'].items()},
        }
        bake_records.append(record)
    log('BAKED_OBJECT', f'{object_index}/{len(objects_to_bake)}', obj.name, 'slots', len(slot_info), 'resolution', size)

# Exportable spots complement the original ten authored Blender Area lights.
# Low energy and tighter cones add direction / gentle pools without whitening
# the complete room when combined with the web HDR environment.
light_table = bpy.data.objects.get('LIGHT_TABLE_DOWN')
if light_table and light_table.type == 'LIGHT' and light_table.data.type == 'SPOT':
    light_table.data.energy = 5.5
    light_table.data.spot_size = math.radians(58.0)
    light_table.data.spot_blend = 0.72
    light_table.data.use_shadow = False
    light_table.data.use_custom_distance = True
    light_table.data.cutoff_distance = 9.0

web_lights = [
    add_spot('WEB_CEILING_KEY', (0.0, 0.4, 5.15), (0.0, 2.0, 0.15), 5.0, (1.0, 0.93, 0.84), 70.0, 0.76, 10.0),
    add_spot('WEB_BOARD_WASH', (-0.8, 2.5, 4.45), (0.0, 4.65, 2.45), 2.0, (0.84, 0.92, 1.0), 58.0, 0.80, 8.0),
    add_spot('WEB_TEACHER_FILL', (3.6, 1.5, 4.05), (4.5, 4.75, 1.2), 2.0, (1.0, 0.88, 0.78), 50.0, 0.76, 8.0),
    add_spot('WEB_LEFT_WALL_FILL', (-5.4, 0.0, 3.45), (-5.7, 4.35, 1.75), 1.25, (0.75, 0.86, 1.0), 58.0, 0.80, 8.0),
]

# Save the native baked scene with its original ten Area lights plus the new
# low-power glTF-compatible spots. Original .blend files remain untouched.
scene.render.engine = 'BLENDER_EEVEE'
scene.eevee.taa_render_samples = 64
scene.render.resolution_x = 1280
scene.render.resolution_y = 720
scene.render.resolution_percentage = 100
bpy.ops.wm.save_as_mainfile(filepath=str(WORKING))
log('WORKING_BLEND_SAVED', str(WORKING), WORKING.stat().st_size)

# Recompute the room set; Teacher character meshes/rig stay in its separate GLB.
room_meshes = [o for o in bpy.data.objects if room_object(o)]
required = {
    'NERDLLY_WALL_LOGO', 'BOARD_SCREEN_SURFACE', 'BOARD_BEZEL',
    'HOLO_TABLE_BASE', 'FLOOR_SLAB', 'REAR_WALL_SHELL',
}
room_names = {o.name for o in room_meshes}
missing = required - room_names
if missing:
    raise RuntimeError(f'Missing required room meshes: {sorted(missing)}')

# Export only the room meshes and portable punctual lights; do not include the
# Teacher character, its armature/actions, helper cameras, or Blender Area lights.
export_lights = [o for o in bpy.data.objects if o.type == 'LIGHT' and (o.name == 'LIGHT_TABLE_DOWN' or o.name.startswith('WEB_'))]
logo = bpy.data.objects['NERDLLY_WALL_LOGO']
logo_transform = {'location': list(logo.location), 'rotation': list(logo.rotation_euler), 'scale': list(logo.scale)}
bpy.ops.object.select_all(action='DESELECT')
for obj in room_meshes + export_lights:
    obj.select_set(True)
bpy.context.view_layer.objects.active = logo

export_kwargs = dict(
    filepath=str(TEST_GLB), export_format='GLB', use_selection=True,
    export_apply=True, export_texcoords=True, export_normals=True,
    export_materials='EXPORT', export_cameras=False, export_lights=True,
    export_animations=False, export_image_format='JPEG', export_image_quality=94,
    export_keep_originals=False,
)
props = bpy.ops.export_scene.gltf.get_rna_type().properties
if 'export_lighting_mode' in props:
    export_kwargs['export_lighting_mode'] = 'SPEC'
result = bpy.ops.export_scene.gltf(**export_kwargs)
if 'FINISHED' not in result or not TEST_GLB.exists():
    raise RuntimeError('Blender baked GLB export failed')

blob = TEST_GLB.read_bytes()
if blob[:4] != b'glTF' or struct.unpack_from('<I', blob, 4)[0] != 2:
    raise RuntimeError('Output is not a valid GLB 2.0')
json_length = struct.unpack_from('<I', blob, 12)[0]
document = json.loads(blob[20:20 + json_length].decode().rstrip(' \0'))
node_names = {node.get('name') for node in document.get('nodes', [])}
if required - node_names:
    raise RuntimeError(f'Export lost required room nodes: {sorted(required - node_names)}')
leaked_teacher = [
    n for n in node_names
    if n and ((n.startswith('NOVA_') and not n.startswith('NOVA_STAGE_')) or n == 'H_head_dome')
]
if leaked_teacher or document.get('animations'):
    raise RuntimeError(f'Teacher model/animations leaked into room GLB: {leaked_teacher[:8]}')
if 'NERDLLY_WALL_LOGO' not in node_names or not document.get('images'):
    raise RuntimeError('Logo or embedded baked texture images missing')
extensions = document.get('extensions', {})
lights_extension = extensions.get('KHR_lights_punctual', {})
lights = lights_extension.get('lights', [])
if 'KHR_lights_punctual' not in document.get('extensionsUsed', []) or len(lights) < 4:
    raise RuntimeError(f'GLB did not export its spotlights: {len(lights)}')

materials = document.get('materials', [])
textures = document.get('textures', [])
images = document.get('images', [])
baked_mat_defs = [m for m in materials if '__BAKED_' in m.get('name', '')]
base_textures = sum(1 for m in baked_mat_defs if m.get('pbrMetallicRoughness', {}).get('baseColorTexture'))
rough_textures = sum(1 for m in baked_mat_defs if m.get('pbrMetallicRoughness', {}).get('metallicRoughnessTexture'))
normal_textures = sum(1 for m in baked_mat_defs if m.get('normalTexture'))
if len(baked_mat_defs) != len(bake_records):
    raise RuntimeError(f'Baked material count mismatch: GLB {len(baked_mat_defs)} vs Blender {len(bake_records)}')
if min(base_textures, rough_textures, normal_textures) != len(baked_mat_defs):
    raise RuntimeError(f'Not every baked material has all PBR maps: base {base_textures}, roughness {rough_textures}, normal {normal_textures}, expected {len(baked_mat_defs)}')
wrong_uv = []
for material in baked_mat_defs:
    pbr = material.get('pbrMetallicRoughness', {})
    refs = [pbr.get('baseColorTexture'), pbr.get('metallicRoughnessTexture'), material.get('normalTexture')]
    if any(ref is None or ref.get('texCoord', 0) != 1 for ref in refs):
        wrong_uv.append(material.get('name'))
if wrong_uv:
    raise RuntimeError(f'Baked PBR materials must use TEXCOORD_1 / NERDLLY_BAKE_UV: {wrong_uv[:8]}')

report = {
    'result': 'PASS',
    'source_blend': str(SOURCE),
    'source_blend_sha256': source_hash,
    'working_blend': str(WORKING),
    'working_blend_bytes': WORKING.stat().st_size,
    'test_glb': str(TEST_GLB),
    'test_glb_bytes': TEST_GLB.stat().st_size,
    'test_glb_sha256': sha256(TEST_GLB),
    'room_meshes': len(room_meshes),
    'room_vertices': sum(len(o.data.vertices) for o in room_meshes),
    'room_faces': sum(len(o.data.polygons) for o in room_meshes),
    'teacher_meshes_excluded': True,
    'required_nodes_present': sorted(required),
    'procedural_source_materials': sorted(procedural),
    'objects_baked': len(objects_to_bake),
    'material_slots_baked': len(bake_records),
    'baked_materials_in_glb': len(baked_mat_defs),
    'base_color_textures': base_textures,
    'roughness_metallic_textures': rough_textures,
    'tangent_normal_textures': normal_textures,
    'embedded_images': len(images),
    'embedded_textures': len(textures),
    'gltf_lights': [{'name': l.get('name'), 'type': l.get('type'), 'intensity': l.get('intensity'), 'color': l.get('color')} for l in lights],
    'extensions_used': document.get('extensionsUsed', []),
    'color_management_look': scene.view_settings.look,
    'dedicated_bake_uv_set': 'NERDLLY_BAKE_UV',
    'neutral_color_scale': neutral_color_scale,
    'bake_records': bake_records,
    'logo_transform': logo_transform,
    'validation': 'passed',
    'elapsed_seconds': round(time.time() - start, 2),
}
REPORT.write_text(json.dumps(report, indent=2))
log('GLB_VALIDATED', json.dumps({k: report[k] for k in [
    'test_glb_bytes','room_meshes','objects_baked','material_slots_baked','baked_materials_in_glb',
    'base_color_textures','roughness_metallic_textures','tangent_normal_textures','embedded_images','embedded_textures','gltf_lights','color_management_look','elapsed_seconds'
]}, indent=2))
log('REPORT', str(REPORT))
