#!/usr/bin/env python3
"""Slice Lantern Heir's painted sprite sheets into crisp pixel-art PNGs.

The sources are JPEGs on a magenta field. JPEG turns that field into a
pink fringe, so each cell is keyed by distance from the sheet's own
background, then the fringe is peeled off the silhouette. The sprite is
cropped, scaled with Lanczos into a fixed cell, quantized to a short
palette, and snapped to hard alpha. A dark outline is put back only where
the outer pixel went light.

Hero cells are a 4 by 3 grid: rows down, left, right, up; columns
left step, stand, right step. The stand in the left, right, and up rows
is a copy of the front view, so those three stands are rebuilt from the
two walk frames of that row. NPC backs are edited from the front sprite:
the face is covered with the hair, hood, or helm color. Monsters are
written at 64 and again at 96 for bosses.

    python3 tools/slice_sprites.py
    python3 tools/slice_sprites.py --preview /tmp/sprite-preview
"""

from __future__ import annotations

import argparse
import math
from collections import Counter
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "tools" / "src"
OUT = ROOT / "lantern-heir" / "assets"

CHAR = 32
MON = 64
BOSS = 96
COLORS = 20
OUTLINE = (20, 12, 24, 255)  # #140c18
KEY_DIST = 58

HERO_ROWS = ("down", "left", "right", "up")
NPC_NAMES = (
    "man", "woman", "child", "elder",
    "guard", "merchant", "innkeeper", "priest",
    "queen", "captain", "tailor", "miner",
    "hermit", "scholar", "bard", "blacksmith",
)
MON_NAMES = (
    "vole", "mushroom", "frog", "bulb",
    "bat", "goblin", "skeleton", "ghost",
    "golem", "crystal", "flame", "eel",
    "scarab", "eye", "boar", "wyvern",
)


def dist(a, b):
    return math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2)


