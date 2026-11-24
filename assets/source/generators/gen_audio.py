#!/usr/bin/env python3
"""
Nerdlyy asset library - generator for category "F. Original Sound Effects".

Produces exactly 100 procedurally synthesised UI sound effects:

    assets/audio/wav/nerdlyy-sfx-<slug>.wav   44.1 kHz / 16-bit PCM masters
    assets/audio/ogg/nerdlyy-sfx-<slug>.ogg   Ogg Vorbis (ffmpeg -c:a libvorbis -q:a 4)

and the metadata fragment:

    assets/source/_meta/audio.json

Everything is synthesised from scratch with numpy: oscillators, additive
harmonic stacks, FM, Karplus-Strong plucks, inharmonic bell partials,
noise filtered with hand written RBJ biquads, granular clouds, sweeps and
amplitude modulation.  No samples, no recordings, no voices, no music.

Run:  python3 assets/source/generators/gen_audio.py [--out-dir DIR] [--verify-only]
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import os
import subprocess
import sys
import wave
from typing import Callable, Dict, List, Optional, Sequence, Tuple

import numpy as np

_HERE = os.path.dirname(os.path.abspath(__file__))
if _HERE not in sys.path:
    sys.path.insert(0, _HERE)

import brand  # noqa: E402  (shared brand toolkit)

# --------------------------------------------------------------------------
# Global constants
# --------------------------------------------------------------------------

SR = 44100                     # sample rate for every asset
FFMPEG = "/usr/bin/ffmpeg"
LICENSE = "Nerdlyy Original Asset License (NOA-1.0)"
SOURCE = "Original - procedurally synthesised by assets/source/generators/gen_audio.py"
AUTHOR = "Nerdlyy Creative Asset Team"
VERSION = "1.0.0"

ASSETS_ROOT = brand.ASSETS_ROOT
WAV_DIR = os.path.join(ASSETS_ROOT, "audio", "wav")
OGG_DIR = os.path.join(ASSETS_ROOT, "audio", "ogg")
META_PATH = os.path.join(brand.META_DIR, "audio.json")


# ==========================================================================
# DSP toolkit
# ==========================================================================

def nn(dur_ms: float, sr: int = SR) -> int:
    """Sample count for a duration expressed in milliseconds."""
    return max(16, int(round(dur_ms * sr / 1000.0)))


def ta(n: int, sr: int = SR) -> np.ndarray:
    """Time axis in seconds."""
    return np.arange(n, dtype=np.float64) / sr


def mix(*parts: np.ndarray) -> np.ndarray:
    """Sum signal fragments, zero padding to the longest one."""
    parts = [np.asarray(p, dtype=np.float64) for p in parts]
    n = max(len(p) for p in parts)
    out = np.zeros(n)
    for p in parts:
        if len(p) < n:
            p = np.pad(p, (0, n - len(p)))
        out += p
    return out


def place(sig: np.ndarray, n: int, offset_ms: float, sr: int = SR) -> np.ndarray:
    """Drop `sig` into a zero buffer of length n at a millisecond offset."""
    out = np.zeros(n)
    o = int(round(offset_ms * sr / 1000.0))
    if o >= n:
        return out
    seg = np.asarray(sig, dtype=np.float64)[: n - o]
    out[o:o + len(seg)] += seg
    return out


# --------------------------------------------------------------------------
# Envelopes
# --------------------------------------------------------------------------

def e_exp(n: int, tau: float, attack: float = 0.0012, sr: int = SR) -> np.ndarray:
    """Percussive exponential decay with a short linear attack."""
    t = ta(n, sr)
    e = np.exp(-t / max(tau, 1e-6))
    a = max(1, int(attack * sr))
    if a < n:
        e[:a] *= np.linspace(0.0, 1.0, a, endpoint=False)
    return e


def e_click(n: int, tau: float, sr: int = SR) -> np.ndarray:
    """Very sharp click decay (no attack ramp, 0.3 ms smoothing)."""
    t = ta(n, sr)
    e = np.exp(-t / max(tau, 1e-6))
    a = max(1, int(0.0003 * sr))
    if a < n:
        e[:a] *= np.linspace(0.0, 1.0, a, endpoint=False)
    return e


def e_swell(n: int, power: float = 2.0, sr: int = SR) -> np.ndarray:
    """Smooth soft swell that rises and falls (sin^power)."""
    t = np.linspace(0.0, 1.0, n)
    return np.sin(np.pi * t) ** power


def e_reverse(n: int, power: float = 1.6, sr: int = SR) -> np.ndarray:
    """Reverse envelope: silent at the start, loudest at the end."""
    t = np.linspace(0.0, 1.0, n)
    e = t ** power
    a = max(1, int(0.02 * sr))
    if a < n:
        e[-a:] *= np.linspace(1.0, 0.0, a)
    return e


def e_two_stage(n: int, t_switch: float, level_a: float, level_b: float,
                tau_a: float, tau_b: float, sr: int = SR) -> np.ndarray:
    """Two stage envelope: fast attack/decay to level_a then a second stage."""
    t = ta(n, sr)
    sw = int(round(t_switch * sr))
    e = np.empty(n)
    first = np.exp(-t / max(tau_a, 1e-6)) * level_a
    second = np.exp(-np.maximum(t - t_switch, 0.0) / max(tau_b, 1e-6)) * level_b
    e[:sw] = first[:sw]
    e[sw:] = second[sw:]
    a = max(1, int(0.001 * sr))
    e[:a] *= np.linspace(0.0, 1.0, a, endpoint=False)
    return e


def e_pulse(n: int, rate: float, duty: float = 0.5, sr: int = SR) -> np.ndarray:
    """Amplitude modulation gate (tremolo / sync pulse)."""
    ph = (ta(n, sr) * rate) % 1.0
    return np.where(ph < duty, 1.0, 0.0).astype(np.float64)


def e_decay_to(n: int, level: float, tau: float, sr: int = SR) -> np.ndarray:
    t = ta(n, sr)
    return level * np.exp(-t / max(tau, 1e-6))


# --------------------------------------------------------------------------
# Oscillators (band limited by additive synthesis)
# --------------------------------------------------------------------------

def wave_from_phase(ph: np.ndarray, kind: str = "sine", harmonics: int = 24) -> np.ndarray:
    """Build a periodic wave from a phase array."""
    if kind == "sine":
        return np.sin(ph)
    if kind == "tri":
        out = np.zeros_like(ph)
        for k in range(1, harmonics + 1, 2):
            out += ((-1) ** ((k - 1) // 2)) * np.sin(k * ph) / (k * k)
        return out * (8.0 / (math.pi ** 2))
    if kind == "saw":
        out = np.zeros_like(ph)
        ks = np.arange(1, harmonics + 1)
        norm = float(np.sum(1.0 / ks))
        for k in ks:
            out += np.sin(k * ph) / k
        return out / norm
    if kind == "square":
        out = np.zeros_like(ph)
        ks = np.arange(1, harmonics + 1, 2)
        norm = float(np.sum(1.0 / ks))
        for k in ks:
            out += np.sin(k * ph) / k
        return out / norm
    if kind == "pulse25":
        out = np.zeros_like(ph)
        ks = np.arange(1, harmonics + 1, 2)
        norm = float(np.sum(1.0 / ks))
        for k in ks:
            out += np.sin(k * ph) / k
        return out / norm
    raise ValueError("unknown wave kind: %s" % kind)


def osc(f: float, n: int, kind: str = "sine", harmonics: int = 24,
        phase: float = 0.0, sr: int = SR) -> np.ndarray:
    """Constant frequency oscillator."""
    return wave_from_phase(2.0 * math.pi * f * ta(n, sr) + phase, kind, harmonics)


def sweep_phase(f0: float, f1: float, n: int, curve: str = "lin",
                sr: int = SR) -> np.ndarray:
    """Instantaneous frequency curve and its integrated phase."""
    t = ta(n, sr)
    total = max(t[-1], 1e-9) if n > 1 else 1e-9
    if curve == "exp":
        f = f0 * np.exp(np.log(max(f1, 1e-3) / max(f0, 1e-3)) * (t / total))
    elif curve == "log":
        f = f1 * np.exp(np.log(max(f0, 1e-3) / max(f1, 1e-3)) * (1.0 - t / total))
    elif curve == "quad":
        u = t / total
        f = f0 + (f1 - f0) * (u * u)
    else:
        f = f0 + (f1 - f0) * (t / total)
    ph = 2.0 * math.pi * np.cumsum(f) / sr
    return ph


def osc_sweep(f0: float, f1: float, n: int, kind: str = "sine", curve: str = "lin",
              harmonics: int = 24, sr: int = SR) -> np.ndarray:
    """Frequency swept oscillator (linear / exponential / logarithmic)."""
    return wave_from_phase(sweep_phase(f0, f1, n, curve, sr), kind, harmonics)


def noise(n: int, seed: int) -> np.ndarray:
    """Deterministic white noise."""
    rng = np.random.default_rng(seed)
    return rng.standard_normal(n)


def pinkish(n: int, seed: int) -> np.ndarray:
    """Cheap 1/f-ish noise via cascaded one-pole lowpasses on white noise."""
    w = noise(n, seed)
    out = np.zeros(n)
    cur = w.copy()
    for k in range(4):
        a = 0.82 - 0.14 * k
        acc = np.zeros(n)
        for i in range(1, n):
            acc[i] = a * acc[i - 1] + (1.0 - a) * cur[i]
        cur = acc
        out += acc
    return out


# --------------------------------------------------------------------------
# Filters (RBJ biquad, coefficient updates per block for sweeps)
# --------------------------------------------------------------------------

def biquad(x: np.ndarray, fc, q: float = 0.707, kind: str = "lowpass",
           sr: int = SR, block: int = 64) -> np.ndarray:
    """RBJ biquad filter.

    fc may be a scalar, a (start, end) pair for a linear sweep, or a full
    length array of per-sample cutoffs.  Coefficients are recomputed every
    `block` samples which is smooth enough for UI sweeps.
    """
    x = np.asarray(x, dtype=np.float64)
    n = len(x)
    if n == 0:
        return x.copy()
    if np.isscalar(fc):
        fc_arr = np.full(n, float(fc))
    elif len(np.asarray(fc)) == 2:
        fc_arr = np.linspace(float(fc[0]), float(fc[1]), n)
    else:
        fc_arr = np.asarray(fc, dtype=np.float64)

    xs = x.tolist()
    ys = [0.0] * n
    x1 = x2 = y1 = y2 = 0.0
    nyq = sr * 0.5
    for start in range(0, n, block):
        end = min(n, start + block)
        f = float(np.clip(fc_arr[start], 20.0, nyq * 0.92))
        w0 = 2.0 * math.pi * f / sr
        cw = math.cos(w0)
        alpha = math.sin(w0) / (2.0 * max(q, 0.05))
        if kind == "lowpass":
            b0, b1, b2 = (1 - cw) / 2.0, 1 - cw, (1 - cw) / 2.0
        elif kind == "highpass":
            b0, b1, b2 = (1 + cw) / 2.0, -(1 + cw), (1 + cw) / 2.0
        elif kind == "bandpass":
            b0, b1, b2 = alpha, 0.0, -alpha
        elif kind == "notch":
            b0, b1, b2 = 1.0, -2.0 * cw, 1.0
        elif kind == "peaking":
            A = 10.0 ** (6.0 / 40.0)
            b0 = 1 + alpha * A
            b1 = -2 * cw
            b2 = 1 - alpha * A
            a0 = 1 + alpha / A
            a1 = -2 * cw
            a2 = 1 - alpha / A
            b0, b1, b2, a1, a2 = b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0
        else:
            raise ValueError("unknown filter kind: %s" % kind)
        a0 = 1 + alpha
        a1 = -2 * cw
        a2 = 1 - alpha
        b0, b1, b2 = b0 / a0, b1 / a0, b2 / a0
        a1, a2 = a1 / a0, a2 / a0
        for i in range(start, end):
            xi = xs[i]
            yi = b0 * xi + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
            x2 = x1
            x1 = xi
            y2 = y1
            y1 = yi
            ys[i] = yi
    return np.asarray(ys)


def lowpass_fir(cut: float, taps: int = 63, sr: int = SR) -> np.ndarray:
    """Windowed sinc lowpass FIR used for the final gentle HF damping."""
    if taps % 2 == 0:
        taps += 1
    m = np.arange(taps) - taps // 2
    h = (2.0 * cut / sr) * np.sinc((2.0 * cut / sr) * m)
    h *= np.hanning(taps)
    return h / h.sum()


def damp(x: np.ndarray, cut: float = 12500.0, sr: int = SR) -> np.ndarray:
    """Gentle high frequency damping (zero phase FIR)."""
    if len(x) < 8:
        return x
    return np.convolve(x, lowpass_fir(cut, 63, sr), mode="same")


# --------------------------------------------------------------------------
# Synthesis engines
# --------------------------------------------------------------------------

def fm_tone(cf: float, mf: float, index: float, n: int, idx_env: Optional[np.ndarray] = None,
            phase: float = 0.0, sr: int = SR) -> np.ndarray:
    """Frequency modulation (carrier + modulator)."""
    t = ta(n, sr)
    mod = np.sin(2.0 * math.pi * mf * t + phase)
    if idx_env is not None:
        mod = mod * idx_env
    return np.sin(2.0 * math.pi * cf * t + index * mod)


def am(sig: np.ndarray, rate: float, depth: float, phase: float = 0.0,
       sr: int = SR) -> np.ndarray:
    """Amplitude modulation (tremolo)."""
    t = ta(len(sig), sr)
    return sig * (1.0 - depth + depth * np.sin(2.0 * math.pi * rate * t + phase))


def karplus(freq: float, n: int, damping: float = 0.996, brightness: float = 0.6,
            seed: int = 7, sr: int = SR) -> np.ndarray:
    """Karplus-Strong plucked string."""
    N = max(2, int(sr / max(freq, 20.0)))
    rng = np.random.default_rng(seed)
    buf = rng.uniform(-1.0, 1.0, N)
    k = int(np.clip(brightness * 8.0, 1, 8))
    if k > 1:
        buf = np.convolve(buf, np.ones(k) / k, mode="same")
    bl = buf.tolist()
    out = [0.0] * n
    idx = 0
    for i in range(n):
        cur = bl[idx]
        out[i] = cur
        nxt = bl[(idx + 1) % N]
        bl[idx] = (0.5 * (cur + nxt)) * damping
        idx = (idx + 1) % N
    return np.asarray(out)


def bell_stack(f0: float, n: int, ratios: Sequence[float] = (1.0, 2.01, 2.98, 4.07, 5.43, 6.79),
               amps: Sequence[float] = (1.0, 0.62, 0.44, 0.30, 0.20, 0.13),
               base_decay: float = 1.2, decay_ratio: float = 0.45,
               seed: int = 5, sr: int = SR) -> np.ndarray:
    """Additive inharmonic bell / metal partial stack with per-partial decay."""
    t = ta(n, sr)
    rng = np.random.default_rng(seed)
    out = np.zeros(n)
    for i, (r, a) in enumerate(zip(ratios, amps)):
        d = base_decay * (decay_ratio ** i)
        ph = rng.uniform(0.0, 2.0 * math.pi)
        out += a * np.sin(2.0 * math.pi * f0 * r * t + ph) * np.exp(-t / max(d, 1e-4))
    return out


def fm_bell(cf: float, mf: float, idx0: float, idx1: float, n: int,
            decay: float = 0.9, sr: int = SR) -> np.ndarray:
    """Metallic FM bell (modulator ratio creates inharmonic partials)."""
    t = ta(n, sr)
    env = np.exp(-t / max(decay, 1e-4))
    idx = idx0 + (idx1 - idx0) * env
    return np.sin(2.0 * math.pi * cf * t + idx * np.sin(2.0 * math.pi * mf * t))


def granular(src: np.ndarray, n: int, grain_ms: float = 30.0, hop_ms: float = 15.0,
             jitter: float = 0.25, seed: int = 11, sr: int = SR,
             rate: float = 1.0) -> np.ndarray:
    """Granular resynthesis cloud with pitch jitter."""
    rng = np.random.default_rng(seed)
    src = np.asarray(src, dtype=np.float64)
    g = max(4, int(grain_ms * sr / 1000.0))
    h = max(2, int(hop_ms * sr / 1000.0))
    out = np.zeros(n)
    pos = 0
    while pos < n:
        j = 1.0 + float(rng.uniform(-jitter, jitter))
        off = int(rng.uniform(0, max(1, len(src) - 2)))
        ln = max(4, int(g / max(j * rate, 0.05)))
        idxs = off + (np.arange(ln) * j).astype(np.int64)
        idxs = np.clip(idxs, 0, len(src) - 1)
        seg = src[idxs]
        w = np.hanning(ln)
        seg = seg * w
        end = min(n, pos + ln)
        out[pos:end] += seg[: end - pos]
        pos += max(1, int(h * j))
    return out


def pizz(freq: float, n: int, decay: float = 0.045, noise_amt: float = 0.18,
         seed: int = 3, sr: int = SR) -> np.ndarray:
    """Pizzicato: fast decaying sine with a bow / pluck transient."""
    body = osc(freq, n, "sine") * e_exp(n, decay, attack=0.0006, sr=sr)
    tk = biquad(noise(n, seed), freq * 4.0, 1.1, "bandpass", sr=sr) * e_click(n, 0.006, sr)
    return body + noise_amt * tk


# --------------------------------------------------------------------------
# Rendering helpers
# --------------------------------------------------------------------------

def duo(fn: Callable[[int], np.ndarray], seed_l: int, seed_r: int) -> np.ndarray:
    """Render two decorrelated mono channels into a stereo array."""
    l = np.asarray(fn(seed_l), dtype=np.float64)
    r = np.asarray(fn(seed_r), dtype=np.float64)
    n = max(len(l), len(r))
    if len(l) < n:
        l = np.pad(l, (0, n - len(l)))
    if len(r) < n:
        r = np.pad(r, (0, n - len(r)))
    return np.stack([l, r], axis=1)


def detune(seed: int, spread_cents: float = 11.0) -> float:
    """Deterministic per-channel detune factor (1.0 = in tune)."""
    rng = np.random.default_rng(seed)
    cents = float(rng.uniform(-spread_cents, spread_cents))
    return 2.0 ** (cents / 1200.0)


def widen(x: np.ndarray, width_ms: float, sr: int = SR) -> np.ndarray:
    """Mid/side stereo widening.

    The mid signal is left untouched (so the mono fold-down is unchanged)
    and only the side channel is delayed, which creates a genuine, audible
    stereo image instead of two identical copies.
    """
    if x.shape[1] != 2 or width_ms <= 0:
        return x
    d = int(round(width_ms * sr / 1000.0))
    if d <= 0:
        return x
    mid = 0.5 * (x[:, 0] + x[:, 1])
    side = 0.5 * (x[:, 0] - x[:, 1])
    side_d = np.concatenate([np.zeros(d), side[:-d]]) if d < len(side) else np.zeros_like(side)
    return np.stack([mid + side_d, mid - side_d], axis=1)


def finalize(x: np.ndarray, peak: float, fade_in_ms: float = 3.0,
             fade_out_ms: float = 6.0, damp_cut: float = 12500.0,
             sr: int = SR, width_ms: float = 0.0) -> np.ndarray:
    """HF damping, stereo widening, edge fades, DC removal and peak normalisation.

    Order matters: the fade ramps and the FIR stage both move the signal
    mean, so the DC offset is removed last, immediately before normalising.
    """
    x = np.asarray(x, dtype=np.float64)
    if x.ndim == 1:
        x = x[:, None]
    if damp_cut > 0:
        x = np.stack([damp(ch, damp_cut, sr) for ch in x.T], axis=1)
    x = widen(x, width_ms, sr)
    n = x.shape[0]
    fi = int(round(fade_in_ms * sr / 1000.0))
    fo = int(round(fade_out_ms * sr / 1000.0))
    fi = max(1, min(fi, n // 2))
    fo = max(1, min(fo, n // 2))
    if fi > 1:
        x[:fi] *= np.linspace(0.0, 1.0, fi)[:, None]
    if fo > 1:
        x[-fo:] *= np.linspace(1.0, 0.0, fo)[:, None]
    x = x - x.mean(axis=0, keepdims=True)
    pk = float(np.max(np.abs(x))) if x.size else 0.0
    if pk > 1e-9:
        x = x * (peak / pk)
    return x


def write_wav(path: str, x: np.ndarray, sr: int = SR) -> None:
    """Write a 16-bit PCM RIFF/WAVE file."""
    data = np.clip(x, -1.0, 1.0)
    pcm = (data * 32767.0).astype("<i2")
    with wave.open(path, "wb") as w:
        w.setnchannels(int(data.shape[1]))
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(pcm.tobytes())


def encode_ogg(wav_path: str, ogg_path: str, channels: int, sr: int = SR) -> None:
    """Encode a real Ogg Vorbis stream with ffmpeg / libvorbis."""
    cmd = [
        FFMPEG, "-y", "-loglevel", "error",
        "-i", wav_path,
        "-c:a", "libvorbis", "-q:a", "4",
        "-ar", str(sr), "-ac", str(channels),
        ogg_path,
    ]
    subprocess.run(cmd, check=True)


# ==========================================================================
# Effect definitions
# ==========================================================================

Sfx = Dict[str, object]


def _s(slug, name, subcategory, dur_ms, build, peak, desc, tags, usage,
       stereo=False, fi=3.0, fo=6.0, damp_cut=12500.0,
       width_ms: Optional[float] = None) -> Sfx:
    return {
        "slug": slug,
        "name": name,
        "subcategory": subcategory,
        "duration_ms": int(dur_ms),
        "build": build,
        "peak": float(peak),
        "description": desc,
        "tags": tags,
        "usage": usage,
        "stereo": stereo,
        "fi": fi,
        "fo": fo,
        "damp_cut": damp_cut,
        # None -> auto: 1.6 ms of mid/side widening when the builder is stereo
        "width_ms": width_ms,
    }


# --------------------------------------------------------------------------
# 1. Button feedback (12)
# --------------------------------------------------------------------------

def _button_press() -> np.ndarray:
    n = nn(82)
    click = biquad(noise(n, 101), 3200.0, 1.4, "bandpass") * e_click(n, 0.004)
    body = osc(660.0, n, "sine") * e_exp(n, 0.028)
    thud = osc(150.0, n, "sine") * e_exp(n, 0.020)
    return mix(1.0 * click, 0.55 * body, 0.40 * thud)


def _button_release() -> np.ndarray:
    n = nn(104)
    a = osc(1320.0, n, "sine") * e_two_stage(n, 0.012, 0.55, 1.0, 0.010, 0.045)
    b = osc(1980.0, n, "tri", harmonics=14) * e_exp(n, 0.022)
    air = biquad(noise(n, 102), 5200.0, 0.9, "bandpass") * e_click(n, 0.005)
    return mix(a, 0.30 * b, 0.12 * air)


def _button_hover_tick() -> np.ndarray:
    n = nn(86)
    a = osc(2350.0, n, "sine") * e_click(n, 0.010)
    b = osc(3525.0, n, "tri", harmonics=10) * e_click(n, 0.005)
    return mix(a, 0.35 * b)


def _button_toggle_on() -> np.ndarray:
    n = nn(138)
    sw = osc_sweep(520.0, 1180.0, n, "tri", "exp", harmonics=16) * e_two_stage(
        n, 0.020, 0.7, 1.0, 0.012, 0.050)
    ck = biquad(noise(n, 103), 2400.0, 1.2, "bandpass") * e_click(n, 0.004)
    return mix(sw, 0.30 * ck)


def _button_toggle_off() -> np.ndarray:
    n = nn(152)
    sw = osc_sweep(1180.0, 520.0, n, "tri", "exp", harmonics=16) * e_exp(n, 0.055, attack=0.003)
    ck = biquad(noise(n, 104), 1800.0, 1.0, "bandpass") * e_click(n, 0.006)
    return mix(0.9 * sw, 0.22 * ck)


def _button_long_press() -> np.ndarray:
    n = nn(880)

    def ch(seed):
        d = detune(seed)
        tone = osc_sweep(180.0 * d, 900.0 * d, n, "saw", "exp", harmonics=18)
        filt = biquad(tone, (400.0, 3200.0), 3.2, "lowpass")
        trem = am(filt, 6.5, 0.45, phase=seed * 0.3)
        env = e_two_stage(n, 0.22, 0.35, 1.0, 0.10, 0.42)
        air = biquad(noise(n, seed), (1200.0, 4200.0), 2.0, "bandpass") * e_swell(n, 1.2)
        return mix(0.85 * trem * env, 0.14 * air)

    return duo(ch, 205, 206)


def _button_ripple_click() -> np.ndarray:
    n = nn(262)

    def ch(seed):
        det = detune(seed, 13.0)                         # per-channel detune
        drop = fm_tone(880.0 * det, 1180.0 * det, 3.2, n, idx_env=e_exp(n, 0.055))
        body = osc_sweep(900.0 * det, 620.0 * det, n, "sine", "lin") * e_exp(n, 0.070)
        env = e_exp(n, 0.085)
        taps = mix(
            place(body * env, n, 62.0),
            place(body * env * 0.55, n, 118.0),
            place(body * env * 0.28, n, 168.0),
        )
        splash = biquad(noise(n, seed), 4200.0, 1.2, "bandpass") * e_click(n, 0.006)
        return mix(0.75 * drop * env, taps, 0.10 * splash)

    return duo(ch, 207, 208)


def _button_press_hard() -> np.ndarray:
    n = nn(94)
    hp = biquad(noise(n, 105), (3000.0, 8000.0), 0.8, "highpass") * e_click(n, 0.0025)
    sq = osc(240.0, n, "square", harmonics=18) * e_click(n, 0.010)
    body = osc(800.0, n, "square", harmonics=22) * e_exp(n, 0.026)
    return mix(0.9 * hp, 0.55 * sq, 0.45 * body)


def _button_release_soft() -> np.ndarray:
    n = nn(118)
    core = osc(520.0, n, "tri", harmonics=16) * e_reverse(n, 2.4)
    air = biquad(noise(n, 106), (900.0, 2200.0), 1.6, "bandpass") * e_reverse(n, 3.0)
    return mix(core, 0.22 * air)


def _button_toggle_on_confirm() -> np.ndarray:
    n = nn(176)
    sw = osc_sweep(600.0, 1050.0, nn(70), "tri", "exp", harmonics=16) * e_exp(nn(70), 0.035)
    ping = bell_stack(1320.0, nn(106), ratios=(1.0, 2.02, 3.05), amps=(1.0, 0.45, 0.2),
                      base_decay=0.24, seed=7)
    return mix(place(sw, n, 0.0), 0.85 * place(ping, n, 68.0))


def _button_toggle_off_muted() -> np.ndarray:
    n = nn(205)
    sw = osc_sweep(900.0, 430.0, n, "saw", "exp", harmonics=14)
    filt = biquad(sw, 1400.0, 1.1, "lowpass")
    env = e_exp(n, 0.090, attack=0.006)
    tail = biquad(noise(n, 107), 600.0, 1.0, "bandpass") * e_exp(n, 0.070)
    return mix(0.8 * filt * env, 0.16 * tail)


def _button_press_duck() -> np.ndarray:
    n = nn(340)
    drop = osc_sweep(940.0, 430.0, nn(90), "sine", "exp") * e_exp(nn(90), 0.045)
    settle = osc(430.0, n, "sine") * e_two_stage(n, 0.075, 0.4, 1.0, 0.030, 0.130)
    res = biquad(noise(n, 108), (1600.0, 700.0), 4.5, "bandpass") * e_exp(n, 0.045)
    return mix(drop, 0.80 * settle, 0.20 * res)


# --------------------------------------------------------------------------
# 2. Click and selection (12)
# --------------------------------------------------------------------------

def _click_soft() -> np.ndarray:
    n = nn(112)
    lp = biquad(noise(n, 201), 2000.0, 0.9, "lowpass") * e_click(n, 0.016)
    tone = osc(400.0, n, "sine") * e_exp(n, 0.045)
    return mix(lp, 0.60 * tone)


def _click_sharp() -> np.ndarray:
    n = nn(84)
    hp = biquad(noise(n, 202), 4200.0, 0.9, "highpass") * e_click(n, 0.002)
    hi = osc(3200.0, n, "sine") * e_click(n, 0.006)
    return mix(0.85 * hp, 0.70 * hi)


def _list_tick() -> np.ndarray:
    n = nn(90)
    a = osc(1900.0, n, "sine") * e_click(n, 0.013)
    b = osc(3800.0, n, "sine") * e_click(n, 0.006)
    c = biquad(noise(n, 203), 6000.0, 1.0, "highpass") * e_click(n, 0.002)
    return mix(a, 0.28 * b, 0.10 * c)


def _radio_dot() -> np.ndarray:
    n = nn(128)
    car = fm_tone(780.0, 1170.0, 2.4, n, idx_env=e_exp(n, 0.045))
    env = e_exp(n, 0.055, attack=0.0015)
    tail = osc(1560.0, n, "sine") * e_exp(n, 0.020)
    return mix(car * env, 0.25 * tail)


def _dropdown_select() -> np.ndarray:
    n = nn(142)
    b1 = osc(700.0, nn(62), "sine") * e_exp(nn(62), 0.026)
    b2 = osc(920.0, nn(74), "sine") * e_exp(nn(74), 0.032)
    air = biquad(noise(n, 204), 3000.0, 1.1, "bandpass") * e_click(n, 0.004)
    return mix(place(b1, n, 0.0), 0.90 * place(b2, n, 58.0), 0.18 * air)


def _checkbox_check() -> np.ndarray:
    n = nn(136)
    t1 = mix(biquad(noise(nn(40), 205), 3400.0, 1.5, "bandpass") * e_click(nn(40), 0.005),
             0.8 * osc(1500.0, nn(40), "sine") * e_click(nn(40), 0.010))
    t2 = mix(biquad(noise(nn(40), 206), 4600.0, 1.5, "bandpass") * e_click(nn(40), 0.004),
             0.8 * osc(2100.0, nn(40), "sine") * e_click(nn(40), 0.009))
    return mix(place(t1, n, 0.0), 0.85 * place(t2, n, 56.0))


def _segment_switch() -> np.ndarray:
    n = nn(168)
    a = osc(620.0, n, "square", harmonics=16) * e_two_stage(n, 0.010, 0.6, 1.0, 0.008, 0.042)
    b = osc(932.0, n, "square", harmonics=16) * e_two_stage(n, 0.010, 0.6, 1.0, 0.008, 0.042)
    click = biquad(noise(n, 207), 2600.0, 1.2, "bandpass") * e_click(n, 0.005)
    return mix(0.55 * a, 0.45 * b, 0.25 * click)


def _multi_select() -> np.ndarray:
    n = nn(186)
    notes = []
    for i, f in enumerate((660.0, 990.0, 1320.0)):
        v = osc(f, nn(120), "tri", harmonics=14) * e_exp(nn(120), 0.048)
        notes.append(place(v, n, i * 34.0))
    shimmer = biquad(noise(n, 208), 5000.0, 1.0, "highpass") * e_click(n, 0.004)
    return mix(notes[0], 0.85 * notes[1], 0.70 * notes[2], 0.12 * shimmer)


def _list_row_select() -> np.ndarray:
    n = nn(214)
    sw = biquad(noise(n, 209), (500.0, 3200.0), 2.4, "bandpass") * e_swell(n, 1.6)
    tone = osc(880.0, n, "sine") * e_two_stage(n, 0.030, 0.5, 1.0, 0.020, 0.060)
    return mix(0.8 * sw, 0.55 * tone)


def _radio_change() -> np.ndarray:
    n = nn(158)
    a = fm_tone(620.0, 930.0, 1.6, nn(66), idx_env=e_exp(nn(66), 0.030)) * e_exp(nn(66), 0.040)
    b = fm_tone(940.0, 1410.0, 1.2, nn(76), idx_env=e_exp(nn(76), 0.028)) * e_exp(nn(76), 0.044)
    return mix(place(a, n, 0.0), 0.92 * place(b, n, 64.0))


def _dropdown_open() -> np.ndarray:
    n = nn(196)
    sw = biquad(noise(n, 210), (600.0, 3400.0), 3.0, "bandpass") * e_swell(n, 1.4)
    click = biquad(noise(n, 211), 2600.0, 1.3, "bandpass") * e_click(n, 0.004)
    return mix(0.9 * sw, 0.25 * click)


def _checkbox_uncheck() -> np.ndarray:
    n = nn(122)
    sw = osc_sweep(2600.0, 900.0, n, "sine", "exp") * e_exp(n, 0.030, attack=0.002)
    air = biquad(noise(n, 212), 1800.0, 1.1, "bandpass") * e_click(n, 0.006)
    return mix(0.9 * sw, 0.2 * air)


# --------------------------------------------------------------------------
# 3. Notifications (12)
# --------------------------------------------------------------------------

def _notif_info_chime() -> np.ndarray:
    n = nn(318)
    bell = fm_bell(660.0, 990.0, 3.4, 0.6, n, decay=0.75)
    env = e_exp(n, 0.30, attack=0.002)
    shimmer = osc(1320.0, n, "sine") * e_exp(n, 0.16)
    return mix(bell * env, 0.28 * shimmer)


def _notif_success_ping() -> np.ndarray:
    n = nn(284)
    b = bell_stack(880.0, n, ratios=(1.0, 2.76, 5.40, 8.93),
                   amps=(1.0, 0.55, 0.28, 0.12), base_decay=0.55, seed=9)
    return b * e_exp(n, 0.26, attack=0.0018)


def _notif_warning() -> np.ndarray:
    n = nn(372)
    a = osc(520.0, nn(120), "tri", harmonics=12) * e_exp(nn(120), 0.070)
    b = osc(392.0, nn(190), "tri", harmonics=12) * e_exp(nn(190), 0.110)
    return mix(place(a, n, 0.0), 0.92 * place(b, n, 150.0))


def _notif_attention_knock() -> np.ndarray:
    n = nn(228)
    knock = fm_tone(420.0, 1180.0, 7.5, n, idx_env=e_click(n, 0.010))
    env = e_exp(n, 0.075, attack=0.0006)
    thud = osc(180.0, n, "sine") * e_exp(n, 0.045)
    return mix(0.9 * knock * env, 0.40 * thud)


def _notif_message_arrive() -> np.ndarray:
    n = nn(246)
    a = osc(1046.0, nn(110), "sine") * e_exp(nn(110), 0.050)
    b = osc(1318.0, nn(140), "sine") * e_exp(nn(140), 0.065)
    return mix(place(a, n, 0.0), 0.80 * place(b, n, 92.0))


def _notif_reminder() -> np.ndarray:
    n = nn(412)
    notes = []
    for i, f in enumerate((784.0, 988.0, 1175.0)):
        v = osc(f, nn(180), "tri", harmonics=14) * e_exp(nn(180), 0.085)
        notes.append(place(v, n, i * 95.0))
    return mix(notes[0], 0.85 * notes[1], 0.72 * notes[2])


def _notif_inbox_new() -> np.ndarray:
    n = nn(358)
    p1 = karplus(523.0, nn(150), damping=0.9955, brightness=0.55, seed=301)
    p2 = karplus(659.0, nn(150), damping=0.995, brightness=0.5, seed=302)
    p3 = karplus(784.0, nn(190), damping=0.9945, brightness=0.45, seed=303)
    return mix(place(p1, n, 0.0), 0.90 * place(p2, n, 88.0), 0.80 * place(p3, n, 176.0))


def _notif_system_notice() -> np.ndarray:
    n = nn(468)

    def ch(seed):
        d = detune(seed)
        sw = biquad(noise(n, seed), (700.0, 2800.0), 2.6, "bandpass") * e_swell(n, 1.8)
        bell = fm_bell(523.0 * d, 787.0 * d, 2.8, 0.5, n, decay=0.60)
        return mix(0.6 * sw, 0.7 * bell * e_exp(n, 0.30, attack=0.010))

    return duo(ch, 304, 305)


def _notif_info_bubble() -> np.ndarray:
    n = nn(306)
    swell = osc(480.0, n, "sine") * e_swell(n, 1.6)
    bub = fm_tone(920.0, 1380.0, 1.8, n, idx_env=e_swell(n, 2.0))
    return mix(swell, 0.45 * bub * e_swell(n, 2.0))


def _notif_success_double_chime() -> np.ndarray:
    n = nn(522)
    b1 = fm_bell(784.0, 1176.0, 3.0, 0.5, nn(220), decay=0.55)
    b2 = fm_bell(1046.0, 1569.0, 2.6, 0.4, nn(240), decay=0.55)
    return mix(place(b1, n, 0.0), 0.88 * place(b2, n, 210.0))


def _notif_warning_triple_beep() -> np.ndarray:
    n = nn(396)
    blips = []
    for i in range(3):
        v = osc(620.0, nn(92), "square", harmonics=12) * e_two_stage(
            nn(92), 0.006, 0.55, 1.0, 0.010, 0.030)
        blips.append(place(v, n, i * 118.0))
    return mix(blips[0], 0.95 * blips[1], 0.90 * blips[2])


def _notif_attention_chime() -> np.ndarray:
    n = nn(446)
    rise = osc_sweep(520.0, 1180.0, n, "sine", "exp") * e_exp(n, 0.28, attack=0.006)
    bell = bell_stack(1180.0, n, ratios=(1.0, 2.4, 4.1), amps=(1.0, 0.4, 0.18),
                      base_decay=0.45, seed=11) * e_exp(n, 0.30, attack=0.030)
    return mix(0.8 * rise, 0.7 * bell)


# --------------------------------------------------------------------------
# 4. Success and error (12)
# --------------------------------------------------------------------------

def _success_arpeggio() -> np.ndarray:
    n = nn(424)
    notes = []
    for i, f in enumerate((523.0, 659.0, 784.0, 1047.0)):
        v = osc(f, nn(180), "tri", harmonics=14) * e_exp(nn(180), 0.075)
        notes.append(place(v, n, i * 78.0))
    return mix(notes[0], 0.90 * notes[1], 0.82 * notes[2], 0.75 * notes[3])


def _task_complete() -> np.ndarray:
    n = nn(386)
    notes = []
    for i, f in enumerate((523.0, 784.0, 1047.0)):
        v = osc(f, nn(200), "sine") * e_exp(nn(200), 0.090)
        notes.append(place(v, n, i * 90.0))
    bell = bell_stack(1047.0, nn(200), ratios=(1.0, 2.3, 4.6), amps=(1.0, 0.35, 0.15),
                      base_decay=0.35, seed=13) * e_exp(nn(200), 0.16)
    return mix(notes[0], 0.85 * notes[1], 0.80 * notes[2], 0.50 * place(bell, n, 210.0))


def _level_up() -> np.ndarray:
    n = nn(540)

    def ch(seed):
        d = detune(seed)
        sw = osc_sweep(400.0 * d, 1200.0 * d, n, "tri", "exp", harmonics=16) * e_swell(n, 1.3)
        chord = mix(osc(440.0 * d, n, "sine"), 0.8 * osc(554.0 * d, n, "sine"),
                    0.7 * osc(659.0 * d, n, "sine")) * e_exp(n, 0.30, attack=0.030)
        air = biquad(noise(n, seed), (3000.0, 7000.0), 1.2, "bandpass") * e_swell(n, 2.0)
        return mix(0.8 * sw, 0.75 * chord, 0.10 * air)

    return duo(ch, 401, 402)


def _error_buzz() -> np.ndarray:
    n = nn(298)
    a = osc(130.0, n, "saw", harmonics=20)
    b = osc(137.0, n, "saw", harmonics=20)
    rough = a + b
    filt = biquad(rough, 900.0, 2.2, "lowpass")
    wob = am(filt, 26.0, 0.28)
    env = e_two_stage(n, 0.020, 0.8, 1.0, 0.020, 0.120)
    return 0.9 * wob * env


def _invalid_input() -> np.ndarray:
    n = nn(172)
    a = osc(300.0, n, "square", harmonics=12)
    b = osc(318.0, n, "square", harmonics=12)
    filt = biquad(a + b, 1400.0, 1.4, "lowpass")
    return filt * e_two_stage(n, 0.006, 0.6, 1.0, 0.006, 0.055)


def _access_denied() -> np.ndarray:
    n = nn(364)
    a = osc(600.0, nn(140), "square", harmonics=14) * e_exp(nn(140), 0.070)
    b = osc(420.0, nn(160), "square", harmonics=14) * e_exp(nn(160), 0.080)
    return mix(place(a, n, 0.0), 0.95 * place(b, n, 158.0))


def _offline() -> np.ndarray:
    n = nn(494)
    fall = osc_sweep(700.0, 250.0, n, "saw", "exp", harmonics=16)
    filt = biquad(fall, (2200.0, 500.0), 1.8, "lowpass")
    env = e_two_stage(n, 0.050, 0.6, 1.0, 0.050, 0.200)
    hiss = biquad(noise(n, 403), 1500.0, 0.8, "highpass") * e_exp(n, 0.160)
    return mix(0.9 * filt * env, 0.14 * hiss)


def _retry() -> np.ndarray:
    n = nn(218)
    a = osc(880.0, nn(78), "tri", harmonics=12) * e_exp(nn(78), 0.035)
    b = osc(880.0, nn(96), "tri", harmonics=12) * e_exp(nn(96), 0.040)
    return mix(place(a, n, 0.0), 0.92 * place(b, n, 104.0))


def _success_confirm_chord() -> np.ndarray:
    n = nn(432)
    chord = mix(osc(392.0, n, "sine"), 0.78 * osc(494.0, n, "sine"),
                0.62 * osc(587.0, n, "sine"), 0.40 * osc(784.0, n, "sine"))
    env = e_exp(n, 0.28, attack=0.014)
    bell = bell_stack(784.0, nn(220), ratios=(1.0, 2.7), amps=(1.0, 0.4),
                      base_decay=0.40, seed=15) * e_exp(nn(220), 0.18)
    return mix(chord * env, 0.45 * place(bell, n, 120.0))


def _error_soft_nudge() -> np.ndarray:
    n = nn(208)
    thud = osc_sweep(230.0, 165.0, n, "sine", "exp") * e_exp(n, 0.060)
    tick = biquad(noise(n, 404), 1400.0, 1.2, "bandpass") * e_click(n, 0.005)
    return mix(0.9 * thud, 0.22 * tick)


def _task_saved() -> np.ndarray:
    n = nn(276)
    a = mix(osc(1200.0, nn(70), "sine") * e_click(nn(70), 0.016),
            0.5 * biquad(noise(nn(70), 405), 3000.0, 1.2, "bandpass") * e_click(nn(70), 0.005))
    b = mix(osc(900.0, nn(90), "sine") * e_click(nn(90), 0.020),
            0.5 * biquad(noise(nn(90), 406), 2400.0, 1.2, "bandpass") * e_click(nn(90), 0.006))
    return mix(place(a, n, 0.0), 0.90 * place(b, n, 84.0))


def _failure_deep() -> np.ndarray:
    n = nn(466)
    sub = osc_sweep(90.0, 55.0, n, "sine", "exp") * e_exp(n, 0.220)
    rumble = biquad(noise(n, 407), 220.0, 1.0, "lowpass") * e_exp(n, 0.200)
    thud = osc(150.0, n, "sine") * e_exp(n, 0.070)
    return mix(0.95 * sub, 0.45 * rumble, 0.35 * thud)


# --------------------------------------------------------------------------
# 5. Learning interactions (12)
# --------------------------------------------------------------------------

def _answer_correct() -> np.ndarray:
    n = nn(254)
    notes = []
    for i, f in enumerate((784.0, 1047.0)):
        v = osc(f, nn(150), "tri", harmonics=14) * e_exp(nn(150), 0.060)
        notes.append(place(v, n, i * 66.0))
    bell = bell_stack(1568.0, nn(140), ratios=(1.0, 2.4), amps=(1.0, 0.35),
                      base_decay=0.26, seed=17) * e_exp(nn(140), 0.12)
    return mix(notes[0], 0.88 * notes[1], 0.45 * place(bell, n, 120.0))


def _answer_incorrect() -> np.ndarray:
    n = nn(292)
    a = osc(523.0, nn(130), "tri", harmonics=12) * e_exp(nn(130), 0.070)
    b = osc(392.0, nn(170), "tri", harmonics=12) * e_exp(nn(170), 0.090)
    return mix(place(a, n, 0.0), 0.90 * place(b, n, 118.0))


def _hint_reveal() -> np.ndarray:
    n = nn(336)
    rev = osc(660.0, n, "sine") * e_reverse(n, 2.2)
    air = biquad(noise(n, 501), (900.0, 2600.0), 1.5, "bandpass") * e_reverse(n, 2.6)
    sparkle = osc(1320.0, nn(90), "sine") * e_reverse(nn(90), 3.0)
    return mix(0.9 * rev, 0.25 * air, 0.35 * place(sparkle, n, 230.0))


def _answer_streak() -> np.ndarray:
    n = nn(182)
    freqs = (700.0, 900.0, 1150.0)
    out = []
    for i, f in enumerate(freqs):
        v = osc(f, nn(90), "square", harmonics=12) * e_click(nn(90), 0.026)
        out.append(place(v, n, i * 38.0))
    return mix(out[0], 0.9 * out[1], 0.85 * out[2])


def _xp_gain() -> np.ndarray:
    n = nn(226)
    c1 = fm_tone(988.0, 1482.0, 2.0, nn(96), idx_env=e_exp(nn(96), 0.040))
    c2 = fm_tone(1319.0, 1978.0, 1.6, nn(120), idx_env=e_exp(nn(120), 0.050))
    return mix(0.9 * place(c1, n, 0.0), 0.85 * place(c2, n, 88.0))


def _level_complete() -> np.ndarray:
    n = nn(398)
    notes = []
    for i, f in enumerate((659.0, 784.0, 1047.0)):
        v = bell_stack(f, nn(180), ratios=(1.0, 2.76, 5.4), amps=(1.0, 0.5, 0.22),
                       base_decay=0.34, seed=20 + i) * e_exp(nn(180), 0.16)
        notes.append(place(v, n, i * 82.0))
    return mix(notes[0], 0.9 * notes[1], 0.82 * notes[2])


def _quiz_advance() -> np.ndarray:
    n = nn(198)
    tick = mix(biquad(noise(nn(50), 502), 3200.0, 1.3, "bandpass") * e_click(nn(50), 0.005),
               0.7 * osc(1400.0, nn(50), "sine") * e_click(nn(50), 0.012))
    blip = osc(980.0, nn(90), "tri", harmonics=12) * e_exp(nn(90), 0.042)
    return mix(place(tick, n, 0.0), 0.85 * place(blip, n, 76.0))


def _practice_correct() -> np.ndarray:
    n = nn(270)
    bell = bell_stack(660.0, n, ratios=(1.0, 2.4, 4.2), amps=(1.0, 0.45, 0.2),
                      base_decay=0.42, seed=23) * e_exp(n, 0.22, attack=0.004)
    shimmer = osc(990.0, n, "sine") * e_exp(n, 0.13)
    return mix(bell, 0.35 * shimmer)


def _answer_reveal() -> np.ndarray:
    n = nn(330)
    rev = osc_sweep(440.0, 880.0, n, "sine", "exp") * e_reverse(n, 1.8)
    pad = mix(osc(660.0, n, "tri", harmonics=10), 0.6 * osc(880.0, n, "tri", harmonics=10))
    return mix(0.9 * rev, 0.28 * pad * e_reverse(n, 2.0))


def _streak_milestone() -> np.ndarray:
    n = nn(452)
    notes = []
    for i, f in enumerate((523.0, 659.0, 784.0, 1047.0)):
        v = osc(f, nn(190), "sine") * e_exp(nn(190), 0.085)
        notes.append(place(v, n, i * 72.0))
    return mix(notes[0], 0.9 * notes[1], 0.85 * notes[2], 0.80 * notes[3])


def _xp_burst() -> np.ndarray:
    n = nn(216)
    src = noise(n, 503)
    sh = biquad(src, (2000.0, 9000.0), 2.4, "bandpass") * e_swell(n, 1.8)
    sparkle = mix(osc(2400.0, nn(90), "sine") * e_click(nn(90), 0.020),
                  0.7 * osc(3200.0, nn(90), "sine") * e_click(nn(90), 0.016))
    return mix(0.8 * sh, 0.40 * place(sparkle, n, 40.0))


def _quiz_complete() -> np.ndarray:
    n = nn(486)
    freqs = (523.0, 659.0, 784.0, 1047.0)
    notes = []
    for i, f in enumerate(freqs):
        v = mix(osc(f, nn(220), "tri", harmonics=14),
                0.45 * osc(f * 2.0, nn(220), "sine")) * e_exp(nn(220), 0.095)
        notes.append(place(v, n, i * 84.0))
    bell = bell_stack(1047.0, nn(240), ratios=(1.0, 2.7), amps=(1.0, 0.4),
                      base_decay=0.42, seed=29) * e_exp(nn(240), 0.20)
    return mix(notes[0], 0.9 * notes[1], 0.85 * notes[2], 0.8 * notes[3],
               0.40 * place(bell, n, 300.0))


# --------------------------------------------------------------------------
# 6. Teacher interaction cues (10)
# --------------------------------------------------------------------------

def _classroom_bell() -> np.ndarray:
    n = nn(1180)

    def ch(seed):
        d = detune(seed, 8.0)
        strike = fm_bell(523.0 * d, 1039.0 * d, 5.5, 0.8, n, decay=1.4)
        env = e_exp(n, 1.15, attack=0.0012)
        shimmer = bell_stack(1046.0 * d, n, ratios=(1.0, 2.9, 5.1, 7.4),
                             amps=(1.0, 0.45, 0.22, 0.10), base_decay=0.85, seed=seed)
        return mix(0.8 * strike * env, 0.45 * shimmer * env)

    return duo(ch, 601, 602)


def _attention_chime() -> np.ndarray:
    n = nn(498)
    b1 = fm_bell(880.0, 1320.0, 3.2, 0.6, nn(200), decay=0.50)
    b2 = fm_bell(1174.0, 1761.0, 2.8, 0.5, nn(230), decay=0.50)
    return mix(place(b1, n, 0.0), 0.90 * place(b2, n, 215.0))


def _raise_hand() -> np.ndarray:
    n = nn(242)
    rise = osc_sweep(440.0, 900.0, n, "sine", "exp") * e_swell(n, 1.4)
    air = biquad(noise(n, 603), (1200.0, 3000.0), 1.6, "bandpass") * e_swell(n, 2.0)
    return mix(0.9 * rise, 0.18 * air)


def _session_start() -> np.ndarray:
    n = nn(552)

    def ch(seed):
        d = detune(seed)
        notes = []
        for i, f in enumerate((392.0, 523.0, 659.0)):
            v = osc(f * d, nn(260), "tri", harmonics=14) * e_exp(nn(260), 0.115)
            notes.append(place(v, n, i * 96.0))
        air = biquad(noise(n, seed), (2500.0, 6000.0), 1.3, "bandpass") * e_swell(n, 2.4)
        return mix(notes[0], 0.88 * notes[1], 0.8 * notes[2], 0.10 * air)

    return duo(ch, 604, 605)


def _session_end() -> np.ndarray:
    n = nn(588)

    def ch(seed):
        d = detune(seed)
        notes = []
        for i, f in enumerate((659.0, 523.0, 392.0)):
            v = osc(f * d, nn(280), "tri", harmonics=14) * e_exp(nn(280), 0.130)
            notes.append(place(v, n, i * 104.0))
        air = biquad(noise(n, seed), (6000.0, 2200.0), 1.3, "bandpass") * e_swell(n, 2.4)
        return mix(notes[0], 0.88 * notes[1], 0.8 * notes[2], 0.10 * air)

    return duo(ch, 606, 607)


def _spotlight() -> np.ndarray:
    n = nn(642)

    def ch(seed):
        d = detune(seed)
        swell = mix(osc(523.0 * d, n, "sine"), 0.6 * osc(784.0 * d, n, "sine"),
                    0.4 * osc(1047.0 * d, n, "sine")) * e_swell(n, 1.2)
        bell = bell_stack(1047.0 * d, n, ratios=(1.0, 2.3, 4.6), amps=(1.0, 0.42, 0.18),
                          base_decay=0.50, seed=seed) * e_exp(n, 0.30, attack=0.060)
        air = biquad(noise(n, seed + 1), (1800.0, 5200.0), 1.6, "bandpass") * e_swell(n, 2.0)
        return mix(0.75 * swell, 0.6 * bell, 0.12 * air)

    return duo(ch, 608, 609)


def _praise() -> np.ndarray:
    n = nn(326)
    notes = []
    for i, f in enumerate((659.0, 880.0, 1319.0)):
        v = osc(f, nn(160), "sine") * e_exp(nn(160), 0.070)
        notes.append(place(v, n, i * 62.0))
    spark = biquad(noise(n, 610), 6000.0, 1.1, "highpass") * e_click(n, 0.010)
    return mix(notes[0], 0.88 * notes[1], 0.78 * notes[2], 0.08 * spark)


def _correction() -> np.ndarray:
    n = nn(288)
    a = osc(466.0, nn(130), "sine") * e_exp(nn(130), 0.065)
    b = osc(392.0, nn(150), "sine") * e_exp(nn(150), 0.075)
    return mix(place(a, n, 0.0), 0.85 * place(b, n, 120.0))


def _attendance_call() -> np.ndarray:
    n = nn(716)
    strikes = []
    for i, f in enumerate((880.0, 1047.0, 784.0)):
        v = fm_bell(f, f * 1.5, 3.0, 0.6, nn(180), decay=0.45)
        strikes.append(place(v, n, i * 210.0))
    return mix(strikes[0], 0.9 * strikes[1], 0.82 * strikes[2])


def _lesson_bell_toll() -> np.ndarray:
    n = nn(1156)
    strike = fm_bell(392.0, 776.0, 6.0, 0.9, n, decay=1.9)
    env = e_exp(n, 1.30, attack=0.0015)
    low = osc(196.0, n, "sine") * e_exp(n, 0.95)
    metal = bell_stack(784.0, n, ratios=(1.0, 2.66, 5.42, 8.1),
                       amps=(1.0, 0.42, 0.20, 0.09), base_decay=0.95, seed=33)
    return mix(0.85 * strike * env, 0.40 * low, 0.35 * metal * env)


# --------------------------------------------------------------------------
# 7. UI transitions (10)
# --------------------------------------------------------------------------

def _page_slide_whoosh() -> np.ndarray:
    n = nn(378)

    def ch(seed):
        up = biquad(noise(n, seed), (350.0, 3400.0), 3.2, "bandpass") * e_swell(n, 1.4)
        down = biquad(noise(n, seed), (3400.0, 700.0), 2.6, "bandpass") * e_reverse(n, 1.6)
        return mix(0.9 * up, 0.45 * down)

    return duo(ch, 701, 702)


def _panel_open() -> np.ndarray:
    n = nn(282)

    def ch(seed):
        sw = biquad(noise(n, seed), (500.0, 2600.0), 2.4, "bandpass") * e_swell(n, 1.6)
        click = biquad(noise(n, seed + 5), 2800.0, 1.3, "bandpass") * e_click(n, 0.004)
        return mix(0.9 * sw, 0.30 * click)

    return duo(ch, 703, 704)


def _panel_close() -> np.ndarray:
    n = nn(296)

    def ch(seed):
        sw = biquad(noise(n, seed), (2600.0, 600.0), 2.4, "bandpass") * e_reverse(n, 1.6)
        click = biquad(noise(n, seed + 5), 2400.0, 1.3, "bandpass") * e_click(n, 0.005)
        return mix(0.9 * sw, 0.30 * place(click, n, 250.0))

    return duo(ch, 705, 706)


def _drawer_open() -> np.ndarray:
    n = nn(458)

    def ch(seed):
        sw = biquad(noise(n, seed), (400.0, 2200.0), 2.0, "bandpass") * e_swell(n, 1.5)
        thud = osc(120.0, n, "sine") * e_exp(n, 0.110, attack=0.020)
        click = biquad(noise(n, seed + 9), 2200.0, 1.1, "bandpass") * e_click(n, 0.006)
        return mix(0.8 * sw, 0.7 * thud, 0.22 * click)

    return duo(ch, 707, 708)


def _tab_change() -> np.ndarray:
    n = nn(194)
    tick = biquad(noise(n, 709), 3600.0, 1.2, "bandpass") * e_click(n, 0.004)
    res = biquad(noise(n, 710), 1800.0, 4.5, "bandpass") * e_exp(n, 0.035)
    tone = osc(1200.0, n, "sine") * e_click(n, 0.014)
    return mix(0.8 * tick, 0.5 * res, 0.45 * tone)


def _expand() -> np.ndarray:
    n = nn(534)
    src = biquad(noise(n, 711), (1200.0, 5200.0), 1.6, "bandpass")
    cloud = granular(src, n, grain_ms=26.0, hop_ms=11.0, jitter=0.30, seed=712, rate=1.35)
    env = e_swell(n, 1.3)
    lift = osc_sweep(300.0, 760.0, n, "sine", "exp") * e_swell(n, 1.6)
    return mix(0.9 * cloud * env, 0.45 * lift)


def _collapse() -> np.ndarray:
    n = nn(512)
    src = biquad(noise(n, 713), (5200.0, 1200.0), 1.6, "bandpass")
    cloud = granular(src, n, grain_ms=30.0, hop_ms=13.0, jitter=0.28, seed=714, rate=0.75)
    env = e_reverse(n, 1.4)
    fall = osc_sweep(760.0, 300.0, n, "sine", "exp") * e_reverse(n, 1.6)
    return mix(0.9 * cloud * env, 0.45 * fall)


def _carousel_advance() -> np.ndarray:
    n = nn(352)

    def ch(seed):
        swish = biquad(noise(n, seed), (700.0, 3000.0), 2.8, "bandpass") * e_swell(n, 1.8)
        tick = biquad(noise(n, seed + 3), 3200.0, 1.2, "bandpass") * e_click(n, 0.004)
        return mix(0.85 * swish, 0.30 * place(tick, n, 300.0))

    return duo(ch, 715, 716)


def _page_fade_noise() -> np.ndarray:
    n = nn(628)

    def ch(seed):
        fade = biquad(noise(n, seed), 1800.0, 0.8, "lowpass") * e_swell(n, 1.5)
        hiss = biquad(noise(n, seed + 2), 5000.0, 0.7, "highpass") * e_reverse(n, 1.8)
        return mix(0.9 * fade, 0.22 * hiss)

    return duo(ch, 717, 718)


def _sheet_slide_up() -> np.ndarray:
    n = nn(736)

    def ch(seed):
        sw = biquad(noise(n, seed), (400.0, 2800.0), 3.4, "bandpass") * e_reverse(n, 1.4)
        body = osc_sweep(180.0, 300.0, n, "sine", "exp") * e_swell(n, 2.0)
        return mix(0.9 * sw, 0.55 * body)

    return duo(ch, 719, 720)


# --------------------------------------------------------------------------
# 8. Ambient interface sounds (6)
# --------------------------------------------------------------------------

def _soft_room_tone() -> np.ndarray:
    n = nn(1200)
    base = pinkish(n, 801)
    filt = biquad(base, 700.0, 0.7, "lowpass")
    env = e_swell(n, 1.4)
    air = biquad(noise(n, 802), 2200.0, 0.9, "bandpass") * e_swell(n, 1.8)
    return mix(filt * env, 0.30 * air)


def _data_flow() -> np.ndarray:
    n = nn(860)
    src = biquad(noise(n, 803), 6000.0, 0.9, "highpass")
    cloud = granular(src, n, grain_ms=14.0, hop_ms=7.0, jitter=0.35, seed=804, rate=1.6)
    sweep = biquad(cloud, (2500.0, 7000.0), 2.2, "bandpass")
    env = e_swell(n, 1.2)
    tone = osc(1800.0, n, "sine") * e_swell(n, 2.4)
    return mix(0.9 * sweep * env, 0.25 * tone)


def _sync_pulse() -> np.ndarray:
    n = nn(940)
    body = mix(osc(220.0, n, "sine"), 0.7 * osc(330.0, n, "sine"),
               0.35 * osc(440.0, n, "sine"))
    gate = e_pulse(n, 3.5, duty=0.32)
    env = e_swell(n, 1.1)
    sub = osc(110.0, n, "sine") * e_pulse(n, 3.5, duty=0.20) * env
    return mix(body * gate * env, 0.5 * sub)


def _background_hum() -> np.ndarray:
    n = nn(1080)
    hum = mix(osc(60.0, n, "sine"), 0.55 * osc(90.0, n, "sine"),
              0.30 * osc(180.0, n, "tri", harmonics=8),
              0.14 * osc(240.0, n, "sine"))
    beat = am(hum, 0.45, 0.30)
    env = e_swell(n, 1.0)
    floor = biquad(noise(n, 805), 320.0, 0.7, "lowpass") * 0.25 * env
    return mix(beat * env, floor)


def _network_idle() -> np.ndarray:
    n = nn(1120)
    bed = biquad(pinkish(n, 806), 900.0, 0.7, "lowpass") * e_swell(n, 1.2)
    blip1 = osc(1400.0, nn(60), "sine") * e_click(nn(60), 0.018)
    blip2 = osc(1800.0, nn(70), "sine") * e_click(nn(70), 0.020)
    return mix(bed, 0.30 * place(blip1, n, 380.0), 0.24 * place(blip2, n, 810.0))


def _focus_drone() -> np.ndarray:
    n = nn(1160)
    saw = osc(110.0, n, "saw", harmonics=14)
    filt = biquad(saw, 420.0, 1.6, "lowpass")
    trem = am(filt, 0.72, 0.42)
    env = e_swell(n, 1.1)
    air = biquad(noise(n, 807), 600.0, 0.8, "lowpass") * 0.18 * env
    return mix(0.9 * trem * env, air)


# --------------------------------------------------------------------------
# 9. Subtle feedback (6)
# --------------------------------------------------------------------------

def _tick() -> np.ndarray:
    n = nn(88)
    a = osc(1400.0, n, "sine") * e_click(n, 0.009)
    b = biquad(noise(n, 901), 3600.0, 1.1, "bandpass") * e_click(n, 0.0025)
    return mix(a, 0.22 * b)


def _blip() -> np.ndarray:
    n = nn(100)
    a = osc(660.0, n, "sine") * e_two_stage(n, 0.008, 0.5, 1.0, 0.008, 0.032)
    b = osc(990.0, n, "sine") * e_exp(n, 0.018)
    return mix(a, 0.25 * b)


def _soft_thud() -> np.ndarray:
    n = nn(108)
    drop = osc_sweep(150.0, 105.0, n, "sine", "exp") * e_exp(n, 0.035)
    body = biquad(noise(n, 902), 260.0, 0.9, "lowpass") * e_click(n, 0.014)
    return mix(0.9 * drop, 0.45 * body)


def _breath() -> np.ndarray:
    n = nn(148)
    br = biquad(noise(n, 903), (700.0, 2200.0), 2.4, "bandpass")
    env = e_swell(n, 2.2)
    core = osc(240.0, n, "sine") * e_swell(n, 2.4)
    return mix(0.9 * br * env, 0.30 * core)


def _pop() -> np.ndarray:
    n = nn(116)
    pop = fm_tone(1200.0, 2400.0, 5.5, n, idx_env=e_click(n, 0.008))
    env = e_click(n, 0.016)
    air = biquad(noise(n, 904), 4200.0, 1.0, "highpass") * e_click(n, 0.003)
    return mix(0.9 * pop * env, 0.18 * air)


def _rustle() -> np.ndarray:
    n = nn(184)
    src = biquad(noise(n, 905), (2000.0, 6500.0), 1.4, "bandpass")
    cloud = granular(src, n, grain_ms=9.0, hop_ms=5.0, jitter=0.40, seed=906, rate=1.1)
    env = e_swell(n, 1.8)
    return 0.95 * cloud * env


# --------------------------------------------------------------------------
# 10. Achievement sounds (8)
# --------------------------------------------------------------------------

def _achievement_medal() -> np.ndarray:
    n = nn(574)

    def ch(seed):
        d = detune(seed)
        body = mix(osc(392.0 * d, n, "sine"), 0.6 * osc(587.0 * d, n, "sine"),
                   0.35 * osc(784.0 * d, n, "sine")) * e_exp(n, 0.28, attack=0.006)
        bell = bell_stack(1047.0 * d, n, ratios=(1.0, 2.6, 4.7), amps=(1.0, 0.42, 0.18),
                          base_decay=0.40, seed=seed) * e_exp(n, 0.22, attack=0.010)
        shimmer = biquad(noise(n, seed + 1), (4000.0, 9000.0), 1.1, "bandpass") * e_swell(n, 2.0)
        return mix(0.8 * body, 0.65 * bell, 0.10 * shimmer)

    return duo(ch, 1001, 1002)


def _achievement_trophy() -> np.ndarray:
    n = nn(662)
    brassy = mix(osc(392.0, n, "saw", harmonics=12),
                 0.6 * osc(784.0, n, "saw", harmonics=10),
                 0.35 * osc(1176.0, n, "sine"),
                 0.2 * osc(1568.0, n, "sine"))
    filt = biquad(brassy, (2200.0, 5200.0), 1.4, "bandpass")
    env = e_exp(n, 0.32, attack=0.010)
    notes = []
    for i, f in enumerate((392.0, 523.0, 659.0)):
        v = osc(f, nn(240), "tri", harmonics=12) * e_exp(nn(240), 0.110)
        notes.append(place(v, n, i * 90.0))
    return mix(0.85 * filt * env, notes[0], 0.85 * notes[1], 0.8 * notes[2])


def _achievement_badge() -> np.ndarray:
    n = nn(690)
    pluck = karplus(587.0, nn(240), damping=0.995, brightness=0.55, seed=1003)
    chime = bell_stack(880.0, n, ratios=(1.0, 2.76, 5.4), amps=(1.0, 0.5, 0.22),
                       base_decay=0.52, seed=1004) * e_exp(n, 0.30, attack=0.030)
    return mix(place(pluck, n, 0.0), 0.9 * chime)


def _achievement_crown() -> np.ndarray:
    n = nn(742)
    notes = []
    for i, f in enumerate((523.0, 659.0, 784.0, 1047.0)):
        v = mix(osc(f, nn(240), "tri", harmonics=14),
                0.40 * osc(f * 2.0, nn(240), "sine")) * e_exp(nn(240), 0.100)
        notes.append(place(v, n, i * 86.0))
    bell = bell_stack(1047.0, nn(280), ratios=(1.0, 2.3, 4.4), amps=(1.0, 0.45, 0.2),
                      base_decay=0.48, seed=1005) * e_exp(nn(280), 0.22)
    return mix(notes[0], 0.9 * notes[1], 0.85 * notes[2], 0.8 * notes[3],
               0.45 * place(bell, n, 330.0))


def _achievement_fanfare_lite() -> np.ndarray:
    n = nn(782)
    freqs = (523.0, 659.0, 784.0, 1047.0, 1319.0)
    notes = []
    for i, f in enumerate(freqs):
        v = mix(osc(f, nn(260), "saw", harmonics=10),
                0.55 * osc(f * 2.0, nn(260), "tri", harmonics=10),
                0.30 * osc(f * 3.0, nn(260), "sine")) * e_exp(nn(260), 0.105)
        notes.append(place(v, n, i * 104.0))
    out = notes[0]
    for i in range(1, len(notes)):
        out = mix(out, (0.92 - 0.03 * i) * notes[i])
    return out


def _achievement_gem() -> np.ndarray:
    n = nn(826)
    gl = fm_tone(1200.0, 1800.0, 3.0, n, idx_env=e_exp(n, 0.40))
    shimmer = mix(osc(2400.0, n, "sine") * e_exp(n, 0.30),
                  0.6 * osc(3200.0, n, "sine") * e_exp(n, 0.24),
                  0.4 * osc(4800.0, n, "sine") * e_exp(n, 0.16))
    sweep = osc_sweep(1200.0, 2400.0, n, "sine", "exp") * e_swell(n, 1.5)
    return mix(0.8 * gl * e_exp(n, 0.45, attack=0.004), 0.55 * shimmer, 0.45 * sweep)


def _achievement_streak_milestone() -> np.ndarray:
    n = nn(906)
    freqs = (523.0, 659.0, 784.0, 988.0, 1319.0)
    notes = []
    for i, f in enumerate(freqs):
        v = bell_stack(f, nn(240), ratios=(1.0, 2.76, 5.4), amps=(1.0, 0.5, 0.2),
                       base_decay=0.40, seed=1010 + i) * e_exp(nn(240), 0.18)
        notes.append(place(v, n, i * 110.0))
    out = notes[0]
    for i in range(1, len(notes)):
        out = mix(out, (0.93 - 0.03 * i) * notes[i])
    return out


def _achievement_level_up_fanfare() -> np.ndarray:
    n = nn(986)

    def ch(seed):
        d = detune(seed)
        notes = []
        for i, f in enumerate((523.0, 659.0, 784.0, 1047.0)):
            v = mix(osc(f * d, nn(300), "tri", harmonics=14),
                    0.45 * osc(f * 2.0 * d, nn(300), "sine")) * e_exp(nn(300), 0.125)
            notes.append(place(v, n, i * 100.0))
        bell = bell_stack(1047.0 * d, n, ratios=(1.0, 2.76, 5.4, 8.9),
                          amps=(1.0, 0.5, 0.22, 0.10), base_decay=0.60,
                          seed=seed) * e_exp(n, 0.34, attack=0.090)
        shimmer = biquad(noise(n, seed + 1), (4000.0, 9500.0), 1.1, "bandpass") * e_swell(n, 2.2)
        return mix(notes[0], 0.9 * notes[1], 0.85 * notes[2], 0.8 * notes[3],
                   0.55 * bell, 0.08 * shimmer)

    return duo(ch, 1020, 1021)


# ==========================================================================
# The 100 effects
# ==========================================================================

SPECS: List[Sfx] = [
    # ---------------- Button feedback (12) ----------------
    _s("button-press", "Button press", "button-feedback", 82, _button_press, 0.46,
       "Low, soft key-press hit: bandpassed noise transient over a short sine body and low thud.",
       ["button", "press", "ui", "feedback", "click"], "Primary button press in the Nerdlyy web app."),
    _s("button-release", "Button release", "button-feedback", 104, _button_release, 0.38,
       "Soft two-stage release chime with a faint airy transient above the fundamental.",
       ["button", "release", "ui", "feedback"], "Release confirmation for press-and-hold controls."),
    _s("button-hover-tick", "Button hover tick", "button-feedback", 86, _button_hover_tick, 0.20,
       "Very quiet high tick marking pointer hover over an interactive control.",
       ["hover", "tick", "ui", "pointer"], "Hover affordance on cards, rows and icon buttons."),
    _s("button-toggle-on", "Button toggle on", "button-feedback", 138, _button_toggle_on, 0.44,
       "Rising triangle sweep with a bright transient confirming a switch was enabled.",
       ["toggle", "switch", "on", "ui"], "Enabling a boolean setting in Nerdlyy settings."),
    _s("button-toggle-off", "Button toggle off", "button-feedback", 152, _button_toggle_off, 0.42,
       "Falling triangle sweep with a softer transient confirming a switch was disabled.",
       ["toggle", "switch", "off", "ui"], "Disabling a boolean setting in Nerdlyy settings."),
    _s("button-long-press-charge", "Button long press charge", "button-feedback", 880,
       _button_long_press, 0.40,
       "Long stereo charge cue: sawtooth rising through a resonant filter with slow tremolo.",
       ["long-press", "charge", "hold", "stereo"], "Hold-to-activate gesture feedback.", width_ms=2.4),
    _s("button-ripple-click", "Button ripple click", "button-feedback", 262, _button_ripple_click, 0.40,
       "FM water-drop click with three decaying ripple echoes.",
       ["ripple", "click", "feedback", "stereo"], "Material-style ripple tap feedback.", width_ms=1.2),
    _s("button-press-hard", "Button press hard", "button-feedback", 94, _button_press_hard, 0.50,
       "Aggressive key hit: filtered noise burst layered with square body and sub click.",
       ["button", "press", "hard", "ui"], "Destructive or high-emphasis action buttons."),
    _s("button-release-soft", "Button release soft", "button-feedback", 118, _button_release_soft, 0.22,
       "Quiet reverse-envelope release with a breathy bandpassed noise layer.",
       ["release", "soft", "ui"], "Subtle release cue for low-priority controls."),
    _s("button-toggle-on-confirm", "Button toggle on confirm", "button-feedback", 176,
       _button_toggle_on_confirm, 0.46,
       "Short upward sweep resolving into a bright two-partial bell ping.",
       ["toggle", "confirm", "ui"], "Toggle confirmation toast with audible chime."),
    _s("button-toggle-off-muted", "Button toggle off muted", "button-feedback", 205,
       _button_toggle_off_muted, 0.34,
       "Damped descending saw through a lowpass, with a short noise tail.",
       ["toggle", "muted", "off", "ui"], "Quiet switch-off cue for ambient settings."),
    _s("button-press-duck", "Button press duck", "button-feedback", 340, _button_press_duck, 0.44,
       "Pitch-dropping press transient that settles into a sustained sine body.",
       ["press", "duck", "pitch", "ui"], "Press feedback on sliders and draggable handles."),

    # ---------------- Click and selection (12) ----------------
    _s("click-soft", "Soft click", "click-selection", 112, _click_soft, 0.30,
       "Mellow lowpass click with a soft 400 Hz body - unobtrusive and rounded.",
       ["click", "soft", "selection", "ui"], "Default click for list rows and secondary actions."),
    _s("click-sharp", "Sharp click", "click-selection", 84, _click_sharp, 0.42,
       "Bright highpassed transient with a 3.2 kHz sine ping on top.",
       ["click", "sharp", "ui"], "Sharp selection tick for dense data tables."),
    _s("list-tick", "List tick", "click-selection", 90, _list_tick, 0.26,
       "Short 1.9 kHz tick with a faint 3.8 kHz partial.",
       ["list", "tick", "selection"], "Checklist and to-do row ticks."),
    _s("radio-dot", "Radio dot", "click-selection", 128, _radio_dot, 0.38,
       "FM radio blip with a decaying modulation index and a 1.56 kHz tail.",
       ["radio", "dot", "selection"], "Selecting a single-choice radio option."),
    _s("dropdown-select", "Dropdown select", "click-selection", 142, _dropdown_select, 0.36,
       "Two-step rising blip with an airy transient.",
       ["dropdown", "select", "ui"], "Confirming an option in a select menu."),
    _s("checkbox-check", "Checkbox check", "click-selection", 136, _checkbox_check, 0.40,
       "Paired ticks: a 1.5 kHz check followed by a brighter 2.1 kHz tick.",
       ["checkbox", "check", "ui"], "Ticking a Nerdlyy checkbox."),
    _s("segment-switch", "Segment switch", "click-selection", 168, _segment_switch, 0.40,
       "Two detuned square partials crossing with a compact transient.",
       ["segment", "switch", "tabs", "ui"], "Changing the active segment control."),
    _s("multi-select", "Multi select", "click-selection", 186, _multi_select, 0.38,
       "Staggered three-note chord blip with a high shimmer transient.",
       ["multi-select", "chord", "ui"], "Adding an item to a multi-selection set."),
    _s("list-row-select", "List row select", "click-selection", 214, _list_row_select, 0.38,
       "Upward filtered noise sweep resolving into an 880 Hz tone.",
       ["list", "row", "select", "ui"], "Selecting a full list row or result card."),
    _s("radio-change", "Radio change", "click-selection", 158, _radio_change, 0.36,
       "Two FM blips stepping upward, used when the radio selection changes.",
       ["radio", "change", "selection"], "Switching between mutually exclusive options."),
    _s("dropdown-open", "Dropdown open", "click-selection", 196, _dropdown_open, 0.34,
       "Resonant bandpass sweep opening upward with a soft click transient.",
       ["dropdown", "open", "ui"], "Opening a dropdown or popover menu."),
    _s("checkbox-uncheck", "Checkbox uncheck", "click-selection", 122, _checkbox_uncheck, 0.34,
       "Descending 2.6 kHz to 900 Hz sweep with a light noise transient.",
       ["checkbox", "uncheck", "ui"], "Clearing a Nerdlyy checkbox."),

    # ---------------- Notifications (12) ----------------
    _s("notif-info-chime", "Info chime", "notifications", 318, _notif_info_chime, 0.48,
       "FM bell chime around 660 Hz with a bright 1.32 kHz shimmer.",
       ["notification", "info", "chime", "bell"], "Neutral informational notification."),
    _s("notif-success-ping", "Success ping", "notifications", 284, _notif_success_ping, 0.50,
       "Clean bell ping at 880 Hz with inharmonic 2.76 and 5.4 partials.",
       ["notification", "success", "ping", "bell"], "Task confirmed success notification."),
    _s("notif-warning", "Warning chime", "notifications", 372, _notif_warning, 0.46,
       "Two-tone triangle chime stepping from 520 Hz down to 392 Hz.",
       ["notification", "warning", "chime"], "Warning banner and caution notification."),
    _s("notif-attention-knock", "Attention knock", "notifications", 228, _notif_attention_knock, 0.54,
       "Woodblock-like FM knock: high modulation index decaying fast over a low thud.",
       ["notification", "attention", "knock", "wood"], "Attention-grabbing notification cue."),
    _s("notif-message-arrive", "Message arrive", "notifications", 246, _notif_message_arrive, 0.44,
       "Soft double ping (1046 Hz then 1318 Hz) for incoming chat messages.",
       ["notification", "message", "chat", "ping"], "New direct message arriving in the inbox."),
    _s("notif-reminder", "Reminder chime", "notifications", 412, _notif_reminder, 0.42,
       "Gentle three-note triangle arpeggio, 784 / 988 / 1175 Hz.",
       ["notification", "reminder", "arpeggio"], "Study reminder or upcoming session alert."),
    _s("notif-inbox-new", "Inbox new", "notifications", 358, _notif_inbox_new, 0.46,
       "Three Karplus-Strong plucks at 523 / 659 / 784 Hz.",
       ["notification", "inbox", "pluck", "karplus"], "New item landing in the Nerdlyy inbox."),
    _s("notif-system-notice", "System notice", "notifications", 468, _notif_system_notice, 0.46,
       "Stereo bandpassed sweep swelling into a low FM bell.",
       ["notification", "system", "sweep", "stereo"], "System-level announcement banner.", width_ms=1.8),
    _s("notif-info-bubble", "Info bubble", "notifications", 306, _notif_info_bubble, 0.40,
       "Soft swelling 480 Hz tone with a light FM bubble layer.",
       ["notification", "info", "bubble"], "Low priority inline info hint."),
    _s("notif-success-double-chime", "Success double chime", "notifications", 522,
       _notif_success_double_chime, 0.48,
       "Two FM bell strikes a fifth apart (784 Hz then 1046 Hz).",
       ["notification", "success", "double", "chime"], "Multi-step success confirmation."),
    _s("notif-warning-triple-beep", "Warning triple beep", "notifications", 396,
       _notif_warning_triple_beep, 0.44,
       "Three gated square beeps at 620 Hz.",
       ["notification", "warning", "beep"], "Repeated warning for blocked actions."),
    _s("notif-attention-chime", "Attention chime", "notifications", 446, _notif_attention_chime, 0.50,
       "Rising sweep into a bell stack with a 1.18 kHz strike.",
       ["notification", "attention", "chime", "rise"], "Attention cue for a live classroom session."),

    # ---------------- Success and error (12) ----------------
    _s("success-arpeggio", "Success arpeggio", "success-error", 424, _success_arpeggio, 0.58,
       "Four-note triangle arpeggio C-E-G-C ending bright.",
       ["success", "arpeggio", "positive"], "Generic success confirmation after a task completes."),
    _s("task-complete", "Task complete", "success-error", 386, _task_complete, 0.56,
       "Rising three-note phrase topped with a soft bell.",
       ["success", "complete", "task", "bell"], "Task or assignment marked complete."),
    _s("level-up", "Level up", "success-error", 540, _level_up, 0.58,
       "Stereo rising sweep resolving into a major triad with air sparkle.",
       ["success", "level-up", "chord", "stereo"], "Student or profile level increase.", width_ms=1.5),
    _s("error-buzz", "Error buzz", "success-error", 298, _error_buzz, 0.78,
       "Loud detuned sawtooth pair lowpassed to 900 Hz with fast tremolo.",
       ["error", "buzz", "failure", "loud"], "Hard validation failure that blocks an action."),
    _s("invalid-input", "Invalid input", "success-error", 172, _invalid_input, 0.62,
       "Short dissonant square pair (300 / 318 Hz) lowpassed to 1.4 kHz.",
       ["error", "invalid", "input", "dissonant"], "Form field rejected the entered value."),
    _s("access-denied", "Access denied", "success-error", 364, _access_denied, 0.66,
       "Two descending square tones, 600 Hz then 420 Hz.",
       ["error", "denied", "permission"], "Permission or role gate rejection."),
    _s("offline", "Offline", "success-error", 494, _offline, 0.60,
       "Falling sawtooth through a closing lowpass with a hiss tail.",
       ["error", "offline", "network", "fall"], "Connection lost indicator."),
    _s("retry", "Retry", "success-error", 218, _retry, 0.44,
       "Two identical 880 Hz triangle blips inviting another attempt.",
       ["retry", "error", "prompt"], "Retry affordance after a failed action."),
    _s("success-confirm-chord", "Success confirm chord", "success-error", 432,
       _success_confirm_chord, 0.56,
       "Soft major chord 392 / 494 / 587 / 784 Hz with a bell tail.",
       ["success", "confirm", "chord"], "Confirmation of a saved change."),
    _s("error-soft-nudge", "Error soft nudge", "success-error", 208, _error_soft_nudge, 0.40,
       "Muted 230 Hz thud with a small tick - a gentle nudge, not an alarm.",
       ["error", "soft", "nudge"], "Minor inline validation hint."),
    _s("task-saved", "Task saved", "success-error", 276, _task_saved, 0.40,
       "Two descending soft clicks at 1200 Hz and 900 Hz.",
       ["success", "saved", "click"], "Autosave confirmation toast."),
    _s("failure-deep", "Failure deep", "success-error", 466, _failure_deep, 0.72,
       "Deep sub-bass drop to 55 Hz with a low rumble and body thud.",
       ["error", "failure", "sub", "deep"], "Heavy failure state such as a failed exam attempt."),

    # ---------------- Learning interactions (12) ----------------
    _s("answer-correct", "Answer correct", "learning", 254, _answer_correct, 0.52,
       "Bright two-note rise topped with a small bell ping.",
       ["learning", "correct", "quiz", "bell"], "Correct answer feedback in a quiz."),
    _s("answer-incorrect", "Answer incorrect", "learning", 292, _answer_incorrect, 0.44,
       "Two-note fall from 523 Hz to 392 Hz.",
       ["learning", "incorrect", "quiz"], "Incorrect answer feedback in a quiz."),
    _s("hint-reveal", "Hint reveal", "learning", 336, _hint_reveal, 0.44,
       "Reverse envelope: the tone swells into view and ends on a sparkle.",
       ["learning", "hint", "reveal", "reverse"], "Revealing a hint or worked solution."),
    _s("answer-streak", "Answer streak", "learning", 182, _answer_streak, 0.46,
       "Three fast rising square blips at 700 / 900 / 1150 Hz.",
       ["learning", "streak", "combo"], "Building a correct-answer streak."),
    _s("xp-gain", "XP gain", "learning", 226, _xp_gain, 0.50,
       "Coin-like FM tones at 988 Hz and 1319 Hz.",
       ["learning", "xp", "reward", "coin"], "Experience points awarded for an action."),
    _s("level-complete", "Level complete", "learning", 398, _level_complete, 0.54,
       "Three bell strikes climbing E-G-C.",
       ["learning", "level", "complete", "bell"], "A learning level or module finished."),
    _s("quiz-advance", "Quiz advance", "learning", 198, _quiz_advance, 0.40,
       "Noise tick followed by a 980 Hz triangle blip.",
       ["learning", "quiz", "advance"], "Moving to the next question in a quiz."),
    _s("practice-correct", "Practice correct", "learning", 270, _practice_correct, 0.46,
       "Soft 660 Hz bell with a 990 Hz shimmer.",
       ["learning", "practice", "correct", "bell"], "Correct answer during a practice drill."),
    _s("answer-reveal", "Answer reveal", "learning", 330, _answer_reveal, 0.44,
       "Slow reversed swell sliding from 440 Hz up to 880 Hz.",
       ["learning", "reveal", "swell"], "Displaying the correct answer after an attempt."),
    _s("streak-milestone", "Streak milestone", "learning", 452, _streak_milestone, 0.52,
       "Four-note sine run C-E-G-C marking a streak milestone.",
       ["learning", "streak", "milestone"], "Reaching a streak milestone badge."),
    _s("xp-burst", "XP burst", "learning", 216, _xp_burst, 0.42,
       "High noise shimmer through a sweeping bandpass with two sparkle pings.",
       ["learning", "xp", "shimmer", "burst"], "Burst of XP awarded for a bonus."),
    _s("quiz-complete", "Quiz complete", "learning", 486, _quiz_complete, 0.56,
       "Four-note fanfare with octave reinforcement and a closing bell.",
       ["learning", "quiz", "complete", "fanfare"], "Finishing an entire quiz module."),

    # ---------------- Teacher interaction cues (10) ----------------
    _s("classroom-bell", "Classroom bell", "teacher-cues", 1180, _classroom_bell, 0.58,
       "Long metallic FM bell strike with inharmonic shimmer, stereo.",
       ["teacher", "classroom", "bell", "stereo"], "Classroom session start / end bell.", width_ms=1.7),
    _s("attention-chime", "Attention chime", "teacher-cues", 498, _attention_chime, 0.50,
       "Two FM bell strikes a fifth apart.",
       ["teacher", "attention", "chime"], "Calling the class to attention."),
    _s("raise-hand", "Raise hand", "teacher-cues", 242, _raise_hand, 0.44,
       "Rising 440 Hz to 900 Hz blip with a breathy layer.",
       ["teacher", "raise-hand", "rise"], "Student raising their hand in a live class."),
    _s("session-start", "Session start", "teacher-cues", 552, _session_start, 0.52,
       "Stereo rising triad C-E-G with air sparkle.",
       ["teacher", "session", "start", "stereo"], "Beginning of a live tutoring session.", width_ms=2.0),
    _s("session-end", "Session end", "teacher-cues", 588, _session_end, 0.52,
       "Stereo falling triad G-E-C closing the session.",
       ["teacher", "session", "end", "stereo"], "Ending of a live tutoring session.", width_ms=2.1),
    _s("spotlight", "Spotlight", "teacher-cues", 642, _spotlight, 0.50,
       "Chord swell that resolves into a bell with a soft noise halo.",
       ["teacher", "spotlight", "swell", "stereo"], "Spotlighting a participant on screen.", width_ms=2.6),
    _s("praise", "Praise", "teacher-cues", 326, _praise, 0.52,
       "Bright three-note rise E-A-E with a sparkly transient.",
       ["teacher", "praise", "positive"], "Teacher praise reaction for a student."),
    _s("correction", "Correction", "teacher-cues", 288, _correction, 0.44,
       "Gentle two-step 466 Hz to 392 Hz - corrective but not harsh.",
       ["teacher", "correction", "gentle"], "Teacher gently correcting an answer."),
    _s("attendance-call", "Attendance call", "teacher-cues", 716, _attendance_call, 0.50,
       "Three FM bell strikes spaced across the phrase.",
       ["teacher", "attendance", "bell"], "Roll-call or attendance check."),
    _s("lesson-bell-toll", "Lesson bell toll", "teacher-cues", 1156, _lesson_bell_toll, 0.60,
       "Deep 392 Hz FM bell with a 1.9 s decay and metal partial stack.",
       ["teacher", "lesson", "bell", "toll"], "End-of-lesson bell toll."),

    # ---------------- UI transitions (10) ----------------
    _s("transition-page-slide-whoosh", "Page slide whoosh", "ui-transitions", 378,
       _page_slide_whoosh, 0.36,
       "Stereo bandpass noise sweeping up then back down.",
       ["transition", "page", "whoosh", "stereo"], "Route change between Nerdlyy pages.", width_ms=2.2),
    _s("transition-panel-open", "Panel open", "ui-transitions", 282, _panel_open, 0.34,
       "Stereo upward bandpass sweep with a leading click.",
       ["transition", "panel", "open", "stereo"], "Opening a slide-over panel.", width_ms=1.1),
    _s("transition-panel-close", "Panel close", "ui-transitions", 296, _panel_close, 0.34,
       "Stereo downward bandpass sweep with a trailing click.",
       ["transition", "panel", "close", "stereo"], "Closing a slide-over panel.", width_ms=1.0),
    _s("transition-drawer-open", "Drawer open", "ui-transitions", 458, _drawer_open, 0.38,
       "Stereo noise swell with a low 120 Hz thud at the base.",
       ["transition", "drawer", "open", "stereo"], "Pulling open the navigation drawer.", width_ms=1.9),
    _s("transition-tab-change", "Tab change", "ui-transitions", 194, _tab_change, 0.34,
       "Short high tick with a resonant 1.8 kHz ring.",
       ["transition", "tab", "tick"], "Switching between tabs."),
    _s("transition-expand", "Expand", "ui-transitions", 534, _expand, 0.34,
       "Rising granular noise cloud climbing from 300 Hz to 760 Hz.",
       ["transition", "expand", "granular"], "Expanding an accordion or disclosure panel."),
    _s("transition-collapse", "Collapse", "ui-transitions", 512, _collapse, 0.34,
       "Falling granular noise cloud with a descending tone.",
       ["transition", "collapse", "granular"], "Collapsing an accordion or disclosure panel."),
    _s("transition-carousel-advance", "Carousel advance", "ui-transitions", 352,
       _carousel_advance, 0.34,
       "Stereo noise swish with a soft tick at the end.",
       ["transition", "carousel", "swish", "stereo"], "Advancing a card carousel.", width_ms=1.4),
    _s("transition-page-fade-noise", "Page fade noise", "ui-transitions", 628,
       _page_fade_noise, 0.30,
       "Stereo slow fade of low and high noise bands.",
       ["transition", "fade", "noise", "stereo"], "Cross-fade between two app views.", width_ms=2.8),
    _s("transition-sheet-slide-up", "Sheet slide up", "ui-transitions", 736, _sheet_slide_up, 0.36,
       "Stereo resonant sweep rising over a low 180-300 Hz body.",
       ["transition", "sheet", "slide", "stereo"], "Bottom sheet sliding into view.", width_ms=2.3),

    # ---------------- Ambient interface sounds (6) ----------------
    _s("ambient-soft-room-tone", "Soft room tone", "ambient", 1200, _soft_room_tone, 0.20,
       "Very quiet pink-noise bed with a slow swell.",
       ["ambient", "room-tone", "bed"], "Idle ambience behind a focused study screen."),
    _s("ambient-data-flow", "Data flow", "ambient", 860, _data_flow, 0.22,
       "High granular shimmer cloud sweeping upward with a faint tone.",
       ["ambient", "data", "granular", "flow"], "Background cue while data syncs."),
    _s("ambient-sync-pulse", "Sync pulse", "ambient", 940, _sync_pulse, 0.24,
       "Soft chord gated by a 3.5 Hz pulse with a sub thump.",
       ["ambient", "sync", "pulse", "am"], "Background sync activity indicator."),
    _s("ambient-background-hum", "Background hum", "ambient", 1080, _background_hum, 0.20,
       "Low 60/90/180 Hz hum stack with slow beating and a noise floor.",
       ["ambient", "hum", "low", "drone"], "Unobtrusive room hum for long study sessions."),
    _s("ambient-network-idle", "Network idle", "ambient", 1120, _network_idle, 0.18,
       "Quiet noise bed punctuated by two distant pings.",
       ["ambient", "network", "idle"], "Idle state when no requests are in flight."),
    _s("ambient-focus-drone", "Focus drone", "ambient", 1160, _focus_drone, 0.22,
       "Filtered 110 Hz saw with a slow 0.72 Hz tremolo.",
       ["ambient", "focus", "drone", "tremolo"], "Focus mode background drone."),

    # ---------------- Subtle feedback (6) ----------------
    _s("subtle-tick", "Tick", "subtle-feedback", 88, _tick, 0.18,
       "Minimal 1.4 kHz tick with a whisper of noise.",
       ["subtle", "tick", "ui"], "Small state changes that should not distract."),
    _s("subtle-blip", "Blip", "subtle-feedback", 100, _blip, 0.20,
       "Soft two-stage 660 Hz blip with a faint 990 Hz partial.",
       ["subtle", "blip", "ui"], "Quiet confirmation of a micro interaction."),
    _s("subtle-soft-thud", "Soft thud", "subtle-feedback", 108, _soft_thud, 0.28,
       "Low 150 Hz drop to 105 Hz with a damped noise body.",
       ["subtle", "thud", "low"], "Soft physical-feeling feedback such as a card landing."),
    _s("subtle-breath", "Breath", "subtle-feedback", 148, _breath, 0.18,
       "Bandpassed noise swell with a low core - a soft inhale.",
       ["subtle", "breath", "swell"], "Calm breathing cue in focus and meditation views."),
    _s("subtle-pop", "Pop", "subtle-feedback", 116, _pop, 0.26,
       "High-index FM pop with an air transient.",
       ["subtle", "pop", "fm"], "Tiny tactile pop for counters and badges."),
    _s("subtle-rustle", "Rustle", "subtle-feedback", 184, _rustle, 0.20,
       "Fine high-frequency granular rustle swish.",
       ["subtle", "rustle", "granular"], "Page-turn or drag texture."),

    # ---------------- Achievement sounds (8) ----------------
    _s("achievement-medal", "Achievement medal", "achievement", 574, _achievement_medal, 0.62,
       "Stereo body chord with a bell strike and a high shimmer halo.",
       ["achievement", "medal", "reward", "stereo"], "Awarding a badge or achievement medal.", width_ms=1.3),
    _s("achievement-trophy", "Achievement trophy", "achievement", 662, _achievement_trophy, 0.64,
       "Bright brass-like additive stack over a three-note fanfare.",
       ["achievement", "trophy", "brass"], "Unlocking a trophy in the achievement gallery."),
    _s("achievement-badge", "Achievement badge", "achievement", 690, _achievement_badge, 0.60,
       "Karplus-Strong pluck followed by an 880 Hz bell chord.",
       ["achievement", "badge", "pluck"], "Earning a new badge."),
    _s("achievement-crown", "Achievement crown", "achievement", 742, _achievement_crown, 0.66,
       "Four-note chord arpeggio with octave reinforcement and a closing bell.",
       ["achievement", "crown", "chord"], "Top-tier achievement or leaderboard rank."),
    _s("achievement-fanfare-lite", "Achievement fanfare lite", "achievement", 782,
       _achievement_fanfare_lite, 0.64,
       "Five-note sawtooth and triangle fanfare.",
       ["achievement", "fanfare", "celebration"], "Short celebratory fanfare for achievements."),
    _s("achievement-gem", "Achievement gem", "achievement", 826, _achievement_gem, 0.62,
       "FM crystal gliss from 1200 Hz to 2400 Hz with layered shimmer.",
       ["achievement", "gem", "crystal"], "Collecting a rare gem style reward."),
    _s("achievement-streak-milestone", "Achievement streak milestone", "achievement", 906,
       _achievement_streak_milestone, 0.64,
       "Five-note ascending run of inharmonic bell strikes.",
       ["achievement", "streak", "milestone", "bell"], "Reaching a streak milestone reward."),
    _s("achievement-level-up-fanfare", "Achievement level up fanfare", "achievement", 986,
       _achievement_level_up_fanfare, 0.70,
       "Stereo arpeggio resolving into a big bell chord with sparkle air.",
       ["achievement", "level-up", "fanfare", "stereo"], "Celebratory level-up moment.", width_ms=2.1),
]


# ==========================================================================
# Build / encode / metadata
# ==========================================================================

def build_all(verbose: bool = True) -> List[Dict[str, object]]:
    os.makedirs(WAV_DIR, exist_ok=True)
    os.makedirs(OGG_DIR, exist_ok=True)
    os.makedirs(os.path.dirname(META_PATH), exist_ok=True)

    records: List[Dict[str, object]] = []
    for i, spec in enumerate(SPECS, start=1):
        slug = str(spec["slug"])
        raw = np.asarray(spec["build"](), dtype=np.float64)
        is_stereo = raw.ndim == 2 and raw.shape[1] == 2
        width = spec["width_ms"]
        width = (1.6 if is_stereo else 0.0) if width is None else float(width)
        x = finalize(
            raw,
            peak=float(spec["peak"]),
            fade_in_ms=float(spec["fi"]),
            fade_out_ms=float(spec["fo"]),
            damp_cut=float(spec["damp_cut"]),
            width_ms=width,
        )
        wav_path = os.path.join(WAV_DIR, "nerdlyy-sfx-%s.wav" % slug)
        ogg_path = os.path.join(OGG_DIR, "nerdlyy-sfx-%s.ogg" % slug)
        write_wav(wav_path, x)
        encode_ogg(wav_path, ogg_path, channels=int(x.shape[1]))

        rec = {
            "id": "nerdlyy-sfx-%s" % slug,
            "name": spec["name"],
            "category": "audio",
            "subcategory": spec["subcategory"],
            "format": "wav",
            "path": "audio/wav/nerdlyy-sfx-%s.wav" % slug,
            "dimensions": None,
            "duration_ms": int(spec["duration_ms"]),
            "description": spec["description"],
            "tags": list(spec["tags"]),
            "license": LICENSE,
            "source": SOURCE,
            "recommended_usage": spec["usage"],
            "author": AUTHOR,
            "version": VERSION,
            "ogg_path": "audio/ogg/nerdlyy-sfx-%s.ogg" % slug,
        }
        records.append(rec)
        if verbose:
            print("  [%3d/%d] %-42s %5d ms  %s" % (
                i, len(SPECS), slug, int(spec["duration_ms"]),
                "stereo" if x.shape[1] == 2 else "mono"))
    return records


def write_metadata(records: List[Dict[str, object]]) -> str:
    return brand.write_meta("audio", records)


# ==========================================================================
# Verification
# ==========================================================================

def sha256_of(path: str) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as fh:
        for chunk in iter(lambda: fh.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def read_wav_mono(path: str) -> Tuple[np.ndarray, int]:
    with wave.open(path, "rb") as w:
        ch = w.getnchannels()
        sr = w.getframerate()
        sw = w.getsampwidth()
        raw = w.readframes(w.getnframes())
    if sw != 2:
        raise ValueError("unexpected sample width in %s" % path)
    data = np.frombuffer(raw, dtype="<i2").astype(np.float64) / 32767.0
    if ch > 1:
        data = data.reshape(-1, ch).mean(axis=1)
    return data, sr


def read_wav_channels(path: str) -> Tuple[np.ndarray, int, int]:
    with wave.open(path, "rb") as w:
        ch = w.getnchannels()
        sr = w.getframerate()
        sw = w.getsampwidth()
        raw = w.readframes(w.getnframes())
    if sw != 2:
        raise ValueError("unexpected sample width in %s" % path)
    data = np.frombuffer(raw, dtype="<i2").astype(np.float64) / 32767.0
    if ch > 1:
        data = data.reshape(-1, ch)
    return data, sr, ch


def fft_peak_hz(data: np.ndarray, sr: int) -> float:
    if len(data) < 16:
        return 0.0
    win = np.hanning(len(data))
    spec = np.abs(np.fft.rfft(data * win))
    if len(spec) < 2 or spec.max() <= 0:
        return 0.0
    idx = int(np.argmax(spec))
    return float(idx * sr / len(data))


def spectral_centroid(data: np.ndarray, sr: int) -> float:
    """Brightness descriptor: magnitude weighted mean frequency."""
    if len(data) < 16:
        return 0.0
    win = np.hanning(len(data))
    spec = np.abs(np.fft.rfft(data * win))
    freqs = np.arange(len(spec)) * sr / len(data)
    total = spec.sum()
    if total <= 0:
        return 0.0
    return float((spec * freqs).sum() / total)


def spectral_fingerprint(data: np.ndarray, sr: int, bands: int = 32) -> Tuple[float, ...]:
    """Log spaced band energy fingerprint - a compact spectral identity."""
    if len(data) < 64:
        return tuple([0.0] * bands)
    win = np.hanning(len(data))
    spec = np.abs(np.fft.rfft(data * win)) ** 2
    freqs = np.arange(len(spec)) * sr / len(data)
    edges = np.geomspace(40.0, sr * 0.5, bands + 1)
    out = []
    for i in range(bands):
        sel = (freqs >= edges[i]) & (freqs < edges[i + 1])
        band = spec[sel].sum() if sel.any() else 0.0
        total = spec.sum()
        out.append(float(band / total) if total > 0 else 0.0)
    return tuple(round(v, 5) for v in out)


def verify(verbose: bool = True) -> Dict[str, object]:
    wav_files = sorted(f for f in os.listdir(WAV_DIR) if f.endswith(".wav"))
    ogg_files = sorted(f for f in os.listdir(OGG_DIR) if f.endswith(".ogg"))

    digests = []
    peaks = []
    means = []
    durations = []
    peaks_hz = []
    centroids = []
    fingerprints = []
    total_samples = 0
    stereo_count = 0
    stereo_widths = []
    channel_counts = {}
    sample_rates = set()

    for name in wav_files:
        path = os.path.join(WAV_DIR, name)
        digests.append(sha256_of(path))
        data, sr = read_wav_mono(path)
        total_samples += len(data)
        durations.append(round(len(data) / sr * 1000.0))
        peaks.append(float(np.max(np.abs(data))))
        means.append(float(np.mean(data)))
        peaks_hz.append(fft_peak_hz(data, sr))
        centroids.append(spectral_centroid(data, sr))
        fingerprints.append(spectral_fingerprint(data, sr))
        chans, sr2, nch = read_wav_channels(path)
        sample_rates.add(sr2)
        channel_counts[nch] = channel_counts.get(nch, 0) + 1
        if nch == 2:
            stereo_count += 1
            l = chans[:, 0] - chans[:, 0].mean()
            r = chans[:, 1] - chans[:, 1].mean()
            denom = float(np.sqrt((l ** 2).sum() * (r ** 2).sum()))
            if denom > 0:
                corr = float((l * r).sum() / denom)
                stereo_widths.append(round(1.0 - corr, 4))

    # group FFT peaks within 2 Hz as "the same perceptual pitch"
    groups = []
    for p in sorted(peaks_hz):
        if not groups or abs(p - groups[-1][-1]) > 2.0:
            groups.append([p])
        else:
            groups[-1].append(p)

    centroid_groups = []
    for p in sorted(centroids):
        if not centroid_groups or abs(p - centroid_groups[-1][-1]) > 50.0:
            centroid_groups.append([p])
        else:
            centroid_groups[-1].append(p)

    stats = {
        "wav_count": len(wav_files),
        "ogg_count": len(ogg_files),
        "distinct_sha256": len(set(digests)),
        "distinct_durations": len(set(durations)),
        "distinct_fft_peaks_1hz": len(set(round(p, 1) for p in peaks_hz)),
        "distinct_fft_peaks_2hz_groups": len(groups),
        "distinct_centroids_50hz": len(centroid_groups),
        "distinct_fingerprints": len(set(fingerprints)),
        "fft_peak_min": min(peaks_hz) if peaks_hz else 0.0,
        "fft_peak_max": max(peaks_hz) if peaks_hz else 0.0,
        "fft_peak_median": float(np.median(peaks_hz)) if peaks_hz else 0.0,
        "centroid_min": min(centroids) if centroids else 0.0,
        "centroid_max": max(centroids) if centroids else 0.0,
        "max_peak": max(peaks) if peaks else 0.0,
        "min_peak": min(peaks) if peaks else 0.0,
        "max_abs_mean": max(abs(m) for m in means) if means else 0.0,
        "min_duration_ms": min(durations) if durations else 0,
        "max_duration_ms": max(durations) if durations else 0,
        "total_duration_ms": sum(durations),
        "total_samples": total_samples,
        "stereo_count": stereo_count,
        "channel_counts": channel_counts,
        "sample_rates": sorted(sample_rates),
        "min_stereo_width": min(stereo_widths) if stereo_widths else 0.0,
    }
    if verbose:
        print()
        print("=" * 72)
        print("VERIFICATION - Nerdlyy F. Original Sound Effects")
        print("=" * 72)
        print("  WAV files written          : %d" % stats["wav_count"])
        print("  OGG files written          : %d" % stats["ogg_count"])
        print("  Distinct SHA-256 (WAV)     : %d" % stats["distinct_sha256"])
        print("  Distinct durations (ms)    : %d" % stats["distinct_durations"])
        print("  Distinct FFT peaks (1 Hz)  : %d" % stats["distinct_fft_peaks_1hz"])
        print("  Distinct FFT peaks (2 Hz)  : %d" % stats["distinct_fft_peaks_2hz_groups"])
        print("  Distinct spectral centroids: %d  (50 Hz grouping)" % stats["distinct_centroids_50hz"])
        print("  Distinct 32-band spectral fingerprints: %d" % stats["distinct_fingerprints"])
        print("  FFT peak freq min/med/max  : %.1f / %.1f / %.1f Hz" % (
            stats["fft_peak_min"], stats["fft_peak_median"], stats["fft_peak_max"]))
        print("  Spectral centroid min/max  : %.1f / %.1f Hz" % (
            stats["centroid_min"], stats["centroid_max"]))
        print("  Max peak amplitude         : %.6f  (limit 0.85)" % stats["max_peak"])
        print("  Min peak amplitude         : %.6f" % stats["min_peak"])
        print("  Max |DC offset|            : %.8f" % stats["max_abs_mean"])
        print("  Channel layout             : %s" % stats["channel_counts"])
        print("  Stereo files               : %d  (min L/R decorrelation %.3f)" % (
            stats["stereo_count"], stats["min_stereo_width"]))
        print("  Sample rates               : %s" % stats["sample_rates"])
        print("  Duration min / max (ms)    : %d / %d" % (stats["min_duration_ms"], stats["max_duration_ms"]))
        print("  Total duration (ms)        : %d  (%.2f s)" % (
            stats["total_duration_ms"], stats["total_duration_ms"] / 1000.0))
        print("=" * 72)
    return stats


def main(argv: Optional[Sequence[str]] = None) -> int:
    ap = argparse.ArgumentParser(description="Generate the Nerdlyy original sound effect library.")
    ap.add_argument("--verify-only", action="store_true",
                    help="only run verification against the files already on disk")
    args = ap.parse_args(argv)

    if not args.verify_only:
        print("Nerdlyy sound effects - generating %d assets" % len(SPECS))
        records = build_all()
        path = write_metadata(records)
        print()
        print("Metadata fragment: %s (%d records)" % (path, len(records)))
    verify()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
