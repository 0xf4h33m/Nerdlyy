#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(git -C "$SCRIPT_DIR" rev-parse --show-toplevel)"
FRONTEND_ROOT="$REPO_ROOT/web/frontend"
BLENDER_BIN="${BLENDER_BIN:-$(command -v blender || true)}"

if [[ -z "$BLENDER_BIN" && -x "/home/kali/apps/blender-5.2.3-linux-x64/blender" ]]; then
  BLENDER_BIN="/home/kali/apps/blender-5.2.3-linux-x64/blender"
fi
if [[ -z "$BLENDER_BIN" || ! -x "$BLENDER_BIN" ]]; then
  echo "Blender was not found. Set BLENDER_BIN to a Blender 5.2 executable." >&2
  exit 1
fi

RUNTIME_GLB="$FRONTEND_ROOT/public/generated/teacher-room-v2.glb"
ASSET_MIRROR="$SCRIPT_DIR/teacher_v2.glb"

# Export only the production rig and shoe gaskets, not the full animated model.
# The Python patcher replaces the broken right ankle mesh in the existing
# compressed WebP runtime, preserving all other geometry, textures and clips.
"$BLENDER_BIN" -b --python "$SCRIPT_DIR/export_teacher_v2_ankle_repair.py"
python3 "$SCRIPT_DIR/patch_teacher_v2_runtime_ankle.py"

# Keep the editable asset mirror byte-identical to the classroom runtime.
cp -- "$RUNTIME_GLB" "$ASSET_MIRROR"

(
  cd "$FRONTEND_ROOT"
  node scripts/generate-classroom-asset-manifest.mjs
  node scripts/prepare-teacher-v2-web.mjs
  node scripts/test-classroom-graphics-profiles.mjs
)

cmp --silent "$RUNTIME_GLB" "$ASSET_MIRROR"
echo "Teacher ankle repair and all runtime checks passed."
