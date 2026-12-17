#!/usr/bin/env python3
"""
Unified modular 2D cartoon instrument & band character generator for Giraffe Live Stage.

Generates:
  - assets/instruments/ (shared SVG + 512px & 1024px transparent WebP + instruments.json)
  - assets/animations/animations.json
  - assets/backgrounds/backgrounds.json
  - assets/bands/<slug>/band.json + characters/<member>.{svg,webp,_hd.webp,_parts.webp,.rig.json}
  - assets/bands-index.json

Resumable in batches (--batch-size 10 --max-bands 50), skips already-complete characters.
"""

import argparse
import hashlib
import json
import math
import os
import re
import sys
import time
import unicodedata
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BANDS_1000_JSON = os.path.join(ROOT, "data", "bands_1000.json")
ASSETS_DIR = os.path.join(ROOT, "assets")
BANDS_DIR = os.path.join(ASSETS_DIR, "bands")
INST_DIR = os.path.join(ASSETS_DIR, "instruments")
ANIM_DIR = os.path.join(ASSETS_DIR, "animations")
BG_DIR = os.path.join(ASSETS_DIR, "backgrounds")
INDEX_JSON = os.path.join(ASSETS_DIR, "bands-index.json")

INK = "#161123"
CREAM = "#fff5d8"
SKIN_PALETTE = ["#ffba82", "#fdd1ac", "#e59c6b", "#b7714e", "#854a38", "#f6c9a5"]
HAIR_NATURAL = ["#161123", "#3b271a", "#6f3022", "#c9853b", "#f2c15a", "#a6a9b6"]
HAIR_PUNK = ["#ee4d62", "#47d3bb", "#f5ba40", "#a088ff", "#52b788", "#ff6b35"]

BUCKET_STYLE = {
    "hard_rock": ("hard_rock", "stage_bg.jpg", {"spotColor": "#fa604e", "accent": "#f5ba40", "fx": "spots"}),
    "heavy_thrash_metal": ("heavy_metal", "stage_bg.jpg", {"spotColor": "#d90429", "accent": "#a088ff", "fx": "sparks"}),
    "punk_rock": ("punk", "stage_bg.jpg", {"spotColor": "#ee4d62", "accent": "#47d3bb", "fx": "strobe"}),
    "alt_grunge": ("grunge", "stage_bg.jpg", {"spotColor": "#f5ba40", "accent": "#574e3d", "fx": "warm"}),
    "classic_rock": ("rock_and_roll", "stage_bg_club.jpg", {"spotColor": "#ffba67", "accent": "#8c3b32", "fx": "warm"}),
    "electronic_synthpop": ("synthpop", "stage_bg_electro.jpg", {"spotColor": "#4cc9f0", "accent": "#c77dff", "fx": "lasers"}),
    "hungarian_rock_punk": ("hard_rock", "stage_bg.jpg", {"spotColor": "#fa604e", "accent": "#47d3bb", "fx": "spots"}),
}

_RAW_ICONIC_PRESETS = {
    "angus young": {"skin": "#ffba82", "hair": "short", "longHair": False, "hairColor": "#3b271a", "hat": "cap", "outfit": "suit", "shirtColor": "#2b2d42", "pantsColor": "#2b2d42", "inst": "elec_sg", "glasses": "none", "beard": "none"},
    "malcolm young": {"skin": "#ffba82", "hair": "long", "longHair": True, "hairColor": "#3b271a", "hat": "none", "outfit": "denim", "shirtColor": "#2b2d42", "pantsColor": "#2c4c7e", "inst": "elec_tele", "glasses": "none", "beard": "none"},
    "cliff williams": {"skin": "#fdd1ac", "hair": "short", "longHair": False, "hairColor": "#6f3022", "hat": "none", "outfit": "tee", "shirtColor": "#1d1c26", "pantsColor": "#2c4c7e", "inst": "bass_p", "glasses": "none", "beard": "goatee"},
    "phil rudd": {"skin": "#ffba82", "hair": "short", "longHair": False, "hairColor": "#3b271a", "hat": "none", "outfit": "tee", "shirtColor": "#201e28", "pantsColor": "#161123", "inst": "drum_kit", "glasses": "shades", "beard": "none"},
    "bon scott": {"skin": "#e59c6b", "hair": "curly", "longHair": True, "hairColor": "#3b271a", "hat": "none", "outfit": "denim", "shirtColor": "#2c4c7e", "pantsColor": "#2c4c7e", "inst": "mic_stand", "glasses": "none", "beard": "none"},
    "slash": {"skin": "#e59c6b", "hair": "curly", "hairColor": "#161123", "hat": "tophat", "outfit": "leather", "shirtColor": "#1b1b24", "glasses": "shades", "beard": "none", "inst": "elec_lp", "longHair": True},
    "lemmy kilmister": {"skin": "#ffba82", "hair": "long", "hairColor": "#161123", "hat": "cowboy", "outfit": "leather", "shirtColor": "#161123", "beard": "chops", "glasses": "none", "inst": "bass_rick", "longHair": True},
    "freddie mercury": {"skin": "#fdd1ac", "hair": "slick", "longHair": False, "hairColor": "#161123", "hat": "none", "outfit": "suit", "shirtColor": "#f5ba40", "pantsColor": "#fff5d8", "beard": "mustache", "glasses": "none", "inst": "mic_stand"},
    "brian may": {"skin": "#ffba82", "hair": "curly", "hairColor": "#3b271a", "hat": "none", "outfit": "vest", "shirtColor": "#fff5d8", "beard": "none", "glasses": "none", "inst": "elec_lp", "longHair": True},
    "james hetfield": {"skin": "#fdd1ac", "hair": "long", "hairColor": "#c9853b", "hat": "none", "outfit": "denim", "shirtColor": "#161123", "beard": "beard", "glasses": "none", "inst": "elec_v"},
    "kurt cobain": {"skin": "#fdd1ac", "hair": "long", "hairColor": "#f2c15a", "hat": "none", "outfit": "plaid", "shirtColor": "#9e2a2b", "pantsColor": "#2c4c7e", "beard": "none", "glasses": "shades", "inst": "elec_strat", "longHair": True},
    "dave grohl": {"skin": "#ffba82", "hair": "long", "hairColor": "#161123", "hat": "none", "outfit": "tee", "shirtColor": "#222631", "beard": "beard", "glasses": "none", "longHair": True},
    "joey ramone": {"skin": "#fdd1ac", "hair": "long", "hairColor": "#161123", "hat": "none", "outfit": "leather", "shirtColor": "#181822", "glasses": "shades", "beard": "none", "inst": "mic_stand", "longHair": True},
    "johnny ramone": {"skin": "#fdd1ac", "hair": "long", "hairColor": "#161123", "hat": "none", "outfit": "leather", "shirtColor": "#181822", "glasses": "none", "beard": "none", "inst": "elec_tele", "longHair": True},
    "sid vicious": {"skin": "#fdd1ac", "hair": "spiky", "longHair": False, "hairColor": "#161123", "hat": "none", "outfit": "leather", "shirtColor": "#181822", "acc": "chain", "glasses": "none", "beard": "none", "inst": "bass_p"},
    "ozzy osbourne": {"skin": "#fdd1ac", "hair": "long", "hairColor": "#161123", "hat": "none", "outfit": "leather", "shirtColor": "#22142b", "glasses": "round", "beard": "none", "inst": "mic_stand", "longHair": True},
    "tony iommi": {"skin": "#ffba82", "hair": "long", "hairColor": "#161123", "hat": "none", "outfit": "leather", "shirtColor": "#1b1b26", "glasses": "shades", "beard": "mustache", "inst": "elec_sg", "longHair": True},
    "till lindemann": {"skin": "#fdd1ac", "hair": "mohawk", "longHair": False, "hairColor": "#161123", "hat": "none", "outfit": "leather", "shirtColor": "#201e28", "acc": "studs", "glasses": "none", "beard": "none", "inst": "mic_stand"},
    "dave gahan": {"skin": "#fdd1ac", "hair": "slick", "longHair": False, "hairColor": "#161123", "hat": "none", "outfit": "vest", "shirtColor": "#1d1e2b", "glasses": "none", "beard": "goatee", "inst": "mic_stand"},
    "thomas bangalter": {"skin": "#ffba82", "hair": "none", "longHair": False, "hairColor": "#161123", "hat": "helmet_silver", "outfit": "leather", "shirtColor": "#161620", "glasses": "none", "beard": "none", "inst": "synth_retro"},
    "guy-manuel de homem-christo": {"skin": "#ffba82", "hair": "none", "longHair": False, "hairColor": "#161123", "hat": "helmet_gold", "outfit": "leather", "shirtColor": "#161620", "glasses": "none", "beard": "none", "inst": "drum_machine"},
    "lukacs laszlo": {"skin": "#ffba82", "hair": "short", "longHair": False, "hairColor": "#3b271a", "hat": "cap", "outfit": "tee", "shirtColor": "#1b1b24", "glasses": "shades", "beard": "goatee", "inst": "bass_p"},
    "nagy fero": {"skin": "#ffba82", "hair": "short", "longHair": False, "hairColor": "#3b271a", "hat": "bandana", "outfit": "leather", "shirtColor": "#1f1c26", "glasses": "none", "beard": "mustache", "inst": "mic_stand"},
    "kobor janos": {"skin": "#fdd1ac", "hair": "long", "hairColor": "#a6a9b6", "hat": "none", "outfit": "vest", "shirtColor": "#fff5d8", "glasses": "none", "beard": "none", "inst": "mic_stand", "longHair": True},
    "hobo": {"skin": "#ffba82", "hair": "short", "longHair": False, "hairColor": "#6f3022", "hat": "hat", "outfit": "vest", "shirtColor": "#2c2838", "glasses": "shades", "beard": "beard", "inst": "mic_stand"},
    "foldes laszlo": {"skin": "#ffba82", "hair": "short", "longHair": False, "hairColor": "#6f3022", "hat": "hat", "outfit": "vest", "shirtColor": "#2c2838", "glasses": "shades", "beard": "beard", "inst": "mic_stand"},
}

