"""Final room architecture: larger live teaching screen, paired biophilic tech planters,
layered geometric ceiling canopy, restrained emissive strips.
Run in Blender 5.2 against assets/3d/room/room.blend.
"""
from pathlib import Path
import bpy, bmesh, json, shutil, math
from mathutils import Vector

ROOT=Path("/home/kali/Nerdlyy/assets/3d/room")
PROJECT=Path("/home/kali/Nerdlyy")
BACKUP=PROJECT/"backups/room/pre-final-room-design-2026-11-29"
BACKUP.mkdir(parents=True,exist_ok=True)
for name in ("room.blend","room.glb","room-shape-performance-report.json"):
    src=ROOT/name; dst=BACKUP/name
    if src.exists() and not dst.exists(): shutil.copy2(src,dst)

# Expand the physical board 8% in both axes around its actual screen center.
# Geometry UVs are untouched: the teaching canvas still maps edge-to-edge.
board_names=("BOARD_BEZEL","BOARD_INNER_RECESS","BOARD_MOUNT_SHADOW","BOARD_HALO_GLOW",
             "BOARD_ACCENT_ORANGE","BOARD_STATUS_LED","BOARD_SCREEN_SURFACE")
pivot_z=2.595
for name in board_names:
    obj=bpy.data.objects.get(name)
    if obj is None or obj.type!="MESH": raise RuntimeError("Missing live board object "+name)
    if obj.get("nerdlyy_board_expanded_v2"): continue
    if obj.data.users>1: obj.data=obj.data.copy()
    inv=obj.matrix_world.inverted()
    for vertex in obj.data.vertices:
        world=obj.matrix_world @ vertex.co
        world.x *= 1.08
        world.z = pivot_z + (world.z-pivot_z)*1.08
        vertex.co = inv @ world
    obj.data.update()
    obj["nerdlyy_board_expanded_v2"]=True

# Raise the physical wall logo and its slim mount above the enlarged board.
for name in ("NERDLLY_LOGO_MOUNT_BAR","NERDLLY_WALL_LOGO"):
    obj=bpy.data.objects.get(name)
    if obj is None: raise RuntimeError("Missing wall logo component "+name)
    if not obj.get("nerdlyy_logo_raised_for_board_v2"):
        obj.location.z += 0.16
        obj["nerdlyy_logo_raised_for_board_v2"]=True
    if not obj.get("nerdlyy_logo_forward_for_portal_v2"):
        obj.location.y -= 0.48
        obj["nerdlyy_logo_forward_for_portal_v2"]=True

def ensure_mat(name,base,rough=.4,metal=.0,emission=None,strength=0):
    m=bpy.data.materials.get(name)
    if m is None: m=bpy.data.materials.new(name)
    m.diffuse_color=base; m.use_nodes=True
    bs=m.node_tree.nodes.get("Principled BSDF")
    bs.inputs["Base Color"].default_value=base
    bs.inputs["Roughness"].default_value=rough
    bs.inputs["Metallic"].default_value=metal
    if bs.inputs.get("Emission Color"): bs.inputs["Emission Color"].default_value=emission or (0,0,0,1)
    if bs.inputs.get("Emission Strength"): bs.inputs["Emission Strength"].default_value=strength
    return m

MAT_PORTAL=bpy.data.materials["MAT_ROOM_PORTAL_NAVY"]
MAT_WING=bpy.data.materials["MAT_ROOM_PANEL_BLUE"]
MAT_STRIP=bpy.data.materials["MAT_ROOM_STRIP_ICE"]
MAT_ORANGE=bpy.data.materials["MAT_ORANGE_ACCENT"]
MAT_PLANT_POT=ensure_mat("MAT_ROOM_PLANT_POT",(0.012,.035,.095,1),.32,.68)
MAT_PLANT_LEAF=ensure_mat("MAT_ROOM_PLANT_AQUA",(.035,.42,.48,1),.28,.16,(.035,.52,.62,1),.34)
MAT_PLANT_LEAF_BLUE=ensure_mat("MAT_ROOM_PLANT_ICE",(.12,.34,.72,1),.28,.18,(.12,.38,.86,1),.22)
MAT_CANOPY=ensure_mat("MAT_ROOM_CEILING_CANOPY",(.28,.43,.66,1),.46,.22)
MAT_CANOPY_PANEL=ensure_mat("MAT_ROOM_CEILING_PANEL",(.48,.62,.80,1),.44,.12)
MAT_CANOPY_EDGE=ensure_mat("MAT_ROOM_CEILING_EDGE",(.34,.48,.70,1),.26,.76)

