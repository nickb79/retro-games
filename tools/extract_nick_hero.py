#!/usr/bin/env python3
"""Recover the native pixels of Nick's hero sheet.

The sheet is a 5x4 grid. Column 1 is the direction label, so it is dropped.
Rows are Up, Left, Right, Down. The other four columns are the walk frames,
in order. The picture is pixel art scaled up by about 6 image pixels, with a
little softness, so each art pixel is read from the center of its block.

    python3 tools/extract_nick_hero.py
    python3 tools/extract_nick_hero.py --review /tmp/nick-hero
"""

from __future__ import annotations

import argparse
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "tools" / "src" / "hero-nick.png"
OUT = ROOT / "lantern-heir" / "assets" / "hero.png"
SCALE = 6
ROWS = ("up", "left", "right", "down")
# Content boxes between the blue grid bands, label column excluded.
COL_X = ((181, 518), (522, 847), (851, 1176), (1180, 1519))
ROW_Y = ((16, 256), (262, 493), (496, 724), (728, 994))
FONT = "/usr/share/fonts/truetype/macos/Inter-Bold.ttf"
NEUTRAL = (196, 192, 184, 255)


def sample(cell, ox, oy, scale=SCALE):
    height, width = cell.shape[:2]
    art_h = int((height - oy) / scale)
    art_w = int((width - ox) / scale)
    out = np.zeros((art_h, art_w, 3), np.uint8)
    ys = [min(height - 1, int(round(oy + (j + 0.5) * scale))) for j in range(art_h)]
    xs = [min(width - 1, int(round(ox + (i + 0.5) * scale))) for i in range(art_w)]
    for j, y in enumerate(ys):
        out[j] = cell[y, xs]
    return out


def phase_score(cell, ox, oy, scale=SCALE):
    """Lower is better: the inside of each block should be one flat color."""
    height, width = cell.shape[:2]
    art_h = int((height - oy) / scale)
    art_w = int((width - ox) / scale)
    total = 0.0
    count = 0
    inset = 1
    for j in range(art_h):
        y1 = int(round(oy + j * scale)) + inset
        y2 = int(round(oy + (j + 1) * scale)) - inset
        if y2 - y1 < 2:
            continue
        for i in range(0, art_w, 2):
            x1 = int(round(ox + i * scale)) + inset
            x2 = int(round(ox + (i + 1) * scale)) - inset
            if x2 - x1 < 2 or y1 < 0 or x1 < 0 or y2 > height or x2 > width:
                continue
            block = cell[y1:y2, x1:x2].astype(np.float32)
            total += float(block.var())
            count += 1
    return total / max(count, 1)


def best_phase(cell):
    best = None
    for oy in range(SCALE):
        for ox in range(SCALE):
            score = phase_score(cell, ox, oy)
            if best is None or score < best[0]:
                best = (score, ox, oy)
    return best[1], best[2]


def is_background(rgb):
    """Cell fill and the vignette around the figure. The outline stops the flood."""
    r, g, b = (int(v) for v in rgb)
    lum = (r + g + b) / 3
    spread = max(r, g, b) - min(r, g, b)
    if lum < 18:
        return False
    if lum > 165:
        return False
    if spread > 70:
        return False
    if b >= r and b >= g - 8:
        return True
    if spread < 36 and lum < 120:
        return True
    return False


def knock_out(rgb):
    """Flood the cell fill away from the edges. White fur stays inside the outline."""
    height, width = rgb.shape[:2]
    bg = np.zeros((height, width), np.bool_)
    for y in range(height):
        for x in range(width):
            bg[y, x] = is_background(rgb[y, x])
    seen = np.zeros_like(bg)
    stack = []
    for x in range(width):
        stack.append((x, 0))
        stack.append((x, height - 1))
    for y in range(height):
        stack.append((0, y))
        stack.append((width - 1, y))
    while stack:
        x, y = stack.pop()
        if not (0 <= x < width and 0 <= y < height) or seen[y, x] or not bg[y, x]:
            continue
        seen[y, x] = True
        stack.extend(((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)))
    out = np.zeros((height, width, 4), np.uint8)
    out[:, :, :3] = rgb
    out[:, :, 3] = np.where(seen, 0, 255)
    # Drop specks that are not touching the figure.
    alpha = out[:, :, 3]
    kill = []
    for y in range(height):
        for x in range(width):
            if not alpha[y, x]:
                continue
            if any(
                0 <= x + dx < width and 0 <= y + dy < height and alpha[y + dy, x + dx]
                for dy in (-1, 0, 1)
                for dx in (-1, 0, 1)
                if dx or dy
            ):
                continue
            kill.append((x, y))
    for x, y in kill:
        out[y, x, 3] = 0
    return out


