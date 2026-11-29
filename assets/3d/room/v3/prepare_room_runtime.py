"""Prepare and install the single adaptive Nerdlyy room V3 GLB.

The room's static lighting is baked once into the lightmap. Runtime light/dark
selection changes only that material's emissive multiplier. The wall logo is
unlit so HDR/room lighting cannot tint or wash it out.
"""
from pathlib import Path
import io, json, shutil, struct
from PIL import Image

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / 'room-v3.glb'
BACKUP = ROOT / 'backups' / 'room-v3-before-runtime-lightmap.glb'
PUBLIC = ROOT.parents[3] / 'web/frontend/public/generated/room-v3.glb'
if not BACKUP.exists():
    BACKUP.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(SOURCE, BACKUP)
source_blob = SOURCE.read_bytes()
source_json_length = struct.unpack_from('<I', source_blob, 12)[0]
source_doc = json.loads(source_blob[20:20 + source_json_length].decode('utf-8').rstrip(' \0'))
if source_doc.get('extras', {}).get('nerdlyyRoomRuntimePrepared') == 1 and BACKUP.exists():
    blob = BACKUP.read_bytes()
else:
    shutil.copy2(SOURCE, BACKUP)
    blob = source_blob
if blob[:4] != b'glTF' or struct.unpack_from('<I', blob, 4)[0] != 2:
    raise RuntimeError('Invalid GLB 2.0 file')
json_len = struct.unpack_from('<I', blob, 12)[0]
doc = json.loads(blob[20:20 + json_len].decode('utf-8').rstrip(' \0'))
bin_header = 20 + json_len
bin_len = struct.unpack_from('<I', blob, bin_header)[0]
if blob[bin_header + 4:bin_header + 8] != b'BIN\0':
    raise RuntimeError('Invalid GLB BIN chunk')
binary = bytearray(blob[bin_header + 8:bin_header + 8 + bin_len])
materials = {m.get('name'): m for m in doc.get('materials', [])}
logo = materials.get('MAT_NERDLLY_LOGO')
room = materials.get('MAT_ROOM_BAKED_BEAST')
if not logo or not room:
    raise RuntimeError('Required room logo or baked-room material missing')
logo.setdefault('extensions', {})['KHR_materials_unlit'] = {}
room.setdefault('pbrMetallicRoughness', {})['baseColorFactor'] = [0.34, 0.38, 0.45, 1]
room['emissiveFactor'] = [0.08, 0.08, 0.08]
room.setdefault('extensions', {})['KHR_materials_emissive_strength'] = {'emissiveStrength': 1.35}
# A hidden-by-default matte plaque sits behind the unchanged navy logo. In dark
# mode it fades in to preserve logo contrast; in light mode it stays transparent.
backplate_material = {
    'name': 'MAT_NERDLLY_LOGO_BACKPLATE',
    'doubleSided': True,
    'alphaMode': 'BLEND',
    'pbrMetallicRoughness': {
        'baseColorFactor': [0.88, 0.90, 0.94, 0.0],
        'metallicFactor': 0.0,
        'roughnessFactor': 0.92,
    },
}
material_index = len(doc['materials'])
doc['materials'].append(backplate_material)

def append_buffer_view(payload: bytes, target: int) -> int:
    offset = (len(binary) + 3) & ~3
    if offset > len(binary):
        binary.extend(b'\0' * (offset - len(binary)))
    binary.extend(payload)
    view_index = len(doc['bufferViews'])
    doc['bufferViews'].append({'buffer': 0, 'byteOffset': offset, 'byteLength': len(payload), 'target': target})
    return view_index

def add_accessor(view_index: int, component_type: int, count: int, kind: str, minimum=None, maximum=None) -> int:
    accessor = {'bufferView': view_index, 'componentType': component_type, 'count': count, 'type': kind}
    if minimum is not None: accessor['min'] = minimum
    if maximum is not None: accessor['max'] = maximum
    doc['accessors'].append(accessor)
    return len(doc['accessors']) - 1