collection=bpy.data.collections.get("ROOM_FUTURE_DETAILS")
if collection is None:
    collection=bpy.data.collections.new("ROOM_FUTURE_DETAILS")
    bpy.context.scene.collection.children.link(collection)
for obj in list(collection.objects):
    bpy.data.objects.remove(obj,do_unlink=True)

def link_mesh(name,verts,faces,mats,face_materials=None,bevel=0.0):
    mesh=bpy.data.meshes.new(name+"_MESH")
    mesh.from_pydata(verts,[],faces); mesh.update()
    bm=bmesh.new(); bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    bm.to_mesh(mesh); bm.free()
    obj=bpy.data.objects.new(name,mesh); collection.objects.link(obj)
    for m in mats: mesh.materials.append(m)
    if face_materials:
        for poly,index in zip(mesh.polygons,face_materials): poly.material_index=index
    if bevel>0:
        mod=obj.modifiers.new("Soft machined edges","BEVEL")
        mod.width=bevel; mod.segments=2; mod.limit_method="ANGLE"; mod.angle_limit=math.radians(20)
        obj.modifiers.new("Weighted corner normals","WEIGHTED_NORMAL")
    return obj

def octagon_xz(width,zmin,zmax,cut):
    x=width/2
    return [(-x+cut,zmin),(x-cut,zmin),(x,zmin+cut),(x,zmax-cut),
            (x-cut,zmax),(-x+cut,zmax),(-x,zmax-cut),(-x,zmin+cut)]

def make_xz_ring(name,outer,inner,yfront,depth,mat,bevel):
    n=len(outer); verts=[]
    for loop,y in ((outer,yfront),(inner,yfront),(outer,yfront+depth),(inner,yfront+depth)):
        verts.extend((x,y,z) for x,z in loop)
    faces=[]
    for i in range(n):
        j=(i+1)%n
        faces.extend(((i,j,n+j,n+i),(2*n+j,2*n+i,3*n+i,3*n+j),
                      (2*n+i,2*n+j,j,i),(n+i,n+j,3*n+j,3*n+i)))
    return link_mesh(name,verts,faces,[mat],bevel=bevel)

def make_panel_xz(name,points,yfront,depth,mat,bevel=.02):
    n=len(points)
    verts=[(x,yfront,z) for x,z in points]+[(x,yfront+depth,z) for x,z in points]
    faces=[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]
    for i in range(n):
        j=(i+1)%n; faces.append((i,j,n+j,n+i))
    return link_mesh(name,verts,faces,[mat],bevel=bevel)

def beam_vertices_xy(a,b,width,z0,z1):
    ax,ay=a; bx,by=b; dx,dy=bx-ax,by-ay; length=math.hypot(dx,dy)
    px,py=-dy/length*width/2,dx/length*width/2
    corners=[(ax+px,ay+py),(bx+px,by+py),(bx-px,by-py),(ax-px,ay-py)]
    verts=[(x,y,z0) for x,y in corners]+[(x,y,z1) for x,y in corners]
    faces=[(0,1,2,3),(7,6,5,4)]
    for i in range(4):
        j=(i+1)%4; faces.append((i,j,j+4,i+4))
    return verts,faces

def make_beams(name,segments,width,z0,z1,mat,bevel=.012):
    verts=[]; faces=[]
    for a,b in segments:
        v,f=beam_vertices_xy(a,b,width,z0,z1)
        offset=len(verts); verts.extend(v); faces.extend(tuple(i+offset for i in face) for face in f)
    return link_mesh(name,verts,faces,[mat],bevel=bevel)

def octagon_xy(width,depth,cx,cy,cut):
    x=width/2; y=depth/2
    return [(cx-x+cut,cy-y),(cx+x-cut,cy-y),(cx+x,cy-y+cut),(cx+x,cy+y-cut),
            (cx+x-cut,cy+y),(cx-x+cut,cy+y),(cx-x,cy+y-cut),(cx-x,cy-y+cut)]

def make_xy_prism(name,points,z0,z1,mat,bevel=.02):
    n=len(points); verts=[(x,y,z0) for x,y in points]+[(x,y,z1) for x,y in points]
    faces=[tuple(range(n)),tuple(range(2*n-1,n-1,-1))]
    for i in range(n):
        j=(i+1)%n; faces.append((i,j,n+j,n+i))
    return link_mesh(name,verts,faces,[mat],bevel=bevel)

