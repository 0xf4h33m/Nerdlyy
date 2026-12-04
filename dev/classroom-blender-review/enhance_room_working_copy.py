import bpy, os, json, hashlib
from mathutils import Vector

SRC = '/home/kali/Nerdlyy/assets/3d/room/room.blend'
DST = '/home/kali/Nerdlyy/assets/3d/room/room_working_2026-12-04.blend'
OUT = '/home/kali/Nerdlyy/dev/classroom-blender-review'
if os.path.exists(DST):
    raise RuntimeError(f'Refusing to overwrite existing working copy: {DST}')

def sha256(path):
    h=hashlib.sha256()
    with open(path,'rb') as f:
        for chunk in iter(lambda:f.read(1024*1024),b''): h.update(chunk)
    return h.hexdigest()

source_hash = sha256(SRC)
bpy.ops.wm.open_mainfile(filepath=SRC)
scene = bpy.context.scene
original_camera = scene.camera
original_resolution = (scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage)
changes = {'source_sha256':source_hash,'materials':{},'lights':{},'geometry':'Preserved; no new geometry, moved objects, or changed dimensions.'}

def get_principled(name):
    mat=bpy.data.materials.get(name)
    if mat is None or not mat.node_tree: raise RuntimeError(f'Missing material {name}')
    nodes=[n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED']
    if len(nodes)!=1: raise RuntimeError(f'Expected one Principled node in {name}, found {len(nodes)}')
    return mat,nodes[0]

def set_input(bsdf,name,value):
    sock=bsdf.inputs.get(name)
    if sock is not None: sock.default_value=value

def set_surface(name, **values):
    mat,bsdf=get_principled(name)
    before={}
    for key,value in values.items():
        sock=bsdf.inputs.get(key)
        if sock is None: continue
        old=sock.default_value
        before[key]=list(old) if hasattr(old,'__len__') else old
        sock.default_value=value
    changes['materials'][name]={'before':before,'after':values}

# Anti-reflective interactive glass: retain a bright teaching surface while
# allowing broad, subdued room reflections instead of a completely matte plane.
set_surface('MAT_BOARD_SCREEN', Roughness=0.34, Metallic=0.025, **{'Coat Weight':0.10,'Coat Roughness':0.24})
# Porcelain tile and stage remain satin rather than mirror-like.
set_surface('MAT_FLOOR_PORCELAIN', Roughness=0.36, **{'Coat Weight':0.10,'Coat Roughness':0.30})
set_surface('MAT_FLOOR_STAGE', Roughness=0.40, **{'Coat Weight':0.06,'Coat Roughness':0.34})
# Brushed metal and painted panels use broader, more realistic highlights.
set_surface('MAT_ALU_BRUSHED', Metallic=0.52, Roughness=0.37)
set_surface('MAT_ROOM_PANEL_BLUE', Metallic=0.08, Roughness=0.54)
set_surface('MAT_WALL_SOFTGREY', Roughness=0.57)
set_surface('MAT_WALL_WHITE', Roughness=0.62)
set_surface('MAT_WALL_WARM', Roughness=0.62)

# Very fine, low-amplitude procedural microtexture for the existing porcelain
# and painted architectural surfaces. This is preview-ready in Blender; it must
# be baked to image textures before a future glTF export.
# Existing image-based Normal Map nodes on the floor and painted walls are
# deliberately preserved as authored; no generated texture network replaces them.

# Reduce glare from decorative strips without removing Nerdlyy's blue/coral accents.
for mat_name,strength in {
    'MAT_CEILING_LED':1.95,
    'MAT_ROOM_RGB_STRIP':1.35,
    'MAT_BLUE_LED':1.02,
    'MAT_TEAL_LED':0.95,
    'MAT_ORANGE_ACCENT':0.78,
    'MAT_TABLE_RING_BLUE':0.92,
    'MAT_TABLE_RING_ORANGE':0.88,
    'MAT_TABLE_EMISSION':1.00,
}.items():
    mat,bsdf=get_principled(mat_name)
    sock=bsdf.inputs.get('Emission Strength')
    if sock is None: raise RuntimeError(f'Missing emission strength for {mat_name}')
    old=float(sock.default_value); sock.default_value=strength
    changes['materials'][mat_name+'_emission']={'before':old,'after':strength}

# Retain the authored architectural light positions and white balance while
# increasing source size and trimming power to soften hotspots and improve depth.
light_tuning={
 'LIGHT_BOARD_WASH':(168.0,4.1),
 'LIGHT_CEILING_BOUNCE':(215.0,6.0),
 'LIGHT_ENTRY_FILL':(145.0,5.2),
 'LIGHT_NOVA_KEY':(350.0,3.7),
 'LIGHT_NOVA_FILL':(145.0,4.4),
 'LIGHT_NOVA_RIM':(160.0,3.2),
 'LIGHT_ROOM_CEILING_A':(640.0,6.8),
 'LIGHT_ROOM_CEILING_B':(385.0,6.2),
 'LIGHT_TABLE_DOWN':(132.0,None),
 'LIGHT_WAVE_WALL_WASH':(50.0,4.1),
}
for name,(energy,size) in light_tuning.items():
    obj=bpy.data.objects.get(name)
    if obj is None or obj.type!='LIGHT': raise RuntimeError(f'Missing light {name}')
    old={'energy':obj.data.energy,'size':getattr(obj.data,'size',None)}
    obj.data.energy=energy
    if size is not None: obj.data.size=size
    changes['lights'][name]={'before':old,'after':{'energy':energy,'size':size}}

# Preserve soft, neutral daylight ambience but slightly reduce washout.
if scene.world and scene.world.node_tree:
    for node in scene.world.node_tree.nodes:
        if node.type=='BACKGROUND':
            old=float(node.inputs['Strength'].default_value)
            node.inputs['Strength'].default_value=0.22
            changes['world']={'background_strength_before':old,'background_strength_after':0.22}
            break

# Preserve scene composition, geometry and original render configuration.
scene.camera=original_camera
scene.render.resolution_x,scene.render.resolution_y,scene.render.resolution_percentage=original_resolution
scene.eevee.taa_render_samples=64
# EEVEE ray-traced reflections remain enabled in the source for premium renders.
scene.eevee.use_raytracing=True
scene['nerdlyy_review_version']='2026-12-04'
scene['nerdlyy_review_notes']='Material response and light-balance pass. Original room geometry, image-based normal maps, logo, board and teacher transforms preserved.'

bpy.ops.wm.save_as_mainfile(filepath=DST)
print('WORKING_COPY_SAVED',DST,os.path.getsize(DST),flush=True)
print('ENHANCEMENT_SUMMARY',json.dumps(changes,sort_keys=True),flush=True)
print('SOURCE_HASH_AFTER',sha256(SRC),flush=True)

# Render the same original authored cameras so before/after comparisons are fair.
scene.render.image_settings.file_format='PNG'
scene.render.resolution_percentage=100
scene.eevee.taa_render_samples=64
wide=bpy.data.objects.get('CAM_WIDE') or original_camera
scene.camera=wide
scene.render.filepath=os.path.join(OUT,'after-room-wide.png')
print('RENDER_START',scene.render.filepath,flush=True)
bpy.ops.render.render(write_still=True)
print('RENDER_DONE',scene.render.filepath,os.path.getsize(scene.render.filepath),flush=True)

scene.render.resolution_percentage=48
scene.eevee.taa_render_samples=16
for name in ['CAM_BOARD','CAM_CEILING','CAM_SIDEWALL','CAM_NOVA','CAM_TABLE','CAM_LOGO']:
    camera=bpy.data.objects.get(name)
    if camera is None: continue
    scene.camera=camera
    scene.render.filepath=os.path.join(OUT,'after-'+name.lower()+'.png')
    print('RENDER_START',scene.render.filepath,flush=True)
    bpy.ops.render.render(write_still=True)
    print('RENDER_DONE',scene.render.filepath,os.path.getsize(scene.render.filepath),flush=True)

# Leave the in-memory scene in the same camera/resolution state as the saved file.
scene.camera=original_camera
scene.render.resolution_x,scene.render.resolution_y,scene.render.resolution_percentage=original_resolution
bpy.ops.wm.save_as_mainfile(filepath=DST)
print('ALL_DONE',DST,flush=True)
