#!/usr/bin/env python3
"""Embed native/assets/images/* as base64 data-URI TS modules.

Why this exists: the GitHub push tool used for the native-app branch is
TEXT-ONLY (push-files rejects binary files with "not UTF-8"), so the PNGs
in native/assets/images/ can never reach the branch that way. The redesign
screens require() those PNGs, and Metro fails the CI build with
"Unable to resolve module ../../assets/images/welcome-mosque.png" when
they are missing. Embedding the images as data URIs in .ts files keeps the
real artwork in the APK while staying pushable as text.

Regenerate after changing any source image:
    python3 tools/embed-images.py

Heroes are re-encoded as JPEG quality 82, max 1200 px wide (they render in
~200 px tall cards on a phone, so this is visually identical); avatars stay
PNG (small, flat graphics). Originals are untouched in assets/images/.

To go back to file-based assets once the PNGs are on the branch (e.g.
uploaded via the GitHub web UI), restore the require() calls at the 9
usage sites and delete src/assets-embedded/.
"""

import base64
import io
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
NATIVE = os.path.dirname(HERE)
SRC_DIR = os.path.join(NATIVE, "assets", "images")
OUT_DIR = os.path.join(NATIVE, "src", "assets-embedded")

# name -> (source file relative to assets/images, kind)
IMAGES = {
    "welcome-mosque": ("welcome-mosque.png", "hero"),
    "prayer-hero": ("prayer-hero.png", "hero"),
    "quran-hero": ("quran-hero.png", "hero"),
    "reflection-hero": ("reflection-hero.png", "hero"),
    "study-hero": ("study-hero.png", "hero"),
    "challenge-hero": ("challenge-hero.png", "hero"),
    "avatar-1": ("avatars/avatar-1.png", "avatar"),
    "avatar-2": ("avatars/avatar-2.png", "avatar"),
    "avatar-3": ("avatars/avatar-3.png", "avatar"),
    "avatar-4": ("avatars/avatar-4.png", "avatar"),
}

HEADER = """/**
 * GENERATED — do not edit by hand. Regenerate with: python3 tools/embed-images.py
 * Source: native/assets/images/{src} ({orig_kb} KB).
 * Binary PNGs cannot be pushed with the text-only push tool, so the image is
 * embedded here as a base64 data URI. Use as {{ uri: {const_name} }}.
 */
"""

CONST_NAMES = {name: name.replace("-", "_").upper() + "_URI" for name in IMAGES}


def encode_hero(path: str) -> tuple[str, str]:
    """Re-encode a hero photo as JPEG q82, max 1200 px wide. Returns (mime, b64)."""
    from PIL import Image

    with Image.open(path) as im:
        im = im.convert("RGB")
        if im.width > 1200:
            im = im.resize((1200, round(im.height * 1200 / im.width)), Image.LANCZOS)
        buf = io.BytesIO()
        im.save(buf, "JPEG", quality=82, optimize=True)
        return "image/jpeg", base64.b64encode(buf.getvalue()).decode("ascii")


def encode_png(path: str) -> tuple[str, str]:
    with open(path, "rb") as fh:
        return "image/png", base64.b64encode(fh.read()).decode("ascii")


def main() -> int:
    os.makedirs(OUT_DIR, exist_ok=True)
    total_orig = 0
    total_embedded = 0
    for name, (rel, kind) in sorted(IMAGES.items()):
        src = os.path.join(SRC_DIR, rel)
        orig_kb = os.path.getsize(src) / 1024
        total_orig += orig_kb
        if kind == "hero":
            mime, b64 = encode_hero(src)
        else:
            mime, b64 = encode_png(src)
        out_path = os.path.join(OUT_DIR, name + ".ts")
        const_name = CONST_NAMES[name]
        header = HEADER.format(src=rel, orig_kb=f"{orig_kb:.0f}", const_name=const_name)
        lines = [
            header.rstrip("\n"),
            f"export const {const_name}: string =",
            f"  'data:{mime};base64,' +",
        ]
        for i in range(0, len(b64), 100):
            chunk = b64[i:i + 100]
            suffix = " +" if i + 100 < len(b64) else ";"
            lines.append(f"  '{chunk}'{suffix}")
        lines.append("")
        lines.append(f"export default {const_name};")
        body = "\n".join(lines) + "\n"
        with open(out_path, "w", encoding="utf-8") as fh:
            fh.write(body)
        kb = os.path.getsize(out_path) / 1024
        total_embedded += kb
        print(f"{name}: {orig_kb:.0f} KB -> {kb:.0f} KB ({mime})")
    print(f"TOTAL: {total_orig:.0f} KB originals -> {total_embedded:.0f} KB embedded")
    return 0


if __name__ == "__main__":
    sys.exit(main())
