"""Compatibility wrapper for the one adaptive room V3 runtime GLB.

Room theme variants are material changes at runtime. This script intentionally
creates no separate light/dark or hardware-tier GLBs.
"""
from pathlib import Path
import runpy
ROOT = Path(__file__).resolve().parent
runpy.run_path(str(ROOT / 'prepare_room_runtime.py'), run_name='__main__')
