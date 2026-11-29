/* Lantern Heir — overworld, towns, and serpentine dungeons. */
(function (root) {
  const LH = root.LH = root.LH || {};
  const T = LH.T;
  const RW = 9, RH = 7, GAP = 7, PAD = 3;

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

  /* Organic land. Radii are the maximum coast; noise only pulls the edge in,
     so neighboring blobs keep a mountain or sea gap for the roads. */
  const BLOBS = [
    { id: 'vale', cx: 76, cy: 342, rx: 70, ry: 58, ter: T.GRASS },
    { id: 'meadow', cx: 298, cy: 342, rx: 64, ry: 52, ter: T.GRASS },
    { id: 'salt', cx: 342, cy: 207, rx: 60, ry: 52, ter: T.GRASS },
    { id: 'marsh', cx: 84, cy: 467, rx: 84, ry: 52, ter: T.SWAMP },
    { id: 'desert', cx: 313, cy: 467, rx: 78, ry: 48, ter: T.SAND },
    { id: 'peaks', cx: 206, cy: 76, rx: 64, ry: 64, ter: T.GRASS },
    { id: 'frost', cx: 344, cy: 70, rx: 50, ry: 52, ter: T.SNOW },
    { id: 'thorn', cx: 66, cy: 72, rx: 48, ry: 54, ter: T.FOREST },
    { id: 'night', cx: 340, cy: 130, rx: 26, ry: 14, ter: T.CRACK }
  ];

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

  function ellip(b, x, y) {
    const dx = (x - b.cx) / b.rx;
    const dy = (y - b.cy) / b.ry;
    return dx * dx + dy * dy;
  }

  function inBlob(b, x, y) {
    const wx = Math.round((fbm(x * 0.07, y * 0.07) - 0.5) * 18);
    const wy = Math.round((fbm(x * 0.07 + 25, y * 0.07) - 0.5) * 18);
    const n = fbm(x + b.cx * 0.1, y + b.cy * 0.1);
    const r = 0.84 + n * 0.16;
    if (ellip(b, x, y) > 1.04 * 1.04) return false;
    return ellip(b, x + wx, y + wy) < r * r;
  }

  function blobAt(x, y) {
    for (let i = 0; i < BLOBS.length; i++) {
      if (inBlob(BLOBS[i], x, y)) return BLOBS[i];
    }
    return null;
  }

  function inRoadBand(spec, x, y) {
    for (let r = 0; r < spec.roads.length; r++) {
      const segs = spec.roads[r].segs;
      for (let s = 0; s < segs.length; s++) {
        const seg = segs[s];
        const n = fbm(x * 0.3 + 4, y * 0.3);
        const reach = ((seg.amp | 0) + 8) * (0.45 + n * 0.85);
        if (seg.axis === 'h') {
          const lo = Math.min(seg.x1, seg.x2) - 2;
          const hi = Math.max(seg.x1, seg.x2) + 2;
          if (x >= lo && x <= hi && Math.abs(y - seg.y) <= reach) return true;
        } else {
          const lo = Math.min(seg.y1, seg.y2) - 2;
          const hi = Math.max(seg.y1, seg.y2) + 2;
          if (y >= lo && y <= hi && Math.abs(x - seg.x) <= reach) return true;
        }
      }
    }
    return false;
  }

  function buildOverworld(maps) {
    const spec = LH.WORLD;
    const map = makeMap('world', 'DUSKREACH', spec.w, spec.h);
    map.region = new Uint8Array(spec.w * spec.h);
    map.landmarks = [];
    const names = ['none', 'vale', 'meadow', 'salt', 'marsh', 'desert', 'peaks', 'frost', 'thorn', 'night'];
    const rindex = {};
    names.forEach((n, i) => { rindex[n] = i; });
    map.regionNames = names;
    map.tiles.fill(T.WATER);

    for (let y = 0; y < spec.h; y++) {
      for (let x = 0; x < spec.w; x++) {
        const b = blobAt(x, y);
        const i = idx(spec.w, x, y);
        if (b) {
          let ter = b.ter;
          const hv = hash(x, y) % 100;
          if (ter === T.GRASS && hv < 7) ter = T.FLOWER;
          if (ter === T.GRASS && fbm(x + 80, y) > 0.74) ter = T.FOREST;
          if (ter === T.FOREST && fbm(x, y + 40) > 0.78 && hv < 18) ter = T.TREE;
          if ((ter === T.GRASS || ter === T.FOREST || ter === T.SAND) && fbm(x, y + 220) > 0.88 && hv < 12) ter = T.MOUNTAIN;
          map.tiles[i] = ter;
          map.region[i] = rindex[b.id] || 0;
        }
      }
    }

    /* A narrow bed under the winding road, so a pinched range cannot drop the path into the sea. */
    spec.roads.forEach(road => {
      road.segs.forEach(seg => {
        const pts = switchback(seg);
        for (let i = 0; i < pts.length - 1; i++) {
          let x = pts[i][0], y = pts[i][1];
          const x2 = pts[i + 1][0], y2 = pts[i + 1][1];
          const dx = Math.sign(x2 - x), dy = Math.sign(y2 - y);
          const stamp = (sx, sy) => {
            const rad = 4 + (hash(sx, sy) % 3);
            for (let oy = -rad; oy <= rad; oy++) {
              for (let ox = -rad; ox <= rad; ox++) {
                if (ox * ox + oy * oy > rad * rad) continue;
                if (getTile(map, sx + ox, sy + oy) === T.WATER) setTile(map, sx + ox, sy + oy, T.MOUNTAIN);
              }
            }
          };
          stamp(x, y);
          let guard = 0;
          while ((x !== x2 || y !== y2) && guard++ < 4000) {
            x += dx; y += dy;
            stamp(x, y);
          }
        }
      });
    });

    /* A peninsula off the meadow and a small island, painted only onto open sea. */
    function paintOntoSea(cx, cy, rx, ry, ter, region) {
      for (let y = cy - ry - 2; y <= cy + ry + 2; y++) {
        for (let x = cx - rx - 2; x <= cx + rx + 2; x++) {
          if (getTile(map, x, y) !== T.WATER) continue;
          const dx = (x - cx) / rx, dy = (y - cy) / ry;
          const n = fbm(x + 11, y + 13);
          if (dx * dx + dy * dy < (0.85 + n * 0.15) * (0.85 + n * 0.15)) {
            setTile(map, x, y, ter);
            const i = idx(spec.w, x, y);
            if (map.region[i] === 0) map.region[i] = rindex[region] || 0;
          }
        }
      }
    }
    paintOntoSea(378, 338, 18, 10, T.GRASS, 'meadow');
    paintOntoSea(28, 210, 16, 11, T.GRASS, 'vale');

    /* Lakes and a marsh river. Skip tiles that will hold a person, a chest, or a road. */
    const reserved = [
      [58, 328], [46, 358], [96, 348], [108, 362], [40, 312], [36, 370],
      [318, 322], [286, 348], [300, 360], [262, 366], [274, 318],
      [55, 455], [118, 470], [36, 478], [36, 492], [96, 490], [78, 448],
      [276, 448], [310, 488], [260, 450],
      [190, 78], [230, 55], [175, 110], [200, 46],
      [322, 70], [368, 58], [330, 40], [318, 96],
      [50, 74], [88, 42],
      [316, 190], [360, 206], [352, 214], [308, 180],
      [340, 134], [64, 330], [52, 360]
    ];
    function reservedAt(x, y) {
      for (let i = 0; i < reserved.length; i++) {
        const p = reserved[i];
        if (Math.abs(p[0] - x) <= 3 && Math.abs(p[1] - y) <= 3) return true;
      }
      return false;
    }
    function digLake(cx, cy, rx, ry) {
      for (let y = cy - ry; y <= cy + ry; y++) {
        for (let x = cx - rx; x <= cx + rx; x++) {
          const dx = (x - cx) / rx, dy = (y - cy) / ry;
          if (dx * dx + dy * dy > 1) continue;
          if (reservedAt(x, y) || inRoadBand(spec, x, y)) continue;
          const t = getTile(map, x, y);
          if (t === T.GRASS || t === T.FLOWER || t === T.FOREST || t === T.SWAMP || t === T.SAND || t === T.SNOW) {
            setTile(map, x, y, T.WATER);
          }
        }
      }
    }
    digLake(100, 368, 5, 3);
    digLake(250, 330, 4, 3);
    digLake(120, 455, 4, 6);
    digLake(186, 90, 4, 3);
    let rx = 128, ry = 448;
    for (let n = 0; n < 70; n++) {
      rx += (hash(n, 8) % 3) - 1;
      ry += 1;
      if (rx < 112) rx = 112;
      if (rx > 140) rx = 140;
      if (!reservedAt(rx, ry) && !inRoadBand(spec, rx, ry)) {
        const t = getTile(map, rx, ry);
        if (t === T.SWAMP || t === T.GRASS || t === T.FLOWER) setTile(map, rx, ry, T.WATER);
      }
    }

    /* Keep every town, mouth, chest, and spring on open ground. */
    const byId = {};
    BLOBS.forEach(b => { byId[b.id] = b; });
    const pads = [
      ['vale', 58, 328], ['vale', 46, 358], ['vale', 96, 348], ['vale', 108, 362], ['vale', 40, 312], ['vale', 36, 370],
      ['meadow', 318, 322], ['meadow', 286, 348], ['meadow', 300, 360], ['meadow', 262, 366], ['meadow', 274, 318],
      ['marsh', 55, 455], ['marsh', 118, 470], ['marsh', 36, 478], ['marsh', 36, 492], ['marsh', 96, 490], ['marsh', 78, 448],
      ['desert', 276, 448], ['desert', 310, 488], ['desert', 260, 450],
      ['peaks', 190, 78], ['peaks', 230, 55], ['peaks', 175, 110], ['peaks', 200, 46],
      ['frost', 322, 70], ['frost', 368, 58], ['frost', 330, 40], ['frost', 318, 96],
      ['thorn', 50, 74], ['thorn', 88, 42],
      ['salt', 316, 190], ['salt', 360, 206], ['salt', 352, 214], ['salt', 308, 180],
      ['night', 340, 134]
    ];
    pads.forEach(p => {
      const b = byId[p[0]];
      const ter = b ? b.ter : T.GRASS;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          if (dx * dx + dy * dy > 5) continue;
          const x = p[1] + dx, y = p[2] + dy;
          const t = getTile(map, x, y);
          if (t === T.WATER || t === T.MOUNTAIN || t === T.TREE || t === T.SHORE || t === T.FOREST) {
            setTile(map, x, y, ter);
            const i = idx(spec.w, x, y);
            if (i >= 0 && i < map.region.length) map.region[i] = rindex[p[0]] || map.region[i];
          }
        }
      }
    });

    const base = map.tiles.slice();
    map.roadLengths = {};
    for (const road of spec.roads) {
      let carved = [];
      for (const seg of road.segs) {
        const pts = switchback(seg);
        const part = carvePolyline(map, pts);
        if (seg.gate) {
          const at = Math.max(0, Math.min(part.length - 1, Math.floor(seg.gate.at * part.length)));
          let placed = false;
          for (let rad = 0; rad < part.length && !placed; rad++) {
            for (const sign of [0, 1, -1]) {
              const k = at + sign * rad;
              if (k < 0 || k >= part.length) continue;
              const [gx, gy] = part[k];
              const bi = idx(spec.w, gx, gy);
              if (base[bi] !== T.MOUNTAIN) continue;
              if (!blocksAsChoke(map, gx, gy, emptyState())) continue;
              setTile(map, gx, gy, seg.gate.terrain);
              placed = true;
              break;
            }
            if (placed) break;
          }
          if (!placed) LH.buildErrors.push('gate failed on ' + road.id);
        }
        carved = carved.concat(part);
      }
      map.roadLengths[road.id] = carved.length;
    }

    /* Wavy curtains, not rectangles. Storm splits the desert; whiteout splits the frost. */
    let prevStorm = null;
    for (let x = 220; x <= 399; x++) {
      const y = 470 + Math.round(Math.sin(x * 0.16) * 4);
      const y0 = prevStorm == null ? y : Math.min(prevStorm, y);
      const y1 = prevStorm == null ? y + 1 : Math.max(prevStorm, y) + 1;
      for (let yy = y0; yy <= y1; yy++) setTile(map, x, yy, T.STORM);
      prevStorm = y;
    }
    let prevWhite = null;
    for (let y = 4; y <= 145; y++) {
      const x = 350 + Math.round(Math.sin(y * 0.17) * 3);
      const x0 = prevWhite == null ? x : Math.min(prevWhite, x);
      const x1 = prevWhite == null ? x + 1 : Math.max(prevWhite, x) + 1;
      for (let xx = x0; xx <= x1; xx++) setTile(map, xx, y, T.WHITEOUT);
      prevWhite = x;
    }

    for (let y = 1; y < spec.h - 1; y++) {
      for (let x = 1; x < spec.w - 1; x++) {
        const t = getTile(map, x, y);
        if (t !== T.GRASS && t !== T.FLOWER && t !== T.CRACK) continue;
        let wet = false;
        for (let dy = -1; dy <= 1 && !wet; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (getTile(map, x + dx, y + dy) === T.WATER) wet = true;
          }
        }
        if (wet) setTile(map, x, y, T.SHORE);
      }
    }

    for (let y = 0; y < spec.h; y++) {
      for (let x = 0; x < spec.w; x++) {
        const i = idx(spec.w, x, y);
        if (map.region[i]) continue;
        if (map.tiles[i] === T.WATER || map.tiles[i] === T.MOUNTAIN) continue;
        let best = 0, bestD = 1e9;
        for (let b = 0; b < BLOBS.length; b++) {
          const d = ellip(BLOBS[b], x, y);
          if (d < bestD) { bestD = d; best = rindex[BLOBS[b].id]; }
        }
        map.region[i] = best;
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
      if (t === T.GRASS || t === T.FLOWER || t === T.FOREST || t === T.SAND || t === T.SNOW || t === T.SWAMP || t === T.CRACK || t === T.ROAD) {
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
    shop: 'merchant', inn: 'merchant', house: 'elder', plaza: 'merchant',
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
      map.npcs.push({
        x, y, ref: n.ref, name: n.name, dir: face,
        sprite: n.sprite || SLOT_SPRITE[n.slot] || 'merchant'
      });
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
      { x: 6, y: 14, ref: 'steward', name: 'STEWARD CAL', sprite: 'elder' },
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

  function roomOrigin(c, r) {
    return { x: PAD + c * (RW + GAP), y: PAD + r * (RH + GAP) };
  }

  function snake(cols, rows) {
    const order = [];
    for (let r = 0; r < rows; r++) {
      const cs = [];
      for (let c = 0; c < cols; c++) cs.push(c);
      if (r % 2) cs.reverse();
      for (const c of cs) order.push([c, r]);
    }
    return order;
  }

  function buildFloor(spec, f) {
    const cols = spec.cols, rows = spec.rows;
    const w = PAD + cols * (RW + GAP) - GAP + PAD;
    const h = PAD + rows * (RH + GAP) - GAP + PAD;
    const map = makeMap(spec.id + '-f' + f, spec.name + ' ' + f, w, h);
    map.music = 'dungeon';
    map.tileset = spec.tileset;
    map.encRate = spec.encRate;
    map.encTable = spec.enc;
    map.dark = f >= spec.darkFrom;
    map.dungeon = spec.id;
    map.floor = f;
    map.tiles.fill(T.WALL);
    const order = snake(cols, rows);
    const rooms = order.map(([c, r]) => roomOrigin(c, r));
    function carveRoom(ox, oy) {
      for (let y = 0; y < RH; y++) {
        for (let x = 0; x < RW; x++) {
          const edge = x === 0 || y === 0 || x === RW - 1 || y === RH - 1;
          setTile(map, ox + x, oy + y, edge ? T.WALL : T.FLOOR);
        }
      }
      const spots = [[1, 1], [RW - 2, 1], [1, RH - 2], [RW - 2, RH - 2]];
      const s = spots[hash(ox, oy) % 4];
      setTile(map, ox + s[0], oy + s[1], T.WALL);
      if (hash(ox, oy + 3) % 6 === 0 && getTile(map, ox + 6, oy + 4) === T.FLOOR) {
        setTile(map, ox + 6, oy + 4, T.WATER);
      }
    }
    rooms.forEach(rm => carveRoom(rm.x, rm.y));
    const corridors = [];
    for (let i = 0; i < order.length - 1; i++) {
      const a = rooms[i], b = rooms[i + 1];
      const tiles = [];
      const midA = { x: a.x + (RW >> 1), y: a.y + (RH >> 1) };
      const midB = { x: b.x + (RW >> 1), y: b.y + (RH >> 1) };
      if (a.y === b.y) {
        const y = midA.y;
        const x1 = Math.min(a.x + RW - 1, b.x + RW - 1);
        const x2 = Math.max(a.x, b.x);
        for (let x = x1; x <= x2; x++) { setTile(map, x, y, T.FLOOR); tiles.push([x, y]); }
      } else {
        const x = midA.x;
        const y1 = Math.min(a.y + RH - 1, b.y + RH - 1);
        const y2 = Math.max(a.y, b.y);
        for (let y = y1; y <= y2; y++) { setTile(map, x, y, T.FLOOR); tiles.push([x, y]); }
      }
      corridors.push(tiles);
    }
    const first = rooms[0];
    const last = rooms[rooms.length - 1];
    map.stairsUp = { x: first.x + (RW >> 1), y: first.y + 1 };
    map.stairsUpLand = { x: map.stairsUp.x, y: map.stairsUp.y + 1 };
    setTile(map, map.stairsUp.x, map.stairsUp.y, T.FLOOR);
    const lastFloor = f === spec.floors;
    if (!lastFloor) {
      map.stairsDown = { x: last.x + (RW >> 1), y: last.y + (RH >> 1) };
      map.stairsDownLand = { x: map.stairsDown.x, y: map.stairsDown.y - 1 };
    } else {
      const bx = last.x + (RW >> 1);
      const by = last.y + (RH >> 1);
      map.triggers.push({ x: bx, y: by, boss: spec.boss, flag: 'dead-' + spec.boss });
    }
    const lock = !(spec.id === 'dewspring' && f === 1);
    if (lock && corridors.length) {
      const ci = Math.min(corridors.length - 1, Math.floor(corridors.length * 0.62));
      const tiles = corridors[ci];
      const door = tiles[tiles.length >> 1];
      const flag = spec.id + '-f' + f + '-key';
      map.blocks.push({ x: door[0], y: door[1], flag, deny: 'THE DOOR IS LOCKED.' });
      const keyRoom = rooms[Math.max(0, Math.floor(order.length * 0.35))];
      map.chests.push({
        id: flag, x: keyRoom.x + 2, y: keyRoom.y + 2,
        givesFlag: flag, gold: 0
      });
    }
    const loot = LH.LOOT[spec.id] || [{ gold: 20 }];
    const chestRooms = [Math.floor(order.length * 0.22), Math.floor(order.length * 0.78)];
    chestRooms.forEach((ri, n) => {
      const rm = rooms[Math.max(0, Math.min(rooms.length - 1, ri))];
      const spot = n === 0 ? [rm.x + RW - 3, rm.y + 2] : [rm.x + 2, rm.y + RH - 3];
      if (spot[0] === map.stairsUp.x && spot[1] === map.stairsUp.y) return;
      const drop = loot[(f + n) % loot.length];
      map.chests.push(Object.assign({ id: spec.id + '-f' + f + '-c' + n, x: spot[0], y: spot[1] }, drop));
    });
    (spec.chests || []).forEach(c => {
      if (c.floor !== f) return;
      const rm = rooms[Math.max(0, Math.min(rooms.length - 1, Math.floor(order.length * c.along)))];
      map.chests.push({ id: c.id, x: rm.x + 3, y: rm.y + 3, item: c.item, qty: c.qty || 1, gold: c.gold || 0 });
    });
    (spec.npcs || []).forEach(n => {
      if (n.floor !== f) return;
      const rm = rooms[Math.max(0, Math.min(rooms.length - 1, Math.floor(order.length * n.along)))];
      map.npcs.push({
        x: rm.x + (RW >> 1), y: rm.y + 2,
        ref: n.ref, name: n.name, sprite: 'miner'
      });
    });
    /* Keep stairs tiles clear of chests. */
    map.chests = map.chests.filter(c => {
      if (map.stairsUp && c.x === map.stairsUp.x && c.y === map.stairsUp.y) return false;
      if (map.stairsDown && c.x === map.stairsDown.x && c.y === map.stairsDown.y) return false;
      return getTile(map, c.x, c.y) === T.FLOOR;
    });
    return map;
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
    { id: 'millhaven', name: 'MILLHAVEN', door: [46, 358], npcs: [
      { slot: 'shop', ref: 'mira', name: 'MIRA' },
      { slot: 'inn', ref: 'hob', name: 'HOB' },
      { slot: 'plaza', ref: 'child', name: 'PIP', sprite: 'child' },
      { slot: 'house', ref: 'elderMill', name: 'NESS' }
    ], chests: [{ id: 'mill-leaf', x: 30, y: 20, item: 'mendleaf', qty: 2 }] },
    { id: 'reedmarket', name: 'REEDMARKET', door: [55, 455], npcs: [
      { slot: 'shop', ref: 'reedShop', name: 'VENDOR' },
      { slot: 'inn', ref: 'reedInn', name: 'HOST' },
      { slot: 'plaza', ref: 'healer', name: 'HEALER SENNA', sprite: 'priest' },
      { slot: 'house', ref: 'carpenter', name: 'CARPENTER DODD' },
      { slot: 'plaza', ref: 'fisher', name: 'FISHER', x: 28, y: 22, sprite: 'merchant' }
    ] },
    { id: 'fairhollow', name: 'FAIRHOLLOW', door: [286, 348], npcs: [
      { slot: 'shop', ref: 'fairShop', name: 'MERCHANT' },
      { slot: 'inn', ref: 'fairInn', name: 'HOST' },
      { slot: 'house', ref: 'priest', name: 'PRIEST ELUN', sprite: 'priest' },
      { slot: 'plaza', ref: 'bard', name: 'BARD LUTE', x: 24, y: 20, sprite: 'merchant' },
      { slot: 'plaza', ref: 'fairGuard', name: 'GUARD', x: 28, y: 16, sprite: 'guard' }
    ] },
    { id: 'stonehearth', name: 'STONEHEARTH', door: [190, 78], npcs: [
      { slot: 'shop', ref: 'stoneShop', name: 'SMITH' },
      { slot: 'inn', ref: 'stoneInn', name: 'HOST' },
      { slot: 'house', ref: 'miner', name: 'MINER BRAM', sprite: 'miner' }
    ] },
    { id: 'saltwharf', name: 'SALTWHARF', door: [316, 190], npcs: [
      { slot: 'shop', ref: 'saltShop', name: 'CHANDLER' },
      { slot: 'inn', ref: 'saltInn', name: 'HOST' },
      { slot: 'house', ref: 'captain', name: 'CAPTAIN RYE', sprite: 'captain' },
      { slot: 'plaza', ref: 'dockhand', name: 'DOCKHAND', x: 30, y: 16, sprite: 'merchant' },
      { slot: 'plaza', ref: 'sailor', name: 'SAILOR', x: 10, y: 22, sprite: 'merchant' }
    ] },
    { id: 'ashmarket', name: 'ASHMARKET', door: [276, 448], npcs: [
      { slot: 'shop', ref: 'ashShop', name: 'GLASSWRIGHT' },
      { slot: 'inn', ref: 'ashInn', name: 'HOST' },
      { slot: 'house', ref: 'ashElder', name: 'ELDER SABLE' },
      { slot: 'plaza', ref: 'glazier', name: 'GLAZIER', x: 28, y: 20 }
    ] },
    { id: 'whitehearth', name: 'WHITEHEARTH', door: [322, 70], npcs: [
      { slot: 'shop', ref: 'whiteShop', name: 'SMITH' },
      { slot: 'inn', ref: 'whiteInn', name: 'HOST' },
      { slot: 'house', ref: 'tailor', name: 'TAILOR NIA', sprite: 'tailor' },
      { slot: 'plaza', ref: 'hunter', name: 'HUNTER', x: 26, y: 20 }
    ] },
    { id: 'thornrest', name: 'THORNREST', door: [50, 74], npcs: [
      { slot: 'shop', ref: 'thornShop', name: 'WARDEN' },
      { slot: 'inn', ref: 'thornInn', name: 'HOST' },
      { slot: 'house', ref: 'hermit', name: 'HERMIT', sprite: 'hermit' }
    ] },
    { id: 'vigil', name: 'VIGIL', door: [360, 206], npcs: [
      { slot: 'shop', ref: 'vigilShop', name: 'QUARTERMASTER' },
      { slot: 'inn', ref: 'vigilInn', name: 'HOST' },
      { slot: 'house', ref: 'watcher', name: 'WATCHER', sprite: 'guard' },
      { slot: 'plaza', ref: 'veteran', name: 'VETERAN', x: 26, y: 20, sprite: 'guard' }
    ] }
  ];

  function placeTowns(maps) {
    const world = maps.world;
    const castleDoor = [58, 328];
    maps.firstkeep = buildCastle(castleDoor);
    stampHouse(world, castleDoor[0], castleDoor[1]);
    world.warps.push({
      x: castleDoor[0], y: castleDoor[1], to: 'firstkeep',
      tx: maps.firstkeep.enter.x, ty: maps.firstkeep.enter.y
    });
    const sancDoor = [318, 322];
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
      { x: 64, y: 330, text: 'FIRSTKEEP' },
      { x: 52, y: 360, text: 'MILLHAVEN' }
    );
    world.landmarks.push(
      { id: 'firstkeep', name: 'FIRSTKEEP', kind: 'town', x: castleDoor[0], y: castleDoor[1] },
      { id: 'sanctum', name: 'SANCTUM', kind: 'town', x: sancDoor[0], y: sancDoor[1] }
    );
    TOWN_DEFS.forEach(def => {
      world.landmarks.push({ id: def.id, name: def.name, kind: 'town', x: def.door[0], y: def.door[1] });
    });
    world.landmarks.push({ id: 'tidevault', name: 'TIDEVAULT', kind: 'dungeon', x: 330, y: 205 });
    world.chests.push(
      { id: 'locket', x: 108, y: 362, item: 'locket', qty: 1 },
      { id: 'chart', x: 274, y: 318, item: 'chart', qty: 1, note: "AN OLD CARTOGRAPHER'S CHART. THE LANDS ARE DRAWN." },
      { id: 'peltcache', x: 318, y: 96, item: 'pelt', qty: 3 },
      { id: 'vale-cache', x: 36, y: 370, gold: 45 },
      { id: 'meadow-cache', x: 262, y: 366, item: 'manadrop', qty: 2 },
      { id: 'salt-cache', x: 308, y: 180, gold: 180 },
      { id: 'ash-cache', x: 260, y: 450, gold: 240 }
    );
    world.pickups.push(
      { kind: 'fountain', id: 'fount-vale', x: 40, y: 312 },
      { kind: 'fountain', id: 'fount-marsh', x: 36, y: 478 },
      { kind: 'fountain', id: 'fount-peaks', x: 200, y: 46 },
      { kind: 'fountain', id: 'fount-frost', x: 330, y: 40 },
      { kind: 'lily', id: 'lily1', x: 36, y: 492 },
      { kind: 'lily', id: 'lily2', x: 96, y: 490 },
      { kind: 'lily', id: 'lily3', x: 78, y: 448 }
    );
  }

  function validate(maps) {
    const err = LH.buildErrors;
    const open = LH.openState();
    const castle = maps.firstkeep;
    if (!walkable(castle, castle.start.x, castle.start.y, open)) err.push('start blocked');
    const south = LH.bfs(castle, castle.start.x, castle.start.y, 14, 22, open);
    if (south < 0) err.push('cannot leave throne');
    /* Dungeon connectivity with and without keys. */
    LH.DUNGEONS.forEach(spec => {
      for (let f = 1; f <= spec.floors; f++) {
        const map = maps[spec.id + '-f' + f];
        if (!map) { err.push('missing ' + spec.id + ' ' + f); continue; }
        const locked = emptyState();
        const keyed = emptyState();
        map.blocks.forEach(b => { keyed.flags[b.flag] = true; });
        const sx = map.stairsUpLand.x, sy = map.stairsUpLand.y;
        const key = map.chests.find(c => c.givesFlag);
        if (key) {
          if (LH.bfs(map, sx, sy, key.x, key.y, locked) < 0) err.push('key unreachable ' + map.id);
        }
        if (map.stairsDown) {
          if (LH.bfs(map, sx, sy, map.stairsDown.x, map.stairsDown.y, keyed) < 0) err.push('stairs unreachable ' + map.id);
        }
        if (map.triggers.length) {
          const t = map.triggers[0];
          if (LH.bfs(map, sx, sy, t.x, t.y, keyed) < 0) err.push('boss unreachable ' + map.id);
        }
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
      { id: 'firstkeep', door: [58, 328] },
      { id: 'sanctum', door: [318, 322] }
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
    const castleOut = [58, 329];
    const mill = [46, 359];
    const dew = [96, 349];
    const sanc = [318, 323];
    const reed = [55, 456];
    const mire = [118, 471];
    const fair = [286, 349];
    const chapel = [300, 361];
    const stone = [190, 79];
    const crypt = [230, 56];
    const salt = [316, 191];
    const wreck = [352, 215];
    const vigil = [360, 207];
    const ash = [276, 449];
    const pyramid = [310, 489];
    const white = [322, 71];
    const ice = [368, 59];
    const thorn = [50, 75];
    const ruin = [88, 43];
    const night = [340, 135];
    const chart = [274, 318];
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
    validate(maps);
    LH.maps = maps;
    const castle = maps.firstkeep;
    LH.START = { map: 'firstkeep', x: castle.start.x, y: castle.start.y, dir: 'up' };
    return maps;
  };
})(typeof window !== 'undefined' ? window : globalThis);
