from pathlib import Path
p=Path('dev/classroom-color-review/build_baked_room_glb.py')
s=p.read_text()

def once(old,new,label):
 global s
 n=s.count(old)
 if n!=1: raise SystemExit(f'{label}: expected exactly 1 match, found {n}')
 s=s.replace(old,new)
 print('PATCHED',label)

# Explicitly use dedicated TEXCOORD_1 for each baked PBR image. Source maps
# retain their original UV channel in the bake graph.
once("""    base = nodes.new('ShaderNodeTexImage')
    base.name = 'NERDLLY_BAKED_BASE_COLOR'
    base.label = 'Baked base colour · sRGB'
    base.image = maps['base']
    base.location = (-600, 240)
    base.interpolation = 'Linear'
    links.new(base.outputs['Color'], shader.inputs['Base Color'])
""", """    bake_uv = nodes.new('ShaderNodeUVMap')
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
""", 'dedicated BakeUV / base color')
once("""    rough.location = (-600, -40)
    rough.interpolation = 'Linear'
    links.new(rough.outputs['Color'], shader.inputs['Roughness'])
""", """    rough.location = (-600, -40)
    rough.interpolation = 'Linear'
    links.new(bake_uv.outputs['UV'], rough.inputs['Vector'])
    links.new(rough.outputs['Color'], shader.inputs['Roughness'])
""", 'dedicated BakeUV / roughness')
once("""    normal_tex.location = (-600, -320)
    normal_tex.interpolation = 'Linear'
    normal_map = nodes.new('ShaderNodeNormalMap')
""", """    normal_tex.location = (-600, -320)
    normal_tex.interpolation = 'Linear'
    links.new(bake_uv.outputs['UV'], normal_tex.inputs['Vector'])
    normal_map = nodes.new('ShaderNodeNormalMap')
""", 'dedicated BakeUV / tangent normal')

# Reduce the too-pale neutral albedos slightly. Keep all brand colours and plants.
start=s.index('# Softly lift architectural neutral pigments')
end=s.index('# Keep aluminium and navy more satin/less metallic.',start)
neutral="""# Slightly deepen architectural neutrals from Blender-pale toward the web palette.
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
"""
s=s[:start]+neutral+s[end:]
print('PATCHED neutral albedo curve')

# Add a dedicated, non-overlapping BakeUV on every object with a procedural
# material; preserve its original UV maps for the source image nodes.
needle="""slots_to_bake = sum(sum(1 for m in o.data.materials if m) for o in objects_to_bake)
log('BAKE_PLAN', 'procedural_materials', len(procedural), 'objects', len(objects_to_bake), 'material_slots', slots_to_bake, 'uv_missing_before', len(missing_uv))

# Bake settings. These are texture bakes, not a high-cost full-room lightmap.
"""
replacement="""slots_to_bake = sum(sum(1 for m in o.data.materials if m) for o in objects_to_bake)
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
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(
        angle_limit=math.radians(68), island_margin=0.018,
        area_weight=0.0, correct_aspect=True, scale_to_bounds=True,
    )
    bpy.ops.object.mode_set(mode='OBJECT')
    obj.data.uv_layers.active = obj.data.uv_layers.get('NERDLLY_BAKE_UV')
    obj.data.uv_layers.active_render = obj.data.uv_layers.get('NERDLLY_BAKE_UV')
    log('BAKE_UV', obj.name, 'source_uv', source_uv_names[obj.name], 'bake_loops', len(obj.data.uv_layers.active.data))

# Bake settings. These are texture bakes, not a high-cost full-room lightmap.
"""
once(needle,replacement,'per-object dedicated BakeUV preparation')

# Remove unnecessary second mesh copy (and require/use BakeUV in the object loop).
once("""    if obj.data.users > 1:
        obj.data = obj.data.copy()
    if not obj.data.uv_layers:
        raise RuntimeError(f'Object {obj.name} still lacks UVs before baking')
    if obj.data.uv_layers.active is None:
        obj.data.uv_layers.active = obj.data.uv_layers[0]
""", """    if not obj.data.uv_layers.get('NERDLLY_BAKE_UV'):
        raise RuntimeError(f'Object {obj.name} is missing the dedicated BakeUV map')
    obj.data.uv_layers.active = obj.data.uv_layers.get('NERDLLY_BAKE_UV')
    obj.data.uv_layers.active_render = obj.data.uv_layers.get('NERDLLY_BAKE_UV')
""", 'bake loop selects BakeUV')

# For each unique material copy, use original UV for pre-existing image maps,
# while all baked targets use the dedicated BakeUV set.
needle="""        baked_material.use_nodes = True
        nt = baked_material.node_tree
        bsdf = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
"""
replacement="""        baked_material.use_nodes = True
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
"""
once(needle,replacement,'preserve authored UVs for source maps')

# Use a low-energy spotlight group to provide visible direction without a broad
# white ambient fill. These lights are retained in the new editable blend too.
start=s.index('# The native Blender copy keeps the ten authored area lights')
end=s.index('# Recompute the room set; Teacher character meshes/rig stay in its separate GLB.',start)
lights="""# Exportable spots complement the original ten authored Blender Area lights.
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

"""
s=s[:start]+lights+s[end:]

# Record which UV set is used for each baked texture and enforce TEXCOORD_1.
once("""            'channels': list(info['maps'].keys()),
            'metallic_factor': info['captured']['metallic'],
""", """            'channels': list(info['maps'].keys()),
            'uv_set': 'NERDLLY_BAKE_UV',
            'metallic_factor': info['captured']['metallic'],
""", 'record dedicated UV set')
once("""if min(base_textures, rough_textures, normal_textures) != len(baked_mat_defs):
    raise RuntimeError(f'Not every baked material has all PBR maps: base {base_textures}, roughness {rough_textures}, normal {normal_textures}, expected {len(baked_mat_defs)}')
""", """if min(base_textures, rough_textures, normal_textures) != len(baked_mat_defs):
    raise RuntimeError(f'Not every baked material has all PBR maps: base {base_textures}, roughness {rough_textures}, normal {normal_textures}, expected {len(baked_mat_defs)}')
wrong_uv = []
for material in baked_mat_defs:
    pbr = material.get('pbrMetallicRoughness', {})
    refs = [pbr.get('baseColorTexture'), pbr.get('metallicRoughnessTexture'), material.get('normalTexture')]
    if any(ref is None or ref.get('texCoord', 0) != 1 for ref in refs):
        wrong_uv.append(material.get('name'))
if wrong_uv:
    raise RuntimeError(f'Baked PBR materials must use TEXCOORD_1 / NERDLLY_BAKE_UV: {wrong_uv[:8]}')
""", 'validate TEXCOORD_1 for all baked maps')
once("""    'color_management_look': scene.view_settings.look,
    'bake_records': bake_records,
""", """    'color_management_look': scene.view_settings.look,
    'dedicated_bake_uv_set': 'NERDLLY_BAKE_UV',
    'neutral_color_scale': neutral_color_scale,
    'bake_records': bake_records,
""", 'report look and bake UV info')

p.write_text(s)
print('BUILDER_PATCH_COMPLETE')