ICONIC_PRESETS = {re.sub(r"[^a-z0-9]+", " ", k.lower()).strip(): v for k, v in _RAW_ICONIC_PRESETS.items()}

INSTRUMENT_SPECS = [
    ("elec_strat", "Elektromos gitár (Strat)", "guitar", "#fa604e", "#fff5d8"),
    ("elec_lp", "Elektromos gitár (LP)", "guitar", "#f5ba40", "#4d2318"),
    ("elec_v", "Metál V-gitár", "guitar", "#1e1d2a", "#ee4d62"),
    ("elec_sg", "Duplakivágásos SG gitár", "guitar", "#b5172c", "#161123"),
    ("elec_tele", "Klasszikus Telecaster", "guitar", "#ffd659", "#fff5d8"),
    ("acoustic_dread", "Akusztikus gitár", "acoustic", "#c97b3e", "#5e3018"),
    ("acoustic_folk", "Klasszikus / Népzenei gitár", "acoustic", "#d9924c", "#3a1e10"),
    ("bass_p", "Basszusgitár (P-Bass)", "bass", "#3b6fd9", "#fff5d8"),
    ("bass_jazz", "Basszusgitár (Jazz)", "bass", "#262838", "#fa604e"),
    ("bass_rick", "Rock basszusgitár", "bass", "#1d1c26", "#d9e3f0"),
    ("bass_upright", "Nagybőgő", "upright", "#995424", "#fff5d8"),
    ("drum_kit", "Dobfelszerelés (oli)", "drums", "#fa604e", "#ffd659"),
    ("drum_metal", "Duplázós metál dobszett (oli)", "drums", "#7a231c", "#d9e3f0"),
    ("synth_retro", "Retró szintetizátor", "synth", "#47d3bb", "#161123"),
    ("keyboard_stage", "Színpadi billentyűs", "keyboard", "#a088ff", "#fff5d8"),
    ("piano_grand", "Koncertzongora", "piano", "#1d1e2b", "#fff5d8"),
    ("keytar", "Keytar", "keytar", "#fa80b3", "#fff5d8"),
    ("mic_stand", "Mikrofonállvány", "mic", "#a79ab8", "#161123"),
    ("mic_handheld", "Kézi mikrofon", "mic_hand", "#d9e3f0", "#161123"),
    ("sax_tenor", "Tenorszaxofon", "sax", "#ffd659", "#b5651d"),
    ("trumpet", "Trombita", "trumpet", "#ffd659", "#e09f3e"),
    ("violin", "Hegedű", "violin", "#a65e2a", "#3a1e10"),
    ("harmonica", "Szájharmonika", "harmonica", "#d9e3f0", "#4cc9f0"),
    ("accordion", "Harmonika", "accordion", "#d90429", "#fff5d8"),
    ("dj_mixer", "DJ-keverőpult", "dj", "#4cc9f0", "#161123"),
    ("drum_machine", "Dobgép", "drum_machine", "#ff6b35", "#262b3b"),
    ("sampler_pad", "Elektronikus sampler", "sampler", "#c77dff", "#161123"),
]


def norm_key(text):
    s = unicodedata.normalize("NFD", str(text or "").lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]+", " ", s).strip()


def slugify(text):
    s = unicodedata.normalize("NFD", str(text or "").lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-") or "item"


def hex_rgba(h, a=255):
    h = h.lstrip("#")
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)


