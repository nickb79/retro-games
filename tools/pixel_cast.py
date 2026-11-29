#!/usr/bin/env python3
"""Hand-authored 24x24 hero for Lantern Heir.

Pixels are placed directly. Nothing is scaled down from a painting.
Four directions, three frames each. The right-facing row is the left
row mirrored. Step frames sit one pixel higher than the stand, with the
forward foot kept down so the stride still reads.

    python3 tools/pixel_cast.py
"""

from __future__ import annotations

import argparse
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "lantern-heir" / "assets"
CHAR = 24
INK = (0x14, 0x0C, 0x18, 255)
NEUTRAL = (196, 192, 184, 255)
FONT = "/usr/share/fonts/truetype/macos/Inter-Bold.ttf"


def hexpal(spec):
    pal = {}
    for part in spec.split():
        ch, hx = part.split(":")
        pal[ch] = tuple(int(hx[i : i + 2], 16) for i in (0, 2, 4)) + (255,)
    return pal


def grid(size=CHAR):
    return [["."] * size for _ in range(size)]


def plot(g, x, y, ch):
    if ch == ".":
        return
    if 0 <= y < len(g) and 0 <= x < len(g[0]):
        g[y][x] = ch


def row(g, y, x, text):
    for i, ch in enumerate(text):
        plot(g, x + i, y, ch)


def to_image(g, pal):
    size = len(g)
    im = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    px = im.load()
    for y, line in enumerate(g):
        for x, ch in enumerate(line):
            if ch != ".":
                px[x, y] = pal[ch]
    return im


def ink(im):
    """The outer pixel of the silhouette becomes a 1px dark outline."""
    w, h = im.size
    src = im.copy().load()
    px = im.load()
    for y in range(h):
        for x in range(w):
            if src[x, y][3] == 0:
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if not (0 <= nx < w and 0 <= ny < h) or src[nx, ny][3] == 0:
                    px[x, y] = INK
                    break
    return im


def stray_kill(im):
    w, h = im.size
    px = im.load()
    kill = []
    for y in range(h):
        for x in range(w):
            if px[x, y][3] == 0:
                continue
            if any(
                0 <= x + dx < w and 0 <= y + dy < h and px[x + dx, y + dy][3]
                for dy in (-1, 0, 1)
                for dx in (-1, 0, 1)
                if dx or dy
            ):
                continue
            kill.append((x, y))
    for x, y in kill:
        px[x, y] = (0, 0, 0, 0)
    return im


def finish(g, pal):
    return stray_kill(ink(to_image(g, pal)))


def bob(im):
    """Lift a step frame one art pixel. The bottom row is the ground."""
    w, h = im.size
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    src, dst = im.load(), out.load()
    for y in range(h):
        for x in range(w):
            if src[x, y][3] and y:
                dst[x, y - 1] = src[x, y]
    return out


def mirror(im):
    return im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)