def make_xy_ring(name,outer,inner,z0,z1,mat,bevel=.012):
    n=len(outer); verts=[]
    for loop,z in ((outer,z0),(inner,z0),(outer,z1),(inner,z1)):
        verts.extend((x,y,z) for x,y in loop)
    faces=[]
    for i in range(n):
        j=(i+1)%n
        faces.extend(((i,j,n+j,n+i),(2*n+j,2*n+i,3*n+i,3*n+j),
                      (2*n+i,2*n+j,j,i),(n+i,n+j,3*n+j,3*n+i)))
    return link_mesh(name,verts,faces,[mat],bevel=bevel)

# Bigger chamfered portal: opening grows with the board, with enough wall/ceiling clearance.
outer=octagon_xz(10.28,.025,5.55,.52)
inner=octagon_xz(9.00,.105,5.16,.30)
portal=make_xz_ring("ROOM_BOARD_PORTAL_FRAME",outer,inner,5.785,.105,MAT_PORTAL,.018)
portal["design"]="Large floating octagonal portal with broad chamfered corners"
led_outer=octagon_xz(9.17,.12,5.14,.31)
led_inner=octagon_xz(9.10,.155,5.105,.30)
make_xz_ring("ROOM_BOARD_PORTAL_LED",led_outer,led_inner,5.755,.022,MAT_STRIP,.005)

# Sculpted flanking wings align with the larger screen frame.
left=[(-6.55,.34),(-5.05,.34),(-4.78,.82),(-4.78,4.64),(-5.10,5.26),(-6.55,5.26)]
right=[(-x,z) for x,z in reversed(left)]
make_panel_xz("ROOM_BOARD_WING_LEFT",left,5.88,.075,MAT_WING,.035)
make_panel_xz("ROOM_BOARD_WING_RIGHT",right,5.88,.075,MAT_WING,.035)
for label,x,z0,z1 in (("L",-5.62,1.12,2.30),("R",5.62,3.12,4.30)):
    make_panel_xz("ROOM_BOARD_ORANGE_MARKER_"+label,
        [(x-.018,z0),(x+.018,z0),(x+.018,z1),(x-.018,z1)],5.82,.018,MAT_ORANGE,.004)

# Low-poly planter body with a machined rim.
def make_planter(name,cx,cy,z0=.035):
    sides=8; z1=z0+.54; r0=.245; r1=.365
    verts=[]
    for z,r in ((z0,r0),(z1,r1)):
        for i in range(sides):
            a=2*math.pi*i/sides+math.pi/8
            verts.append((cx+math.cos(a)*r,cy+math.sin(a)*r,z))
    faces=[]
    faces.append(tuple(range(sides-1,-1,-1))); faces.append(tuple(range(sides,2*sides)))
    for i in range(sides):
        j=(i+1)%sides; faces.append((i,j,sides+j,sides+i))
    pot=link_mesh(name+"_POT",verts,faces,[MAT_PLANT_POT],bevel=.025)
    # Coral collar is a single shallow ring integrated as a second mesh.
    ring_verts=[]
    for z,r in ((z1-.065,r1+.012),(z1-.065,r1-.045),(z1-.018,r1+.012),(z1-.018,r1-.045)):
        for i in range(sides):
            a=2*math.pi*i/sides+math.pi/8
            ring_verts.append((cx+math.cos(a)*r,cy+math.sin(a)*r,z))
    ring_faces=[]
    for i in range(sides):
        j=(i+1)%sides
        ring_faces.extend(((i,j,sides+j,sides+i),(2*sides+j,2*sides+i,3*sides+i,3*sides+j),
                           (2*sides+i,2*sides+j,j,i),(sides+i,sides+j,3*sides+j,3*sides+i)))
    link_mesh(name+"_ORANGE_COLLAR",ring_verts,ring_faces,[MAT_ORANGE],bevel=.006)
    return z1