class DualSurface:
    """Draws exact thick-outline 2D cartoon vector primitives into BOTH Pillow RGBA and SVG."""

    def __init__(self, width, height, scale=3):
        self.w = width
        self.h = height
        self.s = scale
        self.img = Image.new("RGBA", (width * scale, height * scale), (0, 0, 0, 0))
        self.draw = ImageDraw.Draw(self.img)
        self.groups = {}
        self.cur_group = "root"

    def group(self, gid):
        self.cur_group = gid
        self.groups.setdefault(gid, [])

    def _emit(self, tag):
        self.groups.setdefault(self.cur_group, []).append(tag)

    def ellipse(self, cx, cy, rx, ry, fill, stroke=INK, sw=4):
        s = self.s
        x0, y0, x1, y1 = (cx - rx) * s, (cy - ry) * s, (cx + rx) * s, (cy + ry) * s
        fc = hex_rgba(fill) if fill else None
        sc = hex_rgba(stroke) if stroke and sw > 0 else None
        self.draw.ellipse([x0, y0, x1, y1], fill=fc, outline=sc, width=int(round(sw * s)) if sc else 0)
        f_attr = fill if fill else "none"
        s_attr = f' stroke="{stroke}" stroke-width="{sw}"' if sc else ""
        self._emit(f'<ellipse cx="{cx:.1f}" cy="{cy:.1f}" rx="{rx:.1f}" ry="{ry:.1f}" fill="{f_attr}"{s_attr}/>')

    def rrect(self, x, y, w, h, r, fill, stroke=INK, sw=4):
        s = self.s
        fc = hex_rgba(fill) if fill else None
        sc = hex_rgba(stroke) if stroke and sw > 0 else None
        self.draw.rounded_rectangle([x * s, y * s, (x + w) * s, (y + h) * s], radius=int(round(r * s)), fill=fc, outline=sc, width=int(round(sw * s)) if sc else 0)
        f_attr = fill if fill else "none"
        s_attr = f' stroke="{stroke}" stroke-width="{sw}"' if sc else ""
        self._emit(f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{r:.1f}" fill="{f_attr}"{s_attr}/>')

    def poly(self, pts, fill, stroke=INK, sw=4):
        s = self.s
        spts = [(x * s, y * s) for x, y in pts]
        fc = hex_rgba(fill) if fill else None
        sc = hex_rgba(stroke) if stroke and sw > 0 else None
        self.draw.polygon(spts, fill=fc)
        if sc:
            self.draw.line(spts + [spts[0]], fill=sc, width=int(round(sw * s)), joint="curve")
        p_str = " ".join(f"{x:.1f},{y:.1f}" for x, y in pts)
        f_attr = fill if fill else "none"
        s_attr = f' stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round"' if sc else ""
        self._emit(f'<polygon points="{p_str}" fill="{f_attr}"{s_attr}/>')

    def line(self, pts, color, w=5):
        s = self.s
        spts = [(x * s, y * s) for x, y in pts]
        self.draw.line(spts, fill=hex_rgba(color), width=int(round(w * s)), joint="curve")
        r = (w * s) / 2.0
        for px, py in spts:
            self.draw.ellipse([px - r, py - r, px + r, py + r], fill=hex_rgba(color))
        p_str = " ".join(f"{x:.1f},{y:.1f}" for x, y in pts)
        self._emit(f'<polyline points="{p_str}" fill="none" stroke="{color}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>')

    def text_oli(self, cx, cy, size):
        # Minimal crisp vector-style letters for 'oli' on drumhead without font dependency
        # 'o'
        self.ellipse(cx - 14, cy, 7, 9, None, "#fa604e", 4)
        # 'l'
        self.line([(cx + 1, cy - 11), (cx + 1, cy + 9)], "#fa604e", 4.5)
        # 'i'
        self.line([(cx + 12, cy - 4), (cx + 12, cy + 9)], "#fa604e", 4.5)
        self.ellipse(cx + 12, cy - 10, 2.6, 2.6, "#fa604e", None, 0)

    def to_svg(self, extra_refs=""):
        chunks = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {self.w} {self.h}" width="{self.w}" height="{self.h}">']
        for gid, tags in self.groups.items():
            if not tags:
                continue
            chunks.append(f'  <g id="{gid}">')
            for t in tags:
                chunks.append(f"    {t}")
            chunks.append("  </g>")
        if extra_refs:
            chunks.append(extra_refs)
        chunks.append("</svg>")
        return "\n".join(chunks)

    def save_webp(self, path_512, path_1024=None):
        os.makedirs(os.path.dirname(path_512), exist_ok=True)
        im512 = self.img.resize((self.w, self.h), Image.LANCZOS)
        im512.save(path_512, "WEBP", quality=86, method=3)
        if path_1024:
            im1024 = self.img.resize((self.w * 2, self.h * 2), Image.LANCZOS)
            im1024.save(path_1024, "WEBP", quality=85, method=3)


def draw_instrument_shape(surf, spec, ox, oy):
    iid, label, kind, c1, c2 = spec
    surf.group("instrument_" + iid)
    if kind in ("guitar", "acoustic", "bass"):
        # Tilted body + neck
        if iid == "elec_v":
            surf.poly([(ox - 42, oy + 42), (ox + 10, oy + 12), (ox - 10, oy - 36), (ox - 54, oy + 14)], c1, INK, 4.5)
        elif iid == "elec_sg":
            surf.ellipse(ox - 20, oy + 12, 34, 26, c1, INK, 4.5)
            surf.poly([(ox - 46, oy - 4), (ox - 24, oy - 22), (ox - 12, oy + 2)], c1, INK, 3.5)
            surf.ellipse(ox - 18, oy + 12, 16, 12, c2, INK, 2.5)
        else:
            surf.ellipse(ox - 22, oy + 12, 38 if kind != "acoustic" else 42, 30 if kind != "acoustic" else 34, c1, INK, 4.5)
            if kind == "acoustic":
                surf.ellipse(ox - 16, oy + 12, 12, 12, INK, c2, 2.5)
            else:
                surf.ellipse(ox - 18, oy + 12, 17, 13, c2, INK, 2.5)
        # Neck + headstock
        surf.line([(ox - 12, oy + 10), (ox + 82, oy - 40)], INK, 13 if kind != "bass" else 14)
        surf.line([(ox - 12, oy + 10), (ox + 82, oy - 40)], "#cc8048", 5.5)
        surf.ellipse(ox + 86, oy - 42, 14 if kind != "bass" else 17, 8, c1, INK, 3.5)
    elif kind == "upright":
        surf.ellipse(ox, oy + 22, 36, 56, c1, INK, 4.5)
        surf.ellipse(ox, oy - 12, 26, 36, c1, INK, 4.5)
        surf.line([(ox, oy - 44), (ox, oy - 102)], INK, 12)
        surf.line([(ox, oy - 44), (ox, oy - 102)], "#5e3018", 5)
        surf.line([(ox, oy + 76), (ox, oy + 98)], "#d9e3f0", 4.5)
    elif kind == "drums":
        surf.ellipse(ox, oy + 20, 56, 54, CREAM, INK, 4.5)
        surf.ellipse(ox, oy + 20, 48, 46, INK, None, 0)
        surf.text_oli(ox, oy + 20, 22)
        for j in (-1, 1):
            surf.line([(ox + j * 66, oy - 36), (ox + j * 66, oy + 52)], CREAM, 4)
            surf.ellipse(ox + j * 66, oy - 37, 28, 6, "#ffd659", INK, 3)
        if iid == "drum_metal":
            for j in (-1, 1):
                surf.ellipse(ox + j * 56, oy + 28, 22, 20, c1, INK, 3.5)
    elif kind in ("synth", "keyboard", "piano"):
        w = 132 if kind == "piano" else 116
        surf.rrect(ox - w / 2, oy - 20, w, 26, 6, c1, INK, 4.5)
        surf.rrect(ox - w / 2 + 8, oy - 14, w - 16, 12, 3, CREAM, INK, 2)
        for j in (-1, 1):
            surf.line([(ox + j * (w * 0.36), oy + 6), (ox + j * (w * 0.36), oy + 66)], "#a79ab8", 6)
    elif kind == "keytar":
        surf.poly([(ox - 48, oy + 12), (ox + 66, oy - 26), (ox + 72, oy - 8), (ox - 40, oy + 32)], c1, INK, 4)
        surf.line([(ox - 24, oy + 16), (ox + 48, oy - 10)], CREAM, 7)
    elif kind == "mic":
        surf.ellipse(ox, oy + 72, 22, 6, "#6f778c", INK, 3)
        surf.line([(ox, oy + 72), (ox, oy - 48), (ox - 16, oy - 56)], "#a79ab8", 5)
        surf.ellipse(ox - 16, oy - 56, 11, 9, c2, INK, 3)
    elif kind == "mic_hand":
        surf.line([(ox, oy + 22), (ox, oy - 12)], "#262b3b", 9)
        surf.ellipse(ox, oy - 18, 11, 11, c1, INK, 3.5)
    elif kind == "sax":
        surf.line([(ox - 12, oy - 42), (ox + 10, oy + 22), (ox + 26, oy + 6)], c1, 11)
        surf.ellipse(ox + 28, oy + 2, 13, 10, c1, INK, 3.5)
    elif kind == "trumpet":
        surf.line([(ox - 34, oy), (ox + 28, oy)], c1, 8)
        surf.poly([(ox + 24, oy - 4), (ox + 46, oy - 15), (ox + 46, oy + 15), (ox + 24, oy + 4)], c1, INK, 3.5)
    elif kind == "violin":
        surf.ellipse(ox - 8, oy + 8, 22, 16, c1, INK, 4)
        surf.line([(ox + 6, oy + 2), (ox + 56, oy - 22)], c2, 8)
        surf.line([(ox - 22, oy - 24), (ox + 24, oy + 28)], CREAM, 3)
    elif kind == "harmonica":
        surf.rrect(ox - 24, oy - 9, 48, 18, 4, c1, INK, 3.5)
        surf.rrect(ox - 16, oy - 4, 32, 8, 2, c2, INK, 2)
    elif kind == "accordion":
        surf.rrect(ox - 38, oy - 24, 20, 48, 4, c1, INK, 3.5)
        surf.rrect(ox - 18, oy - 20, 36, 40, 2, CREAM, INK, 3)
        surf.rrect(ox + 18, oy - 24, 20, 48, 4, c1, INK, 3.5)
    elif kind in ("dj", "drum_machine", "sampler"):
        surf.rrect(ox - 62, oy - 18, 124, 32, 6, "#202433", INK, 4)
        if kind == "dj":
            for j in (-1, 1):
                surf.ellipse(ox + j * 32, oy - 2, 18, 12, c1, INK, 3)
        else:
            for k in range(4):
                surf.rrect(ox - 46 + k * 24, oy - 10, 16, 14, 3, c1 if k % 2 == 0 else "#ffd659", INK, 2.5)
        surf.line([(ox - 44, oy + 14), (ox - 44, oy + 68)], "#a79ab8", 6)
        surf.line([(ox + 44, oy + 14), (ox + 44, oy + 68)], "#a79ab8", 6)


def generate_instruments():
    os.makedirs(INST_DIR, exist_ok=True)
    catalog = {}
    for spec in INSTRUMENT_SPECS:
        iid, label, kind, c1, c2 = spec
        surf = DualSurface(240, 240, scale=2)
        draw_instrument_shape(surf, spec, 120, 120)
        svg_path = os.path.join(INST_DIR, f"{iid}.svg")
        w512 = os.path.join(INST_DIR, f"{iid}.webp")
        w1024 = os.path.join(INST_DIR, f"{iid}_hd.webp")
        with open(svg_path, "w", encoding="utf-8") as f:
            f.write(surf.to_svg())
        surf.save_webp(w512, w1024)
        catalog[iid] = {
            "id": iid,
            "label": label,
            "kind": kind,
            "svg": f"instruments/{iid}.svg",
            "webp": f"instruments/{iid}.webp",
            "webpHd": f"instruments/{iid}_hd.webp",
            "pivot": [120, 120],
        }
    with open(os.path.join(INST_DIR, "instruments.json"), "w", encoding="utf-8") as f:
        json.dump({"version": 1, "count": len(catalog), "instruments": catalog}, f, ensure_ascii=False, indent=2)
    return catalog


def generate_animations_and_backgrounds():
    os.makedirs(ANIM_DIR, exist_ok=True)
    os.makedirs(BG_DIR, exist_ok=True)
    anim_doc = {
        "version": 1,
        "realtime": True,
        "prerenderedVideo": False,
        "moveCountTarget": 315,
        "supportedAnimations": [
            {"id": "guitar_play", "label": "Gitározás", "roles": ["lead_guitar", "rhythm_guitar", "guitar_vocals", "acoustic_guitar"]},
            {"id": "bass_play", "label": "Basszusgitározás", "roles": ["bass", "bass_vocals", "upright_bass"]},
            {"id": "drums_play", "label": "Dobolás", "roles": ["drums", "percussion"]},
            {"id": "sing_mouth", "label": "Éneklés és szájmozgás", "roles": ["lead_vocals", "backing_vocals", "guitar_vocals", "bass_vocals", "key_vocals", "mc"]},
            {"id": "keys_play", "label": "Billentyűzés", "roles": ["keyboards", "piano", "synth", "keytar"]},
            {"id": "headbang", "label": "Fejrázás", "roles": ["all"]},
            {"id": "long_hair_flow", "label": "Hosszú haj lobogása", "layer": "long_hair", "physics": "spring_pendulum"},
            {"id": "jump", "label": "Ugrálás", "roles": ["all"]},
            {"id": "dance", "label": "Táncolás", "roles": ["all"]},
            {"id": "stage_striding", "label": "Jobbra-balra mozgás", "roles": ["all"]},
            {"id": "kneel_guitar", "label": "Térdelve gitározás", "roles": ["lead_guitar", "rhythm_guitar", "guitar_vocals"]},
            {"id": "flip", "label": "Szaltó", "roles": ["all"]},
            {"id": "crowd_dive", "label": "Közönségbe ugrás", "roles": ["lead_vocals", "guitar_vocals"]},
            {"id": "random_humor", "label": "Véletlenszerű humoros színpadi mozgások", "roles": ["all"]},
        ],
    }
    with open(os.path.join(ANIM_DIR, "animations.json"), "w", encoding="utf-8") as f:
        json.dump(anim_doc, f, ensure_ascii=False, indent=2)

    bg_doc = {
        "version": 1,
        "maxChangeIntervalSongs": 3,
        "studio": {"id": "giraffe_radio_studio", "neonSign": "GIRAFFE LIVE STAGE RADIO"},
        "stages": {
            "rock": {"file": "stage_bg.jpg", "genres": ["hard_rock", "heavy_metal", "thrash_metal", "black_metal", "punk", "grunge"]},
            "electro": {"file": "stage_bg_electro.jpg", "genres": ["techno", "trance", "dnb", "synthpop", "disco"]},
            "club": {"file": "stage_bg_club.jpg", "genres": ["jazz", "blues", "classical", "acoustic", "country", "rock_and_roll"]},
            "fest": {"file": "stage_bg_fest.jpg", "genres": ["pop", "reggae", "latin", "hiphop", "hungarian_folk", "mulatos", "ska"]},
        },
    }
    with open(os.path.join(BG_DIR, "backgrounds.json"), "w", encoding="utf-8") as f:
        json.dump(bg_doc, f, ensure_ascii=False, indent=2)


def choose_instrument_id(member, bucket, seed_int):
    role = member.get("primaryRole", "lead_vocals")
    inst_text = " ".join(member.get("instruments") or []).lower()
    if role in ("lead_guitar", "rhythm_guitar", "guitar_vocals"):
        if "acoustic" in inst_text:
            return "acoustic_dread"
        if bucket == "heavy_thrash_metal":
            return ["elec_v", "elec_lp", "elec_sg"][seed_int % 3]
        if bucket == "punk_rock":
            return ["elec_lp", "elec_tele", "elec_strat"][seed_int % 3]
        return ["elec_strat", "elec_lp", "elec_sg", "elec_tele"][seed_int % 4]
    if role == "acoustic_guitar":
        return "acoustic_folk" if bucket == "hungarian_rock_punk" else "acoustic_dread"
    if role in ("bass", "bass_vocals"):
        if bucket in ("heavy_thrash_metal", "hard_rock"):
            return ["bass_rick", "bass_p"][seed_int % 2]
        return ["bass_p", "bass_jazz"][seed_int % 2]
    if role == "upright_bass":
        return "bass_upright"
    if role in ("drums", "percussion"):
        return "drum_metal" if bucket == "heavy_thrash_metal" else "drum_kit"
    if role == "synth":
        return "synth_retro"
    if role in ("keyboards", "key_vocals"):
        return "synth_retro" if bucket == "electronic_synthpop" else "keyboard_stage"
    if role == "piano":
        return "piano_grand"
    if role == "keytar":
        return "keytar"
    if role == "dj":
        return "drum_machine" if seed_int % 3 == 0 else "dj_mixer"
    if role == "sax":
        return "sax_tenor"
    if role == "trumpet":
        return "trumpet"
    if role == "violin":
        return "violin"
    if role == "harmonica":
        return "harmonica"
    if role == "accordion":
        return "accordion"
    return "mic_handheld" if bucket == "punk_rock" and seed_int % 2 else "mic_stand"


def build_trait_profile(band, member):
    key = f"{band['id']}|{member['name']}|{member.get('primaryRole','')}"
    digest = hashlib.sha256(key.encode("utf-8")).digest()
    s = [b for b in digest]
    bucket = band["bucket"]
    nkey = norm_key(member["name"])

    hair_pool = ["long", "curly", "short", "spiky"]
    if bucket == "heavy_thrash_metal":
        hair_pool = ["long", "long", "spiky", "bald", "curly"]
    elif bucket == "punk_rock":
        hair_pool = ["mohawk", "spiky", "short", "long"]
    elif bucket == "electronic_synthpop":
        hair_pool = ["slick", "short", "spiky", "curly", "bald"]
    elif bucket == "classic_rock":
        hair_pool = ["long", "curly", "slick", "short"]
    elif bucket == "hungarian_rock_punk":
        hair_pool = ["long", "short", "mohawk", "spiky", "curly"]

    hair = hair_pool[s[0] % len(hair_pool)]
    hcol = HAIR_PUNK[s[1] % len(HAIR_PUNK)] if (bucket == "punk_rock" and s[2] % 2 == 0) else HAIR_NATURAL[s[1] % len(HAIR_NATURAL)]
    outfit_pool = {
        "hard_rock": ["leather", "denim", "vest"],
        "heavy_thrash_metal": ["leather", "tee", "denim"],
        "punk_rock": ["leather", "tee", "vest"],
        "alt_grunge": ["plaid", "tee", "hoodie"],
        "classic_rock": ["suit", "vest", "tee"],
        "electronic_synthpop": ["suit", "leather", "hoodie"],
        "hungarian_rock_punk": ["leather", "denim", "tee"],
    }[bucket]
    outfit = outfit_pool[s[3] % len(outfit_pool)]
    shirt_palette = ["#1d1c26", "#992b3a", "#2b2d42", "#fa604e", "#47d3bb", "#f5ba40", "#a088ff", "#3d5a80"]
    if bucket in ("heavy_thrash_metal", "punk_rock"):
        shirt_palette = ["#16151f", "#262333", "#8d0801", "#201e2b", "#2d2a3d"]
    shirt = shirt_palette[s[4] % len(shirt_palette)]
    pants = ["#14131c", "#1c2436", "#2c4c7e", "#1a1a24"][s[5] % 4]
    hat = ["none", "none", "none", "cap", "beanie", "bandana", "hat"][s[6] % 7]
    glasses = ["none", "none", "shades", "round", "visor" if bucket == "electronic_synthpop" else "none"][s[7] % 5]
    beard = ["none", "none", "mustache", "goatee", "beard"][s[8] % 5]
    skin = SKIN_PALETTE[s[9] % len(SKIN_PALETTE)]
    long_hair = hair in ("long", "curly")

    prof = {
        "skin": skin,
        "hair": hair,
        "hairColor": hcol,
        "longHair": long_hair,
        "outfit": outfit,
        "shirtColor": shirt,
        "pantsColor": pants,
        "hat": hat,
        "glasses": glasses,
        "beard": beard,
        "acc": "studs" if (bucket in ("heavy_thrash_metal", "punk_rock") and s[10] % 2 == 0) else ("tattoo" if s[10] % 3 == 0 else "none"),
        "inst": choose_instrument_id(member, bucket, s[11]),
        "scaleH": 0.94 + (s[12] % 13) * 0.01,
    }
    if nkey in ICONIC_PRESETS:
        prof.update(ICONIC_PRESETS[nkey])
    return prof


def draw_character_layers(surf, prof, ox, oy, split_atlas=False, char_scale=1.0):
    """
    Draws all 13 modular cartoon character parts onto DualSurface.
    If split_atlas=False: draws assembled 280x512 standing character (scaled by char_scale).
    If split_atlas=True: packs each modular part cleanly in its own 512x512 atlas cell.
    """
    skin = prof["skin"]
    hcol = prof["hairColor"]
    shirt = prof["shirtColor"]
    pants = prof["pantsColor"]
    hair = prof["hair"]
    outfit = prof["outfit"]
    hat = prof["hat"]
    glasses = prof["glasses"]
    beard = prof["beard"]
    acc = prof["acc"]

    # Atlas cells in 512x512 power-of-2 grid (zero clipping or overlap)
    ATLAS = {
        "hair": (70, 96),
        "head": (210, 82),
        "accessories": (350, 96),
        "eyes": (466, 45),
        "mouth": (466, 125),
        "long_hair": (75, 192),
        "torso": (210, 238),
        "l_arm_up": (306, 186),
        "l_arm_low": (356, 186),
        "r_arm_up": (294, 262),
        "r_arm_low": (364, 262),
        "l_leg": (60, 360),
        "r_leg": (150, 360),
    }

    cs = 1.0 if split_atlas else char_scale

    def sc(v):
        return v * cs

    def pt(layer, dx, dy):
        if split_atlas:
            cx, cy = ATLAS[layer]
            return cx + dx, cy + dy
        return ox + dx * cs, oy + dy * cs

    # 1. Back long hair layer (skipped for full helmets)
    surf.group("layer_long_hair")
    if hat not in ("helmet_silver", "helmet_gold") and (prof.get("longHair") or hair in ("long", "curly")):
        hx, hy = pt("long_hair", 0, -96 if not split_atlas else 0)
        for j in (-1, 1):
            for k in range(3):
                surf.line(
                    [
                        (hx + sc(j * (30 + k * 7)), hy - sc(10)),
                        (hx + sc(j * (42 + k * 8)), hy + sc(26)),
                        (hx + sc(j * (46 + k * 9)), hy + sc(58 + k * 5)),
                    ],
                    hcol,
                    sc(14),
                )

    # 2. Legs
    for lname, side in [("l_leg", -1), ("r_leg", 1)]:
        surf.group(f"layer_{lname}")
        lx, ly = pt(lname, side * 20 if not split_atlas else 0, 56 if not split_atlas else 0)
        surf.line([(lx, ly), (lx + sc(side * 4), ly + sc(42)), (lx + sc(side * 8), ly + sc(78))], INK, sc(22))
        surf.line([(lx, ly), (lx + sc(side * 4), ly + sc(40)), (lx + sc(side * 6), ly + sc(72))], pants, sc(14))
        surf.ellipse(lx + sc(side * 14), ly + sc(82), sc(16), sc(9), INK, INK, sc(3))
        surf.line([(lx + sc(side * 10), ly + sc(79)), (lx + sc(side * 20), ly + sc(79))], CREAM, sc(3))

    # 3. Torso
    surf.group("layer_torso")
    tx, ty = pt("torso", 0, 8 if not split_atlas else 0)
    surf.ellipse(tx, ty, sc(46), sc(58), INK, INK, sc(3))
    surf.ellipse(tx, ty, sc(41), sc(52), shirt, None, 0)
    if outfit == "leather":
        surf.poly([(tx - sc(20), ty - sc(42)), (tx, ty + sc(6)), (tx + sc(20), ty - sc(42))], INK, INK, sc(2))
        surf.line([(tx - sc(16), ty - sc(28)), (tx - sc(6), ty - sc(14))], "#a79ab8", sc(3))
        surf.line([(tx + sc(16), ty - sc(28)), (tx + sc(6), ty - sc(14))], "#a79ab8", sc(3))
    elif outfit == "plaid":
        for k in (-18, 0, 18):
            surf.line([(tx + sc(k), ty - sc(44)), (tx + sc(k), ty + sc(44))], "#16112344", sc(3))
        surf.line([(tx - sc(34), ty), (tx + sc(34), ty)], "#16112344", sc(3))
    elif outfit == "suit":
        surf.poly([(tx - sc(14), ty - sc(44)), (tx, ty + sc(4)), (tx + sc(14), ty - sc(44))], CREAM, INK, sc(2))
    if acc == "studs":
        for k in range(-2, 3):
            surf.ellipse(tx + sc(k * 11), ty + sc(32), sc(3), sc(3), "#d9e3f0", INK, sc(1))

    # 4. Arms (Left / Right upper & lower)
    for aname, side in [("l_arm", -1), ("r_arm", 1)]:
        surf.group(f"layer_{aname}_up")
        ux, uy = pt(f"{aname}_up", side * 34 if not split_atlas else 0, -24 if not split_atlas else 0)
        surf.line([(ux, uy), (ux + sc(side * 20), uy + sc(24))], INK, sc(19))
        surf.line([(ux, uy), (ux + sc(side * 20), uy + sc(24))], shirt, sc(12))

        surf.group(f"layer_{aname}_low")
        fx, fy = pt(f"{aname}_low", side * 54 if not split_atlas else 0, 0 if not split_atlas else 0)
        arm_col = skin if outfit in ("tee", "vest") else shirt
        surf.line([(fx, fy), (fx - sc(side * 12), fy + sc(26))], INK, sc(18))
        surf.line([(fx, fy), (fx - sc(side * 12), fy + sc(26))], arm_col, sc(11))
        if acc == "tattoo" and outfit in ("tee", "vest"):
            surf.line([(fx - sc(side * 4), fy + sc(8)), (fx - sc(side * 8), fy + sc(16))], "#2f4858", sc(5))
        surf.ellipse(fx - sc(side * 12), fy + sc(26), sc(11), sc(11), skin, INK, sc(3))

    # 5. Head
    surf.group("layer_head")
    hx, hy = pt("head", 0, -96 if not split_atlas else 0)
    surf.ellipse(hx, hy, sc(58), sc(54), INK, INK, sc(3))
    surf.ellipse(hx, hy, sc(53), sc(49), skin, None, 0)
    if beard == "mustache":
        surf.line([(hx - sc(18), hy + sc(20)), (hx - sc(6), hy + sc(15)), (hx + sc(6), hy + sc(15)), (hx + sc(18), hy + sc(20))], hcol, sc(7))
    elif beard == "goatee":
        surf.ellipse(hx, hy + sc(35), sc(14), sc(12), hcol, INK, sc(2))
    elif beard == "beard":
        surf.ellipse(hx, hy + sc(34), sc(36), sc(24), hcol, INK, sc(3))
        surf.ellipse(hx, hy + sc(22), sc(22), sc(11), skin, None, 0)
    elif beard == "chops":
        for j in (-1, 1):
            surf.ellipse(hx + sc(j * 28), hy + sc(24), sc(13), sc(18), hcol, INK, sc(2.5))
            surf.line([(hx - sc(16), hy + sc(18)), (hx + sc(16), hy + sc(18))], hcol, sc(6))

    # 6. Hair (top/front - smooth rounded shapes)
    surf.group("layer_hair")
    if hat not in ("helmet_silver", "helmet_gold") and hair != "none":
        rx, ry = pt("hair", 0, -96 if not split_atlas else 0)
        if hair == "mohawk":
            surf.poly([(rx - sc(14), ry - sc(42)), (rx - sc(22), ry - sc(92)), (rx, ry - sc(68)), (rx + sc(18), ry - sc(94)), (rx + sc(16), ry - sc(42))], hcol, INK, sc(3.5))
        elif hair == "spiky":
            surf.poly([(rx - sc(46), ry - sc(12)), (rx - sc(62), ry - sc(52)), (rx - sc(26), ry - sc(42)), (rx - sc(18), ry - sc(78)), (rx, ry - sc(52)), (rx + sc(22), ry - sc(82)), (rx + sc(36), ry - sc(44)), (rx + sc(60), ry - sc(48)), (rx + sc(46), ry - sc(12))], hcol, INK, sc(3.5))
        elif hair == "curly":
            for k in range(7):
                ang = k * 0.48 - 0.15
                surf.ellipse(rx - sc(46 * math.cos(ang)), ry - sc(36 + 24 * math.sin(ang)), sc(18), sc(17), hcol, INK, sc(3))
        elif hair == "slick":
            surf.ellipse(rx, ry - sc(38), sc(50), sc(20), hcol, INK, sc(3.5))
            surf.ellipse(rx + sc(16), ry - sc(48), sc(22), sc(11), hcol, INK, sc(2.5))
        elif hair == "short":
            surf.ellipse(rx, ry - sc(34), sc(48), sc(22), hcol, INK, sc(3.5))
        elif hair == "long":
            surf.ellipse(rx, ry - sc(34), sc(52), sc(24), hcol, INK, sc(3.5))
            surf.poly([(rx - sc(48), ry - sc(16)), (rx - sc(14), ry - sc(44)), (rx, ry - sc(24)), (rx + sc(14), ry - sc(44)), (rx + sc(48), ry - sc(16)), (rx + sc(42), ry - sc(38)), (rx - sc(42), ry - sc(38))], hcol, None, 0)

    # 7. Eyes (+ expressive brows & glasses)
    surf.group("layer_eyes")
    ex, ey = pt("eyes", 0, -96 if not split_atlas else 0)
    for j in (-1, 1):
        surf.ellipse(ex + sc(j * 18), ey - sc(2), sc(16), sc(18), CREAM, INK, sc(3))
        surf.ellipse(ex + sc(j * 16), ey - sc(1), sc(5), sc(7), INK, None, 0)
        surf.line([(ex + sc(j * 8), ey - sc(22)), (ex + sc(j * 26), ey - sc(24))], INK, sc(3.5))
    if glasses == "shades":
        surf.line([(ex - sc(44), ey - sc(8)), (ex + sc(44), ey - sc(8))], INK, sc(7))
        for j in (-1, 1):
            surf.ellipse(ex + sc(j * 20), ey - sc(1), sc(20), sc(13), INK, INK, sc(2))
    elif glasses == "round":
        surf.line([(ex - sc(40), ey - sc(3)), (ex + sc(40), ey - sc(3))], INK, sc(4))
        for j in (-1, 1):
            surf.ellipse(ex + sc(j * 19), ey - sc(2), sc(18), sc(16), None, "#a79ab8", sc(3.5))
    elif glasses == "visor":
        surf.rrect(ex - sc(44), ey - sc(12), sc(88), sc(22), sc(8), "#4cc9f0", INK, sc(4))

    # 8. Mouth (animatable open/close)
    surf.group("layer_mouth")
    mx, my = pt("mouth", 0, -64 if not split_atlas else 0)
    surf.ellipse(mx, my, sc(12), sc(6), INK, INK, sc(2))
    surf.ellipse(mx, my + sc(2), sc(7), sc(3), "#fa604e", None, 0)

    # 9. Accessories / Hats / Helmets
    surf.group("layer_accessories")
    ax, ay = pt("accessories", 0, -138 if not split_atlas else 0)
    if hat == "tophat":
        surf.rrect(ax - sc(32), ay - sc(46), sc(64), sc(46), sc(6), INK, INK, sc(3))
        surf.rrect(ax - sc(32), ay - sc(14), sc(64), sc(10), sc(2), "#d90429", None, 0)
        surf.ellipse(ax, ay - sc(2), sc(54), sc(10), INK, INK, sc(3))
    elif hat == "cap":
        surf.ellipse(ax, ay + sc(4), sc(46), sc(22), shirt, INK, sc(3.5))
        surf.rrect(ax - sc(12), ay + sc(10), sc(56), sc(10), sc(4), INK, INK, sc(2))
    elif hat == "cowboy":
        surf.poly([(ax - sc(28), ay + sc(4)), (ax - sc(18), ay - sc(32)), (ax, ay - sc(24)), (ax + sc(18), ay - sc(32)), (ax + sc(28), ay + sc(4))], "#4a2c1d", INK, sc(3.5))
        surf.ellipse(ax, ay + sc(6), sc(60), sc(11), "#4a2c1d", INK, sc(3.5))
    elif hat == "bandana":
        surf.rrect(ax - sc(48), ay + sc(6), sc(96), sc(16), sc(6), "#d90429", INK, sc(3))
    elif hat == "hat":
        surf.rrect(ax - sc(34), ay - sc(26), sc(68), sc(30), sc(8), "#262838", INK, sc(3))
        surf.ellipse(ax, ay + sc(4), sc(52), sc(9), "#262838", INK, sc(3))
    elif hat == "beanie":
        surf.ellipse(ax, ay - sc(2), sc(48), sc(28), "#f5ba40", INK, sc(3.5))
    elif hat in ("helmet_silver", "helmet_gold"):
        h_c = "#d9e3f0" if hat == "helmet_silver" else "#ffd659"
        hy_off = 38 if not split_atlas else 0
        surf.ellipse(ax, ay + sc(hy_off), sc(58), sc(52), h_c, INK, sc(4))
        surf.rrect(ax - sc(44), ay + sc(hy_off - 12), sc(88), sc(22), sc(9), "#161123", "#4cc9f0", sc(3))

    if not split_atlas:
        return {}

    return {
        "atlasWidth": 512,
        "atlasHeight": 512,
        "layers": {
            "hair": {"rect": [0, 0, 140, 160], "pivot": [70, 96]},
            "head": {"rect": [140, 0, 140, 160], "pivot": [210, 82]},
            "accessories": {"rect": [280, 0, 140, 160], "pivot": [350, 96]},
            "eyes": {"rect": [420, 0, 92, 90], "pivot": [466, 45]},
            "mouth": {"rect": [420, 90, 92, 70], "pivot": [466, 125]},
            "long_hair": {"rect": [0, 164, 150, 150], "pivot": [75, 192]},
            "torso": {"rect": [150, 164, 120, 150], "pivot": [210, 238]},
            "l_arm_up": {"rect": [270, 164, 60, 75], "pivot": [306, 186]},
            "l_arm_low": {"rect": [330, 164, 60, 75], "pivot": [356, 186]},
            "r_arm_up": {"rect": [270, 240, 60, 75], "pivot": [294, 262]},
            "r_arm_low": {"rect": [330, 240, 60, 75], "pivot": [364, 262]},
            "l_leg": {"rect": [10, 340, 90, 160], "pivot": [60, 360]},
            "r_leg": {"rect": [110, 340, 90, 160], "pivot": [150, 360]},
        },
        "joints": {
            "neck": [0, -52],
            "lShoulder": [-34, -24],
            "rShoulder": [34, -24],
            "lHip": [-20, 48],
            "rHip": [20, 48],
            "hairNape": [0, -64],
            "mouthOffset": [0, 32],
        },
    }


def generate_band_pack(band, inst_catalog):
    slug = band["id"]
    bdir = os.path.join(BANDS_DIR, slug)
    cdir = os.path.join(bdir, "characters")
    os.makedirs(cdir, exist_ok=True)
    bjson_path = os.path.join(bdir, "band.json")

    bucket = band["bucket"]
    style_id, bg_file, light_preset = BUCKET_STYLE.get(bucket, BUCKET_STYLE["hard_rock"])
    members_meta = []
    n_members = len(band["members"])

    for idx, m in enumerate(band["members"]):
        mslug = slugify(m["name"])
        # Ensure unique char slug inside band
        if any(x["slug"] == mslug for x in members_meta):
            mslug = f"{mslug}-{idx + 1}"

        svg_path = os.path.join(cdir, f"{mslug}.svg")
        webp512 = os.path.join(cdir, f"{mslug}.webp")
        webp1024 = os.path.join(cdir, f"{mslug}_hd.webp")
        parts_webp = os.path.join(cdir, f"{mslug}_parts.webp")
        rig_path = os.path.join(cdir, f"{mslug}.rig.json")

        prof = build_trait_profile(band, m)
        inst_id = prof["inst"]
        already_done = all(os.path.exists(p) and os.path.getsize(p) > 200 for p in (svg_path, webp512, webp1024, parts_webp, rig_path))

        if not already_done:
            # 1) Assembled modular SVG + 512px & 1024px transparent WebPs (full vertical frame)
            assembled = DualSurface(280, 512, scale=2)
            draw_character_layers(assembled, prof, 140, 298, split_atlas=False, char_scale=1.34)
            extra = f'  <g id="layer_instrument" data-instrument="{inst_id}" data-anchor="140,372"/>'
            with open(svg_path, "w", encoding="utf-8") as f:
                f.write(assembled.to_svg(extra))
            assembled.save_webp(webp512, webp1024)

            # 2) Modular parts sprite sheet + rig pivots
            atlas_surf = DualSurface(512, 512, scale=1)
            rig_meta = draw_character_layers(atlas_surf, prof, 0, 0, split_atlas=True)
            atlas_surf.save_webp(parts_webp)
            rig_meta["instrument"] = inst_id
            rig_meta["instrumentMeta"] = inst_catalog.get(inst_id, {})
            rig_meta["traits"] = prof
            with open(rig_path, "w", encoding="utf-8") as f:
                json.dump(rig_meta, f, ensure_ascii=False, separators=(",", ":"))

        # Stage slot position (1..12 symmetric stage layout)
        role = m.get("primaryRole", "lead_vocals")
        is_back = role in ("drums", "percussion", "keyboards", "piano", "synth", "dj")
        slot_x = round(450 + ((idx + 0.5) / max(1, n_members) - 0.5) * min(680, max(240, n_members * 105)))
        slot_y = 216 if is_back else 258

        members_meta.append({
            "name": m["name"],
            "slug": mslug,
            "role": role,
            "roles": m.get("roles") or [role],
            "instruments": [inst_id],
            "stagePos": [slot_x, slot_y],
            "files": {
                "svg": f"bands/{slug}/characters/{mslug}.svg",
                "webp": f"bands/{slug}/characters/{mslug}.webp",
                "webpHd": f"bands/{slug}/characters/{mslug}_hd.webp",
                "parts": f"bands/{slug}/characters/{mslug}_parts.webp",
                "rig": f"bands/{slug}/characters/{mslug}.rig.json",
            },
        })

    band_doc = {
        "id": slug,
        "name": band["name"],
        "altNames": band.get("altNames") or [],
        "genre": bucket,
        "styleId": style_id,
        "era": band.get("era") or "klasszikus",
        "country": band.get("country") or "",
        "members": members_meta,
        "animationPreset": {"styleId": style_id, "intensity": 1.1 if "metal" in bucket or "punk" in bucket else 0.9},
        "recommendedBackground": f"backgrounds/{bg_file}",
        "recommendedLighting": light_preset,
        "version": 1,
    }
    with open(bjson_path, "w", encoding="utf-8") as f:
        json.dump(band_doc, f, ensure_ascii=False, indent=2)
    return band_doc


def build_index(generated_docs):
    idx_entries = []
    for doc in generated_docs:
        idx_entries.append({
            "id": doc["id"],
            "n": doc["name"],
            "a": doc["altNames"][:4],
            "g": doc["genre"],
            "s": doc["styleId"],
            "e": doc["era"],
            "p": f"bands/{doc['id']}/band.json",
            "m": len(doc["members"]),
            "v": doc["version"],
        })
    out = {
        "version": 1,
        "count": len(idx_entries),
        "bands": idx_entries,
    }
    with open(INDEX_JSON, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--max-bands", type=int, default=50, help="Total bands to ensure generated in this run (default 50 trial)")
    ap.add_argument("--batch-size", type=int, default=10, help="Progress checkpoint batch size")
    ap.add_argument("--trial-examples-first", action="store_true", default=True, help="Prioritize iconic trial bands first")
    args = ap.parse_args()

    with open(BANDS_1000_JSON, "r", encoding="utf-8") as f:
        data = json.load(f)
    all_bands = data["bands"]

    # Order priority/iconic examples across all 7 genres first for the 50-band trial
    if args.trial_examples_first:
        prio = [b for b in all_bands if b.get("isPriority")]
        rest = [b for b in all_bands if not b.get("isPriority")]
        # Interleave across buckets among priority bands so 50 trial covers all 7 genres!
        by_b = {}
        for b in prio:
            by_b.setdefault(b["bucket"], []).append(b)
        interleaved = []
        while any(by_b.values()):
            for k in list(by_b.keys()):
                if by_b[k]:
                    interleaved.append(by_b[k].pop(0))
        ordered_bands = interleaved + rest
    else:
        ordered_bands = all_bands

    target_bands = ordered_bands[: args.max_bands]

    print("Generating shared reusable instruments & animation/background specs...")
    inst_catalog = generate_instruments()
    generate_animations_and_backgrounds()
    print(f"Instruments ready: {len(inst_catalog)}")

    t0 = time.time()
    generated_docs = []
    for start in range(0, len(target_bands), args.batch_size):
        batch = target_bands[start : start + args.batch_size]
        for b in batch:
            doc = generate_band_pack(b, inst_catalog)
            generated_docs.append(doc)
        elapsed = time.time() - t0
        print(f"  Batch {start//args.batch_size + 1}: {len(generated_docs)}/{len(target_bands)} bands ready ({elapsed:.1f}s)")

    # Include any previously generated bands on disk into bands-index.json too
    seen_ids = {d["id"] for d in generated_docs}
    if os.path.isdir(BANDS_DIR):
        for entry in sorted(os.listdir(BANDS_DIR)):
            if entry in seen_ids:
                continue
            bp = os.path.join(BANDS_DIR, entry, "band.json")
            if os.path.isfile(bp):
                with open(bp, "r", encoding="utf-8") as f:
                    generated_docs.append(json.load(f))

    idx_out = build_index(generated_docs)
    print(f"Done! Bands indexed: {idx_out['count']}, index size: {os.path.getsize(INDEX_JSON)/1024:.1f} KB")


if __name__ == "__main__":
    main()