def sample_bg(im):
    px = im.load()
    w, h = im.size
    samples = []
    for i in range(0, max(w, h), 3):
        if i < w:
            samples.append(px[i, 2])
            samples.append(px[i, h - 3])
        if i < h:
            samples.append(px[2, i])
            samples.append(px[w - 3, i])
    samples.sort()
    return samples[len(samples) // 2]


def magenta_fringe(r, g, b):
    """Pink leftover from a magenta field. Real reds stay, because their blue is low."""
    return g < 120 and b > 80 and b > g + 20 and r > g + 20 and r < 230 and (b + r) > 220


def near_bg(c, bg, limit):
    return dist(c, bg) <= limit


def key_image(im, bg):
    im = im.convert("RGB")
    w, h = im.size
    src = im.load()
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    dst = out.load()
    for y in range(h):
        for x in range(w):
            c = src[x, y]
            # Distance catches the field. A wider net only takes pixels that are
            # still the field's pink, so a purple eye or a violet gown stays.
            if near_bg(c, bg, KEY_DIST) or (near_bg(c, bg, 108) and magenta_fringe(*c)):
                continue
            dst[x, y] = (c[0], c[1], c[2], 255)
    peel_fringe(out, bg)
    remove_islands(out)
    return out


def peel_fringe(im, bg):
    w, h = im.size
    px = im.load()
    for _ in range(3):
        kill = []
        for y in range(h):
            for x in range(w):
                r, g, b, a = px[x, y]
                if not a:
                    continue
                if not touches_clear(px, w, h, x, y):
                    continue
                if near_bg((r, g, b), bg, 96) and magenta_fringe(r, g, b):
                    kill.append((x, y))
        if not kill:
            break
        for x, y in kill:
            px[x, y] = (0, 0, 0, 0)


def touches_clear(px, w, h, x, y):
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        nx, ny = x + dx, y + dy
        if nx < 0 or ny < 0 or nx >= w or ny >= h or px[nx, ny][3] == 0:
            return True
    return False


def remove_islands(im):
    w, h = im.size
    px = im.load()
    kill = []
    for y in range(h):
        for x in range(w):
            if px[x, y][3] == 0:
                continue
            friends = 0
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    if dx == 0 and dy == 0:
                        continue
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h and px[nx, ny][3]:
                        friends += 1
            if friends <= 1:
                kill.append((x, y))
    for x, y in kill:
        px[x, y] = (0, 0, 0, 0)


def bbox(im):
    w, h = im.size
    px = im.load()
    x0, y0, x1, y1 = w, h, 0, 0
    for y in range(h):
        for x in range(w):
            if px[x, y][3]:
                x0 = min(x0, x)
                y0 = min(y0, y)
                x1 = max(x1, x + 1)
                y1 = max(y1, y + 1)
    if x1 <= x0:
        return None
    return (x0, y0, x1, y1)


def crop_sprite(im):
    box = bbox(im)
    if not box:
        return Image.new("RGBA", (1, 1), (0, 0, 0, 0))
    return im.crop(box)


def snap_alpha(im, cutoff=140):
    im = im.convert("RGBA")
    px = im.load()
    w, h = im.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a >= cutoff:
                px[x, y] = (r, g, b, 255)
            else:
                px[x, y] = (0, 0, 0, 0)
    return im


def quantize(im, colors=COLORS):
    im = im.convert("RGBA")
    w, h = im.size
    src = im.load()
    opaque = [(x, y) for y in range(h) for x in range(w) if src[x, y][3] == 255]
    if len(opaque) <= colors:
        return im
    strip = Image.new("RGB", (len(opaque), 1))
    sp = strip.load()
    for i, (x, y) in enumerate(opaque):
        sp[i, 0] = src[x, y][:3]
    reduced = strip.quantize(colors=colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    reduced = reduced.convert("RGB")
    rp = reduced.load()
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    op = out.load()
    for i, (x, y) in enumerate(opaque):
        op[x, y] = rp[i, 0] + (255,)
    return out


def lum(p):
    return 0.25 * p[0] + 0.5 * p[1] + 0.25 * p[2]


def sat(p):
    return max(p[:3]) - min(p[:3])


def add_outline(im):
    """Restore a dark edge where the scale left a pale or pink pixel. Saturated color stays."""
    w, h = im.size
    src = im.load()
    out = im.copy()
    op = out.load()
    for y in range(h):
        for x in range(w):
            p = src[x, y]
            if p[3] == 0 or not touches_clear(src, w, h, x, y):
                continue
            soft = sat(p) < 36 and lum(p) > 70
            pink = magenta_fringe(*p[:3]) and lum(p) > 40
            if soft or pink:
                op[x, y] = OUTLINE
    src = out.load()
    for y in range(h):
        for x in range(w):
            if src[x, y][3]:
                continue
            dark_neighbor = False
            count = 0
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if not (0 <= nx < w and 0 <= ny < h) or src[nx, ny][3] == 0:
                    continue
                count += 1
                if lum(src[nx, ny]) < 55:
                    dark_neighbor = True
            # Close a one-pixel gap, or lay outline where the outer color is not already dark.
            if count >= 3 or (count >= 1 and not dark_neighbor):
                op[x, y] = OUTLINE
    return out


def finish(im, colors=COLORS):
    im = snap_alpha(im)
    im = quantize(im, colors)
    im = add_outline(im)
    return im


def fit(im, size, scale=None):
    cropped = crop_sprite(im)
    w, h = cropped.size
    if w < 1 or h < 1:
        return Image.new("RGBA", (size, size), (0, 0, 0, 0))
    limit = size - 2
    if scale is None:
        scale = min(limit / w, limit / h)
    nw = max(1, min(limit, int(round(w * scale))))
    nh = max(1, min(limit, int(round(h * scale))))
    resized = cropped.resize((nw, nh), Image.Resampling.LANCZOS)
    resized = snap_alpha(resized)
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    x = (size - nw) // 2
    y = size - 1 - nh
    canvas.paste(resized, (x, y), resized)
    return finish(canvas)


def avg(pixels):
    n = len(pixels)
    return tuple(sum(p[i] for p in pixels) // n for i in range(3)) + (255,)


def derive_stand(left, right):
    """A still pose from the two walk frames.

    The body is the pixels the two steps share. Each leg row is pulled
    toward the middle so the stride closes instead of leaving one foot out.
    """
    w, h = left.size
    a = left.load()
    b = right.load()
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    op = out.load()
    split = int(h * 0.62)
    for y in range(h):
        if y < split:
            for x in range(w):
                pa, pb = a[x, y], b[x, y]
                if pa[3] and pb[3]:
                    op[x, y] = avg((pa, pb))
                elif pa[3]:
                    op[x, y] = pa
                elif pb[3]:
                    op[x, y] = pb
            continue
        for src in (a, b):
            xs = [x for x in range(w) if src[x, y][3] == 255]
            if not xs:
                continue
            cen = sum(xs) / len(xs)
            shift = int(round((w / 2 - cen) * 0.7))
            shift = max(-6, min(6, shift))
            for x in xs:
                dx = x + shift
                if dx < 0 or dx >= w:
                    continue
                p = src[x, y]
                cur = op[dx, y]
                op[dx, y] = p if cur[3] == 0 else avg((cur, p))
    close_holes(out)
    return finish(out)


def close_holes(im):
    w, h = im.size
    px = im.load()
    for _ in range(2):
        fill = []
        for y in range(1, h - 1):
            for x in range(1, w - 1):
                if px[x, y][3]:
                    continue
                ns = [px[x + dx, y + dy] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)) if px[x + dx, y + dy][3]]
                if len(ns) >= 3:
                    fill.append((x, y, avg(ns)))
        for x, y, p in fill:
            px[x, y] = p


def is_skin(r, g, b):
    return r > 145 and g > 85 and b > 55 and r > g - 5 and g + 12 > b and (r - b) > 18 and (r - g) < 110


def is_outline_px(p):
    return lum(p) < 42


def cover_color(im):
    """Hair, hood, or helm color taken from the sides of the head."""
    w, h = im.size
    px = im.load()
    box = bbox(im)
    if not box:
        return (90, 50, 30, 255)
    x0, y0, x1, y1 = box
    bw, bh = x1 - x0, y1 - y0
    head_bottom = y0 + int(bh * 0.55)
    counts = Counter()
    for y in range(y0, head_bottom):
        for x in range(x0, x1):
            p = px[x, y]
            if p[3] == 0 or is_skin(*p[:3]) or is_outline_px(p):
                continue
            if lum(p) > 235:
                continue
            side = x < x0 + bw * 0.28 or x > x1 - bw * 0.28
            top = y < y0 + bh * 0.22
            if not side and not top:
                continue
            key = (p[0] // 16 * 16, p[1] // 16 * 16, p[2] // 16 * 16)
            counts[key] += 2 if side else 1
    if not counts:
        return (70, 42, 28, 255)
    r, g, b = counts.most_common(1)[0][0]
    return (r, g, b, 255)


def shade_toward(color, amount):
    return tuple(max(0, min(255, c + amount)) for c in color[:3]) + (255,)


def make_back(front):
    """Cover the face with the hair, hood, or helm so the sprite reads from behind."""
    im = front.copy()
    w, h = im.size
    px = im.load()
    box = bbox(im)
    if not box:
        return im
    x0, y0, x1, y1 = box
    bh = y1 - y0
    head_bottom = y0 + int(bh * 0.62)
    skin = []
    for y in range(y0, head_bottom):
        for x in range(x0, x1):
            p = px[x, y]
            if p[3] and is_skin(*p[:3]):
                skin.append((x, y))
    if not skin:
        return im
    fx0 = min(p[0] for p in skin) - 1
    fx1 = max(p[0] for p in skin) + 2
    fy0 = min(p[1] for p in skin) - 1
    fy1 = max(p[1] for p in skin) + 2
    cover = cover_color(im)
    for y in range(max(0, fy0), min(h, fy1)):
        for x in range(max(0, fx0), min(w, fx1)):
            p = px[x, y]
            if p[3] == 0:
                continue
            if touches_clear(px, w, h, x, y) and is_outline_px(p):
                continue
            t = (y - fy0) / max(1, fy1 - fy0)
            px[x, y] = shade_toward(cover, int(-24 * t))
    # Hands and a neck that the box missed.
    for y in range(y0, min(h, head_bottom + 1)):
        for x in range(x0, x1):
            p = px[x, y]
            if p[3] and is_skin(*p[:3]):
                px[x, y] = shade_toward(cover, -8) if not touches_clear(px, w, h, x, y) else OUTLINE
    return finish(im)


def cells(im, cols, rows):
    w, h = im.size
    out = []
    for r in range(rows):
        for c in range(cols):
            box = (
                int(round(c * w / cols)),
                int(round(r * h / rows)),
                int(round((c + 1) * w / cols)),
                int(round((r + 1) * h / rows)),
            )
            out.append(im.crop(box))
    return out


def sheet(frames, cols, cell):
    rows = math.ceil(len(frames) / cols)
    image = Image.new("RGBA", (cols * cell, rows * cell), (0, 0, 0, 0))
    for i, frame in enumerate(frames):
        image.paste(frame, ((i % cols) * cell, (i // cols) * cell), frame)
    return image


def hero_frames(raw_cells):
    keyed = [key_image(c, sample_bg_of_cell(c)) for c in raw_cells]
    # One scale for the whole cycle, taken from the real walk frames.
    walks = []
    for r in range(4):
        walks.append(keyed[r * 3])
        walks.append(keyed[r * 3 + 2])
    sizes = [crop_sprite(k).size for k in walks]
    limit = CHAR - 2
    scale = min(limit / max(s[0] for s in sizes), limit / max(s[1] for s in sizes))
    frames = []
    for r, name in enumerate(HERO_ROWS):
        row = []
        for c in range(3):
            row.append(fit(keyed[r * 3 + c], CHAR, scale))
        # The sheet's left, right, and up stands are the front pose pasted in.
        # Rebuild each stand from that row's two real walk frames.
        if name != "down":
            row[1] = derive_stand(row[0], row[2])
        frames.extend(row)
    return frames


def sample_bg_of_cell(cell):
    # Cells share the sheet background. Corners of a cell are empty.
    px = cell.convert("RGB").load()
    w, h = cell.size
    samples = [px[2, 2], px[w - 3, 2], px[2, h - 3], px[w - 3, h - 3], px[w // 2, 2]]
    samples.sort()
    return samples[len(samples) // 2]


def load_sheet(name):
    path = SRC / name
    return Image.open(path).convert("RGB")


def build():
    hero_im = load_sheet("hero-sheet.jpg")
    hero_bg = sample_bg(hero_im)
    hero = cells(hero_im, 3, 4)
    # key_image inside hero_frames samples per cell; pass the sheet bg by painting
    # it into the helper through the cell corners, which already match.
    _ = hero_bg
    hero_out = hero_frames(hero)

    npc_im = load_sheet("npc-sheet.jpg")
    npc_raw = cells(npc_im, 4, 4)
    fronts = [fit(key_image(c, sample_bg(npc_im)), CHAR) for c in npc_raw]
    backs = [make_back(f) for f in fronts]

    mon_im = load_sheet("monster-sheet.jpg")
    mon_bg = sample_bg(mon_im)
    mon_raw = cells(mon_im, 4, 4)
    mons = [fit(key_image(c, mon_bg), MON) for c in mon_raw]
    bosses = [fit(key_image(c, mon_bg), BOSS) for c in mon_raw]

    OUT.mkdir(parents=True, exist_ok=True)
    paths = {
        "hero": sheet(hero_out, 3, CHAR),
        "npcs": sheet(fronts, 4, CHAR),
        "npcs-back": sheet(backs, 4, CHAR),
        "monsters": sheet(mons, 4, MON),
        "monsters-boss": sheet(bosses, 4, BOSS),
    }
    written = []
    for name, image in paths.items():
        dest = OUT / f"{name}.png"
        image.save(dest, "PNG", optimize=True)
        written.append(dest)
    return {
        "hero": hero_out,
        "fronts": fronts,
        "backs": backs,
        "mons": mons,
        "bosses": bosses,
        "files": written,
    }


def nearest_up(im, factor):
    w, h = im.size
    return im.resize((w * factor, h * factor), Image.Resampling.NEAREST)


def write_preview(built, dest: Path):
    dest.mkdir(parents=True, exist_ok=True)
    hero = sheet(built["hero"], 3, CHAR)
    nearest_up(hero, 4).save(dest / "hero-x4.png")
    nearest_up(sheet(built["fronts"], 4, CHAR), 4).save(dest / "npc-front-x4.png")
    nearest_up(sheet(built["backs"], 4, CHAR), 4).save(dest / "npc-back-x4.png")
    nearest_up(sheet(built["mons"], 4, MON), 2).save(dest / "monsters-x2.png")
    # Cast sheet at 2x, the size asked for in review: hero, townsfolk, foes.
    cast = cast_sheet(built)
    cast.save(dest / "cast-sheet.png")


def cast_sheet(built):
    hero = nearest_up(sheet(built["hero"], 3, CHAR), 2)
    fronts = nearest_up(sheet(built["fronts"], 4, CHAR), 2)
    backs = nearest_up(sheet(built["backs"], 4, CHAR), 2)
    mons = nearest_up(sheet(built["mons"], 4, MON), 2)
    gap = 8
    width = max(hero.width, fronts.width, backs.width, mons.width) + gap * 2
    height = gap + hero.height + gap + fronts.height + gap + backs.height + gap + mons.height + gap
    canvas = Image.new("RGBA", (width, height), (32, 24, 40, 255))
    y = gap
    for block in (hero, fronts, backs, mons):
        canvas.paste(block, ((width - block.width) // 2, y), block)
        y += block.height + gap
    return canvas


def main():
    parser = argparse.ArgumentParser(description="Slice Lantern Heir sprite sheets into PNG cells.")
    parser.add_argument("--preview", type=Path, help="Also write enlarged contact sheets to this directory.")
    args = parser.parse_args()
    built = build()
    for path in built["files"]:
        print(path.relative_to(ROOT), path.stat().st_size)
    if args.preview:
        write_preview(built, args.preview)
        print("preview", args.preview)


if __name__ == "__main__":
    main()