def make_foliage(name,cx,cy,base_z,side_sign):
    verts=[]; faces=[]
    # Six closed, flattened low-poly blades. A hexagonal cross-section makes
    # each blade watertight so glTF never receives open/duplicate leaf faces.
    blades=[
        (-65,1.18,.21,.27),(-28,1.48,.20,.34),(8,1.32,.22,.28),
        (43,1.62,.18,.38),(92,1.08,.20,.22),(148,1.42,.18,.30)
    ]
    sides=6; steps=8
    for deg,height,max_width,curve in blades:
        a=math.radians(deg+(0 if side_sign>0 else 180))
        dx,dy=math.cos(a),math.sin(a); sx,sy=-dy,dx
        normal=Vector((dx*.14,dy*.14,-1.0)).normalized()
        side=Vector((sx,sy,0.0))
        base=len(verts)
        for k in range(steps+1):
            t=k/steps
            radial=curve*(t*t)
            center=Vector((cx+dx*radial,cy+dy*radial,base_z+height*t))
            width=max_width*(.055+.945*(math.sin(math.pi*t)**.82))
            thickness=width*.12+.004
            for j in range(sides):
                angle=2*math.pi*j/sides
                point=center+side*(width*math.cos(angle))+normal*(thickness*math.sin(angle))
                verts.append(tuple(point))
        for k in range(steps):
            for j in range(sides):
                a0=base+k*sides+j
                b0=base+k*sides+(j+1)%sides
                c0=base+(k+1)*sides+(j+1)%sides
                d0=base+(k+1)*sides+j
                faces.append((a0,b0,c0,d0))
        # Close the root and tip rings.
        faces.append(tuple(base+j for j in reversed(range(sides))))
        end=base+steps*sides
        faces.append(tuple(end+j for j in range(sides)))
    mat=MAT_PLANT_LEAF if side_sign>0 else MAT_PLANT_LEAF_BLUE
    obj=link_mesh(name,verts,faces,[mat],bevel=0)
    obj.data.validate(verbose=True,clean_customdata=True)
    return obj

# Paired planters anchor both bottom corners of the board without covering its screen.
for side,label in ((-1,"LEFT"),(1,"RIGHT")):
    cx=side*5.95; cy=5.28
    top=make_planter("ROOM_CORNER_PLANT_"+label,cx,cy)
    make_foliage("ROOM_CORNER_PLANT_"+label+"_FOLIAGE",cx,cy,top,side)

# Ceiling gets a real layered canopy, not only the old single chevron.
canopy_center_y=-.65
# A hollow octagonal canopy frame leaves the white ceiling visible through its centre.
panel_outer=octagon_xy(4.75,4.05,0,canopy_center_y,.68)
panel_inner=octagon_xy(4.25,3.55,0,canopy_center_y,.58)
make_xy_ring("ROOM_CEILING_CENTRAL_CANOPY_FRAME",panel_outer,panel_inner,5.355,5.425,MAT_CANOPY,.022)
# A fine inner metallic reveal and an emissive blue inlay define the frame without a slab.
border_outer=octagon_xy(4.20,3.50,0,canopy_center_y,.56)
border_inner=octagon_xy(4.12,3.42,0,canopy_center_y,.54)
make_xy_ring("ROOM_CEILING_CANOPY_BORDER",border_outer,border_inner,5.426,5.46,MAT_CANOPY_EDGE,.006)
led_outer=octagon_xy(4.08,3.38,0,canopy_center_y,.53)
led_inner=octagon_xy(4.04,3.34,0,canopy_center_y,.52)
make_xy_ring("ROOM_CEILING_CANOPY_LED",led_outer,led_inner,5.432,5.452,MAT_STRIP,.003)
# One small spine plate gives the middle a deliberate focal point.
spine=octagon_xy(1.65,.62,0,canopy_center_y,.16)
make_xy_prism("ROOM_CEILING_MICRO_SPINE",spine,5.36,5.405,MAT_CANOPY_PANEL,.014)
# A single coral tick at the front edge provides the orange brand cue without a neon ceiling.
make_beams("ROOM_CEILING_CANOPY_ORANGE_TICK",[((-.18,-2.74),(.18,-2.74))],.032,5.438,5.458,MAT_ORANGE,.003)

# Double-chevron machined ribs create a layered ceiling composition.
outer_v=[((-5.05,-3.80),(0.0,1.55)),((0.0,1.55),(5.05,-3.80))]
inner_v=[((-3.25,-3.45),(0.0,-.15)),((0.0,-.15),(3.25,-3.45))]
make_beams("ROOM_CEILING_OUTER_CHEVRON",outer_v,.15,5.475,5.555,MAT_PORTAL,.022)
make_beams("ROOM_CEILING_INNER_CHEVRON",inner_v,.10,5.465,5.525,MAT_CANOPY_EDGE,.016)

def offset_segment(a,b,amount,side):
    dx=b[0]-a[0]; dy=b[1]-a[1]; length=math.hypot(dx,dy)
    nx=-dy/length*amount*side; ny=dx/length*amount*side
    return (a[0]+nx,a[1]+ny),(b[0]+nx,b[1]+ny)
outer_led=[offset_segment(a,b,.052,1) for a,b in outer_v]
inner_led=[offset_segment(a,b,.038,-1) for a,b in inner_v]
make_beams("ROOM_CEILING_OUTER_LED",outer_led,.022,5.465,5.49,MAT_STRIP,.004)
make_beams("ROOM_CEILING_INNER_LED",inner_led,.018,5.455,5.48,MAT_STRIP,.003)

