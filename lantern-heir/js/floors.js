/* Lantern Heir — hand-authored dungeon plans.
   Each floor is a filled set of fat rooms (never a one-tile snake).
   The plan is data: a letter grid plus the doors that actually open.
   Loaded before world.js. Not a runtime maze carver. */
(function (root) {
  const LH = root.LH = root.LH || {};

  function mix(id, f) {
    let h = (f * 10007 + 17) >>> 0;
    for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619) >>> 0;
    return h >>> 0;
  }

  function mulberry(seed) {
    let s = seed >>> 0;
    return function () {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  const MARKS = ['pool', 'pillars', 'rubble', 'altar', 'bridge', 'collapse'];

  /* Visual family per floor. Neighbors in a dungeon never share one. */
  const ORDER = {
    dewspring: ['halls', 'rooms', 'gallery', 'ring'],
    mirefen: ['cloister', 'nave', 'warren', 'cross', 'terrace'],
    chapel: ['keep', 'delta', 'rooms', 'halls'],
    crypt: ['nave', 'warren', 'cloister', 'gallery', 'keep'],
    ridge: ['cross', 'terrace', 'halls', 'delta'],
    wreck: ['gallery', 'rooms', 'ring', 'warren'],
    tidevault: ['cloister', 'nave', 'keep', 'halls', 'ring', 'rooms'],
    pyramid: ['delta', 'cross', 'terrace', 'keep', 'gallery', 'warren', 'nave'],
    icehollow: ['rooms', 'ring', 'halls', 'cloister', 'nave', 'cross', 'delta'],
    ruin: ['keep', 'warren', 'terrace', 'gallery', 'cloister', 'halls'],
    nightspire: ['cross', 'cloister', 'delta', 'halls', 'gallery', 'ring', 'keep', 'warren']
  };

  function dimsFor(spec) {
    const key = spec.cols + 'x' + spec.rows;
    const table = {
      '5x4': { gw: 8, gh: 6 },
      '6x4': { gw: 8, gh: 6 },
      '6x5': { gw: 9, gh: 7 },
      '7x5': { gw: 10, gh: 8 },
      '7x6': { gw: 12, gh: 8 }
    };
    return table[key] || { gw: 8, gh: 6 };
  }

  function styleOpts(style) {
    switch (style) {
      case 'halls': return { split: 1, band: 2, transpose: false };
      case 'nave': return { split: 1, band: 3, transpose: true };
      case 'gallery': return { split: 2, band: 2, transpose: true };
      case 'rooms': return { split: 3, band: 2, transpose: false };
      case 'warren': return { split: 3, band: 2, transpose: true };
      case 'terrace': return { split: 2, band: 2, transpose: false };
      case 'cloister': return { kind: 'ring' };
      case 'ring': return { kind: 'ring' };
      case 'keep': return { kind: 'ring', thick: 3 };
      case 'cross': return { kind: 'cross' };
      case 'delta': return { kind: 'cross', fat: true };
      default: return { split: 2, band: 2, transpose: false };
    }
  }

  function splitWidths(gw, pieces, rand) {
    const n = Math.max(1, Math.min(pieces, (gw / 2) | 0));
    const widths = [];
    let left = gw;
    for (let i = 0; i < n - 1; i++) {
      const remainSlots = n - i;
      const minRest = (remainSlots - 1) * 2;
      const maxW = left - minRest;
      const w = 2 + ((rand() * Math.max(1, maxW - 1)) | 0);
      const use = Math.max(2, Math.min(maxW, w));
      widths.push(use);
      left -= use;
    }
    widths.push(left);
    return widths;
  }

  function buildBands(gw, gh, rand, split, bandH) {
    const bands = [];
    let y = 0;
    let id = 0;
    while (y < gh) {
      let h = bandH;
      if (y + h > gh) h = gh - y;
      if (h < 2) {
        if (bands.length) bands[bands.length - 1].forEach(r => { r.h += h; });
        break;
      }
      /* Absorb a lonely last row into this band. */
      if (gh - (y + h) === 1) h += 1;
      const pieces = split <= 1 ? 1 : (split === 2 ? 2 : (2 + ((rand() * 2) | 0)));
      const widths = splitWidths(gw, pieces, rand);
      let x = 0;
      const row = [];
      for (let i = 0; i < widths.length; i++) {
        row.push({ id: id++, x: x, y: y, w: widths[i], h: h });
        x += widths[i];
      }
      bands.push(row);
      y += h;
    }
    return bands;
  }

  function cutPocket(room, side, id) {
    if (room.w < 5 || room.h < 2) return null;
    if (side === 'left') {
      const p = { id: id, x: room.x, y: room.y, w: 2, h: room.h, pocket: true, parent: room.id };
      room.x += 2;
      room.w -= 2;
      return p;
    }
    const p = { id: id, x: room.x + room.w - 2, y: room.y, w: 2, h: room.h, pocket: true, parent: room.id };
    room.w -= 2;
    return p;
  }

  function bandsPlan(gw, gh, rand, opt) {
    const bands = buildBands(gw, gh, rand, opt.split, opt.band || 2);
    let next = 0;
    bands.forEach(b => b.forEach(r => { next = Math.max(next, r.id + 1); }));
    const pockets = [];
    /* Dead-end pockets on the first band and a later band, before we order the path. */
    if (bands[0] && bands[0][0]) {
      const p = cutPocket(bands[0][0], 'left', next);
      if (p) { pockets.push(p); next++; }
    }
    if (bands.length > 2) {
      const host = bands[1][bands[1].length - 1];
      const p = cutPocket(host, 'right', next);
      if (p) { pockets.push(p); next++; }
    }
    if (bands.length > 3) {
      const host = bands[2][0];
      const p = cutPocket(host, 'left', next);
      if (p) { pockets.push(p); next++; }
    }
    const rooms = [];
    bands.forEach(band => band.forEach(r => rooms.push(r)));
    const path = longPath(rooms);
    const used = {};
    path.forEach(r => { used[r.id] = 1; });
    rooms.forEach(r => {
      if (used[r.id]) return;
      let host = null;
      for (let i = 0; i < path.length - 1; i++) {
        if (share(r, path[i])) { host = path[i]; break; }
      }
      if (!host) {
        for (let i = 0; i < path.length; i++) {
          if (share(r, path[i])) { host = path[i]; break; }
        }
      }
      if (host) pockets.push({ id: r.id, x: r.x, y: r.y, w: r.w, h: r.h, pocket: true, parent: host.id });
    });
    return finish(path, pockets, gw, gh, opt.transpose, rand);
  }

  function ringPlan(gw, gh, rand, thick) {
    const t = Math.min(thick || 2, ((Math.min(gw, gh) / 2) | 0) - 1);
    const rooms = [];
    let id = 0;
    /* Four border slabs, thick, leaving a center courtyard. Path does not close. */
    rooms.push({ id: id++, x: 0, y: 0, w: gw, h: t });
    rooms.push({ id: id++, x: gw - t, y: t, w: t, h: gh - t });
    rooms.push({ id: id++, x: 0, y: gh - t, w: gw - t, h: t });
    const center = { id: id++, x: t, y: t, w: gw - t * 2, h: gh - t * 2, pocket: true, parent: rooms[0].id };
    if (center.w < 2 || center.h < 2) {
      return bandsPlan(gw, gh, rand, { split: 2, band: 2, transpose: false });
    }
    const path = [rooms[0], rooms[1], rooms[2]];
    const pockets = [center];
    /* Left-hand room fills the hole. It opens only into the top slab, so it
       cannot walk around the locked door into the bottom room. */
    const leftH = gh - t * 2;
    if (leftH >= 2 && t >= 2) {
      pockets.push({ id: id++, x: 0, y: t, w: t, h: leftH, pocket: true, parent: rooms[0].id });
    }
    return finish(path, pockets, gw, gh, false, rand);
  }

  function crossPlan(gw, gh, rand, fat) {
    const cx0 = fat ? 2 : 3;
    const cy0 = fat ? 2 : 2;
    const cw = gw - cx0 * 2;
    const ch = gh - cy0 * 2;
    if (cw < 2 || ch < 2) return bandsPlan(gw, gh, rand, { split: 2, band: 2 });
    const rooms = [];
    let id = 0;
    const mid = { id: id++, x: cx0, y: cy0, w: cw, h: ch };
    const north = { id: id++, x: cx0, y: 0, w: cw, h: cy0 };
    const south = { id: id++, x: cx0, y: cy0 + ch, w: cw, h: gh - (cy0 + ch) };
    const west = { id: id++, x: 0, y: cy0, w: cx0, h: ch };
    const east = { id: id++, x: cx0 + cw, y: cy0, w: gw - (cx0 + cw), h: ch };
    /* Path visits the arms through the center so each arm is a dead-end OR
       the path is north - mid - east, and west/south are pockets.
       That is short. Longer path: west - mid - east, then we still need
       length. Use north - mid - south as the path (crosses the full height
       plus the wide center) and hang west and east as pockets. */
    if (north.h < 2 || south.h < 2 || west.w < 2 || east.w < 2) {
      return bandsPlan(gw, gh, rand, { split: 2, band: 2 });
    }
    west.pocket = true;
    west.parent = mid.id;
    east.pocket = true;
    east.parent = mid.id;
    const path = [north, mid, south];
    return finish(path, [west, east], gw, gh, false, rand);
  }

  function longPath(rooms) {
    const n = rooms.length;
    const adj = [];
    for (let i = 0; i < n; i++) adj.push([]);
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        if (!share(rooms[i], rooms[j])) continue;
        adj[i].push(j);
        adj[j].push(i);
      }
    }
    let best = [];
    let budget = 250000;
    const seen = new Uint8Array(n);
    function dfs(i, path) {
      if (path.length > best.length) best = path.slice();
      if (best.length === n || --budget < 0) return;
      for (let k = 0; k < adj[i].length; k++) {
        const j = adj[i][k];
        if (seen[j]) continue;
        seen[j] = 1;
        path.push(rooms[j]);
        dfs(j, path);
        path.pop();
        seen[j] = 0;
        if (best.length === n || budget < 0) return;
      }
    }
    for (let s = 0; s < n; s++) {
      seen[s] = 1;
      dfs(s, [rooms[s]]);
      seen[s] = 0;
      if (best.length === n || budget < 0) break;
    }
    return best.length ? best : rooms.slice(0, 1);
  }

  function share(a, b) {
    const ax1 = a.x + a.w, ay1 = a.y + a.h;
    const bx1 = b.x + b.w, by1 = b.y + b.h;
    const vert = a.x === bx1 || b.x === ax1;
    const horiz = a.y === by1 || b.y === ay1;
    if (vert) {
      const y0 = Math.max(a.y, b.y), y1 = Math.min(ay1, by1);
      if (y1 - y0 >= 1) return true;
    }
    if (horiz) {
      const x0 = Math.max(a.x, b.x), x1 = Math.min(ax1, bx1);
      if (x1 - x0 >= 1) return true;
    }
    return false;
  }

  function finish(path, pockets, gw, gh, transpose, rand) {
    const all = path.concat(pockets);
    const grid = [];
    for (let y = 0; y < gh; y++) {
      const row = [];
      for (let x = 0; x < gw; x++) row.push('.');
      grid.push(row);
    }
    all.forEach(r => {
      const L = String.fromCharCode(65 + r.id);
      for (let y = r.y; y < r.y + r.h; y++) {
        for (let x = r.x; x < r.x + r.w; x++) {
          if (y >= 0 && x >= 0 && y < gh && x < gw) grid[y][x] = L;
        }
      }
    });
    let rows = grid.map(row => row.join(''));
    if (transpose) {
      const tw = rows[0].length, th = rows.length;
      const next = [];
      for (let x = 0; x < tw; x++) {
        let s = '';
        for (let y = 0; y < th; y++) s += rows[y][x];
        next.push(s);
      }
      rows = next;
    }
    const links = [];
    for (let i = 0; i < path.length - 1; i++) {
      links.push([String.fromCharCode(65 + path[i].id), String.fromCharCode(65 + path[i + 1].id)]);
    }
    pockets.forEach(p => {
      links.push([String.fromCharCode(65 + p.parent), String.fromCharCode(65 + p.id)]);
    });
    const lockAt = Math.max(0, path.length - 2);
    const lock = [String.fromCharCode(65 + path[lockAt].id), String.fromCharCode(65 + path[lockAt + 1].id)];
    const up = String.fromCharCode(65 + path[0].id);
    const goal = String.fromCharCode(65 + path[path.length - 1].id);
    /* Key hangs off the room before the lock when a pocket's parent is that room,
       otherwise off the lock room itself (still on the near side). */
    const nearId = path[lockAt].id;
    let keyRoom = null;
    for (let i = 0; i < pockets.length; i++) {
      if (pockets[i].parent === nearId || pockets[i].parent === path[Math.max(0, lockAt - 1)].id) {
        keyRoom = String.fromCharCode(65 + pockets[i].id);
        break;
      }
    }
    if (!keyRoom) keyRoom = String.fromCharCode(65 + nearId);
    const chestRooms = [];
    pockets.forEach(p => {
      const L = String.fromCharCode(65 + p.id);
      if (L !== keyRoom) chestRooms.push(L);
    });
    if (chestRooms.length < 2) {
      const extra = String.fromCharCode(65 + path[Math.min(1, path.length - 1)].id);
      if (chestRooms.indexOf(extra) < 0 && extra !== goal) chestRooms.push(extra);
    }
    const markRoom = pockets.length ? String.fromCharCode(65 + pockets[0].id) : String.fromCharCode(65 + path[Math.min(1, path.length - 1)].id);
    return {
      rows: rows,
      links: links,
      pathLinks: path.length - 1,
      lock: lock,
      up: up,
      goal: goal,
      key: keyRoom,
      chests: chestRooms,
      landmarkRoom: markRoom
    };
  }

  LH.planFloor = function (spec, f) {
    const order = ORDER[spec.id] || ['rooms'];
    const style = order[(f - 1) % order.length];
    const dim = dimsFor(spec);
    const rand = mulberry(mix(spec.id, f) ^ 0x51f2);
    const opt = styleOpts(style);
    let plan;
    if (opt.kind === 'ring') plan = ringPlan(dim.gw, dim.gh, rand, opt.thick || 2);
    else if (opt.kind === 'cross') plan = crossPlan(dim.gw, dim.gh, rand, !!opt.fat);
    else plan = bandsPlan(dim.gw, dim.gh, rand, opt);
    const flip = (f + spec.id.length) % 3;
    if (flip === 1) plan.rows = plan.rows.map(r => r.split('').reverse().join(''));
    else if (flip === 2) plan.rows = plan.rows.slice().reverse();
    plan.landmark = MARKS[(f + spec.id.charCodeAt(0)) % MARKS.length];
    plan.style = style;
    plan.boss = f === spec.floors;
    plan.lock = (spec.id === 'dewspring' && f === 1) ? null : plan.lock;
    plan.specials = [];
    (spec.chests || []).forEach(c => { if (c.floor === f) plan.specials.push(c); });
    plan.npc = null;
    (spec.npcs || []).forEach(n => { if (n.floor === f) plan.npc = n; });
    return plan;
  };
})(typeof window !== 'undefined' ? window : globalThis);
