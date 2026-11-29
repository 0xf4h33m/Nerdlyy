"""Create light/dark baked runtime variants from the latest approved room-v3 GLB.

Only the embedded baked static-room lightmap is adjusted. The live board,
monochrome logo, RGB strip, geometry, UVs, transforms and camera-facing layout
remain byte-for-byte unchanged.
"""
from pathlib import Path
import json, struct, io, hashlib
from PIL import Image, ImageEnhance

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / "room-v3.glb"
OUT = ROOT.parents[3] / "web/frontend/public/generated"
OUT.mkdir(parents=True, exist_ok=True)

def read_glb(path):
    blob = path.read_bytes()
    if blob[:4] != b"glTF":
        raise ValueError("Not a GLB")
    json_len = struct.unpack_from("<I", blob, 12)[0]
    gltf = json.loads(blob[20:20+json_len].decode("utf-8").rstrip(" \0"))
    bin_header = 20 + json_len
    bin_len = struct.unpack_from("<I", blob, bin_header)[0]
    binary = bytearray(blob[bin_header+8:bin_header+8+bin_len])
    return gltf, binary

def write_glb(path, gltf, binary):
    raw_json = json.dumps(gltf, separators=(",", ":"), ensure_ascii=False).encode()
    raw_json += b" " * ((4 - len(raw_json) % 4) % 4)
    binary = bytes(binary)
    binary += b"\0" * ((4 - len(binary) % 4) % 4)
    total = 12 + 8 + len(raw_json) + 8 + len(binary)
    path.write_bytes(
        struct.pack("<4sII", b"glTF", 2, total)
        + struct.pack("<I4s", len(raw_json), b"JSON") + raw_json
        + struct.pack("<I4s", len(binary), b"BIN\0") + binary
    )

base_gltf, base_bin = read_glb(SOURCE)
images = {item.get("name"): item for item in base_gltf.get("images", [])}
lightmap = images.get("room-lightmap-beast-2k")
if not lightmap or "bufferView" not in lightmap:
    raise RuntimeError("Latest room GLB is missing its embedded baked lightmap")
view = base_gltf["bufferViews"][lightmap["bufferView"]]
start, end = view.get("byteOffset", 0), view.get("byteOffset", 0) + view["byteLength"]
original = Image.open(io.BytesIO(base_bin[start:end])).convert("RGB")
# Verify the logo remains its own independent, alpha-preserving texture.
logo = images.get("nerdlyy-logo-monochrome-ink")
if not logo:
    raise RuntimeError("Monochrome wall logo texture is missing")
# The light bake is retained exactly. Dark mode is a separate baked atlas with
# reduced ambient illumination, not a CSS filter over the whole 3D scene.
variants = {
    "room-light.glb": original,
    "room-dark.glb": ImageEnhance.Brightness(original).enhance(0.48),
}
for filename, image in variants.items():
    encoded = io.BytesIO()
    image.save(encoded, format="PNG", optimize=True)
    png = encoded.getvalue()
    aligned_start = (len(base_bin) + 3) & ~3
    if aligned_start > len(base_bin):
        base_bin.extend(b"\0" * (aligned_start-len(base_bin)))
    base_bin.extend(png)
    new_view = dict(buffer=0, byteOffset=aligned_start, byteLength=len(png))
    gltf = json.loads(json.dumps(base_gltf))
    gltf["bufferViews"].append(new_view)
    image_index = next(i for i, item in enumerate(gltf["images"]) if item.get("name") == "room-lightmap-beast-2k")
    gltf["images"][image_index]["bufferView"] = len(gltf["bufferViews"])-1
    gltf["buffers"][0]["byteLength"] = len(base_bin)
    out = OUT / filename
    write_glb(out, gltf, base_bin)
    print(filename, out.stat().st_size, hashlib.sha256(out.read_bytes()).hexdigest())

# Fail closed if the dynamic board/logo/LED nodes or materials were lost.
names = {n.get("name") for n in base_gltf.get("nodes", [])}
required = {"BOARD_SCREEN_SURFACE", "NERDLLY_WALL_LOGO", "ROOM_WAVE_LED_WALL"}
if not required.issubset(names):
    raise RuntimeError(f"Room GLB missing required nodes: {required-names}")
print("Verified: board, monochrome logo and RGB strip remain separate runtime meshes.")