# Two slim transverse bridges terminate the canopy cleanly; no extra dynamic lights.
bridge_segments=[((-3.6,-3.55),(3.6,-3.55)),((-3.6,2.25),(3.6,2.25))]
make_beams("ROOM_CEILING_CANOPY_BRIDGES",bridge_segments,.065,5.455,5.51,MAT_CANOPY_EDGE,.01)

new_meshes=[o for o in collection.objects if o.type=="MESH"]
new_triangles=sum(len(poly.vertices)-2 for obj in new_meshes for poly in obj.data.polygons)
print("[ROOM_FINAL] Enlarged board components:",board_names)
print("[ROOM_FINAL] Added",len(new_meshes),"mesh details /",new_triangles,"base triangles.")
print("[ROOM_FINAL] Room lights remain",sum(1 for o in bpy.context.scene.objects if o.type=="LIGHT"))

# Save and render hero / wide / ceiling review angles.
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/"room.blend"))
scene=bpy.context.scene
old=(scene.camera,(scene.render.resolution_x,scene.render.resolution_y,scene.render.resolution_percentage),
     scene.render.filepath,scene.render.image_settings.file_format)
try:
    scene.render.resolution_x=960; scene.render.resolution_y=540; scene.render.resolution_percentage=100
    scene.render.image_settings.file_format="PNG"
    for cam,out_name in (("CAM_HERO","qa_hero_final_960.png"),("CAM_WIDE","qa_wide_final_960.png"),("CAM_CEILING","qa_ceiling_final_960.png")):
        scene.camera=bpy.data.objects[cam]
        scene.render.filepath=str(ROOT/"renders_v2"/out_name)
        bpy.ops.render.render(write_still=True)
        print("[ROOM_FINAL] Rendered",out_name)
finally:
    scene.camera=old[0]
    scene.render.resolution_x,scene.render.resolution_y,scene.render.resolution_percentage=old[1]
    scene.render.filepath=old[2]; scene.render.image_settings.file_format=old[3]

# Export all original runtime meshes plus the current generated architecture.
baseline=(PROJECT/"backups/room/pre-shape-2026-11-29/room.glb").read_bytes()
base_len=__import__("struct").unpack_from("<I",baseline,12)[0]
base_doc=json.loads(baseline[20:20+base_len])
baseline_names=[n["name"] for n in base_doc.get("nodes",[]) if "mesh" in n]
bpy.ops.object.select_all(action="DESELECT")
selected=[]
for name in baseline_names:
    obj=bpy.data.objects.get(name)
    if obj is None or obj.type!="MESH": raise RuntimeError("Missing original room mesh "+name)
    obj.select_set(True); selected.append(obj)
for obj in new_meshes:
    obj.select_set(True); selected.append(obj)
portal=bpy.data.objects["ROOM_BOARD_PORTAL_FRAME"]
bpy.context.view_layer.objects.active=portal
out=ROOT/"room.glb"
bpy.ops.export_scene.gltf(filepath=str(out),export_format="GLB",use_selection=True,
    export_apply=True,export_texcoords=True,export_normals=True,export_materials="EXPORT",
    export_cameras=False,export_lights=False,export_animations=False)
blob=out.read_bytes(); jlen=__import__("struct").unpack_from("<I",blob,12)[0]
doc=json.loads(blob[20:20+jlen])
triangles=0
for mesh in doc.get("meshes",[]):
    for prim in mesh.get("primitives",[]):
        acc=prim.get("indices",prim.get("attributes",{}).get("POSITION"))
        if acc is not None: triangles+=doc["accessors"][acc]["count"]//3
report={"visualRevision":"Nerdlyy room final: enlarged board, paired futuristic plants, layered ceiling canopy",
        "boardScaleFactor":1.08,"addedArchitectureMeshes":len(new_meshes),"addedBaseTriangles":new_triangles,
        "realTimeLights":sum(1 for o in scene.objects if o.type=="LIGHT"),
        "glbBytes":len(blob),"glbMeshes":len(doc.get("meshes",[])),
        "glbPrimitives":sum(len(m.get("primitives",[])) for m in doc.get("meshes",[])),
        "glbTriangles":triangles,"glbMaterials":len(doc.get("materials",[])),
        "glbImages":len(doc.get("images",[]))}
(ROOT/"room-final-design-report.json").write_text(json.dumps(report,indent=2))
print("[ROOM_FINAL_REPORT]",json.dumps(report,indent=2))