# Match the logo's exported local transform. The plaque is 2 cm behind the
# logo plane, with a restrained border; it never changes the logo texture/color.
positions = struct.pack('<12f', -0.92,4.88,-6.19, 0.92,4.88,-6.19, 0.92,5.58,-6.19, -0.92,5.58,-6.19)
normals = struct.pack('<12f', 0,0,1, 0,0,1, 0,0,1, 0,0,1)
uvs = struct.pack('<8f', 0,0, 1,0, 1,1, 0,1)
indices = struct.pack('<6H', 0,1,2, 0,2,3)
position_accessor = add_accessor(append_buffer_view(positions, 34962), 5126, 4, 'VEC3', [-0.92,4.88,-6.19], [0.92,5.58,-6.19])
normal_accessor = add_accessor(append_buffer_view(normals, 34962), 5126, 4, 'VEC3')
uv_accessor = add_accessor(append_buffer_view(uvs, 34962), 5126, 4, 'VEC2', [0,0], [1,1])
index_accessor = add_accessor(append_buffer_view(indices, 34963), 5123, 6, 'SCALAR', [0], [3])
mesh_index = len(doc['meshes'])
doc['meshes'].append({'name': 'NERDLLY_LOGO_BACKPLATE', 'primitives': [{'attributes': {'POSITION': position_accessor, 'NORMAL': normal_accessor, 'TEXCOORD_0': uv_accessor}, 'indices': index_accessor, 'material': material_index, 'mode': 4}]})
logo_node = next(node for node in doc['nodes'] if node.get('name') == 'NERDLLY_WALL_LOGO')
backplate_node = {'name': 'NERDLLY_LOGO_BACKPLATE', 'mesh': mesh_index, 'scale': logo_node.get('scale', [1,1,1]), 'translation': logo_node.get('translation', [0,0,0])}
node_index = len(doc['nodes'])
doc['nodes'].append(backplate_node)
scene_index = doc.get('scene', 0)
doc['scenes'][scene_index]['nodes'].append(node_index)
used = set(doc.get('extensionsUsed', []))
used.update({'KHR_materials_unlit', 'KHR_materials_emissive_strength'})
doc['extensionsUsed'] = sorted(used)
doc.setdefault('extras', {})['nerdlyyRoomRuntimePrepared'] = 1

# The original bake was materially underexposed (RGB mean about 13/255).
# Lift the dark floor/wall values with a restrained offset + sqrt curve; keep alpha, the
# separate monochrome logo texture, board and emissive RGB strip unchanged.
lightmap = next((item for item in doc.get('images', []) if item.get('name') == 'room-lightmap-beast-2k'), None)
if not lightmap or 'bufferView' not in lightmap:
    raise RuntimeError('Embedded room lightmap missing')
view = doc['bufferViews'][lightmap['bufferView']]
start = view.get('byteOffset', 0)
raw = bytes(binary[start:start + view['byteLength']])
image = Image.open(io.BytesIO(raw)).convert('RGBA')
r, g, b, a = image.split()
def lift(channel):
    lut = [min(255, round(20 + 235 * ((value / 255) ** 0.65))) for value in range(256)]
    return channel.point([min(255, round(20 + 235 * ((value / 255) ** 0.65))) for value in range(256)])
image = Image.merge('RGBA', (lift(r), lift(g), lift(b), a))
encoded = io.BytesIO()
image.save(encoded, format='PNG', optimize=True)
png = encoded.getvalue()
new_offset = (len(binary) + 3) & ~3
if new_offset > len(binary):
    binary.extend(b'\0' * (new_offset - len(binary)))
binary.extend(png)
view['byteOffset'] = new_offset
view['byteLength'] = len(png)
doc['buffers'][0]['byteLength'] = len(binary)

raw_json = json.dumps(doc, separators=(',', ':'), ensure_ascii=False).encode('utf-8')
raw_json += b' ' * ((4 - len(raw_json) % 4) % 4)
binary_bytes = bytes(binary)
binary_bytes += b'\0' * ((4 - len(binary_bytes) % 4) % 4)
total = 12 + 8 + len(raw_json) + 8 + len(binary_bytes)
result = (b'glTF' + struct.pack('<II', 2, total)
          + struct.pack('<I4s', len(raw_json), b'JSON') + raw_json
          + struct.pack('<I4s', len(binary_bytes), b'BIN\0') + binary_bytes)
SOURCE.write_bytes(result)
PUBLIC.parent.mkdir(parents=True, exist_ok=True)
shutil.copy2(SOURCE, PUBLIC)
print(f'Installed one adaptive room GLB: {PUBLIC}')
print(f'Bytes: {len(result)}; embedded logo: unlit; room lightmap lift: +20 with 0.65 contrast curve; room emissive strength: 1.35')
print(f'Canonical/public SHA256: {__import__("hashlib").sha256(result).hexdigest()}')
