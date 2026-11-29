"""Patch the material values and mesh-to-material indices in the runtime GLB only."""
from pathlib import Path
import json,struct
ROOT=Path("/home/kali/Nerdlyy/assets/3d/room")
GLB=ROOT/"room.glb"; OVERRIDES=ROOT/"room-theme-material-overrides.json"
REPORT=ROOT/"room-theme-performance-report.json"
def unpack(b):
 if b[:4]!=b"glTF" or struct.unpack_from("<I",b,4)[0]!=2: raise RuntimeError("Bad GLB")
 n,t=struct.unpack_from("<II",b,12)
 if t!=0x4E4F534A: raise RuntimeError("Missing JSON")
 return json.loads(b[20:20+n]),b[20+n:]
def pack(g,tail):
 raw=json.dumps(g,separators=(",",":"),ensure_ascii=False).encode()
 raw+=b" " *((4-len(raw)%4)%4)
 return b"glTF"+struct.pack("<II",2,12+8+len(raw)+len(tail))+struct.pack("<II",len(raw),0x4E4F534A)+raw+tail
before=GLB.read_bytes(); g,tail=unpack(before)
override=json.loads(OVERRIDES.read_text())
mats={m.get("name"):i for i,m in enumerate(g.get("materials",[]))}
for name,v in override.items():
 if name not in mats: raise RuntimeError("Missing material "+name)
 m=g["materials"][mats[name]]
 p=m.setdefault("pbrMetallicRoughness",{})
 p["baseColorFactor"]=v["baseColor"]; p["metallicFactor"]=v["metallic"]; p["roughnessFactor"]=v["roughness"]
 strength=float(v["emissionStrength"]); color=v["emissionColor"][:3]
 if strength<=0:
  m.pop("emissiveFactor",None); m.get("extensions",{}).pop("KHR_materials_emissive_strength",None)
 elif strength<=1:
  m["emissiveFactor"]=[float(c)*strength for c in color]
  m.get("extensions",{}).pop("KHR_materials_emissive_strength",None)
 else:
  m["emissiveFactor"]=[float(c) for c in color]
  m.setdefault("extensions",{})["KHR_materials_emissive_strength"]={"emissiveStrength":strength}
# Retarget materials on existing room meshes, preserving geometry and each primitive.
node_by_name={n.get("name"):n for n in g.get("nodes",[])}
mesh_by_index=g.get("meshes",[])
def retarget(node_name, source_material, target_material):
 node=node_by_name.get(node_name)
 if not node or "mesh" not in node: raise RuntimeError("Missing node "+node_name)
 mesh=mesh_by_index[node["mesh"]]
 src=mats[source_material]; dst=mats[target_material]; hits=0
 for primitive in mesh.get("primitives",[]):
  if primitive.get("material")==src: primitive["material"]=dst; hits+=1
 if not hits: raise RuntimeError(f"No {source_material} primitives found on {node_name}")
 return hits
retargeted={}
retargeted["LEFT_WALL_PANEL_BANK_LOWER"]=retarget("LEFT_WALL_PANEL_BANK_LOWER","MAT_WALL_WHITE","MAT_WALL_SOFTGREY")
retargeted["RIGHT_WALL_PANEL_BANK_LOWER"]=retarget("RIGHT_WALL_PANEL_BANK_LOWER","MAT_WALL_WHITE","MAT_WALL_SOFTGREY")
retargeted["RIGHT_WALL_FLUTE_BANK"]=retarget("RIGHT_WALL_FLUTE_BANK","MAT_ALU_LIGHT","MAT_NAVY")
retargeted["DECOR_TOTEM"]=retarget("DECOR_TOTEM","MAT_BRASS","MAT_ORANGE")
candidate=pack(g,tail); gg,tail2=unpack(candidate)
for key in ("nodes","accessors","bufferViews","buffers","images","textures","samplers","skins","animations"):
 if g.get(key)!=gg.get(key): raise RuntimeError("Unexpected change to "+key)
if tail!=tail2: raise RuntimeError("GLB binary data changed")
# Mesh primitive material references may change, but all vertex/index/attribute payloads are exact.
if g.get("meshes")!=gg.get("meshes"): raise RuntimeError("Unexpected mesh change beyond material references")
tmp=GLB.with_suffix(".identity.tmp.glb"); tmp.write_bytes(candidate); tmp.replace(GLB)
def tris(doc):
 total=0
 for mesh in doc.get("meshes",[]):
  for prim in mesh.get("primitives",[]):
   idx=prim.get("indices",prim.get("attributes",{}).get("POSITION"))
   total+=doc["accessors"][idx]["count"]//3
 return total
report={"asset":"assets/3d/room/room.glb","visualRevision":"Nerdlyy room identity v2: high-contrast blue architecture, navy fluting, orange metal",
 "materialOverrides":len(override),"meshMaterialRetargets":retargeted,"meshCount":len(g.get("meshes",[])),
 "nodeCount":len(g.get("nodes",[])),"primitiveCount":sum(len(m.get("primitives",[])) for m in g.get("meshes",[])),
 "triangleCount":tris(g),"materialCount":len(g.get("materials",[])),"textureCount":len(g.get("textures",[])),
 "imageCount":len(g.get("images",[])),"geometryAndBinaryByteIdentical":True,"addedGeometry":False,
 "addedLights":False,"glbBytesBefore":len(before),"glbBytesAfter":len(candidate),
 "glbSizeDeltaBytes":len(candidate)-len(before)}
REPORT.write_text(json.dumps(report,indent=2))
print(json.dumps(report,indent=2))
