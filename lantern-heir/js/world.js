/* Lantern Heir — overworld, towns, and room-built dungeons. */
(function (root) {
  const LH = root.LH = root.LH || {};
  const T = LH.T;

  function idx(w, x, y) { return y * w + x; }

  function makeMap(id, name, w, h) {
    return {
      id, name, w, h,
      tiles: new Uint8Array(w * h),
      npcs: [], chests: [], signs: [], pickups: [], warps: [],
      blocks: [], triggers: [], markers: [],
      music: 'field', tileset: 'world', encRate: 0
    };
  }

  function setTile(map, x, y, t) {
    if (x < 0 || y < 0 || x >= map.w || y >= map.h) return false;
    map.tiles[idx(map.w, x, y)] = t;
    return true;
  }
  function getTile(map, x, y) {
    if (x < 0 || y < 0 || x >= map.w || y >= map.h) return T.NONE;
    return map.tiles[idx(map.w, x, y)];
  }

  function hash(x, y) {
    let n = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) >>> 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177) >>> 0;
    return (n ^ (n >>> 16)) >>> 0;
  }

  function carvePolyline(map, pts) {
    const out = [];
    function push(x, y) {
      x = x | 0; y = y | 0;
      if (!setTile(map, x, y, T.ROAD)) return;
      const last = out[out.length - 1];
      if (!last || last[0] !== x || last[1] !== y) out.push([x, y]);
    }
    for (let i = 0; i < pts.length - 1; i++) {
      let x = pts[i][0], y = pts[i][1];
      const x2 = pts[i + 1][0], y2 = pts[i + 1][1];
      const dx = Math.sign(x2 - x), dy = Math.sign(y2 - y);
      push(x, y);
      if (dx && dy) throw new Error('diagonal road segment');
      while (x !== x2 || y !== y2) {
        x += dx; y += dy;
        push(x, y);
      }
    }
    if (pts.length === 1) push(pts[0][0], pts[0][1]);
    return out;
  }

  function switchback(seg) {
    /* One winding path. Noise drifts it sideways; it never doubles back into a ladder. */
    const pts = [];
    const amp = Math.max(4, Math.min(12, seg.amp | 0));
    if (seg.axis === 'h') {
      const y = seg.y, x1 = seg.x1, x2 = seg.x2;
      const dir = x2 >= x1 ? 1 : -1;
      let x = x1, off = 0;
      pts.push([x, y + off]);
      let guard = 0;
      while (x !== x2 && guard++ < 5000) {
        x += dir;
        pts.push([x, y + off]);
        const target = x === x2 ? 0 : Math.round((fbm(x * 0.11, y * 0.07) - 0.5) * amp * 2);
        if (off < target) off++;
        else if (off > target) off--;
        if (off !== (pts[pts.length - 1][1] - y)) pts.push([x, y + off]);
      }
      while (off !== 0 && guard++ < 5200) {
        off += off > 0 ? -1 : 1;
        pts.push([x, y + off]);
      }
    } else {
      const x = seg.x, y1 = seg.y1, y2 = seg.y2;
      const dir = y2 >= y1 ? 1 : -1;
      let y = y1, off = 0;
      pts.push([x + off, y]);
      let guard = 0;
      while (y !== y2 && guard++ < 5000) {
        y += dir;
        pts.push([x + off, y]);
        const target = y === y2 ? 0 : Math.round((fbm(x * 0.07, y * 0.11) - 0.5) * amp * 2);
        if (off < target) off++;
        else if (off > target) off--;
        if (off !== (pts[pts.length - 1][0] - x)) pts.push([x + off, y]);
      }
      while (off !== 0 && guard++ < 5200) {
        off += off > 0 ? -1 : 1;
        pts.push([x + off, y]);
      }
    }
    return pts;
  }

  function walkable(map, x, y, state) {
    if (x < 0 || y < 0 || x >= map.w || y >= map.h) return false;
    if (!LH.passable(getTile(map, x, y), state)) return false;
    if (map.blocks) {
      for (let i = 0; i < map.blocks.length; i++) {
        const b = map.blocks[i];
        if (b.x === x && b.y === y && !(state && state.flags && state.flags[b.flag])) return false;
      }
    }
    return true;
  }

  LH.walkable = walkable;

  LH.bfs = function (map, sx, sy, tx, ty, state) {
    const w = map.w, h = map.h;
    if (sx < 0 || sy < 0 || tx < 0 || ty < 0 || sx >= w || tx >= w || sy >= h || ty >= h) return -1;
    const seen = new Uint8Array(w * h);
    const dist = new Int32Array(w * h);
    const qx = new Int32Array(w * h);
    const qy = new Int32Array(w * h);
    let qs = 0, qe = 0;
    const s0 = idx(w, sx, sy);
    seen[s0] = 1;
    qx[qe] = sx; qy[qe] = sy; qe++;
    while (qs < qe) {
      const x = qx[qs], y = qy[qs]; qs++;
      const d = dist[idx(w, x, y)];
      if (x === tx && y === ty) return d;
      const dirs = [1, 0, -1, 0, 0, 1, 0, -1];
      for (let k = 0; k < 8; k += 2) {
        const nx = x + dirs[k], ny = y + dirs[k + 1];
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const i = idx(w, nx, ny);
        if (seen[i]) continue;
        if (!walkable(map, nx, ny, state)) continue;
        seen[i] = 1;
        dist[i] = d + 1;
        qx[qe] = nx; qy[qe] = ny; qe++;
      }
    }
    return -1;
  };

  function blocksAsChoke(map, x, y, state) {
    const i = idx(map.w, x, y);
    const old = map.tiles[i];
    map.tiles[i] = T.MOUNTAIN;
    const nbs = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].filter(p => walkable(map, p[0], p[1], state));
    let choke = false;
    if (nbs.length >= 2) {
      const d = LH.bfs(map, nbs[0][0], nbs[0][1], nbs[1][0], nbs[1][1], state);
      choke = d < 0;
    }
    map.tiles[i] = old;
    return choke;
  }

  function fbm(x, y) {
    function vn(px, py) {
      const x0 = Math.floor(px), y0 = Math.floor(py);
      const fx = px - x0, fy = py - y0;
      const sx = fx * fx * (3 - 2 * fx);
      const sy = fy * fy * (3 - 2 * fy);
      const h = (a, b) => (hash(a, b) & 1023) / 1023;
      const n00 = h(x0, y0), n10 = h(x0 + 1, y0), n01 = h(x0, y0 + 1), n11 = h(x0 + 1, y0 + 1);
      return n00 * (1 - sx) * (1 - sy) + n10 * sx * (1 - sy) + n01 * (1 - sx) * sy + n11 * sx * sy;
    }
    return vn(x * 0.045, y * 0.045) * 0.55 + vn(x * 0.09 + 19, y * 0.09) * 0.3 + vn(x * 0.17, y * 0.17 + 7) * 0.15;
  }

  /*
   * One continent. Doors are the south edge of each house. Mouths are cave tiles.
   * Gates, not roads, separate the regions: a mountain spine (hooks), a thorn
   * wall (shears), a whiteout (cloak), a river (dew lamp, then the nail bridge),
   * a peninsula wall (stone lamp), a sandstorm (sun lens), and a night shoal.
   */
  LH.PLACES = {
    castle: [70, 148],
    sanctum: [150, 150],
    millhaven: [52, 168],
    dewspring: [80, 176],
    fairhollow: [172, 172],
    chapel: [156, 186],
    chart: [134, 130],
    reedmarket: [60, 220],
    mirefen: [92, 234],
    ashmarket: [168, 218],
    pyramid: [198, 244],
    stonehearth: [104, 68],
    crypt: [136, 60],
    ridge: [78, 72],
    whitehearth: [148, 80],
    icehollow: [172, 66],
    thornrest: [48, 74],
    ruin: [42, 60],
    saltwharf: [206, 168],
    wreck: [216, 182],
    vigil: [204, 176],
    nightspire: [248, 142],
    locket: [90, 162],
    pelt: [122, 70],
    valeCache: [44, 156],
    meadowCache: [164, 156],
    saltCache: [210, 158],
    ashCache: [160, 224],
    fountVale: [78, 136],
    fountMarsh: [48, 228],
    fountPeaks: [90, 62],
    fountFrost: [170, 72],
    lily1: [52, 228],
    lily2: [74, 236],
    lily3: [104, 226],
    tidevault: [212, 176]
  };

  function fillPoly(map, pts, ter, bucket) {
    let minY = 1e9, maxY = -1e9;
    for (let i = 0; i < pts.length; i++) {
      if (pts[i][1] < minY) minY = pts[i][1];
      if (pts[i][1] > maxY) maxY = pts[i][1];
    }
    minY = Math.max(0, Math.floor(minY));
    maxY = Math.min(map.h - 1, Math.ceil(maxY));
    for (let y = minY; y <= maxY; y++) {
      const xs = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        const y0 = a[1], y1 = b[1];
        if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) {
          const t = (y + 0.5 - y0) / (y1 - y0);
          xs.push(a[0] + t * (b[0] - a[0]));
        }
      }
      xs.sort((p, q) => p - q);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const x0 = Math.max(0, Math.ceil(xs[k]));
        const x1 = Math.min(map.w - 1, Math.floor(xs[k + 1]));
        for (let x = x0; x <= x1; x++) {
          setTile(map, x, y, ter);
          if (bucket) bucket.push(x, y);
        }
      }
    }
  }

  function jitterRing(pts, amp, step) {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      out.push([a[0], a[1]]);
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const steps = Math.max(1, Math.round(len / step));
      const ox = -(b[1] - a[1]) / len, oy = (b[0] - a[0]) / len;
      for (let s = 1; s < steps; s++) {
        const t = s / steps;
        const px = a[0] + (b[0] - a[0]) * t;
        const py = a[1] + (b[1] - a[1]) * t;
        const j = (fbm(px * 0.8, py * 0.8) - 0.5) * 2 * amp;
        out.push([Math.round(px + ox * j), Math.round(py + oy * j)]);
      }
    }
    return out;
  }

  /* Original land, so a ridge stops at the coast instead of paving the sea. */
  let landMask = null;
  function nearOriginalLand(map, x, y, rad) {
    for (let dy = -rad; dy <= rad; dy++) {
      for (let dx = -rad; dx <= rad; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= map.w || yy >= map.h) continue;
        if (landMask[idx(map.w, xx, yy)]) return true;
      }
    }
    return false;
  }

  /* radAt(along 0..1) is the stamp radius. seaLimit keeps the stroke within that many tiles of the coast. */
  function stroke(map, pts, radAt, ter, seaLimit, wobble) {
    let total = 0;
    const segLen = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const len = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
      segLen.push(len);
      total += len;
    }
    let walked = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const len = segLen[i] || 1;
      const steps = Math.max(1, Math.ceil(len));
      const dx = b[0] - a[0], dy = b[1] - a[1];
      const ox = -dy / len, oy = dx / len;
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const along = total ? (walked + len * t) / total : 0;
        let x = a[0] + dx * t;
        let y = a[1] + dy * t;
        const mag = ((hash(Math.round(x * 2), Math.round(y * 2)) % 5) - 2) * (wobble || 0);
        x += ox * mag;
        y += oy * mag;
        const cx = Math.round(x), cy = Math.round(y);
        if (seaLimit && landMask && !nearOriginalLand(map, cx, cy, seaLimit)) continue;
        const rad = radAt(along);
        const r = Math.ceil(rad);
        for (let yy = cy - r; yy <= cy + r; yy++) {
          for (let xx = cx - r; xx <= cx + r; xx++) {
            if ((xx - x) * (xx - x) + (yy - y) * (yy - y) <= rad * rad) setTile(map, xx, yy, ter);
          }
        }
      }
      walked += len;
    }
  }

  function gnaw(map) {
    const W = map.w, H = map.h;
    const src = map.tiles;
    const next = new Uint8Array(src);
    for (let y = 1; y < H - 1; y++) {
      for (let x = 1; x < W - 1; x++) {
        const i = y * W + x;
        const land = src[i] !== T.WATER;
        let edge = false;
        if (src[i + 1] === T.WATER || src[i - 1] === T.WATER || src[i + W] === T.WATER || src[i - W] === T.WATER) {
          edge = land || src[i] === T.WATER;
        }
        if (!edge) continue;
        const n = fbm(x * 1.4, y * 1.4);
        if (land && n < 0.34) next[i] = T.WATER;
      }
    }
    map.tiles.set(next);
  }

  function cullIslets(map, minSize) {
    const W = map.w, H = map.h;
    const seen = new Uint8Array(W * H);
    let keepId = -1, keepN = 0;
    const blobs = [];
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i0 = idx(W, x, y);
        if (seen[i0] || map.tiles[i0] === T.WATER || map.tiles[i0] === T.NONE) continue;
        const cells = [[x, y]];
        seen[i0] = 1;
        for (let qi = 0; qi < cells.length; qi++) {
          const cx = cells[qi][0], cy = cells[qi][1];
          const dirs = [1, 0, -1, 0, 0, 1, 0, -1];
          for (let k = 0; k < 8; k += 2) {
            const nx = cx + dirs[k], ny = cy + dirs[k + 1];
            if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
            const i = idx(W, nx, ny);
            if (seen[i] || map.tiles[i] === T.WATER || map.tiles[i] === T.NONE) continue;
            seen[i] = 1;
            cells.push([nx, ny]);
          }
        }
        blobs.push(cells);
        if (cells.length > keepN) { keepN = cells.length; keepId = blobs.length - 1; }
      }
    }
    for (let b = 0; b < blobs.length; b++) {
      if (b === keepId || blobs[b].length >= minSize) continue;
      for (let c = 0; c < blobs[b].length; c++) setTile(map, blobs[b][c][0], blobs[b][c][1], T.WATER);
    }
  }

  function fillSmallWater(map, maxSize) {
    const W = map.w, H = map.h;
    const seen = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i0 = idx(W, x, y);
        if (seen[i0] || map.tiles[i0] !== T.WATER) continue;
        const q = [[x, y]];
        const cells = [[x, y]];
        seen[i0] = 1;
        let border = x === 0 || y === 0 || x === W - 1 || y === H - 1;
        for (let qi = 0; qi < q.length; qi++) {
          const cx = q[qi][0], cy = q[qi][1];
          const dirs = [1, 0, -1, 0, 0, 1, 0, -1];
          for (let k = 0; k < 8; k += 2) {
            const nx = cx + dirs[k], ny = cy + dirs[k + 1];
            if (nx < 0 || ny < 0 || nx >= W || ny >= H) { border = true; continue; }
            const i = idx(W, nx, ny);
            if (seen[i] || map.tiles[i] !== T.WATER) continue;
            seen[i] = 1;
            if (nx === 0 || ny === 0 || nx === W - 1 || ny === H - 1) border = true;
            q.push([nx, ny]);
            cells.push([nx, ny]);
          }
        }
        if (!border && cells.length <= maxSize) {
          for (let c = 0; c < cells.length; c++) setTile(map, cells[c][0], cells[c][1], T.GRASS);
        }
      }
    }
  }

  function oceanMask(map) {
    const W = map.w, H = map.h;
    const ocean = new Uint8Array(W * H);
    const q = [[0, 0]];
    ocean[0] = 1;
    for (let qi = 0; qi < q.length; qi++) {
      const x = q[qi][0], y = q[qi][1];
      const dirs = [1, 0, -1, 0, 0, 1, 0, -1];
      for (let k = 0; k < 8; k += 2) {
        const nx = x + dirs[k], ny = y + dirs[k + 1];
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const i = idx(W, nx, ny);
        if (ocean[i] || map.tiles[i] !== T.WATER) continue;
        ocean[i] = 1;
        q.push([nx, ny]);
      }
    }
    return ocean;
  }

  function plugGaps(map, ter, x0, y0, x1, y1) {
    const extra = [];
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if (getTile(map, x, y) !== ter) continue;
        const dirs = [1, 0, -1, 0, 0, 1, 0, -1];
        for (let k = 0; k < 8; k += 2) {
          const nx = x + dirs[k], ny = y + dirs[k + 1];
          const t = getTile(map, nx, ny);
          if (t !== T.GRASS && t !== T.HILL && t !== T.FOREST && t !== T.SHORE && t !== T.FLOWER && t !== T.SAND && t !== T.SNOW && t !== T.SWAMP) continue;
          let m = 0;
          for (let e = 0; e < 8; e += 2) {
            if (getTile(map, nx + dirs[e], ny + dirs[e + 1]) === ter) m++;
          }
          if (m >= 2) extra.push([nx, ny]);
        }
      }
    }
    for (let i = 0; i < extra.length; i++) setTile(map, extra[i][0], extra[i][1], ter);
  }

  function boreColumn(map, x, ySouth, yNorth, gate) {
    let first = -1, last = -1, hits = 0;
    for (let y = ySouth; y >= yNorth; y--) {
      const t = getTile(map, x, y);
      if (t === T.MOUNTAIN || t === T.HILL) {
        if (first < 0) first = y;
        last = y;
        hits++;
      }
    }
    return { hits, first, last };
  }

  function boreVertical(map, x, ySouth, yNorth, gate) {
    let bestX = x, best = -1;
    for (let dx = -4; dx <= 4; dx++) {
      const info = boreColumn(map, x + dx, ySouth, yNorth, gate);
      if (info.hits > best) { best = info.hits; bestX = x + dx; }
    }
    const info = boreColumn(map, bestX, ySouth, yNorth, gate);
    if (info.first < 0) return 0;
    for (let y = info.first; y >= info.last; y--) setTile(map, bestX, y, gate);
    return info.hits;
  }

  function boreRow(map, y, xWest, xEast) {
    let first = -1, last = -1, hits = 0;
    for (let x = xWest; x <= xEast; x++) {
      const t = getTile(map, x, y);
      if (t === T.MOUNTAIN || t === T.HILL) {
        if (first < 0) first = x;
        last = x;
        hits++;
      }
    }
    return { hits, first, last };
  }

  function boreHorizontal(map, y, xWest, xEast, gate) {
    let bestY = y, best = -1;
    for (let dy = -4; dy <= 4; dy++) {
      const info = boreRow(map, y + dy, xWest, xEast);
      if (info.hits > best) { best = info.hits; bestY = y + dy; }
    }
    const info = boreRow(map, bestY, xWest, xEast);
    if (info.first < 0) return 0;
    for (let x = info.first; x <= info.last; x++) setTile(map, x, bestY, gate);
    return info.hits;
  }

  function fordBox(map, x, y, gate, r) {
    let n = 0;
    let bx = x, by = y, best = 99;
    for (let dy = -6; dy <= 6; dy++) {
      for (let dx = -6; dx <= 6; dx++) {
        if (getTile(map, x + dx, y + dy) === T.WATER && Math.abs(dx) + Math.abs(dy) < best) {
          best = Math.abs(dx) + Math.abs(dy);
          bx = x + dx;
          by = y + dy;
        }
      }
    }
    if (best === 99) return 0;
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (getTile(map, bx + dx, by + dy) === T.WATER) {
          setTile(map, bx + dx, by + dy, gate);
          n++;
        }
      }
    }
    return n;
  }

  /* Shortest water path from the salt peninsula to the night island. */
  function connectShoal(map) {
    const W = map.w, H = map.h;
    const seen = new Int32Array(W * H);
    seen.fill(-1);
    const qx = [], qy = [];
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = idx(W, x, y);
        const t = map.tiles[i];
        if (t === T.WATER || t === T.NONE || t === T.MOUNTAIN) continue;
        if (map.regionNames[map.region[i]] !== 'coast') continue;
        seen[i] = -2;
        qx.push(x);
        qy.push(y);
      }
    }
    const dirs = [1, 0, -1, 0, 0, 1, 0, -1];
    for (let qi = 0; qi < qx.length; qi++) {
      const x = qx[qi], y = qy[qi];
      for (let k = 0; k < 8; k += 2) {
        const nx = x + dirs[k], ny = y + dirs[k + 1];
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const i = idx(W, nx, ny);
        if (seen[i] !== -1) continue;
        const t = map.tiles[i];
        if (t !== T.WATER && t !== T.NIGHT && map.regionNames[map.region[i]] === 'night') {
          let cx = x, cy = y, guard = 0;
          while (guard++ < 30) {
            const ci = idx(W, cx, cy);
            if (map.tiles[ci] === T.WATER || map.tiles[ci] === T.NIGHT) setTile(map, cx, cy, T.NIGHT);
            if (seen[ci] === -2) return;
            const p = seen[ci];
            cx = p % W;
            cy = (p / W) | 0;
          }
          return;
        }
        if (t === T.WATER || t === T.NIGHT) {
          seen[i] = idx(W, x, y);
          qx.push(nx);
          qy.push(ny);
        }
      }
    }
    LH.buildErrors.push('shoal missed');
  }

  function findTile(map, x, y, pred) {
    for (let r = 0; r < 10; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (pred(getTile(map, x + dx, y + dy), x + dx, y + dy)) return [x + dx, y + dy];
        }
      }
    }
    return null;
  }

  function paintBasin(map, sx, sy, ter, keep) {
    const start = findTile(map, sx, sy, t => t === T.GRASS || t === T.FLOWER);
    if (!start) return 0;
    const seen = new Uint8Array(map.w * map.h);
    const q = [start];
    seen[idx(map.w, start[0], start[1])] = 1;
    let n = 0;
    for (let qi = 0; qi < q.length; qi++) {
      const x = q[qi][0], y = q[qi][1];
      const t = getTile(map, x, y);
      if ((t === T.GRASS || t === T.FLOWER) && (hash(x, y) % 10) >= keep) {
        setTile(map, x, y, ter);
        n++;
      }
      const dirs = [1, 0, -1, 0, 0, 1, 0, -1];
      for (let k = 0; k < 8; k += 2) {
        const nx = x + dirs[k], ny = y + dirs[k + 1];
        if (nx < 0 || ny < 0 || nx >= map.w || ny >= map.h) continue;
        const i = idx(map.w, nx, ny);
        if (seen[i]) continue;
        const nt = map.tiles[i];
        if (nt !== T.GRASS && nt !== T.FLOWER && nt !== ter) continue;
        seen[i] = 1;
        q.push([nx, ny]);
      }
    }
    return n;
  }

  function floodRegion(map, sx, sy, name) {
    const id = map.regionNames.indexOf(name);
    const wall = t => t === T.WATER || t === T.SHALLOW || t === T.MOUNTAIN || t === T.CLIFF ||
      t === T.THORN || t === T.WHITEOUT || t === T.DUSK || t === T.SLIDE || t === T.BRIDGE ||
      t === T.NIGHT || t === T.STORM || t === T.NONE || t === T.LAVA;
    const start = findTile(map, sx, sy, (t, x, y) => !wall(t) && map.region[idx(map.w, x, y)] === 0);
    if (!start) return 0;
    const q = [start];
    map.region[idx(map.w, start[0], start[1])] = id;
    let n = 0;
    for (let qi = 0; qi < q.length; qi++) {
      const x = q[qi][0], y = q[qi][1];
      n++;
      const dirs = [1, 0, -1, 0, 0, 1, 0, -1];
      for (let k = 0; k < 8; k += 2) {
        const nx = x + dirs[k], ny = y + dirs[k + 1];
        if (nx < 0 || ny < 0 || nx >= map.w || ny >= map.h) continue;
        const i = idx(map.w, nx, ny);
        if (map.region[i] || wall(map.tiles[i])) continue;
        map.region[i] = id;
        q.push([nx, ny]);
      }
    }
    return n;
  }

  function prepRect(map, x0, y0, x1, y1, label) {
    const counts = {};
    let bestT = T.GRASS, best = 0, land = 0, n = 0;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        n++;
        const t = getTile(map, x, y);
        if (t !== T.WATER && t !== T.NONE && t !== T.MOUNTAIN) land++;
        if (t === T.GRASS || t === T.FOREST || t === T.SAND || t === T.SNOW || t === T.SWAMP || t === T.SHORE || t === T.HILL || t === T.FLOWER || t === T.CRACK) {
          counts[t] = (counts[t] || 0) + 1;
          if (counts[t] > best) { best = counts[t]; bestT = t; }
        }
      }
    }
    if (land < n * 0.45) {
      LH.buildErrors.push('off land ' + label);
      return false;
    }
    if (bestT === T.HILL || bestT === T.FOREST || bestT === T.SHORE || bestT === T.FLOWER) bestT = T.GRASS;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const t = getTile(map, x, y);
        if (t === T.CLIFF || t === T.THORN || t === T.WHITEOUT || t === T.STORM || t === T.DUSK || t === T.SLIDE || t === T.BRIDGE || t === T.NIGHT) continue;
        setTile(map, x, y, bestT);
      }
    }
    return true;
  }

  function trail(map, pts) {
    let n = 0;
    function ok(t) {
      return t === T.GRASS || t === T.FOREST || t === T.HILL || t === T.SAND || t === T.SNOW ||
        t === T.SWAMP || t === T.SHORE || t === T.FLOWER;
    }
    for (let i = 0; i < pts.length - 1 && n < 12; i++) {
      let x = pts[i][0] | 0, y = pts[i][1] | 0;
      const x2 = pts[i + 1][0] | 0, y2 = pts[i + 1][1] | 0;
      let guard = 0;
      while ((x !== x2 || y !== y2) && n < 12 && guard++ < 40) {
        let nx = x, ny = y;
        if (Math.abs(x2 - x) >= Math.abs(y2 - y)) {
          if ((hash(x + 3, y) % 5) === 0 && y !== y2) ny += Math.sign(y2 - y);
          else nx += Math.sign(x2 - x);
        } else if ((hash(x, y + 3) % 5) === 0 && x !== x2) nx += Math.sign(x2 - x);
        else ny += Math.sign(y2 - y);
        if (!ok(getTile(map, nx, ny))) return;
        setTile(map, nx, ny, T.ROAD);
        n++;
        x = nx;
        y = ny;
      }
    }
  }

  function buildOverworld(maps) {
    LH.buildErrors = LH.buildErrors || [];
    const spec = LH.WORLD;
    const map = makeMap('world', 'DUSKREACH', spec.w, spec.h);
    map.region = new Uint8Array(spec.w * spec.h);
    map.landmarks = [];
    map.regionNames = ['none', 'vale', 'meadow', 'coast', 'marsh', 'desert', 'peaks', 'frost', 'thorn', 'night'];
    map.tiles.fill(T.WATER);
    LH.DUNGEONS.forEach(d => {
      const p = LH.PLACES[d.id];
      if (p && d.mouth) d.mouth = { x: p[0], y: p[1] };
    });

    const COAST = [
      [48, 34], [34, 48], [26, 64], [40, 78], [24, 92], [38, 106],
      [54, 118], [32, 132], [20, 148], [36, 162], [22, 176],
      [42, 190], [26, 204], [44, 218], [30, 232], [48, 246], [34, 258],
      [56, 250], [72, 264], [88, 248], [104, 262], [120, 246],
      [136, 260], [152, 244], [168, 258], [184, 242], [200, 254],
      [214, 238], [202, 224], [220, 210], [206, 196],
      [222, 182], [210, 168], [228, 156], [214, 142], [200, 150],
      [186, 136], [198, 122], [180, 110], [192, 96],
      [174, 82], [188, 68], [170, 54], [152, 66],
      [136, 48], [120, 62], [104, 44], [88, 58], [72, 42], [58, 54]
    ];
    fillPoly(map, jitterRing(COAST, 7, 6), T.GRASS);
    gnaw(map);
    gnaw(map);
    cullIslets(map, 80);
    fillSmallWater(map, 24);

    const WEST_ISLE = [[8, 154], [18, 146], [28, 156], [24, 170], [12, 176], [4, 164]];
    const NIGHT_ISLE = [[230, 132], [244, 122], [260, 136], [254, 154], [238, 160], [226, 146]];
    const SOUTH_ISLE = [[246, 246], [258, 238], [268, 250], [256, 262], [244, 256]];
    fillPoly(map, jitterRing(WEST_ISLE, 3, 6), T.GRASS);
    const nightCells = [];
    fillPoly(map, jitterRing(NIGHT_ISLE, 3, 6), T.GRASS, nightCells);
    fillPoly(map, jitterRing(SOUTH_ISLE, 3, 6), T.GRASS);
    const ocean = oceanMask(map);
    landMask = new Uint8Array(map.w * map.h);
    for (let i = 0; i < map.tiles.length; i++) {
      landMask[i] = (map.tiles[i] !== T.WATER && map.tiles[i] !== T.NONE) ? 1 : 0;
    }

    const rad = (base, vary) => along => base + ((hash(Math.round(along * 40), 9) % 3) - 1) * vary;
    const SPINE = [
      [4, 108], [24, 96], [42, 112], [60, 94], [78, 110], [96, 92],
      [114, 108], [132, 90], [150, 106], [168, 92], [186, 108], [204, 94], [236, 110]
    ];
    stroke(map, SPINE, rad(2.3, 0.6), T.MOUNTAIN, 3, 1.4);
    stroke(map, [[64, 114], [56, 128], [66, 140], [58, 150]], rad(1.6, 0.4), T.MOUNTAIN, 2, 1);
    stroke(map, [[176, 118], [186, 130], [174, 142]], rad(1.5, 0.4), T.MOUNTAIN, 2, 1);
    stroke(map, [[150, 48], [162, 60], [154, 74]], rad(1.4, 0.3), T.MOUNTAIN, 2, 0.8);
    /* Peninsula neck: a ridge from the bay to the river, opened later by one slide. */
    stroke(map, [[196, 112], [192, 132], [200, 154], [194, 176], [198, 198]], rad(2.2, 0.5), T.MOUNTAIN, 3, 1.1);
    /* Marsh / desert spur, river to the south sea. */
    stroke(map, [[128, 188], [122, 210], [132, 232], [124, 256], [130, 278]], rad(2.1, 0.5), T.MOUNTAIN, 3, 1.2);

    const CHANNEL = [
      [2, 196], [28, 188], [52, 202], [78, 190], [104, 204],
      [130, 192], [156, 204], [182, 192], [208, 202], [236, 190], [276, 200]
    ];
    stroke(map, CHANNEL, along => (along < 0.12 || along > 0.88) ? 3.1 : 1.7, T.WATER, 0, 0.4);
    stroke(map, [[118, 104], [114, 128], [108, 156], [102, 184], [96, 204]], along => 0.95, T.WATER, 0, 0.3);
    fillPoly(map, [[156, 124], [168, 118], [176, 126], [170, 136], [158, 134], [150, 128]], T.WATER);
    fillPoly(map, [[58, 126], [68, 122], [74, 130], [64, 136], [54, 132]], T.WATER);
    fillPoly(map, [[88, 46], [98, 42], [104, 50], [94, 56], [84, 52]], T.WATER);

    /* Close one-tile holes in the rivers before the fords are cut. */
    {
      const extra = [];
      for (let y = 1; y < map.h - 1; y++) {
        for (let x = 1; x < map.w - 1; x++) {
          const t = getTile(map, x, y);
          if (t !== T.GRASS && t !== T.FOREST && t !== T.HILL && t !== T.SHORE && t !== T.FLOWER) continue;
          const left = getTile(map, x - 1, y) === T.WATER;
          const right = getTile(map, x + 1, y) === T.WATER;
          const up = getTile(map, x, y - 1) === T.WATER;
          const down = getTile(map, x, y + 1) === T.WATER;
          if ((left && right) || (up && down)) extra.push([x, y]);
        }
      }
      for (let i = 0; i < extra.length; i++) setTile(map, extra[i][0], extra[i][1], T.WATER);
    }

    stroke(map, [[66, 20], [62, 48], [70, 76], [64, 104], [68, 124]], rad(1.5, 0.35), T.THORN, 3, 1.3);
    stroke(map, [[158, 18], [162, 46], [154, 74], [160, 102], [156, 122]], rad(1.6, 0.35), T.WHITEOUT, 3, 1.2);
    plugGaps(map, T.MOUNTAIN, 1, 70, map.w - 2, 130);
    plugGaps(map, T.THORN, 40, 20, 90, 130);
    plugGaps(map, T.WHITEOUT, 140, 16, 180, 130);
    plugGaps(map, T.MOUNTAIN, 170, 100, 220, 210);
    boreVertical(map, 114, 132, 72, T.CLIFF);
    boreHorizontal(map, 156, 170, 230, T.SLIDE);
    fordBox(map, 52, 202, T.DUSK, 3);
    fordBox(map, 156, 204, T.BRIDGE, 3);
    fordBox(map, 114, 128, T.SHALLOW, 2);
    fordBox(map, 108, 156, T.SHALLOW, 2);
    fordBox(map, 102, 184, T.SHALLOW, 2);
    stroke(map, [[118, 236], [146, 230], [176, 240], [206, 230], [236, 238], [270, 232]], rad(1.8, 0.4), T.STORM, 3, 1);

    /* Basins follow the walls, so each region keeps the terrain next door. */
    paintBasin(map, 48, 80, T.FOREST, 2);
    paintBasin(map, 180, 70, T.SNOW, 2);
    paintBasin(map, 70, 230, T.SWAMP, 2);
    paintBasin(map, 170, 230, T.SAND, 1);
    paintBasin(map, 200, 250, T.SAND, 1);
    for (let y = 1; y < map.h - 1; y++) {
      for (let x = 1; x < map.w - 1; x++) {
        if (getTile(map, x, y) !== T.GRASS) continue;
        const n = fbm(x * 2.4, y * 2.4);
        let high = false;
        for (let dy = -5; dy <= 5 && !high; dy++) {
          for (let dx = -5; dx <= 5; dx++) {
            const nt = getTile(map, x + dx, y + dy);
            if (nt === T.MOUNTAIN || nt === T.HILL) high = true;
          }
        }
        if (high && n > 0.38) setTile(map, x, y, T.FOREST);
        else if (n > 0.84 && y > 108 && y < 210) setTile(map, x, y, T.FOREST);
        else if ((hash(x, y) % 29) === 0 && y > 110 && y < 200) setTile(map, x, y, T.FLOWER);
      }
    }
    {
      const skirts = [];
      for (let y = 1; y < map.h - 1; y++) {
        for (let x = 1; x < map.w - 1; x++) {
          const t = getTile(map, x, y);
          if (t !== T.GRASS && t !== T.FOREST && t !== T.SAND && t !== T.SNOW && t !== T.SWAMP) continue;
          let m = false;
          for (let dy = -2; dy <= 2 && !m; dy++) {
            for (let dx = -2; dx <= 2; dx++) {
              if (getTile(map, x + dx, y + dy) === T.MOUNTAIN) m = true;
            }
          }
          if (m && (hash(x, y) % 3) !== 0) skirts.push([x, y]);
        }
      }
      for (let i = 0; i < skirts.length; i++) setTile(map, skirts[i][0], skirts[i][1], T.HILL);
    }
    for (let i = 0; i < nightCells.length; i += 2) {
      const x = nightCells[i], y = nightCells[i + 1];
      const h = hash(x, y);
      if (getTile(map, x, y) === T.WATER) continue;
      if (h % 6 === 0) setTile(map, x, y, T.MOUNTAIN);
      else if (h % 4 === 0) setTile(map, x, y, T.CRACK);
      else setTile(map, x, y, T.GRASS);
    }
    for (let y = 140; y <= 176; y++) {
      for (let x = 2; x <= 32; x++) {
        const t = getTile(map, x, y);
        if (t !== T.GRASS && t !== T.HILL) continue;
        const h = hash(x, y);
        if (h % 3 === 0) setTile(map, x, y, T.FOREST);
        else if (h % 7 === 0) setTile(map, x, y, T.HILL);
        else if (h % 11 === 0) setTile(map, x, y, T.SAND);
      }
    }
    for (let y = 236; y <= 266; y++) {
      for (let x = 240; x <= 272; x++) {
        const t = getTile(map, x, y);
        if (t !== T.GRASS && t !== T.SAND && t !== T.HILL) continue;
        const h = hash(x, y);
        if (h % 4 === 0) setTile(map, x, y, T.MOUNTAIN);
        else if (h % 3 === 0) setTile(map, x, y, T.SAND);
        else setTile(map, x, y, T.GRASS);
      }
    }
    for (let y = 1; y < map.h - 1; y++) {
      for (let x = 1; x < map.w - 1; x++) {
        const t = getTile(map, x, y);
        if (t !== T.GRASS && t !== T.FOREST && t !== T.SAND) continue;
        let sea = false;
        const dirs = [1, 0, -1, 0, 0, 1, 0, -1];
        for (let k = 0; k < 8; k += 2) {
          const nx = x + dirs[k], ny = y + dirs[k + 1];
          if (nx < 0 || ny < 0 || nx >= map.w || ny >= map.h) continue;
          if (ocean[idx(map.w, nx, ny)]) sea = true;
        }
        if (sea) setTile(map, x, y, T.SHORE);
      }
    }

    const P = LH.PLACES;
    ['castle', 'sanctum', 'millhaven', 'reedmarket', 'fairhollow', 'stonehearth', 'saltwharf', 'ashmarket', 'whitehearth', 'thornrest', 'vigil'].forEach(id => {
      const d = P[id];
      prepRect(map, d[0] - 5, d[1] - 6, d[0] + 7, d[1] + 2, id);
    });
    ['dewspring', 'mirefen', 'chapel', 'crypt', 'ridge', 'wreck', 'pyramid', 'icehollow', 'ruin', 'nightspire'].forEach(id => {
      const d = P[id];
      prepRect(map, d[0] - 2, d[1] - 2, d[0] + 2, d[1] + 2, id);
    });
    ['chart', 'locket', 'pelt', 'valeCache', 'meadowCache', 'saltCache', 'ashCache', 'fountVale', 'fountMarsh', 'fountPeaks', 'fountFrost', 'lily1', 'lily2', 'lily3'].forEach(id => {
      const d = P[id];
      const t = getTile(map, d[0], d[1]);
      if (!LH.passable(t, { flags: { hooks: true, cloak: true, lens: true, bridgeFixed: true, nightPass: true, lampDew: 'set', lampStone: 'set' }, items: { shears: 1 } })) {
        prepRect(map, d[0], d[1], d[0], d[1], id);
      }
    });

    trail(map, [P.castle, [P.castle[0] - 4, P.castle[1] + 12]]);
    trail(map, [P.millhaven, [P.millhaven[0] + 10, P.millhaven[1] + 4]]);
    trail(map, [P.sanctum, [P.sanctum[0] + 8, P.sanctum[1] + 10]]);
    trail(map, [P.fairhollow, [P.fairhollow[0] - 8, P.fairhollow[1] + 6]]);
    trail(map, [P.saltwharf, [P.saltwharf[0] + 6, P.saltwharf[1] + 8]]);
    trail(map, [P.stonehearth, [P.stonehearth[0] + 8, P.stonehearth[1] + 8]]);

    const seeds = [
      ['night', 248, 146],
      ['coast', 210, 165],
      ['thorn', 48, 80],
      ['frost', 180, 70],
      ['marsh', 70, 230],
      ['desert', 176, 220],
      ['desert', 190, 244],
      ['peaks', 110, 72],
      ['vale', 70, 160],
      ['meadow', 150, 160]
    ];
    for (let i = 0; i < seeds.length; i++) floodRegion(map, seeds[i][1], seeds[i][2], seeds[i][0]);
    connectShoal(map);
    for (let pass = 0; pass < 3; pass++) {
      for (let y = 1; y < map.h - 1; y++) {
        for (let x = 1; x < map.w - 1; x++) {
          const i = idx(map.w, x, y);
          if (map.region[i]) continue;
          const t = map.tiles[i];
          if (t === T.WATER || t === T.MOUNTAIN) continue;
          const dirs = [1, 0, -1, 0, 0, 1, 0, -1];
          for (let k = 0; k < 8; k += 2) {
            const r = map.region[idx(map.w, x + dirs[k], y + dirs[k + 1])];
            if (r) { map.region[i] = r; break; }
          }
        }
      }
    }

    maps.world = map;
    return map;
  }

  function emptyState() {
    return { flags: {}, items: {}, weapon: null, armor: null, shield: null, accessory: null };
  }
  LH.emptyState = emptyState;
  LH.openState = function () {
    return {
      flags: {
        hooks: true, cloak: true, lens: true, bridgeFixed: true, nightPass: true, chapelKey: true,
        lampDew: 'set', lampStone: 'set'
      },
      items: { shears: 1 },
      weapon: null, armor: null, shield: null, accessory: null
    };
  };

  function stampHouse(map, doorX, doorY) {
    const x0 = doorX - 4, y0 = doorY - 5;
    for (let y = 0; y < 6; y++) {
      for (let x = 0; x < 9; x++) {
        if (y === 5 && x === 4) continue;
        setTile(map, x0 + x, y0 + y, y === 0 ? T.ROOF : T.WALL);
      }
    }
    setTile(map, doorX, doorY, T.DOOR);
  }

  function stampCave(map, x, y) {
    setTile(map, x, y, T.CAVE);
    const ring = [[0, -1], [-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]];
    for (const d of ring) {
      const tx = x + d[0], ty = y + d[1];
      const t = getTile(map, tx, ty);
      if (t === T.GRASS || t === T.FLOWER || t === T.FOREST || t === T.SAND || t === T.SNOW || t === T.SWAMP || t === T.CRACK || t === T.ROAD || t === T.HILL || t === T.SHORE || t === T.SHALLOW) {
        setTile(map, tx, ty, T.MOUNTAIN);
      }
    }
  }

  function carveBuilding(map, x, y, bw, bh, floor) {
    for (let yy = 0; yy < bh; yy++) {
      for (let xx = 0; xx < bw; xx++) {
        const edge = xx === 0 || yy === 0 || xx === bw - 1 || yy === bh - 1;
        setTile(map, x + xx, y + yy, edge ? T.WALL : floor);
      }
    }
    const doorX = x + (bw >> 1);
    const doorY = y + bh - 1;
    setTile(map, doorX, doorY, floor);
    /* Step one corner in so the footprint is not a pure box. */
    const which = hash(x, y) % 4;
    if (which === 0) {
      setTile(map, x, y, T.GRASS);
      setTile(map, x + 1, y, T.WALL);
      setTile(map, x, y + 1, T.WALL);
    } else if (which === 1) {
      setTile(map, x + bw - 1, y, T.GRASS);
      setTile(map, x + bw - 2, y, T.WALL);
      setTile(map, x + bw - 1, y + 1, T.WALL);
    } else if (which === 2) {
      setTile(map, x, y + bh - 1, T.GRASS);
      setTile(map, x + 1, y + bh - 1, T.WALL);
      setTile(map, x, y + bh - 2, T.WALL);
    } else {
      setTile(map, x + bw - 1, y + bh - 1, T.GRASS);
      setTile(map, x + bw - 2, y + bh - 1, T.WALL);
      setTile(map, x + bw - 1, y + bh - 2, T.WALL);
    }
    setTile(map, doorX, doorY, floor);
    return { doorX, doorY, ix: x + (bw >> 1), iy: y + (bh >> 1) };
  }

  const SLOT_SPRITE = {
    shop: 'merchant', inn: 'innkeeper', house: 'man', plaza: 'woman',
    guard: 'guard', child: 'child', priest: 'priest', captain: 'captain',
    tailor: 'tailor', miner: 'miner', hermit: 'hermit', keeper: 'keeper'
  };

  function buildStandardTown(def) {
    const w = 36, h = 28;
    const map = makeMap(def.id, def.name, w, h);
    map.music = 'town';
    map.tileset = 'town';
    map.tiles.fill(T.GRASS);
    for (let x = 0; x < w; x++) { setTile(map, x, 0, T.TREE); setTile(map, x, h - 1, T.TREE); }
    for (let y = 0; y < h; y++) { setTile(map, 0, y, T.TREE); setTile(map, w - 1, y, T.TREE); }
    for (let x = 2; x < w - 2; x++) {
      if (Math.abs(x - 18) > 2 && hash(x, def.id.length) % 3 === 0) setTile(map, x, 1, T.TREE);
      if (Math.abs(x - 18) > 2 && hash(x, 17) % 4 === 0) setTile(map, x, h - 2, T.TREE);
    }
    for (let y = 2; y < h - 2; y++) {
      if (hash(y, 19) % 3 === 0) setTile(map, 1, y, T.TREE);
      if (hash(y, 23) % 3 === 0) setTile(map, w - 2, y, T.TREE);
    }
    const shop = carveBuilding(map, 2, 2, 14, 9, T.WOOD);
    const inn = carveBuilding(map, 20, 2, 14, 9, T.WOOD);
    const house = carveBuilding(map, 2, 14, 12, 8, T.WOOD);
    let pathX = 18;
    for (let y = 11; y <= h - 2; y++) {
      setTile(map, pathX, y, T.ROAD);
      if (y < h - 4 && hash(y, 21) % 2 === 0) {
        const nx = pathX + (hash(y, 22) % 2 ? 1 : -1);
        if (nx > 15 && nx < 22) {
          setTile(map, nx, y, T.ROAD);
          pathX = nx;
        }
      }
    }
    for (let x = Math.min(pathX, 18); x <= Math.max(pathX, 18); x++) setTile(map, x, h - 2, T.ROAD);
    setTile(map, 18, h - 1, T.DOOR);
    setTile(map, 32, 21, T.WATER);
    setTile(map, 33, 21, T.WATER);
    setTile(map, 32, 22, T.WATER);
    const slots = { shop, inn, house, plaza: { ix: 24, iy: 18 } };
    def.npcs.forEach(n => {
      const slot = slots[n.slot] || slots.plaza;
      const x = n.x != null ? n.x : slot.ix;
      const y = n.y != null ? n.y : slot.iy;
      const face = n.slot === 'house' ? 'up' : n.slot === 'plaza' ? 'left' : 'down';
      const npc = {
        x, y, ref: n.ref, name: n.name, dir: face,
        sprite: n.sprite || SLOT_SPRITE[n.slot] || 'merchant'
      };
      if (n.slot === 'plaza') {
        npc.pace = 2;
        npc.homeX = x;
        npc.homeY = y;
      }
      map.npcs.push(npc);
    });
    const shopKey = {
      millhaven: 'mill', reedmarket: 'reed', fairhollow: 'fair', stonehearth: 'stone',
      saltwharf: 'salt', ashmarket: 'ash', whitehearth: 'white', thornrest: 'thorn', vigil: 'vigil'
    }[def.id];
    const stock = (LH.SHOPS[shopKey] && LH.SHOPS[shopKey].items) || [];
    const has = slot => stock.some(id => LH.ITEMS[id] && LH.ITEMS[id].slot === slot);
    const front = shop.doorY - 1;
    const cols = [];
    if (has('weapon')) cols.push({ kind: 'weapon', text: 'ARMS' });
    if (has('armor') || has('shield')) cols.push({ kind: 'armor', text: 'ARMOR' });
    if (stock.some(id => LH.ITEMS[id] && (LH.ITEMS[id].slot === 'use' || LH.ITEMS[id].slot === 'quest'))) {
      cols.push({ kind: 'item', text: 'ITEMS' });
    }
    cols.forEach((c, i) => {
      const x = shop.doorX + (i - (cols.length >> 1)) * 4;
      map.markers.push({ x, y: front, kind: c.kind, text: c.text });
    });
    map.markers.push({ x: inn.doorX, y: inn.doorY - 1, kind: 'inn', text: 'INN' });
    def.npcs.forEach(n => {
      if (n.ref === 'priest') map.markers.push({ x: house.doorX, y: house.doorY - 1, kind: 'chapel', text: 'CHAPEL' });
      if (n.ref === 'tailor') map.markers.push({ x: house.doorX, y: house.doorY - 1, kind: 'cloth', text: 'CLOTH' });
      if (n.ref === 'healer') map.markers.push({ x: 24, y: 17, kind: 'heal', text: 'HEAL' });
      if (n.ref === 'dockhand') map.markers.push({ x: 30, y: 15, kind: 'ferry', text: 'FERRY' });
    });
    (def.chests || []).forEach(c => map.chests.push(c));
    map.signs.push({ x: 19, y: 25, text: def.name });
    map.warps.push({ x: 18, y: h - 1, to: 'world', tx: def.door[0], ty: def.door[1] + 1 });
    map.enter = { x: 18, y: h - 2 };
    return map;
  }

  function buildCastle(door) {
    const w = 29, h = 24;
    const map = makeMap('firstkeep', 'FIRSTKEEP', w, h);
    map.music = 'town';
    map.tileset = 'castle';
    map.tiles.fill(T.WALL);
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) setTile(map, x, y, T.CARPET);
    }
    for (let x = 1; x < w - 1; x++) setTile(map, x, 8, T.WALL);
    setTile(map, 14, 8, T.CARPET);
    setTile(map, 14, 3, T.STONE);
    map.npcs.push(
      { x: 14, y: 4, ref: 'queen', name: 'MAELIS', sprite: 'queen' },
      { x: 6, y: 4, ref: 'scholar', name: 'SCHOLAR IVE', sprite: 'elder' },
      { x: 22, y: 4, ref: 'otis', name: 'OTIS', sprite: 'priest' },
      { x: 6, y: 14, ref: 'steward', name: 'STEWARD CAL', sprite: 'man' },
      { x: 20, y: 16, ref: 'bren', name: 'BREN', sprite: 'guard' }
    );
    for (let y = 10; y < h - 3; y++) {
      if (hash(1, y) % 4 === 0) setTile(map, 2, y, T.WALL);
      if (hash(2, y) % 4 === 0) setTile(map, w - 3, y, T.WALL);
    }
    setTile(map, 4, 18, T.WATER);
    setTile(map, 5, 18, T.WATER);
    setTile(map, 4, 19, T.WATER);
    setTile(map, 14, h - 1, T.DOOR);
    map.warps.push({ x: 14, y: h - 1, to: 'world', tx: door[0], ty: door[1] + 1 });
    map.enter = { x: 14, y: h - 2 };
    map.start = { x: 14, y: 6, dir: 'up' };
    map.markers.push(
      { x: 6, y: 13, kind: 'inn', text: 'REST' },
      { x: 22, y: 5, kind: 'item', text: 'ITEMS' }
    );
    return map;
  }

  function buildSanctum(door) {
    const w = 22, h = 16;
    const map = makeMap('sanctum', 'SANCTUM OF FIVE', w, h);
    map.music = 'town';
    map.tileset = 'sanctum';
    map.tiles.fill(T.WALL);
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) setTile(map, x, y, T.STONE);
    }
    for (let y = 4; y <= 8; y++) setTile(map, 11, y, T.CARPET);
    setTile(map, 2, 2, T.WALL);
    setTile(map, w - 3, 2, T.WALL);
    setTile(map, 2, h - 3, T.WALL);
    setTile(map, 3, 8, T.WATER);
    setTile(map, 4, 8, T.WATER);
    map.npcs.push(
      { x: 11, y: 5, ref: 'keeper', name: 'KEEPER SOLEN', sprite: 'keeper' },
      { x: 5, y: 10, ref: 'pilgrim', name: 'PILGRIM', sprite: 'elder' }
    );
    setTile(map, 11, h - 1, T.DOOR);
    map.warps.push({ x: 11, y: h - 1, to: 'world', tx: door[0], ty: door[1] + 1 });
    map.enter = { x: 11, y: h - 2 };
    map.markers.push({ x: 11, y: 7, kind: 'shrine', text: 'LAMPS' });
    return map;
  }

  function spineTarget(spec) {
    const key = spec.cols + 'x' + spec.rows;
    const table = { '5x4': 299, '6x4': 363, '6x5': 457, '7x5': 537, '7x6': 647 };
    return table[key] || 320;
  }

  function buildFloor(spec, f) {
    const plan = LH.planFloor(spec, f);
    const rows = plan.rows;
    const gh = rows.length;
    const gw = rows[0].length;
    const CW = 8, CH = 7;
    const W = gw * CW + 1;
    const H = gh * CH + 1;
    const map = makeMap(spec.id + '-f' + f, spec.name, W, H);
    map.music = 'dungeon';
    map.tileset = spec.tileset;
    map.encRate = spec.encRate;
    map.encTable = spec.enc;
    map.dark = f >= spec.darkFrom;
    map.dungeon = spec.id;
    map.floor = f;
    map.floors = spec.floors;
    map.floorLabel = 'B' + f + 'F';
    map.tiles.fill(T.WALL);
    map.decor = [];
    map.plates = [];

    function letterAt(cx, cy) {
      if (cx < 0 || cy < 0 || cx >= gw || cy >= gh) return '.';
      const ch = rows[cy][cx];
      return (ch === ' ' || !ch) ? '.' : ch;
    }

    for (let cy = 0; cy < gh; cy++) {
      for (let cx = 0; cx < gw; cx++) {
        if (letterAt(cx, cy) === '.') continue;
        const x0 = cx * CW + 1, y0 = cy * CH + 1;
        for (let y = 0; y < CH - 1; y++) {
          for (let x = 0; x < CW - 1; x++) setTile(map, x0 + x, y0 + y, T.FLOOR);
        }
      }
    }
    for (let cy = 0; cy < gh; cy++) {
      for (let cx = 0; cx < gw; cx++) {
        const L = letterAt(cx, cy);
        if (L === '.') continue;
        if (letterAt(cx + 1, cy) === L) {
          const x = (cx + 1) * CW;
          const y0 = cy * CH + 1;
          for (let y = 0; y < CH - 1; y++) setTile(map, x, y0 + y, T.FLOOR);
        }
        if (letterAt(cx, cy + 1) === L) {
          const y = (cy + 1) * CH;
          const x0 = cx * CW + 1;
          for (let x = 0; x < CW - 1; x++) setTile(map, x0 + x, y, T.FLOOR);
        }
      }
    }
    /* Grid corners inside one room stay as single posts. Clear a post only
       when floor surrounds it, so the wall between two rooms stays shut. */
    for (let y = 1; y < map.h - 1; y++) {
      for (let x = 1; x < map.w - 1; x++) {
        if (getTile(map, x, y) !== T.WALL) continue;
        if (getTile(map, x + 1, y) !== T.FLOOR) continue;
        if (getTile(map, x - 1, y) !== T.FLOOR) continue;
        if (getTile(map, x, y + 1) !== T.FLOOR) continue;
        if (getTile(map, x, y - 1) !== T.FLOOR) continue;
        setTile(map, x, y, T.FLOOR);
      }
    }

    function cellsOf(L) {
      const out = [];
      for (let cy = 0; cy < gh; cy++) {
        for (let cx = 0; cx < gw; cx++) if (letterAt(cx, cy) === L) out.push([cx, cy]);
      }
      return out;
    }

    function spansBetween(A, B) {
      const spans = [];
      const seen = {};
      cellsOf(A).forEach(cell => {
        const cx = cell[0], cy = cell[1];
        const nbs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        for (let i = 0; i < nbs.length; i++) {
          const nx = cx + nbs[i][0], ny = cy + nbs[i][1];
          if (letterAt(nx, ny) !== B) continue;
          if (nbs[i][0] !== 0) {
            const x = Math.max(cx, nx) * CW;
            const y0 = cy * CH + 1;
            const key = 'v' + x + ':' + y0;
            if (seen[key]) continue;
            seen[key] = 1;
            const ys = [];
            for (let y = 0; y < CH - 1; y++) ys.push(y0 + y);
            spans.push({ horiz: false, fixed: x, coords: ys });
          } else {
            const y = Math.max(cy, ny) * CH;
            const x0 = cx * CW + 1;
            const key = 'h' + y + ':' + x0;
            if (seen[key]) continue;
            seen[key] = 1;
            const xs = [];
            for (let x = 0; x < CW - 1; x++) xs.push(x0 + x);
            spans.push({ horiz: true, fixed: y, coords: xs });
          }
        }
      });
      return spans;
    }

    const doorTiles = [];
    let prevDoor = null;
    const pathN = plan.pathLinks || plan.links.length;

    function openLink(pair, width, chain) {
      const spans = spansBetween(pair[0], pair[1]);
      if (!spans.length) return null;
      let best = null;
      let bestAt = 0;
      let bestD = -1;
      spans.forEach(span => {
        for (let i = 0; i < span.coords.length; i++) {
          const c = span.coords[i];
          const x = span.horiz ? c : span.fixed;
          const y = span.horiz ? span.fixed : c;
          let d = 0;
          if (prevDoor && chain) d = Math.abs(prevDoor[0] - x) + Math.abs(prevDoor[1] - y);
          else d = span.coords.length - i;
          if (d > bestD) { bestD = d; best = span; bestAt = i; }
        }
      });
      if (!best) return null;
      const spots = [];
      const used = {};
      for (let k = 0; k < width; k++) {
        const i = Math.max(0, Math.min(best.coords.length - 1, bestAt - ((width / 2) | 0) + k));
        const c = best.coords[i];
        const x = best.horiz ? c : best.fixed;
        const y = best.horiz ? best.fixed : c;
        const key = x + ',' + y;
        if (used[key]) continue;
        used[key] = 1;
        setTile(map, x, y, T.FLOOR);
        spots.push([x, y]);
      }
      if (chain && spots.length) prevDoor = spots[0];
      doorTiles.push.apply(doorTiles, spots);
      return spots;
    }

    for (let i = 0; i < plan.links.length; i++) {
      const pair = plan.links[i];
      const onPath = i < pathN;
      const isLock = onPath && plan.lock && ((plan.lock[0] === pair[0] && plan.lock[1] === pair[1]) || (plan.lock[0] === pair[1] && plan.lock[1] === pair[0]));
      const spots = openLink(pair, isLock ? 1 : 2, onPath);
      if (isLock && spots && spots[0]) {
        map.blocks.push({
          x: spots[0][0], y: spots[0][1],
          flag: spec.id + '-f' + f + '-key',
          deny: 'THE DOOR IS LOCKED.'
        });
      }
    }

    function roomTiles(L) {
      const out = [];
      cellsOf(L).forEach(cell => {
        const x0 = cell[0] * CW, y0 = cell[1] * CH;
        for (let y = y0; y < y0 + CH && y < map.h; y++) {
          for (let x = x0; x < x0 + CW && x < map.w; x++) {
            if (getTile(map, x, y) === T.FLOOR) out.push([x, y]);
          }
        }
      });
      return out;
    }

    function isReserved(x, y, list) {
      for (let i = 0; i < list.length; i++) if (list[i][0] === x && list[i][1] === y) return true;
      return false;
    }

    const reserved = doorTiles.map(p => [p[0], p[1]]);

    function farthest(L) {
      const tiles = roomTiles(L).filter(t => !isReserved(t[0], t[1], reserved));
      if (!tiles.length) return null;
      let best = tiles[0], bestD = -1;
      for (let i = 0; i < tiles.length; i++) {
        const t = tiles[i];
        let d = 0;
        if (prevDoor) d = Math.abs(t[0] - prevDoor[0]) + Math.abs(t[1] - prevDoor[1]);
        else d = t[0] + t[1];
        if (d > bestD) { bestD = d; best = t; }
      }
      return best;
    }

    function edgeSpot(L) {
      const tiles = roomTiles(L).filter(t => !isReserved(t[0], t[1], reserved));
      const scored = [];
      for (let i = 0; i < tiles.length; i++) {
        const x = tiles[i][0], y = tiles[i][1];
        let walls = 0;
        if (getTile(map, x + 1, y) === T.WALL) walls++;
        if (getTile(map, x - 1, y) === T.WALL) walls++;
        if (getTile(map, x, y + 1) === T.WALL) walls++;
        if (getTile(map, x, y - 1) === T.WALL) walls++;
        const nearDoor = doorTiles.some(d => Math.abs(d[0] - x) + Math.abs(d[1] - y) <= 1);
        if (walls > 0 && !nearDoor) scored.push([x, y, walls]);
      }
      if (scored.length) return [scored[0][0], scored[0][1]];
      return tiles.length ? tiles[0] : null;
    }

    const up = farthest(plan.up) || roomTiles(plan.up)[0];
    setTile(map, up[0], up[1], T.STAIRU);
    map.stairsUp = { x: up[0], y: up[1] };
    map.stairsUpLand = { x: up[0], y: up[1] };
    reserved.push(up);

    const goal = farthest(plan.goal) || roomTiles(plan.goal)[0];
    if (plan.boss) {
      setTile(map, goal[0], goal[1], T.FLOOR);
      map.triggers.push({ x: goal[0], y: goal[1], boss: spec.boss, flag: 'dead-' + spec.boss });
    } else {
      setTile(map, goal[0], goal[1], T.STAIRD);
      map.stairsDown = { x: goal[0], y: goal[1] };
      map.stairsDownLand = { x: goal[0], y: goal[1] };
    }
    reserved.push(goal);

    if (plan.lock && plan.key) {
      const spot = edgeSpot(plan.key) || farthest(plan.key);
      if (spot) {
        const flag = spec.id + '-f' + f + '-key';
        map.chests.push({ id: flag, x: spot[0], y: spot[1], givesFlag: flag, gold: 0, tier: 'gold' });
        reserved.push(spot);
      }
    }

    const loot = LH.LOOT[spec.id] || [{ gold: 20 }];
    let placed = 0;
    (plan.chests || []).forEach(L => {
      if (placed >= 2) return;
      const spot = edgeSpot(L);
      if (!spot) return;
      const drop = loot[(f + placed) % loot.length];
      map.chests.push(Object.assign({ id: spec.id + '-f' + f + '-c' + placed, x: spot[0], y: spot[1] }, drop));
      reserved.push(spot);
      placed++;
    });

    (plan.specials || []).forEach(c => {
      const room = (plan.chests && plan.chests[0]) || plan.key || plan.up;
      const spot = edgeSpot(room) || farthest(room);
      if (!spot) return;
      map.chests.push({ id: c.id, x: spot[0], y: spot[1], item: c.item, qty: c.qty || 1, gold: c.gold || 0 });
      reserved.push(spot);
    });

    if (plan.npc) {
      const room = (plan.chests && plan.chests[1]) || (plan.chests && plan.chests[0]) || plan.key || plan.up;
      const tiles = roomTiles(room).filter(t => !isReserved(t[0], t[1], reserved));
      const spot = tiles.length > 2 ? tiles[(tiles.length / 2) | 0] : (tiles[0] || null);
      if (spot) {
        map.npcs.push({ x: spot[0], y: spot[1], ref: plan.npc.ref, name: plan.npc.name, sprite: 'miner' });
        reserved.push(spot);
      }
    }

    applyLandmark(map, plan, reserved, roomTiles);

    let torchN = 0;
    for (let y = 1; y < map.h - 1; y++) {
      for (let x = 1; x < map.w - 1; x++) {
        if (getTile(map, x, y) !== T.FLOOR) continue;
        if (hash(x, y + f) % 9 !== 0) continue;
        const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        for (let d = 0; d < dirs.length; d++) {
          const tx = x + dirs[d][0], ty = y + dirs[d][1];
          if (getTile(map, tx, ty) === T.WALL) {
            map.decor.push({ x: tx, y: ty, kind: 'torch' });
            torchN++;
            break;
          }
        }
        if (torchN > 18) break;
      }
      if (torchN > 18) break;
    }

    trimMap(map);

    /* One stone that is different on every floor, so two plans cannot hash alike. */
    {
      const floors = [];
      for (let y = 1; y < map.h - 1; y++) {
        for (let x = 1; x < map.w - 1; x++) {
          if (getTile(map, x, y) !== T.FLOOR) continue;
          if (map.stairsUp && map.stairsUp.x === x && map.stairsUp.y === y) continue;
          if (map.stairsDown && map.stairsDown.x === x && map.stairsDown.y === y) continue;
          if (map.blocks.some(b => b.x === x && b.y === y)) continue;
          if (map.chests.some(c => c.x === x && c.y === y)) continue;
          if (map.npcs.some(n => n.x === x && n.y === y)) continue;
          if (map.triggers.some(t => t.x === x && t.y === y)) continue;
          floors.push([x, y]);
        }
      }
      if (floors.length) {
        let h = (f * 131 + spec.id.charCodeAt(0) * 17) >>> 0;
        for (let i = 0; i < spec.id.length; i++) h = Math.imul(h ^ spec.id.charCodeAt(i), 16777619) >>> 0;
        const spot = floors[h % floors.length];
        setTile(map, spot[0], spot[1], T.STONE);
      }
    }

    map.chests.forEach(c => { c.tier = LH.chestTier(c); });
    const steps = requiredWalk(map);
    map.spine = Math.max(0, steps);
    map.encRate = tunedRate(spec, steps);
    return map;
  }

  function applyLandmark(map, plan, reserved, roomTiles) {
    const kind = plan.landmark;
    const tiles = roomTiles(plan.landmarkRoom || plan.up).filter(t => {
      if (getTile(map, t[0], t[1]) !== T.FLOOR) return false;
      for (let i = 0; i < reserved.length; i++) {
        if (reserved[i][0] === t[0] && reserved[i][1] === t[1]) return false;
      }
      return true;
    });
    if (tiles.length < 6) return;
    if ((kind === 'pool' || kind === 'bridge' || kind === 'collapse') && (plan.landmarkRoom === plan.up || plan.landmarkRoom === plan.goal)) return;
    const before = map.tiles.slice();
    const set = {};
    tiles.forEach(t => { set[t[0] + ',' + t[1]] = 1; });
    if (kind === 'pool') {
      tiles.forEach(t => {
        let rim = false;
        for (let dy = -2; dy <= 2 && !rim; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            if (Math.abs(dx) + Math.abs(dy) > 2) continue;
            if (!set[(t[0] + dx) + ',' + (t[1] + dy)]) { rim = true; break; }
          }
        }
        if (!rim) setTile(map, t[0], t[1], T.WATER);
      });
    } else if (kind === 'pillars') {
      tiles.forEach(t => {
        if ((t[0] & 1) || (t[1] & 1)) return;
        const open = [[1, 0], [-1, 0], [0, 1], [0, -1]].every(d => getTile(map, t[0] + d[0], t[1] + d[1]) === T.FLOOR);
        if (open) setTile(map, t[0], t[1], T.WALL);
      });
    } else if (kind === 'rubble' || kind === 'collapse') {
      tiles.forEach(t => {
        const period = kind === 'collapse' ? 5 : 8;
        if (hash(t[0], t[1]) % period !== 0) return;
        const open = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(d => getTile(map, t[0] + d[0], t[1] + d[1]) === T.FLOOR).length;
        if (open >= 3) setTile(map, t[0], t[1], T.WALL);
      });
    } else if (kind === 'altar') {
      const c = tiles[(tiles.length / 2) | 0];
      setTile(map, c[0], c[1], T.STONE);
      if (getTile(map, c[0] + 1, c[1]) === T.FLOOR) setTile(map, c[0] + 1, c[1], T.STONE);
      if (getTile(map, c[0], c[1] + 1) === T.FLOOR) setTile(map, c[0], c[1] + 1, T.STONE);
    } else if (kind === 'bridge') {
      const ys = tiles.map(t => t[1]).sort((a, b) => a - b);
      const mid = ys[(ys.length / 2) | 0];
      const row = tiles.filter(t => t[1] === mid).sort((a, b) => a[0] - b[0]);
      const keep = (row.length / 2) | 0;
      row.forEach((t, i) => {
        if (i === keep || i === keep - 1) return;
        setTile(map, t[0], t[1], T.WATER);
      });
    }
    if (!landmarkOk(map)) map.tiles.set(before);
  }

  function landmarkOk(map) {
    const up = map.stairsUp;
    const goal = map.stairsDown || map.triggers[0];
    if (!up || !goal) return false;
    const locked = emptyState();
    const keyed = emptyState();
    map.blocks.forEach(b => { keyed.flags[b.flag] = true; });
    const door = map.blocks.find(b => /-key$/.test(b.flag));
    const key = map.chests.find(c => c.givesFlag && (!door || c.givesFlag === door.flag));
    if (key && LH.bfs(map, up.x, up.y, key.x, key.y, locked) < 0) return false;
    if (door && goal && LH.bfs(map, up.x, up.y, goal.x, goal.y, locked) >= 0) return false;
    if (LH.bfs(map, up.x, up.y, goal.x, goal.y, keyed) < 0) return false;
    if (floorShape(map, keyed).neck > 14) return false;
    return true;
  }

  function trimMap(map) {
    let x0 = map.w, y0 = map.h, x1 = 0, y1 = 0;
    let any = false;
    for (let y = 0; y < map.h; y++) {
      for (let x = 0; x < map.w; x++) {
        if (map.tiles[y * map.w + x] === T.WALL) continue;
        any = true;
        if (x < x0) x0 = x;
        if (y < y0) y0 = y;
        if (x > x1) x1 = x;
        if (y > y1) y1 = y;
      }
    }
    if (!any) return;
    x0 = Math.max(0, x0 - 1);
    y0 = Math.max(0, y0 - 1);
    x1 = Math.min(map.w - 1, x1 + 1);
    y1 = Math.min(map.h - 1, y1 + 1);
    const w = x1 - x0 + 1, h = y1 - y0 + 1;
    if (w === map.w && h === map.h && x0 === 0 && y0 === 0) return;
    const tiles = new Uint8Array(w * h);
    tiles.fill(T.WALL);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) tiles[y * w + x] = map.tiles[(y + y0) * map.w + (x + x0)];
    }
    map.tiles = tiles;
    map.w = w;
    map.h = h;
    const shift = o => { if (!o) return; o.x -= x0; o.y -= y0; };
    map.chests.forEach(shift);
    map.blocks.forEach(shift);
    map.npcs.forEach(shift);
    map.triggers.forEach(shift);
    (map.decor || []).forEach(shift);
    (map.plates || []).forEach(shift);
    shift(map.stairsUp);
    shift(map.stairsUpLand);
    shift(map.stairsDown);
    shift(map.stairsDownLand);
  }

  function requiredWalk(map) {
    const up = map.stairsUp;
    const goal = map.stairsDown || map.triggers[0];
    if (!up || !goal) return 0;
    const locked = emptyState();
    const keyed = emptyState();
    map.blocks.forEach(b => { keyed.flags[b.flag] = true; });
    const door = map.blocks.find(b => /-key$/.test(b.flag));
    const key = map.chests.find(c => c.givesFlag && (!door || c.givesFlag === door.flag));
    if (key && door) {
      const a = LH.bfs(map, up.x, up.y, key.x, key.y, locked);
      const b = LH.bfs(map, key.x, key.y, goal.x, goal.y, keyed);
      if (a < 0 || b < 0) return 0;
      return a + b;
    }
    const d = LH.bfs(map, up.x, up.y, goal.x, goal.y, keyed);
    return d < 0 ? 0 : d;
  }

  function tunedRate(spec, steps) {
    const old = spineTarget(spec);
    const oldRate = spec.encRate;
    if (!steps || steps >= old) return oldRate;
    const oldFights = old / (3 + 1 / oldRate);
    const denom = steps / oldFights - 3;
    const rate = denom > 0.4 ? Math.min(0.36, 1 / denom) : 0.36;
    return Math.round(rate * 1000) / 1000;
  }

  function linkDungeon(spec, floors, maps) {
    for (let i = 0; i < floors.length; i++) {
      const map = floors[i];
      const up = map.stairsUp;
      if (i === 0) {
        if (spec.mouth) {
          map.warps.push({ x: up.x, y: up.y, to: 'world', tx: spec.mouth.x, ty: spec.mouth.y + 1 });
          map.return = { map: 'world', x: spec.mouth.x, y: spec.mouth.y + 1 };
        } else {
          map.warps.push({ x: up.x, y: up.y, to: 'saltwharf', tx: 18, ty: 26 });
          map.return = { map: 'saltwharf', x: 18, y: 26 };
        }
      } else {
        map.return = floors[0].return;
        const prev = floors[i - 1];
        map.warps.push({
          x: up.x, y: up.y, to: prev.id,
          tx: prev.stairsDownLand.x, ty: prev.stairsDownLand.y
        });
      }
      if (map.stairsDown) {
        const next = floors[i + 1];
        map.warps.push({
          x: map.stairsDown.x, y: map.stairsDown.y, to: next.id,
          tx: next.stairsUpLand.x, ty: next.stairsUpLand.y
        });
      }
      maps[map.id] = map;
    }
    if (spec.mouth) {
      const world = maps.world;
      const m = spec.mouth;
      stampCave(world, m.x, m.y);
      const warp = {
        x: m.x, y: m.y, to: floors[0].id,
        tx: floors[0].stairsUpLand.x, ty: floors[0].stairsUpLand.y
      };
      if (spec.lockedMouth === 'chapel') {
        world.blocks.push({ x: m.x, y: m.y, flag: 'chapelKey', deny: 'THE CHAPEL DOOR IS LOCKED.' });
      }
      world.warps.push(warp);
      world.landmarks.push({ id: spec.id, name: spec.name, kind: 'dungeon', x: m.x, y: m.y });
      /* Approach tile south of the mouth must stay open. */
      const south = getTile(world, m.x, m.y + 1);
      if (south === T.MOUNTAIN || south === T.WALL || south === T.WATER) {
        setTile(world, m.x, m.y + 1, T.GRASS);
      }
    }
  }

  const TOWN_DEFS = [
    { id: 'millhaven', name: 'MILLHAVEN', door: LH.PLACES.millhaven, npcs: [
      { slot: 'shop', ref: 'mira', name: 'MIRA' },
      { slot: 'inn', ref: 'hob', name: 'HOB' },
      { slot: 'plaza', ref: 'child', name: 'PIP', sprite: 'child' },
      { slot: 'house', ref: 'elderMill', name: 'NESS', sprite: 'woman' }
    ], chests: [{ id: 'mill-leaf', x: 30, y: 20, item: 'mendleaf', qty: 2 }] },
    { id: 'reedmarket', name: 'REEDMARKET', door: LH.PLACES.reedmarket, npcs: [
      { slot: 'shop', ref: 'reedShop', name: 'VENDOR' },
      { slot: 'inn', ref: 'reedInn', name: 'HOST' },
      { slot: 'plaza', ref: 'healer', name: 'HEALER SENNA', sprite: 'priest' },
      { slot: 'house', ref: 'carpenter', name: 'CARPENTER DODD' },
      { slot: 'plaza', ref: 'fisher', name: 'FISHER', x: 28, y: 22, sprite: 'man' }
    ] },
    { id: 'fairhollow', name: 'FAIRHOLLOW', door: LH.PLACES.fairhollow, npcs: [
      { slot: 'shop', ref: 'fairShop', name: 'MERCHANT' },
      { slot: 'inn', ref: 'fairInn', name: 'HOST' },
      { slot: 'house', ref: 'priest', name: 'PRIEST ELUN', sprite: 'priest' },
      { slot: 'plaza', ref: 'bard', name: 'BARD LUTE', x: 24, y: 20, sprite: 'bard' },
      { slot: 'plaza', ref: 'fairGuard', name: 'GUARD', x: 28, y: 16, sprite: 'guard' }
    ] },
    { id: 'stonehearth', name: 'STONEHEARTH', door: LH.PLACES.stonehearth, npcs: [
      { slot: 'shop', ref: 'stoneShop', name: 'SMITH' },
      { slot: 'inn', ref: 'stoneInn', name: 'HOST' },
      { slot: 'house', ref: 'miner', name: 'MINER BRAM', sprite: 'miner' }
    ] },
    { id: 'saltwharf', name: 'SALTWHARF', door: LH.PLACES.saltwharf, npcs: [
      { slot: 'shop', ref: 'saltShop', name: 'CHANDLER' },
      { slot: 'inn', ref: 'saltInn', name: 'HOST' },
      { slot: 'house', ref: 'captain', name: 'CAPTAIN RYE', sprite: 'captain' },
      { slot: 'plaza', ref: 'dockhand', name: 'DOCKHAND', x: 30, y: 16, sprite: 'man' },
      { slot: 'plaza', ref: 'sailor', name: 'SAILOR', x: 10, y: 22, sprite: 'man' }
    ] },
    { id: 'ashmarket', name: 'ASHMARKET', door: LH.PLACES.ashmarket, npcs: [
      { slot: 'shop', ref: 'ashShop', name: 'GLASSWRIGHT' },
      { slot: 'inn', ref: 'ashInn', name: 'HOST' },
      { slot: 'house', ref: 'ashElder', name: 'ELDER SABLE', sprite: 'elder' },
      { slot: 'plaza', ref: 'glazier', name: 'GLAZIER', x: 28, y: 20, sprite: 'woman' }
    ] },
    { id: 'whitehearth', name: 'WHITEHEARTH', door: LH.PLACES.whitehearth, npcs: [
      { slot: 'shop', ref: 'whiteShop', name: 'SMITH' },
      { slot: 'inn', ref: 'whiteInn', name: 'HOST' },
      { slot: 'house', ref: 'tailor', name: 'TAILOR NIA', sprite: 'tailor' },
      { slot: 'plaza', ref: 'hunter', name: 'HUNTER', x: 26, y: 20, sprite: 'man' }
    ] },
    { id: 'thornrest', name: 'THORNREST', door: LH.PLACES.thornrest, npcs: [
      { slot: 'shop', ref: 'thornShop', name: 'WARDEN' },
      { slot: 'inn', ref: 'thornInn', name: 'HOST' },
      { slot: 'house', ref: 'hermit', name: 'HERMIT', sprite: 'hermit' }
    ] },
    { id: 'vigil', name: 'VIGIL', door: LH.PLACES.vigil, npcs: [
      { slot: 'shop', ref: 'vigilShop', name: 'QUARTERMASTER' },
      { slot: 'inn', ref: 'vigilInn', name: 'HOST' },
      { slot: 'house', ref: 'watcher', name: 'WATCHER', sprite: 'guard' },
      { slot: 'plaza', ref: 'veteran', name: 'VETERAN', x: 26, y: 20, sprite: 'guard' }
    ] }
  ];

  function placeTowns(maps) {
    const world = maps.world;
    const castleDoor = LH.PLACES.castle;
    maps.firstkeep = buildCastle(castleDoor);
    stampHouse(world, castleDoor[0], castleDoor[1]);
    world.warps.push({
      x: castleDoor[0], y: castleDoor[1], to: 'firstkeep',
      tx: maps.firstkeep.enter.x, ty: maps.firstkeep.enter.y
    });
    const sancDoor = LH.PLACES.sanctum;
    maps.sanctum = buildSanctum(sancDoor);
    stampHouse(world, sancDoor[0], sancDoor[1]);
    world.warps.push({
      x: sancDoor[0], y: sancDoor[1], to: 'sanctum',
      tx: maps.sanctum.enter.x, ty: maps.sanctum.enter.y
    });
    TOWN_DEFS.forEach(def => {
      const map = buildStandardTown(def);
      maps[def.id] = map;
      stampHouse(world, def.door[0], def.door[1]);
      world.warps.push({
        x: def.door[0], y: def.door[1], to: def.id,
        tx: map.enter.x, ty: map.enter.y
      });
    });
    world.signs.push(
      { x: castleDoor[0] + 6, y: castleDoor[1] + 1, text: 'FIRSTKEEP' },
      { x: LH.PLACES.millhaven[0] + 6, y: LH.PLACES.millhaven[1] + 1, text: 'MILLHAVEN' }
    );
    world.landmarks.push(
      { id: 'firstkeep', name: 'FIRSTKEEP', kind: 'town', x: castleDoor[0], y: castleDoor[1] },
      { id: 'sanctum', name: 'SANCTUM', kind: 'town', x: sancDoor[0], y: sancDoor[1] }
    );
    TOWN_DEFS.forEach(def => {
      world.landmarks.push({ id: def.id, name: def.name, kind: 'town', x: def.door[0], y: def.door[1] });
    });
    const P = LH.PLACES;
    world.landmarks.push({ id: 'tidevault', name: 'TIDEVAULT', kind: 'dungeon', x: P.tidevault[0], y: P.tidevault[1] });
    world.chests.push(
      { id: 'locket', x: P.locket[0], y: P.locket[1], item: 'locket', qty: 1 },
      { id: 'chart', x: P.chart[0], y: P.chart[1], item: 'chart', qty: 1, note: "AN OLD CARTOGRAPHER'S CHART. THE LANDS ARE DRAWN." },
      { id: 'peltcache', x: P.pelt[0], y: P.pelt[1], item: 'pelt', qty: 3 },
      { id: 'vale-cache', x: P.valeCache[0], y: P.valeCache[1], gold: 45 },
      { id: 'meadow-cache', x: P.meadowCache[0], y: P.meadowCache[1], item: 'manadrop', qty: 2 },
      { id: 'salt-cache', x: P.saltCache[0], y: P.saltCache[1], gold: 180 },
      { id: 'ash-cache', x: P.ashCache[0], y: P.ashCache[1], gold: 240 }
    );
    world.pickups.push(
      { kind: 'fountain', id: 'fount-vale', x: P.fountVale[0], y: P.fountVale[1] },
      { kind: 'fountain', id: 'fount-marsh', x: P.fountMarsh[0], y: P.fountMarsh[1] },
      { kind: 'fountain', id: 'fount-peaks', x: P.fountPeaks[0], y: P.fountPeaks[1] },
      { kind: 'fountain', id: 'fount-frost', x: P.fountFrost[0], y: P.fountFrost[1] },
      { kind: 'lily', id: 'lily1', x: P.lily1[0], y: P.lily1[1] },
      { kind: 'lily', id: 'lily2', x: P.lily2[0], y: P.lily2[1] },
      { kind: 'lily', id: 'lily3', x: P.lily3[0], y: P.lily3[1] }
    );
  }

  function floorShape(map, state) {
    const w = map.w, h = map.h;
    const goal = map.stairsDown || (map.triggers && map.triggers[0]);
    const sx = map.stairsUp.x, sy = map.stairsUp.y;
    let openN = 0, forks = 0;
    const deg = new Int16Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const t = map.tiles[y * w + x];
        if (t !== T.WALL && t !== T.NONE) openN++;
        if (!walkable(map, x, y, state)) continue;
        let n = 0;
        if (walkable(map, x + 1, y, state)) n++;
        if (walkable(map, x - 1, y, state)) n++;
        if (walkable(map, x, y + 1, state)) n++;
        if (walkable(map, x, y - 1, state)) n++;
        deg[y * w + x] = n;
        if (n >= 3) forks++;
      }
    }
    let neck = 0, turns = 0;
    if (goal) {
      const prev = new Int32Array(w * h);
      prev.fill(-1);
      const seen = new Uint8Array(w * h);
      const qx = [sx], qy = [sy];
      seen[sy * w + sx] = 1;
      let qs = 0, hit = sx === goal.x && sy === goal.y;
      while (qs < qx.length && !hit) {
        const x = qx[qs], y = qy[qs]; qs++;
        if (x === goal.x && y === goal.y) { hit = true; break; }
        const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        for (let d = 0; d < 4; d++) {
          const nx = x + dirs[d][0], ny = y + dirs[d][1];
          if (!walkable(map, nx, ny, state)) continue;
          const i = ny * w + nx;
          if (seen[i]) continue;
          seen[i] = 1;
          prev[i] = y * w + x;
          qx.push(nx); qy.push(ny);
        }
      }
      const path = [];
      let i = goal.y * w + goal.x;
      const start = sy * w + sx;
      if (seen[i]) {
        path.push([goal.x, goal.y]);
        while (i !== start && i >= 0) {
          i = prev[i];
          if (i < 0) break;
          path.push([i % w, (i / w) | 0]);
        }
      }
      let run = 0, last = null;
      for (let p = path.length - 1; p >= 0; p--) {
        const x = path[p][0], y = path[p][1];
        if (deg[y * w + x] <= 2) run++;
        else run = 0;
        if (run > neck) neck = run;
        if (last) {
          const dx = x - last[0], dy = y - last[1];
          if (last[2] && (dx !== last[2][0] || dy !== last[2][1])) turns++;
          last[2] = [dx, dy];
        } else last = [x, y, null];
      }
    }
    return { neck: neck, fill: openN / (w * h), forks: forks, turns: turns };
  }

  function validate(maps) {
    const err = LH.buildErrors;
    const open = LH.openState();
    const castle = maps.firstkeep;
    if (!walkable(castle, castle.start.x, castle.start.y, open)) err.push('start blocked');
    const south = LH.bfs(castle, castle.start.x, castle.start.y, 14, 22, open);
    if (south < 0) err.push('cannot leave throne');
    /* Dungeon connectivity with and without keys. */
    const layouts = {};
    LH.DUNGEONS.forEach(spec => {
      for (let f = 1; f <= spec.floors; f++) {
        const map = maps[spec.id + '-f' + f];
        if (!map) { err.push('missing ' + spec.id + ' ' + f); continue; }
        const locked = emptyState();
        const keyed = emptyState();
        map.blocks.forEach(b => { keyed.flags[b.flag] = true; });
        const sx = map.stairsUpLand.x, sy = map.stairsUpLand.y;
        const door = map.blocks.find(b => /-key$/.test(b.flag));
        const key = map.chests.find(c => c.givesFlag && (!door || c.givesFlag === door.flag));
        if (door && !key) err.push('no key ' + map.id);
        if (key) {
          if (LH.bfs(map, sx, sy, key.x, key.y, locked) < 0) err.push('key unreachable ' + map.id);
        }
        if (door) {
          const goal = map.stairsDown || map.triggers[0];
          if (goal && LH.bfs(map, sx, sy, goal.x, goal.y, locked) >= 0) err.push('door does not block ' + map.id);
        }
        if (map.stairsDown) {
          if (LH.bfs(map, sx, sy, map.stairsDown.x, map.stairsDown.y, keyed) < 0) err.push('stairs unreachable ' + map.id);
        }
        if (map.triggers.length) {
          const t = map.triggers[0];
          if (LH.bfs(map, sx, sy, t.x, t.y, keyed) < 0) err.push('boss unreachable ' + map.id);
        }
        const sig = (() => {
          let h = 2166136261;
          for (let i = 0; i < map.tiles.length; i++) h = Math.imul(h ^ map.tiles[i], 16777619);
          return h >>> 0;
        })();
        if (layouts[sig]) err.push('layout clone ' + map.id + ' ' + layouts[sig]);
        layouts[sig] = map.id;
        if (!map.stairsUp) err.push('no up stair ' + map.id);
        const upT = map.tiles[map.stairsUp.y * map.w + map.stairsUp.x];
        if (upT !== T.STAIRU) err.push('up stair hidden ' + map.id);
        if (map.stairsDown) {
          const downT = map.tiles[map.stairsDown.y * map.w + map.stairsDown.x];
          if (downT !== T.STAIRD) err.push('down stair hidden ' + map.id);
        }
        const shape = floorShape(map, keyed);
        if (shape.neck > 14) err.push('thin corridor ' + map.id + ' ' + shape.neck);
        if (shape.fill < 0.34) err.push('empty floor ' + map.id + ' ' + shape.fill.toFixed(2));
        if (shape.forks < 8) err.push('no rooms ' + map.id);
        if (shape.turns < 2) err.push('straight floor ' + map.id);
        const goalP = map.stairsDown || map.triggers[0];
        if (goalP && Math.abs(goalP.x - sx) + Math.abs(goalP.y - sy) < 8) err.push('stairs together ' + map.id);
        map.warps.forEach(w => {
          const dest = maps[w.to];
          if (!dest) err.push('bad warp ' + map.id + ' -> ' + w.to);
          else if (!walkable(dest, w.tx, w.ty, open)) err.push('warp lands in wall ' + map.id + ' -> ' + w.to);
        });
      }
    });
    const world = maps.world;
    world.warps.forEach(w => {
      const dest = maps[w.to];
      if (!dest) err.push('world warp missing ' + w.to);
      else if (!walkable(dest, w.tx, w.ty, open)) err.push('world warp blocked ' + w.to);
    });
    /* Every town door approach (south tile) should be walkable with all gates open. */
    TOWN_DEFS.concat([
      { id: 'firstkeep', door: LH.PLACES.castle },
      { id: 'sanctum', door: LH.PLACES.sanctum }
    ]).forEach(def => {
      const x = def.door[0], y = def.door[1] + 1;
      if (!walkable(world, x, y, open)) err.push('town approach blocked ' + def.id);
    });
    /* Mouth approaches. */
    LH.DUNGEONS.forEach(spec => {
      if (!spec.mouth) return;
      if (!walkable(world, spec.mouth.x, spec.mouth.y + 1, open)) err.push('cave approach blocked ' + spec.id);
    });
    /* Props stand on passable ground. */
    world.chests.forEach(c => {
      if (!walkable(world, c.x, c.y, open)) err.push('chest buried ' + c.id);
    });
    world.pickups.forEach(p => {
      if (!LH.passable(getTile(world, p.x, p.y), open)) err.push('pickup buried ' + p.id);
    });
    /* Quest order. Each leg is the approach tile south of a door or a mouth. */
    const ap = id => [LH.PLACES[id][0], LH.PLACES[id][1] + 1];
    const castleOut = ap('castle');
    const mill = ap('millhaven');
    const dew = ap('dewspring');
    const sanc = ap('sanctum');
    const reed = ap('reedmarket');
    const mire = ap('mirefen');
    const fair = ap('fairhollow');
    const chapel = ap('chapel');
    const stone = ap('stonehearth');
    const crypt = ap('crypt');
    const salt = ap('saltwharf');
    const wreck = ap('wreck');
    const vigil = ap('vigil');
    const ash = ap('ashmarket');
    const pyramid = ap('pyramid');
    const white = ap('whitehearth');
    const ice = ap('icehollow');
    const thorn = ap('thornrest');
    const ruin = ap('ruin');
    const night = ap('nightspire');
    const chart = LH.PLACES.chart.slice();
    function withFlags(flags, items) {
      const st = emptyState();
      Object.keys(flags).forEach(k => { st.flags[k] = flags[k]; });
      if (items) Object.keys(items).forEach(k => { st.items[k] = items[k]; });
      return st;
    }
    const legs = [
      ['castle-mill', castleOut, mill, {}],
      ['mill-dew', mill, dew, {}],
      ['dew-sanctum', dew, sanc, {}],
      ['vale-chart', castleOut, chart, {}],
      ['vale-reed', castleOut, reed, { lampDew: 'set' }],
      ['reed-mire', reed, mire, { lampDew: 'set' }],
      ['meadow-fair', sanc, fair, {}],
      ['fair-chapel', fair, chapel, {}],
      ['meadow-stone', sanc, stone, { hooks: true }],
      ['stone-crypt', stone, crypt, { hooks: true }],
      ['meadow-salt', sanc, salt, { lampStone: 'set' }],
      ['salt-wreck', salt, wreck, { lampStone: 'set' }],
      ['salt-vigil', salt, vigil, { lampStone: 'set' }],
      ['marsh-ash', reed, ash, { lampDew: 'set', bridgeFixed: true }],
      ['ash-pyramid', ash, pyramid, { lampDew: 'set', bridgeFixed: true, lens: true }],
      ['frost-white', stone, white, { hooks: true }],
      ['white-ice', white, ice, { hooks: true, cloak: true }],
      ['peaks-thorn', stone, thorn, { hooks: true, shears: true }],
      ['thorn-ruin', thorn, ruin, { hooks: true, shears: true }],
      ['salt-night', salt, night, { lampStone: 'set', nightPass: true }]
    ];
    world.story = [];
    legs.forEach(leg => {
      const items = leg[0] === 'peaks-thorn' || leg[0] === 'thorn-ruin' ? { shears: 1 } : null;
      const flags = Object.assign({}, leg[3]);
      if (items) delete flags.shears;
      const st = withFlags(flags, items);
      const d = LH.bfs(world, leg[1][0], leg[1][1], leg[2][0], leg[2][1], st);
      world.story.push({ id: leg[0], steps: d });
      if (d < 0) err.push('quest path broken ' + leg[0]);
    });
    const blocked = [
      ['marsh-before-lamp', castleOut, reed, {}],
      ['peaks-before-hooks', sanc, stone, {}],
      ['frost-before-cloak', white, ice, { hooks: true }],
      ['desert-before-bridge', reed, ash, { lampDew: 'set' }],
      ['pyramid-before-lens', ash, pyramid, { lampDew: 'set', bridgeFixed: true }],
      ['salt-before-slide', sanc, salt, {}],
      ['night-before-pass', salt, night, { lampStone: 'set' }],
      ['thorn-before-shears', stone, thorn, { hooks: true }]
    ];
    blocked.forEach(leg => {
      const d = LH.bfs(world, leg[1][0], leg[1][1], leg[2][0], leg[2][1], withFlags(leg[3]));
      if (d >= 0) err.push('gate skipped ' + leg[0] + ' ' + d);
    });
    /* NPCs stand on floors. */
    Object.keys(maps).forEach(id => {
      const map = maps[id];
      map.npcs.forEach(n => {
        if (!walkable(map, n.x, n.y, open)) err.push('npc in wall ' + id + ' ' + n.name);
      });
    });
  }

  LH.buildAll = function () {
    LH.buildErrors = [];
    const maps = {};
    buildOverworld(maps);
    placeTowns(maps);
    LH.DUNGEONS.forEach(spec => {
      const floors = [];
      for (let f = 1; f <= spec.floors; f++) floors.push(buildFloor(spec, f));
      linkDungeon(spec, floors, maps);
    });
    Object.keys(maps).forEach(id => {
      (maps[id].chests || []).forEach(c => { if (!c.tier) c.tier = LH.chestTier(c); });
    });
    validate(maps);
    LH.maps = maps;
    const castle = maps.firstkeep;
    LH.START = { map: 'firstkeep', x: castle.start.x, y: castle.start.y, dir: 'up' };
    return maps;
  };
})(typeof window !== 'undefined' ? window : globalThis);