def sheet(frames, cols, cell):
    rows = (len(frames) + cols - 1) // cols
    image = Image.new("RGBA", (cols * cell, rows * cell), (0, 0, 0, 0))
    for i, frame in enumerate(frames):
        image.paste(frame, ((i % cols) * cell, (i // cols) * cell), frame)
    return image


def nearest(im, factor):
    return im.resize((im.width * factor, im.height * factor), Image.Resampling.NEAREST)


HERO = hexpal(
    "r:7a120c R:e02818 h:6a3c16 H:d49440 g:3aa0d8 "
    "s:c08858 S:f6c8a0 w:fff6ee k:1c140c b:4e3018 B:a06838 "
    "c:105860 C:3aa8b0"
)
# Thirteen paints plus the inked outline. The lamp uses the eye white.


def hero_down(g, lead=0):
    # Red locks around a bronze dome, two separate eyes, cape on both shoulders.
    row(g, 1, 6, "R....R")
    row(g, 2, 5, "RRR..RRR")
    row(g, 3, 4, "rRhhhhhhRr")
    row(g, 4, 3, "rHhHHHHHHHhr")
    row(g, 5, 3, "rHhHHHgHHHhr")
    row(g, 6, 3, "rhHHHHHHHHhr")
    row(g, 7, 4, "hHHHHHHHHh")
    row(g, 8, 4, "SSSSSSSSSS")
    row(g, 9, 4, "SSwkSSwkSS")
    row(g, 10, 4, "SSSSSSSSSS")
    row(g, 11, 5, "ssssssss")
    row(g, 12, 6, "BBBBBB")
    row(g, 13, 5, "cBBBBBBc")
    row(g, 14, 4, "cBBBBBBBBc")
    row(g, 15, 4, "cBBBwHBBBc")
    row(g, 16, 4, "cBBBBBBBBc")
    row(g, 17, 5, "BBBBBBBB")
    if lead < 0:
        row(g, 13, 4, "C")
        row(g, 14, 3, "C")
        row(g, 18, 3, "bbbb")
        row(g, 19, 3, "bbbb")
        row(g, 20, 4, "bbb")
        row(g, 18, 11, "bb")
        row(g, 19, 12, "b")
    elif lead > 0:
        row(g, 13, 13, "C")
        row(g, 14, 14, "C")
        row(g, 18, 6, "bb")
        row(g, 19, 6, "b")
        row(g, 18, 10, "bbbb")
        row(g, 19, 10, "bbbb")
        row(g, 20, 11, "bbb")
    else:
        row(g, 18, 5, "bbb")
        row(g, 19, 5, "bbb")
        row(g, 20, 6, "bb")
        row(g, 18, 11, "bbb")
        row(g, 19, 11, "bbb")
        row(g, 20, 12, "bb")


def hero_left(g, lead=0):
    row(g, 2, 9, "RRR")
    row(g, 3, 8, "RRRRR")
    row(g, 4, 7, "rHHHHr")
    row(g, 5, 7, "rHgHHr")
    row(g, 6, 7, "rHHHHr")
    row(g, 7, 8, "HHHHHh")
    row(g, 8, 8, "SSSSSS")
    row(g, 9, 8, "SSwkSS")
    row(g, 10, 9, "SSSSS")
    row(g, 11, 9, "ssss")
    row(g, 12, 8, "BBBBB")
    row(g, 13, 7, "cBBBBBc")
    row(g, 14, 6, "wcBBBBBc")
    row(g, 15, 7, "cBBBBBC")
    row(g, 16, 8, "BBBBBb")
    if lead < 0:
        row(g, 15, 14, "C")
        row(g, 17, 6, "bbbb")
        row(g, 18, 6, "bbbb")
        row(g, 19, 7, "bbb")
        row(g, 17, 13, "bb")
        row(g, 18, 14, "b")
    elif lead > 0:
        row(g, 13, 6, "C")
        row(g, 17, 8, "bb")
        row(g, 18, 8, "b")
        row(g, 17, 12, "bbbb")
        row(g, 18, 12, "bbbb")
        row(g, 19, 13, "bbb")
    else:
        row(g, 17, 7, "bbb")
        row(g, 18, 8, "bb")
        row(g, 19, 8, "b")
        row(g, 17, 12, "bbb")
        row(g, 18, 13, "bb")
        row(g, 19, 14, "b")


def hero_up(g, lead=0):
    # Helm dome from behind. Hair sits around the bronze, then the cape.
    row(g, 1, 7, "R..R")
    row(g, 2, 6, "RRRRRR")
    row(g, 3, 7, "hhhh")
    row(g, 4, 6, "HHHHHH")
    row(g, 5, 5, "HHHHHHHH")
    row(g, 6, 5, "hHHHHHHh")
    row(g, 7, 6, "rrrrrr")
    row(g, 8, 7, "CCCC")
    row(g, 9, 6, "CCCCCC")
    row(g, 10, 5, "CCCCCCCC")
    row(g, 11, 5, "CCCCCCCC")
    row(g, 12, 6, "CCCCCC")
    row(g, 13, 7, "CCCC")
    if lead < 0:
        row(g, 11, 4, "C")
        row(g, 14, 5, "bbbb")
        row(g, 15, 5, "bbb")
        row(g, 16, 6, "bb")
        row(g, 14, 9, "bbb")
        row(g, 15, 11, "bb")
    elif lead > 0:
        row(g, 11, 13, "C")
        row(g, 14, 6, "bbb")
        row(g, 15, 6, "bb")
        row(g, 14, 10, "bbbb")
        row(g, 15, 12, "bbb")
        row(g, 16, 13, "bb")
    else:
        row(g, 14, 6, "bbb")
        row(g, 15, 7, "bb")
        row(g, 16, 7, "b")
        row(g, 14, 11, "bbb")
        row(g, 15, 12, "bb")
        row(g, 16, 13, "b")


def _build(fn, lead):
    g = grid()
    fn(g, lead)
    return g


def build_hero():
    down = [finish(_build(hero_down, lead), HERO) for lead in (-1, 0, 1)]
    left = [finish(_build(hero_left, lead), HERO) for lead in (-1, 0, 1)]
    up = [finish(_build(hero_up, lead), HERO) for lead in (-1, 0, 1)]
    right = [mirror(fr) for fr in left]
    frames = []
    for group in (down, left, right, up):
        frames.append(bob(group[0]))
        frames.append(group[1])
        frames.append(bob(group[2]))
    return frames


def count_colors(im):
    px = im.load()
    w, h = im.size
    return len({px[x, y][:3] for y in range(h) for x in range(w) if px[x, y][3]})


def labeled_sheet(frames, scale=8):
    cell = CHAR * scale
    label_h = 28
    side = 72
    cols, rows = 3, 4
    names = ("DOWN", "LEFT", "RIGHT", "UP")
    heads = ("STEP", "STAND", "STEP")
    canvas = Image.new("RGBA", (side + cols * cell + 16, label_h + rows * (cell + label_h) + 8), NEUTRAL)
    draw = ImageDraw.Draw(canvas)
    font = ImageFont.truetype(FONT, 16)
    small = ImageFont.truetype(FONT, 14)
    for c, word in enumerate(heads):
        draw.text((side + c * cell + 8, 4), word, fill=(40, 36, 32, 255), font=small)
    for r, word in enumerate(names):
        y = label_h + r * (cell + label_h)
        draw.text((8, y + cell // 2 - 8), word, fill=(40, 36, 32, 255), font=font)
        for c in range(cols):
            fr = frames[r * 3 + c]
            big = nearest(fr, scale)
            tile = Image.new("RGBA", (cell, cell), NEUTRAL)
            tile.paste(big, (0, 0), big)
            canvas.paste(tile, (side + c * cell, y))
    return canvas


def walk_gif(frames, path, scale=4):
    """4-beat cycle: step, stand, step, stand. frames is step, stand, step."""
    order = (frames[0], frames[1], frames[2], frames[1])
    bg = (196, 192, 184, 255)
    pics = []
    for fr in order:
        big = nearest(fr, scale)
        tile = Image.new("RGBA", big.size, bg)
        tile.paste(big, (0, 0), big)
        pics.append(tile.convert("P", palette=Image.Palette.ADAPTIVE))
    pics[0].save(
        path,
        save_all=True,
        append_images=pics[1:],
        duration=111,
        loop=0,
        disposal=2,
    )


def js_imul(a, b):
    a &= 0xFFFFFFFF
    b &= 0xFFFFFFFF
    if a >= 0x80000000:
        a -= 0x100000000
    if b >= 0x80000000:
        b -= 0x100000000
    return (a * b) & 0xFFFFFFFF


def noise(x, y):
    n = (js_imul(x, 374761393) + js_imul(y, 668265263)) & 0xFFFFFFFF
    n = js_imul(n ^ (n >> 13), 1274126177)
    return (n ^ (n >> 16)) & 0xFFFFFFFF


def grass_at(lx, ly, px, py):
    wx, wy = px * 32 + lx, py * 32 + ly
    patch = noise(wx >> 2, wy >> 2) & 7
    g0, g1, g2, g4, g5 = 0x2F9A3C, 0x38B044, 0x57D058, 0x8EE868, 0x246828
    c = g1 if patch < 5 else g0 if patch < 7 else g2
    if (noise(wx >> 1, wy) % 17) == 0 and (wy & 1) == 0:
        c = g5
    elif (noise(wx, wy >> 1) % 29) == 0:
        c = g4
    return c


def grass_patch(tiles_x, tiles_y, origin=(40, 50)):
    w, h = tiles_x * 32, tiles_y * 32
    im = Image.new("RGBA", (w, h), (0, 0, 0, 255))
    px = im.load()
    ox, oy = origin
    for ty in range(tiles_y):
        for tx in range(tiles_x):
            for ly in range(32):
                for lx in range(32):
                    c = grass_at(lx, ly, ox + tx, oy + ty)
                    px[tx * 32 + lx, ty * 32 + ly] = ((c >> 16) & 255, (c >> 8) & 255, c & 255, 255)
    return im


def on_grass(stand):
    """24px art drawn at 2x nearest, feet on a 32px grass tile."""
    field = grass_patch(3, 3)
    sprite = nearest(stand, 2)
    # Center tile is (1, 1). Feet sit on its bottom edge.
    tile_x, tile_y = 32, 32
    dx = tile_x + (32 - sprite.width) // 2
    dy = tile_y + 32 - sprite.height
    shadow = Image.new("RGBA", field.size, (0, 0, 0, 0))
    sp = shadow.load()
    for y in range(tile_y + 28, tile_y + 31):
        for x in range(tile_x + 8, tile_x + 24):
            sp[x, y] = (20, 40, 16, 90)
    field.alpha_composite(shadow)
    field.alpha_composite(sprite, (dx, dy))
    return field


def main():
    parser = argparse.ArgumentParser(description="Author the 24x24 hero and write review sheets.")
    parser.add_argument("--review", type=Path, help="Directory for the labeled sheet, GIFs, and grass shot.")
    args = parser.parse_args()
    frames = build_hero()
    image = sheet(frames, 3, CHAR)
    OUT.mkdir(parents=True, exist_ok=True)
    dest = OUT / "hero-24.png"
    image.save(dest, "PNG", optimize=True)
    colors = max(count_colors(fr) for fr in frames)
    print(dest.relative_to(ROOT), dest.stat().st_size, "colors", colors)
    if args.review:
        args.review.mkdir(parents=True, exist_ok=True)
        image.save(args.review / "hero-1x.png", "PNG")
        labeled_sheet(frames, 8).save(args.review / "hero-8x.png", "PNG")
        names = ("down", "left", "right", "up")
        for i, name in enumerate(names):
            walk_gif(frames[i * 3 : i * 3 + 3], args.review / f"hero-walk-{name}.gif", 4)
        grass = on_grass(frames[1])
        grass.save(args.review / "hero-grass.png", "PNG")
        nearest(grass, 4).save(args.review / "hero-grass-x4.png", "PNG")
        print("review", args.review)


if __name__ == "__main__":
    main()
