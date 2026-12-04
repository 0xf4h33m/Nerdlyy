import bpy, math, os, time
from mathutils import Vector

SRC='/home/kali/Nerdlyy/assets/3d/room/room_working_2026-12-04.blend'
DST='/home/kali/Nerdlyy/assets/3d/room/room_working_2026-12-04_texture-pass.blend'
HDR='/home/kali/Nerdlyy/web/frontend/public/nerdlyy/studio/nerdlyy-neutral-studio-1k.hdr'
OUT='/home/kali/Nerdlyy/dev/classroom-color-review'
os.makedirs(OUT,exist_ok=True)

# Convert CSS/sRGB colors to Blender's linear material color values.
def srgb_channel(v):
    v=v/255.0
    return v/12.92 if v<=0.04045 else ((v+0.055)/1.055)**2.4

def hex_linear(value):
    value=value.lstrip('#')
    rgb=[srgb_channel(int(value[i:i+2],16)) for i in (0,2,4)]
    return (*rgb,1.0)

def set_base(mat, color):
    bsdf=next((n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
    if bsdf and not bsdf.inputs['Base Color'].is_linked:
        bsdf.inputs['Base Color'].default_value=hex_linear(color)
    return bsdf

def get_bsdf(mat):
    return next((n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)

def create_texture_layer(mat, *, scale, bump_strength, bump_distance,
                         roughness_range=None, color_variation=(0.96,1.035),
                         wave_veins=False, label='microtexture'):
    if not mat or not mat.use_nodes or not mat.node_tree: return False
    nt=mat.node_tree; nodes=nt.nodes; links=nt.links
    bsdf=get_bsdf(mat)
    if bsdf is None: return False
    # Idempotence: clear only the previous nodes created by this script.
    for node in list(nodes):
        if node.get('nerdlyy_texture_pass'):
            nodes.remove(node)
    texcoord=nodes.new('ShaderNodeTexCoord'); texcoord.label='NERDLLY • stable object texture coordinates'
    texcoord.location=(-1000,120); texcoord['nerdlyy_texture_pass']=True
    noise=nodes.new('ShaderNodeTexNoise'); noise.label=f'NERDLLY • {label} noise'
    noise.location=(-780,260); noise.inputs['Scale'].default_value=scale
    noise.inputs['Detail'].default_value=3.0
    noise.inputs['Roughness'].default_value=0.72
    noise.inputs['Distortion'].default_value=0.12
    noise['nerdlyy_texture_pass']=True
    links.new(texcoord.outputs['Generated'],noise.inputs['Vector'])

    # Keep the original image-based normal map connected and layer a restrained
    # high-frequency procedural normal on top of it.
    original_normal=None
    for link in list(links):
        if link.to_node==bsdf and link.to_socket==bsdf.inputs['Normal']:
            original_normal=(link.from_node,link.from_socket)
            links.remove(link)
    bump=nodes.new('ShaderNodeBump'); bump.label=f'NERDLLY • {label} micro relief'
    bump.location=(250,-20); bump.inputs['Strength'].default_value=bump_strength
    bump.inputs['Distance'].default_value=bump_distance
    bump['nerdlyy_texture_pass']=True
    links.new(noise.outputs['Fac'],bump.inputs['Height'])
    if original_normal:
        links.new(original_normal[1],bump.inputs['Normal'])
    if wave_veins:
        wave=nodes.new('ShaderNodeTexWave'); wave.label='NERDLLY • subtle leaf grain'
        wave.location=(-780,-180); wave.wave_type='BANDS'; wave.bands_direction='X'
        wave.inputs['Scale'].default_value=23.0
        wave.inputs['Distortion'].default_value=5.2
        wave.inputs['Detail'].default_value=2.0
        wave['nerdlyy_texture_pass']=True
        links.new(texcoord.outputs['Generated'],wave.inputs['Vector'])
        # Mix broad biological noise with very faint directional grain.
        mix=nodes.new('ShaderNodeMixRGB'); mix.label='NERDLLY • leaf vein blend'
        mix.blend_type='MULTIPLY'; mix.location=(-270,160)
        mix.inputs['Fac'].default_value=0.14
        links.new(noise.outputs['Fac'],mix.inputs[1])
        links.new(wave.outputs['Color'],mix.inputs[2])
        links.new(mix.outputs['Color'],bump.inputs['Height'])
        mix['nerdlyy_texture_pass']=True
    links.new(bump.outputs['Normal'],bsdf.inputs['Normal'])

    # Very subtle micro-albedo variation; if a source color texture already
    # drives Base Color, leave it intact rather than replacing that texture.
    base_socket=bsdf.inputs['Base Color']
    if color_variation and not base_socket.is_linked:
        base=tuple(base_socket.default_value)
        ramp=nodes.new('ShaderNodeValToRGB'); ramp.label='NERDLLY • subtle pigment variation'
        ramp.location=(-500,520)
        ramp.color_ramp.elements[0].position=0.22
        ramp.color_ramp.elements[0].color=(color_variation[0],)*3+(1.0,)
        ramp.color_ramp.elements[1].position=0.78
        ramp.color_ramp.elements[1].color=(color_variation[1],)*3+(1.0,)
        ramp['nerdlyy_texture_pass']=True
        links.new(noise.outputs['Fac'],ramp.inputs['Fac'])
        multiply=nodes.new('ShaderNodeMixRGB'); multiply.label='NERDLLY • pigment variation × base color'
        multiply.blend_type='MULTIPLY'; multiply.location=(-80,500)
        multiply.inputs['Fac'].default_value=1.0
        multiply.inputs[1].default_value=base
        links.new(ramp.outputs['Color'],multiply.inputs[2])
        links.new(multiply.outputs['Color'],base_socket)
        multiply['nerdlyy_texture_pass']=True

    # Micro roughness variation gives broad surfaces a more natural response.
    if roughness_range:
        mapping=nodes.new('ShaderNodeMapRange'); mapping.label='NERDLLY • roughness microvariation'
        mapping.location=(-250,-330)
        mapping.clamp=True
        mapping.inputs['From Min'].default_value=0.0
        mapping.inputs['From Max'].default_value=1.0
        mapping.inputs['To Min'].default_value=roughness_range[0]
        mapping.inputs['To Max'].default_value=roughness_range[1]
        mapping['nerdlyy_texture_pass']=True
        links.new(noise.outputs['Fac'],mapping.inputs['Value'])
        links.new(mapping.outputs['Result'],bsdf.inputs['Roughness'])
    return True

bpy.ops.wm.open_mainfile(filepath=SRC)
scene=bpy.context.scene
scene.render.engine='BLENDER_EEVEE'
scene.eevee.use_raytracing=True
scene.eevee.taa_render_samples=64
scene.render.resolution_x=1280; scene.render.resolution_y=720; scene.render.resolution_percentage=100

# Update the editable Blender copy's named materials to the same palette as the
# web renderer, then add fine procedural relief on the actual PBR shaders.
palette={
 'MAT_ROOM_PLANT_ICE':'#438D56',
 'MAT_ROOM_PLANT_AQUA':'#286D56',
 'MAT_ROOM_PLANT_POT':'#BD8865',
 'MAT_WALL_WHITE':'#DCE2E9',
 'MAT_WALL_WARM':'#C9C0B2',
 'MAT_WALL_SOFTGREY':'#B8C2CE',
 'MAT_CEILING':'#D4DCE5',
 'MAT_FLOOR_PORCELAIN':'#C2CBD4',
 'MAT_BOARD_SCREEN':'#E9EDF3',
 'MAT_PEARL':'#DFE4EB',
 'MAT_ROOM_PANEL_BLUE':'#8DB5F4',
 'MAT_ORANGE_ACCENT':'#FF6B50',
 'MAT_ORANGE':'#FF6B50',
}
for name,color in palette.items():
    mat=bpy.data.materials.get(name)
    if mat:
        set_base(mat,color)

profiles={
 # fine plaster, existing wall normals are preserved and combined with micro-bump
 'MAT_WALL_WHITE':       dict(scale=145,bump_strength=0.085,bump_distance=0.010,roughness_range=(0.58,0.68),color_variation=(0.985,1.012),label='fine mineral plaster'),
 'MAT_WALL_WARM':        dict(scale=112,bump_strength=0.075,bump_distance=0.010,roughness_range=(0.62,0.72),color_variation=(0.982,1.018),label='warm plaster'),
 'MAT_WALL_SOFTGREY':    dict(scale=128,bump_strength=0.075,bump_distance=0.009,roughness_range=(0.55,0.66),color_variation=(0.982,1.015),label='soft grey plaster'),
 'MAT_CEILING':          dict(scale=165,bump_strength=0.045,bump_distance=0.006,roughness_range=(0.65,0.76),color_variation=(0.990,1.012),label='ceiling powder coat'),
 'MAT_FLOOR_PORCELAIN':  dict(scale=72,bump_strength=0.105,bump_distance=0.012,roughness_range=(0.39,0.49),color_variation=(0.975,1.020),label='porcelain micrograin'),
 'MAT_FLOOR_STAGE':      dict(scale=54,bump_strength=0.090,bump_distance=0.010,roughness_range=(0.42,0.54),color_variation=(0.980,1.020),label='stage satin grain'),
 'MAT_ALU_BRUSHED':      dict(scale=112,bump_strength=0.105,bump_distance=0.006,roughness_range=(0.38,0.46),color_variation=(0.985,1.012),label='brushed aluminium grain'),
 'MAT_NAVY':             dict(scale=92,bump_strength=0.085,bump_distance=0.009,roughness_range=(0.55,0.68),color_variation=(0.970,1.030),label='navy acoustic fabric'),
 'MAT_ROOM_PLANT_ICE':  dict(scale=56,bump_strength=0.12,bump_distance=0.007,roughness_range=(0.65,0.78),color_variation=(0.90,1.04),wave_veins=True,label='leaf cuticle and veins'),
 'MAT_ROOM_PLANT_AQUA': dict(scale=49,bump_strength=0.12,bump_distance=0.007,roughness_range=(0.64,0.77),color_variation=(0.91,1.04),wave_veins=True,label='leaf cuticle and veins'),
 'MAT_ROOM_PLANT_POT':  dict(scale=38,bump_strength=0.16,bump_distance=0.016,roughness_range=(0.76,0.88),color_variation=(0.92,1.04),label='matte terracotta clay'),
 'MAT_BOARD_SCREEN':    dict(scale=190,bump_strength=0.025,bump_distance=0.002,roughness_range=(0.46,0.55),color_variation=(0.994,1.008),label='anti-glare board coating'),
 'MAT_PEARL':           dict(scale=82,bump_strength=0.055,bump_distance=0.006,roughness_range=(0.44,0.54),color_variation=(0.985,1.015),label='satin pearl coating'),
}
created=[]
for name,profile in profiles.items():
    mat=bpy.data.materials.get(name)
    if mat and create_texture_layer(mat,**profile): created.append(name)

# Give metal trim a separate, directional brushed pattern while preserving the
# existing image normal map under the new procedural relief.
metal=bpy.data.materials.get('MAT_ALU_BRUSHED')
if metal and metal.use_nodes:
    nt=metal.node_tree; nodes=nt.nodes; links=nt.links
    bsdf=get_bsdf(metal)
    wave=nodes.new('ShaderNodeTexWave'); wave.label='NERDLLY • directional brushed-metal striation'
    wave.location=(-780,-560); wave.wave_type='BANDS'; wave.bands_direction='X'
    wave.inputs['Scale'].default_value=78
    wave.inputs['Distortion'].default_value=2.4
    wave.inputs['Detail'].default_value=2
    tex=next((n for n in nodes if n.type=='TEX_COORD' and n.get('nerdlyy_texture_pass')),None)
    if tex: links.new(tex.outputs['Generated'],wave.inputs['Vector'])
    # The main bump already layers into the original normal. Use subtle wave
    # signal in the same micro-normal chain rather than adding another normal.
    bump=next((n for n in nodes if n.type=='BUMP' and n.get('nerdlyy_texture_pass')),None)
    if bump:
        bump.inputs['Strength'].default_value=0.16
        links.new(wave.outputs['Color'],bump.inputs['Height'])
    wave['nerdlyy_texture_pass']=True

# Organic leaf shader response: a hint of sheen without waxy highlights.
for name in ['MAT_ROOM_PLANT_ICE','MAT_ROOM_PLANT_AQUA']:
    mat=bpy.data.materials.get(name); bsdf=get_bsdf(mat) if mat else None
    if bsdf:
        if 'Sheen Weight' in bsdf.inputs: bsdf.inputs['Sheen Weight'].default_value=0.12
        if 'Sheen Roughness' in bsdf.inputs: bsdf.inputs['Sheen Roughness'].default_value=0.68
        if 'Specular IOR Level' in bsdf.inputs: bsdf.inputs['Specular IOR Level'].default_value=0.28

# Install the custom neutral softbox HDR into the native Blender world and pack
# it into the working file, so the scene is portable after moving the .blend.
if not os.path.exists(HDR): raise FileNotFoundError(HDR)
world=scene.world or bpy.data.worlds.new('NERDLLY • neutral softbox studio')
scene.world=world; world.use_nodes=True
nt=world.node_tree; nodes=nt.nodes; links=nt.links
env=next((n for n in nodes if n.type=='TEX_ENVIRONMENT'),None)
if env is None:
    env=nodes.new('ShaderNodeTexEnvironment'); env.location=(-480,120)
texcoord=next((n for n in nodes if n.type=='TEX_COORD'),None)
if texcoord is None:
    texcoord=nodes.new('ShaderNodeTexCoord'); texcoord.location=(-720,120)
background=next((n for n in nodes if n.type=='BACKGROUND'),None)
output=next((n for n in nodes if n.type=='OUTPUT_WORLD'),None)
if background is None:
    background=nodes.new('ShaderNodeBackground'); background.location=(-120,120)
if output is None:
    output=nodes.new('ShaderNodeOutputWorld'); output.location=(120,120)
# Replace only the existing environment texture image and its vector input.
img=bpy.data.images.load(HDR,check_existing=True)
img.pack()
env.image=img; env.interpolation='Linear'; env.projection='EQUIRECTANGULAR'
if not any(l.from_node==texcoord and l.to_node==env for l in links):
    links.new(texcoord.outputs['Generated'],env.inputs['Vector'])
if not any(l.from_node==env and l.to_node==background for l in links):
    links.new(env.outputs['Color'],background.inputs['Color'])
if not any(l.from_node==background and l.to_node==output for l in links):
    links.new(background.outputs['Background'],output.inputs['Surface'])
background.inputs['Strength'].default_value=0.24
world.name='WORLD_NERDLLY_NEUTRAL_SOFTBOX'

# Add a compact four-source area-light rig for the Blender working scene only.
# These large sources provide broad highlights and soft contact shadows. They
# are not exported to or inserted in either production GLB.
target=Vector((0.0,1.7,2.35))
rig=[
 ('LIGHT_STUDIO_KEY',  (-3.7,-2.6,5.35), 760, 5.0, (1.00,0.94,0.87)),
 ('LIGHT_STUDIO_FILL', ( 3.8,-1.1,4.65), 520, 4.6, (0.82,0.90,1.00)),
 ('LIGHT_STUDIO_TOP',  ( 0.0, 1.1,5.65), 680, 6.0, (1.00,0.98,0.94)),
 ('LIGHT_STUDIO_RIM',  ( 0.0, 5.0,4.70), 480, 4.0, (0.82,0.89,1.00)),
]
for name,location,energy,size,color in rig:
    obj=bpy.data.objects.get(name)
    if obj and obj.type=='LIGHT':
        light=obj.data
    else:
        light=bpy.data.lights.new(name=name,type='AREA')
        obj=bpy.data.objects.new(name,light)
        scene.collection.objects.link(obj)
    obj.location=location
    obj.rotation_euler=(target-Vector(location)).to_track_quat('-Z','Y').to_euler()
    light.shape='DISK'; light.size=size; light.energy=energy; light.color=color
    if hasattr(light,'use_shadow'): light.use_shadow=True
    if hasattr(light,'use_custom_distance'): light.use_custom_distance=False
    obj['nerdlyy_studio_light']='large area source; native Blender preview only'

# Preserve cameras and architecture; select the known hero view for final render.
scene.camera=bpy.data.objects.get('CAM_HERO') or scene.camera
scene.render.engine='BLENDER_EEVEE'
scene.eevee.use_raytracing=True
scene.eevee.taa_render_samples=64
scene.render.resolution_x=1280; scene.render.resolution_y=720; scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.render.film_transparent=False
scene.view_settings.view_transform='AgX'
# Keep the current AgX look if supported; medium-high contrast restores separation
# without crushing the neutral board and pale surfaces.
try: scene.view_settings.look='AgX - Medium High Contrast'
except Exception: pass

# Store the previous source identity in scene custom properties for traceability.
scene['nerdlyy_texture_pass']='2026-12-04 v2 — procedural microtexture + neutral softbox lighting'
scene['nerdlyy_source_blend']=SRC
scene['nerdlyy_glb_exported']=False
scene['nerdlyy_geometry_changed']=False
bpy.ops.wm.save_as_mainfile(filepath=DST)
print('WORKING_BLEND_SAVED',DST,os.path.getsize(DST),flush=True)
print('MATERIAL_TEXTURE_LAYERS',created,flush=True)
print('NEW_AREA_LIGHTS',[x[0] for x in rig],flush=True)
print('WORLD_HDR_PACKED',img.name,img.packed_file is not None,flush=True)

# Render the existing cameras for real visual QA. Save after modifications above.
def render_camera(camera_name,filename,width=1280,height=720,samples=64):
    camera=bpy.data.objects.get(camera_name)
    if camera is None: return None
    scene.camera=camera
    scene.render.resolution_x=width; scene.render.resolution_y=height
    scene.eevee.taa_render_samples=samples
    scene.render.filepath=os.path.join(OUT,filename)
    start=time.time()
    bpy.ops.render.render(write_still=True)
    result={'camera':camera_name,'path':scene.render.filepath,'bytes':os.path.getsize(scene.render.filepath),'seconds':round(time.time()-start,1)}
    print('RENDERED',result,flush=True)
    return result

results=[]
results.append(render_camera('CAM_HERO','blender-after-texture-hero.png',1280,720,64))
results.append(render_camera('CAM_NOVA','blender-after-texture-plant-detail.png',960,540,48))
scene.camera=bpy.data.objects.get('CAM_HERO') or scene.camera
scene.render.resolution_x=1280; scene.render.resolution_y=720; scene.eevee.taa_render_samples=64
scene.render.filepath='//renders/blender-texture-pass-hero.png'
bpy.ops.wm.save_as_mainfile(filepath=DST)
print('FINAL_BLEND_SAVED',DST,os.path.getsize(DST),flush=True)
print('RENDER_SUMMARY',results,flush=True)