def opaque_box(im):
    alpha = im[:, :, 3] > 0
    ys, xs = np.where(alpha)
    if len(xs) == 0:
        return None
    return int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())


def foot_line(im):
    """Lowest pixel of the legs, ignoring a cape that hangs off to the side."""
    box = opaque_box(im)
    if not box:
        return 0
    x0, y0, x1, y1 = box
    mid = (x0 + x1) // 2
    half = max(2, (x1 - x0) // 5)
    alpha = im[:, :, 3] > 0
    region = alpha[:, max(0, mid - half) : mid + half + 1]
    ys = np.where(region.any(axis=1))[0]
    return int(ys.max()) if len(ys) else y1


def body_center(im):
    box = opaque_box(im)
    if not box:
        return 0
    x0, y0, x1, y1 = box
    alpha = im[:, :, 3] > 0
    y_a = y0 + (y1 - y0) // 5
    y_b = y0 + (y1 - y0) * 3 // 5
    xs = np.where(alpha[y_a:y_b].any(axis=0))[0]
    if len(xs) == 0:
        return (x0 + x1) // 2
    return int((xs.min() + xs.max()) // 2)


def palette_from(frames, count=40):
    """One shared palette, so a walk frame does not shimmer into a new blue."""
    colors = [frame[frame[:, :, 3] > 0][:, :3] for frame in frames]
    data = np.concatenate(colors)
    side = int(np.ceil(np.sqrt(len(data))))
    packed = np.zeros((side * side, 3), np.uint8)
    packed[: len(data)] = data
    image = Image.fromarray(packed.reshape(side, side, 3), "RGB")
    reduced = image.quantize(colors=count, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    raw = reduced.getpalette()
    used = np.unique(np.asarray(reduced))
    return np.array([raw[i * 3 : i * 3 + 3] for i in used], np.float32)


def snap(frame, palette):
    out = frame.copy()
    alpha = out[:, :, 3] > 0
    cols = out[:, :, :3].astype(np.float32)
    flat = cols.reshape(-1, 3)
    mask = alpha.reshape(-1)
    use = flat[mask]
    # Chunk the distance so a large sheet stays cheap.
    dist = ((use[:, None, :] - palette[None, :, :]) ** 2).sum(axis=2)
    nearest = palette[dist.argmin(axis=1)]
    flat[mask] = nearest
    out[:, :, :3] = flat.reshape(cols.shape).astype(np.uint8)
    return out


def extract_frames(sheet):
    raw = []
    phases = []
    for row_i, (y0, y1) in enumerate(ROW_Y):
        for col_i, (x0, x1) in enumerate(COL_X):
            cell = sheet[y0:y1, x0:x1]
            ox, oy = best_phase(cell)
            phases.append((ROWS[row_i], col_i, ox, oy))
            sampled = sample(cell, ox, oy)
            raw.append(knock_out(sampled))
    return raw, phases


def pack(frames):
    """One canvas. Feet share a baseline. Each figure is centered on its torso."""
    feet = [foot_line(fr) for fr in frames]
    centers = [body_center(fr) for fr in frames]
    boxes = [opaque_box(fr) for fr in frames]
    above = max(feet[i] - boxes[i][1] for i in range(len(frames)))
    below = max(boxes[i][3] - feet[i] for i in range(len(frames)))
    left = max(centers[i] - boxes[i][0] for i in range(len(frames)))
    right = max(boxes[i][2] - centers[i] for i in range(len(frames)))
    width = left + right + 1
    height = above + below + 1
    foot_y = above
    packed = []
    for frame, foot, center in zip(frames, feet, centers):
        canvas = np.zeros((height, width, 4), np.uint8)
        dx = left - center
        dy = foot_y - foot
        h, w = frame.shape[:2]
        x0 = max(0, dx)
        y0 = max(0, dy)
        sx = max(0, -dx)
        sy = max(0, -dy)
        cw = min(w - sx, width - x0)
        ch = min(h - sy, height - y0)
        canvas[y0 : y0 + ch, x0 : x0 + cw] = frame[sy : sy + ch, sx : sx + cw]
        packed.append(canvas)
    return packed


def sheet_image(frames, cols=4):
    frame = frames[0]
    height, width = frame.shape[:2]
    rows = (len(frames) + cols - 1) // cols
    image = Image.new("RGBA", (cols * width, rows * height), (0, 0, 0, 0))
    for i, fr in enumerate(frames):
        image.paste(Image.fromarray(fr), ((i % cols) * width, (i // cols) * height), Image.fromarray(fr))
    return image


def nearest(im, factor):
    return im.resize((im.width * factor, im.height * factor), Image.Resampling.NEAREST)


def labeled(frames, scale=8):
    cell_h, cell_w = frames[0].shape[:2]
    pw, ph = cell_w * scale, cell_h * scale
    side, head = 72, 28
    canvas = Image.new("RGBA", (side + 4 * pw + 16, head + 4 * (ph + head) + 8), NEUTRAL)
    draw = ImageDraw.Draw(canvas)
    font = ImageFont.truetype(FONT, 16)
    small = ImageFont.truetype(FONT, 14)
    for c in range(4):
        draw.text((side + c * pw + 8, 4), f"FRAME {c + 1}", fill=(40, 36, 32, 255), font=small)
    for r, name in enumerate(ROWS):
        y = head + r * (ph + head)
        draw.text((8, y + ph // 2 - 8), name.upper(), fill=(40, 36, 32, 255), font=font)
        for c in range(4):
            fr = Image.fromarray(frames[r * 4 + c])
            big = nearest(fr, scale)
            tile = Image.new("RGBA", (pw, ph), NEUTRAL)
            tile.paste(big, (0, 0), big)
            canvas.paste(tile, (side + c * pw, y))
    return canvas


def walk_gif(frames, path, scale=4):
    pics = []
    for fr in frames:
        big = nearest(Image.fromarray(fr), scale)
        tile = Image.new("RGBA", big.size, NEUTRAL)
        tile.paste(big, (0, 0), big)
        pics.append(tile.convert("P", palette=Image.Palette.ADAPTIVE))
    pics[0].save(path, save_all=True, append_images=pics[1:], duration=111, loop=0, disposal=2)


def main():
    parser = argparse.ArgumentParser(description="Extract Nick's hero sheet to native pixels.")
    parser.add_argument("--review", type=Path, help="Also write the 1x sheet, 8x labels, and walk GIFs.")
    args = parser.parse_args()
    sheet = np.asarray(Image.open(SRC).convert("RGB"))
    raw, phases = extract_frames(sheet)
    for name, col, ox, oy in phases:
        print(f"phase {name} frame {col + 1}: offset {ox},{oy}")
    palette = palette_from(raw)
    print("palette", len(palette))
    snapped = [snap(fr, palette) for fr in raw]
    frames = pack(snapped)
    image = sheet_image(frames)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    image.save(OUT, "PNG", optimize=True)
    h, w = frames[0].shape[:2]
    print(f"{OUT.relative_to(ROOT)} {w}x{h} cells, {image.size[0]}x{image.size[1]}")
    if args.review:
        args.review.mkdir(parents=True, exist_ok=True)
        image.save(args.review / "hero-1x.png", "PNG")
        labeled(frames, 8).save(args.review / "hero-8x.png", "PNG")
        for i, name in enumerate(ROWS):
            walk_gif(frames[i * 4 : (i + 1) * 4], args.review / f"hero-walk-{name}.gif", 4)
        print("review", args.review)


if __name__ == "__main__":
    main()
