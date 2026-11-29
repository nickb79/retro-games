/* Lantern Heir — 32px field art.
   Tiles, the cast, chests, and monsters are drawn here and cached.
   Characters are original chibi sprites: big head, large eyes, a bold outline,
   two or three shade ramps, and a prop for each job. No borrowed heroes. */
(function () {
  const LH = window.LH;
  const gfx = LH.gfx;
  const T = LH.T;
  const OUT = 0x140c18;

  function noise(x, y) {
    let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return (n ^ (n >>> 16)) >>> 0;
  }

  function hsl(h, s, l) {
    h = ((h % 360) + 360) % 360;
    s = Math.max(0, Math.min(100, s)) / 100;
    l = Math.max(0, Math.min(100, l)) / 100;
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const hp = h / 60;
    const x = c * (1 - Math.abs(hp % 2 - 1));
    let r = 0, g = 0, b = 0;
    if (hp < 1) { r = c; g = x; }
    else if (hp < 2) { r = x; g = c; }
    else if (hp < 3) { g = c; b = x; }
    else if (hp < 4) { g = x; b = c; }
    else if (hp < 5) { r = x; b = c; }
    else { r = c; b = x; }
    const m = l - c / 2;
    const R = Math.round((r + m) * 255), G = Math.round((g + m) * 255), B = Math.round((b + m) * 255);
    return (R << 16) | (G << 8) | B;
  }

  function shade(hex, amt) {
    const f = c => Math.max(0, Math.min(255, c + amt));
    const r = f((hex >> 16) & 255), g = f((hex >> 8) & 255), b = f(hex & 255);
    return (r << 16) | (g << 8) | b;
  }

  /* ---------- pixel buffer ---------- */
  function Buf(w, h) {
    this.w = w;
    this.h = h;
    this.p = new Uint32Array(w * h);
  }
  Buf.prototype.set = function (x, y, rgb) {
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h || rgb == null) return;
    this.p[y * this.w + x] = 0x1000000 | (rgb & 0xffffff);
  };
  Buf.prototype.get = function (x, y) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return 0;
    return this.p[y * this.w + x];
  };
  Buf.prototype.stamp = function (mark, rgb, hi, lo) {
    const w = this.w, h = this.h;
    let minY = h, maxY = 0, minX = w, maxX = 0, any = false;
    for (let i = 0; i < mark.length; i++) if (mark[i]) {
      any = true;
      const x = i % w, y = (i / w) | 0;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
    }
    if (!any) return;
    const span = Math.max(1, maxY - minY);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (mark[i]) continue;
        if ((x > 0 && mark[i - 1]) || (x + 1 < w && mark[i + 1]) || (y > 0 && mark[i - w]) || (y + 1 < h && mark[i + w])) {
          this.p[i] = 0x1000000 | OUT;
        }
      }
    }
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const i = y * w + x;
        if (!mark[i]) continue;
        let col = rgb;
        if (hi != null) {
          const t = (y - minY) / span;
          const light = (maxX - x) / Math.max(1, maxX - minX);
          if (t < 0.38 && light > 0.35) col = hi;
          else if (t > 0.68) col = lo == null ? rgb : lo;
        }
        this.p[i] = 0x1000000 | col;
      }
    }
  };
  function penOf(mark, w, h) {
    function put(x, y) {
      x |= 0; y |= 0;
      if (x < 0 || y < 0 || x >= w || y >= h) return;
      mark[y * w + x] = 1;
    }
    return {
      plot: put,
      rect: function (x, y, rw, rh) {
        for (let yy = 0; yy < rh; yy++) for (let xx = 0; xx < rw; xx++) put(x + xx, y + yy);
      },
      oval: function (cx, cy, rx, ry) {
        const x0 = Math.floor(cx - rx - 1), x1 = Math.ceil(cx + rx + 1);
        const y0 = Math.floor(cy - ry - 1), y1 = Math.ceil(cy + ry + 1);
        for (let y = y0; y <= y1; y++) {
          for (let x = x0; x <= x1; x++) {
            const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
            if (dx * dx + dy * dy <= 1) put(x, y);
          }
        }
      }
    };
  }
  function blob(buf, rgb, hi, lo, draw) {
    const mark = new Uint8Array(buf.w * buf.h);
    draw(penOf(mark, buf.w, buf.h));
    buf.stamp(mark, rgb, hi, lo);
  }
  function toCanvas(buf) {
    const c = document.createElement('canvas');
    c.width = buf.w;
    c.height = buf.h;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(buf.w, buf.h);
    for (let i = 0; i < buf.p.length; i++) {
      const v = buf.p[i];
      if (!v) continue;
      const o = i * 4;
      img.data[o] = (v >> 16) & 255;
      img.data[o + 1] = (v >> 8) & 255;
      img.data[o + 2] = v & 255;
      img.data[o + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return c;
  }

  /* ---------- terrain ---------- */
  const G = {
    g0: 0x2f9a3c, g1: 0x38b044, g2: 0x57d058, g3: 0x1f7030, g4: 0x8ee868, g5: 0x246828,
    td: 0x0e3c1c, t0: 0x146828, t1: 0x1f8a34, t2: 0x46c044, t3: 0xc6f07a,
    w0: 0x1658b8, w1: 0x2a78dc, w2: 0x7ec4f4, w3: 0xf4fbff, w4: 0x0e3c78,
    m0: 0x4a5468, m1: 0x6e788c, m2: 0x98a4b8, m3: 0xd4dce8, m4: 0x323844,
    p0: 0xe8d0a0, p1: 0xf4e4bc, p2: 0xc4a468, p3: 0xa88848,
    r0: 0xd85028, r1: 0xf08848, r2: 0xf8d0b0, r3: 0x8c3018,
    b0: 0x2c62c0, b1: 0x78b0f0, b2: 0x184898,
    plaster: 0xf3e6cf, plasterHi: 0xfff6e4, timber: 0x8a5030, glass: 0x78c8e8,
    stone: 0xc8ccd4, stoneHi: 0xeef2f6, mortar: 0x7c8490,
    sand: 0xe6c878, sandHi: 0xf6e2a8, sandLo: 0xc4a060,
    snow: 0xeaf4fb, snowHi: 0xffffff, snowLo: 0xb9cbe0,
    swamp: 0x3c5a28, swampLo: 0x243818, reed: 0x86a84a
  };

  const THEME = {
    cave: { floor: [0x4a4036, 0x3a322c, 0x5c5044], wall: [0x6a5844, 0x4a3c30, 0x8a7860], water: 0x243830, step: [0xc8b498, 0x8a7860, 0x4a3c30] },
    swamp: { floor: [0x3a4428, 0x2c381c, 0x4e5c34], wall: [0x4a5838, 0x2e3c22, 0x6a7848], water: 0x1a3028, step: [0x8aa060, 0x4a6838, 0x243018] },
    ruins: { floor: [0x4a4458, 0x3a3448, 0x5c566c], wall: [0x6a6478, 0x4a4458, 0x8c86a0], water: 0x303058, step: [0xd0c8dc, 0x8a8498, 0x4a4458] },
    crypt: { floor: [0x3a3844, 0x2a2834, 0x4c4a58], wall: [0x5a5868, 0x3a3848, 0x7c7a8c], water: 0x202038, step: [0xb8b4c4, 0x6a6878, 0x2a2834], ladder: true },
    nest: { floor: [0x5a4030, 0x4a3424, 0x6e5440], wall: [0x7a5840, 0x5a3828, 0xa07858], water: 0x3a2820, step: [0xe0b888, 0xa07850, 0x5a3828] },
    wreck: { floor: [0x6a5438, 0x5a4430, 0x7e6848], wall: [0x8a6840, 0x5a4028, 0xc4a070], water: 0x1a3858, step: [0xe8d0a0, 0xa08050, 0x5a4028], ladder: true },
    tide: { floor: [0x3a4858, 0x2a3848, 0x4c5c6c], wall: [0x5a6878, 0x3a4858, 0x7c8c9c], water: 0x163858, step: [0xc0d0dc, 0x6a7c8c, 0x2a3848] },
    pyramid: { floor: [0xc4a060, 0xb08848, 0xd8b878], wall: [0xe0c080, 0xa08040, 0xf0d8a0], water: 0xc05828, step: [0xfff0c0, 0xe0b060, 0x8a6428] },
    ice: { floor: [0xc8d8e8, 0xb0c4d8, 0xe4f2fc], wall: [0xe8f4ff, 0xa8c0d4, 0xffffff], water: 0x78b0d4, step: [0xffffff, 0xc0d4e8, 0x7090a8] },
    fortress: { floor: [0x5a3830, 0x4a2820, 0x6e4c40], wall: [0x7a4838, 0x5a3028, 0xa06850], water: 0xa02818, step: [0xe8c0a0, 0xa06048, 0x4a2820] },
    night: { floor: [0x2a1840, 0x1a1028, 0x3c2860], wall: [0x4a2870, 0x2a1848, 0x6a48a0], water: 0x401868, step: [0xe0b0f0, 0x7848a0, 0x2a1848] }
  };

  function themeOf() {
    const base = THEME[LH.gfx.theme];
    if (!base) return null;
    const amt = -Math.min(48, Math.max(0, (LH.gfx.depth || 1) - 1) * 8);
    const mapc = c => shade(c, amt);
    return {
      floor: base.floor.map(mapc),
      wall: base.wall.map(mapc),
      water: mapc(base.water),
      step: base.step,
      ladder: !!base.ladder
    };
  }

  const tileCache = new Map();

  function put(data, x, y, rgb) {
    const o = (y * 32 + x) * 4;
    data[o] = (rgb >> 16) & 255;
    data[o + 1] = (rgb >> 8) & 255;
    data[o + 2] = rgb & 255;
    data[o + 3] = 255;
  }

  function grassAt(lx, ly, px, py) {
    const wx = px * 32 + lx, wy = py * 32 + ly;
    const patch = noise(wx >> 2, wy >> 2) & 7;
    let c = patch < 5 ? G.g1 : patch < 7 ? G.g0 : G.g2;
    if ((noise(wx >> 1, wy) % 17) === 0 && (wy & 1) === 0) c = G.g5;
    else if ((noise(wx, wy >> 1) % 29) === 0) c = G.g4;
    return c;
  }

  function isTree(t) { return t === T.FOREST || t === T.TREE; }
  function isWater(t) { return t === T.WATER || t === T.SHALLOW; }
  function isLand(t) {
    return t && t !== T.WATER && t !== T.NONE && t !== T.SHALLOW;
  }

  function canopy(lx, ly, px, py, ter, nb) {
    const wx = px * 32 + lx, wy = py * 32 + ly;
    const step = 22;
    const i0 = Math.floor((wx - 28) / step), i1 = Math.floor((wx + 28) / step);
    const j0 = Math.floor((wy - 24) / step), j1 = Math.floor((wy + 24) / step);
    let best = 3, bx = 0, by = 0, seed = 0;
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const n = noise(i & 31, j & 31);
        const jx = (n % 13) - 6;
        const jy = (noise(i & 31, (j + 9) & 31) % 11) - 5;
        const cx = i * step + 11 + jx;
        const cy = j * step + 10 + jy;
        const ttx = Math.floor(cx / 32), tty = Math.floor(cy / 32);
        let grows = false;
        if (ttx === px && tty === py) grows = isTree(ter);
        else if (Math.abs(ttx - px) <= 1 && Math.abs(tty - py) <= 1) {
          const ni = (tty - py + 1) * 3 + (ttx - px + 1);
          if (ni >= 0 && ni < 9) grows = isTree(nb[ni]);
        }
        if (!grows) continue;
        const rx = 18 + (n % 6);
        const ry = 14 + ((n >> 3) % 4);
        const dx = (wx - cx) / rx, dy = (wy - cy) / ry;
        const d = dx * dx + dy * dy;
        if (d < best) { best = d; bx = dx; by = dy; seed = n; }
      }
    }
    if (ter === T.TREE) {
      const dx = (lx - 16) / 14, dy = (ly - 11) / 11;
      const d = dx * dx + dy * dy;
      if (d < best) { best = d; bx = dx; by = dy; }
    }
    if (best > 1) return null;
    const light = -bx * 0.55 - by * 0.35;
    if (best > 0.93) return G.td;
    if (light > 0.55 && best < 0.28) return G.t3;
    if (light > 0.28 && best < 0.55) return G.t2;
    if (by > 0.55 && best > 0.45) return G.t0;
    return G.t1;
  }

  function paintDungeon(data, ter, px, py, frame, th) {
    const n = noise(px, py);
    if (ter === T.WALL) {
      for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 32; x++) {
          const course = (y / 8) | 0;
          const shift = (course & 1) ? 8 : 0;
          const brick = ((x + shift) / 16) | 0;
          const seam = (y % 8) === 0 || ((x + shift) % 16) === 0;
          let c = seam ? shade(th.wall[1], -28) : ((brick + course + n) & 1) ? th.wall[0] : th.wall[2];
          if (!seam && (y % 8) === 1) c = shade(c, 18);
          if ((n % 7) === course && x === 4 + (course * 3) % 12 && y % 8 > 2 && y % 8 < 6) c = shade(th.wall[1], -20);
          put(data, x, y, c);
        }
      }
      return;
    }
    if (ter === T.WATER) {
      for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 32; x++) {
          const wx = px * 32 + x, wy = py * 32 + y;
          const band = (wy + (wx >> 2) + frame * 4) % 10;
          let c = th.water;
          if (band === 0 && ((wx + frame * 3) % 12) < 4) c = shade(th.water, 40);
          else if ((noise(wx >> 1, wy >> 1) & 7) === 0) c = shade(th.water, -16);
          put(data, x, y, c);
        }
      }
      return;
    }
    if (ter === T.STAIRU || ter === T.STAIRD) {
      for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) put(data, x, y, th.floor[0]);
      if (th.ladder) {
        for (let y = 2; y < 30; y++) { put(data, 8, y, th.step[2]); put(data, 9, y, th.step[2]); put(data, 22, y, th.step[2]); put(data, 23, y, th.step[2]); }
        for (let s = 0; s < 4; s++) {
          const y = 4 + s * 7;
          for (let x = 8; x <= 23; x++) { put(data, x, y, th.step[1]); put(data, x, y + 1, th.step[0]); }
        }
        return;
      }
      const down = ter === T.STAIRD;
      for (let s = 0; s < 4; s++) {
        const y0 = down ? 4 + s * 6 : 22 - s * 6;
        const inset = s * 2;
        for (let y = y0; y < y0 + 5 && y < 30; y++) {
          for (let x = 3 + inset; x < 29 - inset; x++) {
            put(data, x, y, y === y0 ? OUT : (y === y0 + 1 ? th.step[0] : th.step[1]));
          }
        }
      }
      if (down) {
        for (let y = 12; y < 22; y++) for (let x = 12; x < 20; x++) put(data, x, y, 0x0a0810);
      }
      return;
    }
    if (ter === T.PLATE || ter === T.STONE) {
      for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) put(data, x, y, th.floor[0]);
      for (let y = 8; y < 24; y++) for (let x = 8; x < 24; x++) put(data, x, y, y < 10 || x < 10 ? th.step[0] : th.step[1]);
      for (let i = 14; i < 18; i++) { put(data, i, 14, OUT); put(data, 14, i, OUT); }
      return;
    }
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 32; x++) {
        const slab = ((x >> 4) ^ (y >> 4) ^ n) & 1;
        const grout = (x % 16) === 0 || (y % 16) === 0;
        let c = grout ? shade(th.floor[1], -20) : slab ? th.floor[0] : th.floor[1];
        if (!grout && ((x + y) % 16) === 3) c = th.floor[2];
        if ((LH.gfx.depth || 1) >= 3 && noise(px * 32 + x, py * 32 + y) % 47 === 0) c = shade(c, -24);
        put(data, x, y, c);
      }
    }
  }

  function paintTile(ter, nb, px, py, frame, castle) {
    const th = themeOf();
    const c = document.createElement('canvas');
    c.width = 32; c.height = 32;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(32, 32);
    const data = img.data;
    const N = nb[1], E = nb[5], S = nb[7], W = nb[3];
    if (th && (ter === T.FLOOR || ter === T.WALL || ter === T.WATER || ter === T.STAIRU || ter === T.STAIRD || ter === T.PLATE || ter === T.STONE)) {
      paintDungeon(data, ter, px, py, frame, th);
      ctx.putImageData(img, 0, 0);
      return c;
    }
    const ground = (lx, ly) => {
      if (ter === T.SAND || ter === T.SHORE || ter === T.SHALLOW) {
        const n = noise(px * 32 + lx, py * 32 + ly);
        return (n & 255) > 220 ? G.sandHi : (n & 255) < 18 ? G.sandLo : G.sand;
      }
      if (ter === T.SNOW || ter === T.WHITEOUT) {
        const n = noise(px * 32 + lx, py * 32 + ly);
        return (n & 255) > 230 ? G.snowHi : (n & 255) < 20 ? G.snowLo : G.snow;
      }
      if (ter === T.SWAMP) return (noise(lx, ly + py) & 7) === 0 ? G.swampLo : G.swamp;
      return grassAt(lx, ly, px, py);
    };
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) put(data, x, y, ground(x, y));

    if (ter === T.WATER || ter === T.SHALLOW || ter === T.SHORE) {
      for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 32; x++) {
          let water = true;
          if (ter === T.SHORE) water = y < 12 + (noise(px, x) & 3);
          if (!water && ter === T.SHORE) {
            if (y < 16 && ((x + frame) % 5) === 0) put(data, x, y, G.w3);
            continue;
          }
          const wx = px * 32 + x, wy = py * 32 + y;
          const n = noise(wx >> 3, wy >> 3);
          let col = (n & 7) === 0 ? G.w4 : (n & 7) === 1 ? G.w1 : G.w0;
          const glide = (wx + frame * 4 + (wy >> 1)) % 19;
          if (glide < 2 && ((wy + frame) % 7) === 0) col = G.w2;
          if (((wx * 3 + wy * 5 + frame * 11) % 97) === 0) col = G.w3;
          if (ter === T.SHALLOW) col = shade(col, 30);
          const foam = (isLand(N) && y < 2) || (isLand(S) && y > 29) || (isLand(W) && x < 2) || (isLand(E) && x > 29);
          if (foam) col = ((x * 3 + y + frame) % 5) === 0 ? G.w3 : G.w2;
          put(data, x, y, col);
        }
      }
    }

    if (ter === T.MOUNTAIN || ter === T.CLIFF || ter === T.CAVE || ter === T.SLIDE) {
      const rockN = N === T.MOUNTAIN || N === T.CLIFF || N === T.CAVE || N === T.SLIDE;
      const rockS = S === T.MOUNTAIN || S === T.CLIFF || S === T.CAVE;
      const rockE = E === T.MOUNTAIN || E === T.CLIFF || E === T.CAVE;
      const rockW = W === T.MOUNTAIN || W === T.CLIFF || W === T.CAVE;
      for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 32; x++) {
          const wx = px * 32 + x, wy = py * 32 + y;
          if (!rockN) {
            const crest = 3 + (noise(wx >> 2, py * 3) % 8);
            if (y < crest) continue;
          }
          if (!rockS && y > 29) continue;
          if (!rockW && x < 1 + (noise(py, y) & 1)) continue;
          if (!rockE && x > 30 - (noise(py + 3, y) & 1)) continue;
          const cell = noise(wx >> 4, wy >> 4);
          let c = (cell & 3) === 0 ? G.m2 : (cell & 3) === 1 ? G.m0 : G.m1;
          if (!rockN && y < 6) c = G.m3;
          else if (!rockW && x < 4) c = G.m2;
          if (!rockS && y > 27) c = G.m4;
          else if (!rockE && x > 28) c = G.m4;
          if (ter === T.CAVE && x > 9 && x < 23 && y > 14 && y < 31) c = 0x100818;
          if (ter === T.CAVE && x > 12 && x < 20 && y > 18 && y < 30) c = 0x000000;
          if (ter === T.SLIDE && ((x + y) & 4) === 0 && y > 8) c = G.snow;
          put(data, x, y, c);
        }
      }
    }

    if (ter === T.FOREST || ter === T.TREE || [N, E, S, W, nb[0], nb[2], nb[6], nb[8]].some(isTree)) {
      for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 32; x++) {
          const cpy = canopy(x, y, px, py, ter, nb);
          if (cpy != null) put(data, x, y, cpy);
          else if (ter === T.FOREST) put(data, x, y, G.t0);
        }
      }
      if (ter === T.TREE && !isTree(S) && !isTree(N)) {
        for (let y = 18; y < 31; y++) {
          for (let x = 14; x <= 17; x++) {
            const leaf = canopy(x, y, px, py, ter, nb);
            if (leaf && y < 24) continue;
            put(data, x, y, y > 28 ? 0x3a2414 : 0x6a4428);
          }
        }
      }
    }

    if (ter === T.ROAD || ter === T.BRIDGE) {
      for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 32; x++) {
          const n = noise(px * 32 + x, py * 32 + y);
          let edge = 0;
          if (N !== T.ROAD && N !== T.BRIDGE && y < 5) edge = 5 - y;
          if (S !== T.ROAD && S !== T.BRIDGE && y > 26) edge = Math.max(edge, y - 26);
          if (W !== T.ROAD && W !== T.BRIDGE && x < 5) edge = Math.max(edge, 5 - x);
          if (E !== T.ROAD && E !== T.BRIDGE && x > 26) edge = Math.max(edge, x - 26);
          if (ter === T.BRIDGE) {
            const plank = (y % 6) === 0;
            put(data, x, y, plank ? 0x6a4328 : (n & 1) ? 0xc4a070 : 0xa88458);
            if (x < 3 || x > 28) put(data, x, y, 0x8a9098);
            if (y < 3 || y > 28) put(data, x, y, G.w1);
            continue;
          }
          if (edge > 2 && (n % (edge + 3)) === 0) continue;
          let c = (n & 15) === 0 ? G.p1 : (n & 15) === 1 ? G.p2 : G.p0;
          if (edge === 1) c = G.p2;
          put(data, x, y, c);
        }
      }
    }

    if (ter === T.ROOF || ter === T.WALL || ter === T.DOOR) {
      const roofish = ter === T.ROOF || (ter === T.WALL && (N === T.GRASS || N === T.TREE || N === T.ROAD || N === T.SAND || N === T.SNOW));
      const slate = castle;
      for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 32; x++) {
          if (ter === T.ROOF || (roofish && y < 14 && ter === T.WALL)) {
            const band = y % 8;
            const scallop = Math.sin((x / 32) * Math.PI * 4 + (y >> 3));
            let c = slate ? (band < 2 ? G.b1 : band < 5 ? G.b0 : G.b2) : (band < 2 ? G.r1 : band < 5 ? G.r0 : G.r3);
            if (!slate && band === 1 && scallop > 0.2) c = G.r2;
            if (slate && band === 1) c = G.b1;
            if (x % 10 === 0) c = shade(c, -24);
            put(data, x, y, c);
            continue;
          }
          if (ter === T.DOOR) {
            let c = y > 26 ? G.stone : (x < 6 || x > 25) ? (castle ? G.stone : G.plaster) : 0x6a3818;
            if (x > 8 && x < 23 && y > 4 && y < 26) c = (y % 8 < 2) ? 0x8a5030 : 0x5c3014;
            if (x > 18 && x < 21 && y > 14 && y < 18) c = 0xf0d060;
            put(data, x, y, c);
            continue;
          }
          let c = castle ? G.stone : G.plaster;
          if (castle && (y % 10 === 0 || x % 12 === 0)) c = G.mortar;
          if (!castle && (x < 3 || x > 28 || y > 28)) c = G.timber;
          if (!castle && x > 10 && x < 22 && y > 8 && y < 22) {
            c = G.glass;
            if (x === 16 || y === 14) c = G.timber;
            if (x > 11 && x < 15 && y > 9 && y < 13) c = 0xe8f6ff;
          }
          put(data, x, y, c);
        }
      }
    }

    if (ter === T.WOOD) {
      for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 32; x++) {
          const band = (y % 8) === 0;
          const n = noise(px + x, py + y);
          put(data, x, y, band ? 0x6a4428 : (n & 1) ? 0xc49460 : 0xa87844);
        }
      }
    }
    if (ter === T.CARPET) {
      for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
        const edge = x < 3 || y < 3 || x > 28 || y > 28;
        put(data, x, y, edge ? 0xe0b050 : ((x + y) & 4) ? 0x8a3048 : 0x6a2434);
      }
    }
    if (ter === T.FLOOR && !th) {
      for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
        const grout = (x % 16) === 0 || (y % 16) === 0;
        put(data, x, y, grout ? 0x2a3038 : ((x >> 4) ^ (y >> 4)) & 1 ? 0x4a5464 : 0x3a4454);
      }
    }
    if (ter === T.STONE && !th) {
      for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
        put(data, x, y, (x % 16 === 0 || y % 16 === 0) ? G.mortar : 0xb0aa9c);
      }
    }
    if (ter === T.HILL) {
      for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
        const d = (y - 20) + Math.abs(x - 16) * 0.35;
        if (d < 0) put(data, x, y, d < -8 ? 0x8aaa62 : 0x5e9448);
      }
    }
    if (ter === T.FLOWER || (ter === T.GRASS && (noise(px, py) % 5) === 0)) {
      const n = noise(px + 3, py + 9);
      const fx = 6 + (n % 18), fy = 8 + ((n >> 4) % 14);
      const petal = (n & 1) ? 0xf0d050 : (n & 2) ? 0xe05068 : 0xf8f0ff;
      [[0, 1], [1, 0], [1, 1], [1, 2], [2, 1]].forEach(p => {
        if (fx + p[0] < 32 && fy + p[1] < 32) put(data, fx + p[0], fy + p[1], p[0] === 1 && p[1] === 1 ? 0xf8e080 : petal);
      });
    }
    if (ter === T.SWAMP) {
      for (let i = 0; i < 4; i++) {
        const x = 4 + (noise(px, i) % 24);
        for (let y = 6; y < 26; y += 3) put(data, x, y, G.reed);
      }
      for (let y = 20; y < 30; y++) for (let x = 8; x < 24; x++) if ((noise(x, y) & 3) === 0) put(data, x, y, 0x245060);
    }
    if (ter === T.THORN) {
      for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) put(data, x, y, 0x1a3020);
      for (let i = 0; i < 8; i++) {
        const x = 2 + (i * 4) % 28, y0 = 4 + (noise(i, px) % 10);
        for (let k = 0; k < 12; k++) {
          const x2 = Math.max(0, Math.min(31, x + ((k % 3) - 1)));
          const y2 = Math.max(0, Math.min(31, y0 + k));
          put(data, x2, y2, k % 4 === 0 ? 0xc04058 : 0x2a5830);
        }
      }
    }
    if (ter === T.CRACK || ter === T.DUSK || ter === T.NIGHT) {
      const base = ter === T.NIGHT ? 0x140818 : ter === T.DUSK ? 0x2a1848 : 0x221c28;
      for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) put(data, x, y, base);
      for (let y = 4; y < 28; y++) { put(data, 15, y, 0x8040a0); put(data, 16, y, 0xc060e0); }
      for (let x = 6; x < 26; x++) { put(data, x, 16, 0x8040a0); }
    }
    if (ter === T.LAVA) {
      for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
        const hot = Math.sin((x + frame * 2) * 0.4) + Math.cos((y - frame) * 0.35);
        put(data, x, y, hot > 0.6 ? 0xffd060 : hot > 0 ? 0xf07820 : 0x8a2810);
      }
    }
    if (ter === T.STORM) {
      for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) put(data, x, y, 0x6a5878);
      const ox = (frame * 3) & 15;
      for (let x = 0; x < 10; x++) { put(data, (4 + x + ox) & 31, 10, 0xe8e8ff); put(data, (18 + x - ox) & 31, 20, 0xc8d0ff); }
    }
    if (ter === T.WHITEOUT) {
      for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
        const band = ((y + frame * 2) % 10) < 3;
        put(data, x, y, band ? G.snowLo : G.snowHi);
      }
    }

    ctx.putImageData(img, 0, 0);
    return c;
  }

  function tileKey(ter, nb, px, py, frame, castle) {
    let s = ter + ':' + (px & 7) + ':' + (py & 7) + ':' + (frame & 3) + (castle ? ':k' : '');
    if (LH.gfx.theme) s += ':' + LH.gfx.theme + ':' + (LH.gfx.depth || 1);
    for (let i = 0; i < nb.length; i++) s += ',' + nb[i];
    return s;
  }

  function drawTile(ctx, ter, x, y, frame, state, tx, ty) {
    const open = LH.passable(ter, state) && LH.TERRAIN[ter] && LH.TERRAIN[ter].gate;
    if (open) ter = T.ROAD;
    const at = gfx.tileAt || function () { return 0; };
    const nb = new Array(9);
    let k = 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) nb[k++] = (dx === 0 && dy === 0) ? ter : at((tx | 0) + dx, (ty | 0) + dy);
    }
    const castle = (tx | 0) >= 66 && (tx | 0) <= 74 && (ty | 0) >= 143 && (ty | 0) <= 148;
    const key = tileKey(ter, nb, tx | 0, ty | 0, frame | 0, castle);
    let c = tileCache.get(key);
    if (!c) {
      c = paintTile(ter, nb, (tx | 0) & 7, (ty | 0) & 7, (frame | 0) & 3, castle);
      tileCache.set(key, c);
    }
    ctx.drawImage(c, x | 0, y | 0);
  }

  /* ---------- cast ---------- */
  function ramp(mid, hi, lo) { return { mid: mid, hi: hi, lo: lo }; }

  const SKIN = [
    ramp(0xffc898, 0xffe4c8, 0xe09868),
    ramp(0xf0b088, 0xffd0b0, 0xc88860),
    ramp(0xd89870, 0xf0c098, 0xb07850)
  ];
  const HAIR = {
    auburn: ramp(0xe06020, 0xffa060, 0xa03410),
    brown: ramp(0x8a4c28, 0xc07840, 0x5c3010),
    black: ramp(0x2a2428, 0x5a5058, 0x140c10),
    gold: ramp(0xf0c040, 0xffe888, 0xc08820),
    white: ramp(0xf4f0ea, 0xffffff, 0xc8c0b4),
    gray: ramp(0xb0b4bc, 0xe0e4ea, 0x707880),
    rose: ramp(0xe06088, 0xffb0c8, 0xa03858),
    blue: ramp(0x3070e8, 0x78b0ff, 0x1840a0),
    red: ramp(0xe03030, 0xff7060, 0x981818)
  };
  const CLOTH = {
    teal: ramp(0x14b8a8, 0x70f0dc, 0x087868),
    blue: ramp(0x2878f0, 0x78b4ff, 0x1848b0),
    navy: ramp(0x243878, 0x4868b0, 0x141c40),
    red: ramp(0xe02838, 0xff6870, 0x981020),
    green: ramp(0x28a040, 0x70d868, 0x146828),
    purple: ramp(0x8040d0, 0xb888f0, 0x4c1888),
    gold: ramp(0xf0c040, 0xffe888, 0xb88818),
    white: ramp(0xf4f0ea, 0xffffff, 0xd0c8bc),
    pink: ramp(0xf07098, 0xffb0c8, 0xc04870),
    rust: ramp(0xc06028, 0xe89050, 0x883818),
    olive: ramp(0x6a8830, 0xa0c060, 0x3c5018),
    cream: ramp(0xffe8b8, 0xfff6dc, 0xe0c088)
  };
  const LEATHER = ramp(0x8a4820, 0xc07840, 0x5c2c10);
  const STEEL = ramp(0xc8d0dc, 0xf4f8ff, 0x788898);
  const BRONZE = ramp(0xe0a030, 0xffe080, 0xa06810);
  const WOOD = ramp(0xa06830, 0xd09858, 0x6a4018);

  function roleDef(role, variant) {
    const v = (variant >>> 0) % 3;
    const skin = SKIN[v % SKIN.length];
    const base = {
      man: { skin: skin, hair: HAIR.brown, cloth: CLOTH.blue, leather: LEATHER },
      woman: { skin: skin, hair: HAIR.auburn, cloth: CLOTH.red, leather: LEATHER, skirt: true, longHair: true },
      child: { skin: SKIN[0], hair: HAIR.gold, cloth: CLOTH.green, leather: LEATHER, small: true },
      guard: { skin: skin, hair: HAIR.black, cloth: CLOTH.navy, leather: LEATHER, helm: STEEL, plume: 0xe02838, prop: 'spear' },
      merchant: { skin: skin, hair: HAIR.black, cloth: CLOTH.gold, leather: LEATHER, hat: 'wide', prop: 'pack', apron: true },
      innkeeper: { skin: skin, hair: HAIR.brown, cloth: CLOTH.cream, leather: LEATHER, hat: 'cap', apron: true, prop: 'towel' },
      elder: { skin: SKIN[1], hair: HAIR.white, cloth: CLOTH.navy, leather: LEATHER, beard: true, prop: 'staff' },
      priest: { skin: skin, hair: HAIR.gray, cloth: CLOTH.white, leather: LEATHER, hat: 'soft', prop: 'symbol' },
      queen: { skin: SKIN[0], hair: HAIR.gold, cloth: CLOTH.purple, leather: LEATHER, crown: true, gown: true, cloak: CLOTH.purple },
      captain: { skin: skin, hair: HAIR.black, cloth: CLOTH.navy, leather: LEATHER, hat: 'wide', coat: true },
      tailor: { skin: skin, hair: HAIR.rose, cloth: CLOTH.pink, leather: LEATHER, prop: 'tape' },
      miner: { skin: skin, hair: HAIR.gray, cloth: CLOTH.rust, leather: LEATHER, helm: STEEL, prop: 'lamp' },
      hermit: { skin: SKIN[1], hair: HAIR.white, cloth: CLOTH.olive, leather: LEATHER, hood: true, cloak: CLOTH.olive, prop: 'staff' },
      keeper: { skin: skin, hair: HAIR.gold, cloth: CLOTH.white, leather: LEATHER, cloak: CLOTH.gold, prop: 'lantern' },
      bard: { skin: skin, hair: HAIR.brown, cloth: CLOTH.red, leather: LEATHER, hat: 'feather', prop: 'lute' },
      hero: { skin: SKIN[0], hair: HAIR.auburn, cloth: CLOTH.cream, leather: LEATHER, helm: BRONZE, cloak: CLOTH.teal, prop: 'hero' }
    };
    const d = base[role] || base.man;
    if (role === 'man' && v === 1) d.cloth = CLOTH.green;
    if (role === 'man' && v === 2) d.hair = HAIR.black;
    if (role === 'woman' && v === 1) { d.hair = HAIR.black; d.cloth = CLOTH.purple; }
    if (role === 'woman' && v === 2) { d.hair = HAIR.gold; d.cloth = CLOTH.blue; }
    return d;
  }

  function paintDown(buf, o, frame) {
    const bob = 0;
    const y = n => n + bob;
    const spread = frame ? 3 : 1;
    const small = o.small;
    const foot = 30;
    const hy = small ? 14 : 12;
    const hx = 16;
    if (o.cloak) {
      blob(buf, o.cloak.mid, o.cloak.hi, o.cloak.lo, p => p.oval(hx, y(22), small ? 8 : 10, 9));
      blob(buf, o.cloak.lo, null, null, p => p.rect(hx - 2, y(16), 3, 12));
    }
    if (o.gown || o.skirt) {
      blob(buf, o.cloth.mid, o.cloth.hi, o.cloth.lo, p => p.oval(hx, y(24), 8, 6));
    }
    blob(buf, o.leather.mid, o.leather.hi, o.leather.lo, p => {
      p.rect(hx - 5 - (frame ? 1 : 0), y(24), 4, 6);
      p.rect(hx + 1 + (frame ? 1 : 0), y(24), 4, 6);
    });
    blob(buf, o.leather.lo, null, null, p => {
      p.rect(hx - 6 - spread + 2, foot - 2, 5, 3);
      p.rect(hx + 1 + spread - 2, foot - 2, 5, 3);
    });
    blob(buf, o.cloth.mid, o.cloth.hi, o.cloth.lo, p => p.rect(hx - 4, y(16), 8, 10));
    blob(buf, o.leather.mid, o.leather.hi, o.leather.lo, p => p.rect(hx - 4, y(22), 8, 2));
    blob(buf, BRONZE.mid, BRONZE.hi, null, p => p.rect(hx - 1, y(22), 2, 2));
    if (o.apron) blob(buf, CLOTH.white.mid, CLOTH.white.hi, CLOTH.white.lo, p => p.rect(hx - 3, y(18), 6, 8));
    blob(buf, o.skin.mid, o.skin.hi, o.skin.lo, p => {
      p.oval(hx, hy, small ? 6 : 7, small ? 6 : 7);
      p.rect(hx - 8, hy, 2, 3);
      p.rect(hx + 6, hy, 2, 3);
    });
    blob(buf, o.hair.mid, o.hair.hi, o.hair.lo, p => {
      p.oval(hx, hy - 2, small ? 7 : 8, 6);
      p.rect(hx - 6, hy - 1, 12, 3);
      if (o.longHair) { p.rect(hx - 8, hy, 3, 8); p.rect(hx + 5, hy, 3, 8); }
    });
    if (o.hood) blob(buf, o.cloak.mid, o.cloak.hi, o.cloak.lo, p => p.oval(hx, hy - 3, 8, 7));
    if (o.helm) blob(buf, o.helm.mid, o.helm.hi, o.helm.lo, p => p.oval(hx, hy - 4, 7, 4));
    if (o.hat === 'wide') {
      blob(buf, o.leather.mid, o.leather.hi, o.leather.lo, p => { p.rect(hx - 8, hy - 6, 16, 3); p.rect(hx - 4, hy - 9, 8, 4); });
    } else if (o.hat === 'cap' || o.hat === 'soft') {
      blob(buf, o.cloth.mid, o.cloth.hi, o.cloth.lo, p => p.oval(hx, hy - 5, 6, 3));
    } else if (o.hat === 'feather') {
      blob(buf, o.cloth.mid, o.cloth.hi, o.cloth.lo, p => p.oval(hx, hy - 5, 6, 3));
      blob(buf, 0xf0d050, 0xfff0a0, null, p => p.rect(hx + 3, hy - 12, 2, 8));
    }
    if (o.crown) {
      blob(buf, BRONZE.mid, BRONZE.hi, BRONZE.lo, p => {
        p.rect(hx - 5, hy - 8, 10, 3);
        p.rect(hx - 5, hy - 11, 2, 4);
        p.rect(hx - 1, hy - 12, 2, 5);
        p.rect(hx + 3, hy - 11, 2, 4);
      });
    }
    if (o.plume) blob(buf, o.plume, shade(o.plume, 40), shade(o.plume, -30), p => p.rect(hx + 2, hy - 12, 3, 7));
    /* eyes */
    const ey = hy;
    [[hx - 5, ey], [hx + 1, ey]].forEach(e => {
      blob(buf, 0xffffff, null, null, p => p.rect(e[0], e[1], 4, 4));
      blob(buf, 0x1a1020, null, null, p => p.rect(e[0] + 1, e[1] + 1, 2, 2));
      buf.set(e[0], e[1], 0xffffff);
      buf.set(e[0] + 1, e[1], 0xffffff);
    });
    blob(buf, o.hair.lo, null, null, p => {
      p.rect(hx - 5, ey - 2, 4, 1);
      p.rect(hx + 1, ey - 2, 4, 1);
    });
    buf.set(hx - 1, ey + 4, o.skin.lo);
    buf.set(hx, ey + 5, OUT);
    buf.set(hx + 1, ey + 5, OUT);
    buf.set(hx - 6, ey + 3, 0xf09098);
    buf.set(hx + 5, ey + 3, 0xf09098);
    if (o.beard) blob(buf, o.hair.mid, o.hair.hi, o.hair.lo, p => p.oval(hx, hy + 5, 4, 4));
    if (o.prop === 'hero') {
      blob(buf, BRONZE.mid, BRONZE.hi, BRONZE.lo, p => p.rect(hx + 5, y(21), 5, 6));
      blob(buf, 0xffe040, 0xfff0a0, null, p => p.rect(hx + 6, y(22), 3, 3));
      blob(buf, STEEL.mid, STEEL.hi, STEEL.lo, p => p.rect(hx - 8, y(18), 2, 8));
      blob(buf, BRONZE.mid, BRONZE.hi, null, p => { p.plot(hx, hy - 6); p.plot(hx, hy - 5); p.rect(hx - 1, hy - 4, 3, 2); });
    } else if (o.prop === 'spear') {
      blob(buf, WOOD.mid, WOOD.hi, WOOD.lo, p => p.rect(hx + 9, y(4), 2, 22));
      blob(buf, STEEL.mid, STEEL.hi, STEEL.lo, p => p.rect(hx + 8, y(2), 4, 4));
    } else if (o.prop === 'staff' || o.prop === 'lantern') {
      blob(buf, WOOD.mid, WOOD.hi, WOOD.lo, p => p.rect(hx + 8, y(8), 2, 20));
      if (o.prop === 'lantern') {
        blob(buf, BRONZE.mid, BRONZE.hi, BRONZE.lo, p => p.rect(hx + 6, y(6), 6, 6));
        blob(buf, 0xffe040, null, null, p => p.rect(hx + 7, y(7), 4, 4));
      } else blob(buf, BRONZE.mid, BRONZE.hi, null, p => p.oval(hx + 9, y(6), 3, 3));
    } else if (o.prop === 'lute') {
      blob(buf, WOOD.mid, WOOD.hi, WOOD.lo, p => p.oval(hx + 6, y(22), 5, 4));
      blob(buf, 0x4a2810, null, null, p => p.rect(hx + 5, y(21), 2, 2));
    } else if (o.prop === 'lamp') {
      blob(buf, 0xffe040, 0xfff6a0, null, p => p.rect(hx + 3, hy - 6, 4, 3));
      blob(buf, WOOD.mid, WOOD.hi, WOOD.lo, p => p.rect(hx - 10, y(16), 8, 2));
    } else if (o.prop === 'tape') {
      blob(buf, 0xf0d050, null, null, p => p.rect(hx - 6, y(18), 12, 2));
    } else if (o.prop === 'towel') {
      blob(buf, CLOTH.white.mid, CLOTH.white.hi, null, p => p.rect(hx + 5, y(16), 3, 6));
    } else if (o.prop === 'pack') {
      blob(buf, o.leather.mid, o.leather.hi, o.leather.lo, p => p.rect(hx + 6, y(16), 5, 7));
    } else if (o.prop === 'symbol') {
      blob(buf, BRONZE.mid, BRONZE.hi, null, p => { p.rect(hx - 1, y(18), 2, 6); p.rect(hx - 3, y(20), 6, 2); });
    }
  }

  function paintSide(buf, o, frame) {
    const foot = 30;
    const hy = o.small ? 14 : 12;
    const hx = 13;
    if (o.cloak) blob(buf, o.cloak.mid, o.cloak.hi, o.cloak.lo, p => p.oval(18, 22, 8, 8));
    blob(buf, o.leather.mid, o.leather.hi, o.leather.lo, p => {
      p.rect(frame ? 8 : 11, 24, 4, 6);
      p.rect(frame ? 16 : 14, 24, 4, 6);
    });
    blob(buf, o.leather.lo, null, null, p => {
      p.rect(frame ? 7 : 10, foot - 2, 6, 3);
      p.rect(frame ? 16 : 14, foot - 2, 6, 3);
    });
    blob(buf, o.cloth.mid, o.cloth.hi, o.cloth.lo, p => p.rect(12, 16, 8, 10));
    if (o.gown || o.skirt) blob(buf, o.cloth.mid, o.cloth.hi, o.cloth.lo, p => p.oval(15, 25, 6, 5));
    blob(buf, o.skin.mid, o.skin.hi, o.skin.lo, p => p.oval(hx, hy, 6, 6));
    blob(buf, o.skin.lo, null, null, p => { p.plot(hx - 6, hy + 1); p.plot(hx - 7, hy + 1); p.plot(hx - 6, hy + 2); });
    blob(buf, o.hair.mid, o.hair.hi, o.hair.lo, p => {
      p.oval(hx + 1, hy - 1, 7, 6);
      if (o.longHair) p.rect(hx + 2, hy, 4, 10);
    });
    if (o.helm) blob(buf, o.helm.mid, o.helm.hi, o.helm.lo, p => p.oval(hx, hy - 3, 6, 4));
    if (o.hood) blob(buf, (o.cloak || o.cloth).mid, (o.cloak || o.cloth).hi, (o.cloak || o.cloth).lo, p => p.oval(hx + 1, hy - 2, 7, 6));
    if (o.crown) blob(buf, BRONZE.mid, BRONZE.hi, BRONZE.lo, p => { p.rect(hx - 4, hy - 8, 8, 2); p.rect(hx - 4, hy - 11, 2, 4); p.rect(hx + 2, hy - 11, 2, 4); });
    if (o.hat) blob(buf, o.leather.mid, o.leather.hi, o.leather.lo, p => { p.rect(hx - 7, hy - 6, 12, 2); p.rect(hx - 3, hy - 9, 6, 4); });
    blob(buf, 0xffffff, null, null, p => p.rect(hx - 4, hy - 1, 4, 4));
    blob(buf, 0x1a1020, null, null, p => p.rect(hx - 3, hy, 2, 2));
    buf.set(hx - 4, hy - 1, 0xffffff);
    buf.set(hx - 6, hy + 2, 0xf09098);
    if (o.beard) blob(buf, o.hair.mid, o.hair.hi, o.hair.lo, p => p.oval(hx - 2, hy + 4, 3, 3));
    if (o.prop === 'hero') {
      blob(buf, BRONZE.mid, BRONZE.hi, BRONZE.lo, p => p.rect(14, 21, 4, 5));
      blob(buf, 0xffe040, null, null, p => p.rect(15, 22, 2, 3));
      blob(buf, STEEL.mid, STEEL.hi, STEEL.lo, p => p.rect(8, 18, 2, 7));
    } else if (o.prop === 'spear') {
      blob(buf, WOOD.mid, WOOD.hi, WOOD.lo, p => p.rect(20, 4, 2, 22));
      blob(buf, STEEL.mid, STEEL.hi, null, p => p.rect(19, 2, 4, 3));
    } else if (o.prop === 'staff' || o.prop === 'lantern') {
      blob(buf, WOOD.mid, WOOD.hi, WOOD.lo, p => p.rect(20, 8, 2, 20));
    } else if (o.prop === 'lute') {
      blob(buf, WOOD.mid, WOOD.hi, WOOD.lo, p => p.oval(8, 22, 4, 3));
    } else if (o.prop === 'lamp') {
      blob(buf, 0xffe040, null, null, p => p.rect(hx - 2, hy - 6, 3, 3));
    }
  }

  function paintUp(buf, o, frame) {
    const hy = o.small ? 14 : 12;
    const hx = 16;
    if (o.cloak || o.hood) {
      const cl = o.cloak || o.cloth;
      blob(buf, cl.mid, cl.hi, cl.lo, p => p.oval(hx, 22, 10, 9));
      blob(buf, cl.lo, null, null, p => p.rect(hx - 1, 16, 3, 12));
    }
    blob(buf, o.leather.mid, o.leather.hi, o.leather.lo, p => {
      p.rect(hx - 5, 24, 4, 6);
      p.rect(hx + 1, 24, 4, 6);
    });
    blob(buf, o.leather.lo, null, null, p => {
      p.rect(hx - 6, 28, 5, 3);
      p.rect(hx + 1, 28, 5, 3);
    });
    blob(buf, o.cloth.mid, o.cloth.hi, o.cloth.lo, p => p.rect(hx - 4, 16, 8, 10));
    blob(buf, o.hair.mid, o.hair.hi, o.hair.lo, p => p.oval(hx, hy, 7, 7));
    blob(buf, o.hair.lo, null, null, p => p.rect(hx - 1, hy - 2, 2, 8));
    if (o.helm) blob(buf, o.helm.mid, o.helm.hi, o.helm.lo, p => p.oval(hx, hy - 3, 7, 4));
    if (o.crown) blob(buf, BRONZE.mid, BRONZE.hi, null, p => p.rect(hx - 5, hy - 8, 10, 2));
    if (o.hat) blob(buf, o.leather.mid, o.leather.hi, o.leather.lo, p => p.oval(hx, hy - 6, 7, 3));
    if (o.prop === 'hero' || o.prop === 'lantern' || o.prop === 'lamp') {
      blob(buf, BRONZE.mid, BRONZE.hi, BRONZE.lo, p => p.rect(hx + 6, 20, 4, 5));
      blob(buf, 0xffe040, null, null, p => p.rect(hx + 7, 21, 2, 2));
    }
    if (o.prop === 'pack') blob(buf, o.leather.mid, o.leather.hi, o.leather.lo, p => p.rect(hx - 4, 16, 8, 8));
    if (o.prop === 'lute') blob(buf, WOOD.mid, WOOD.hi, WOOD.lo, p => p.oval(hx + 7, 20, 4, 4));
    if (o.prop === 'spear') blob(buf, WOOD.mid, WOOD.hi, WOOD.lo, p => p.rect(hx + 8, 4, 2, 22));
  }

  const spriteCache = new Map();
  function spriteCanvas(role, dir, frame, variant) {
    const key = role + ':' + dir + ':' + frame + ':' + ((variant >>> 0) % 3);
    let c = spriteCache.get(key);
    if (c) return c;
    const o = roleDef(role, variant);
    const buf = new Buf(32, 32);
    if (dir === 'up') paintUp(buf, o, frame);
    else if (dir === 'side') paintSide(buf, o, frame);
    else paintDown(buf, o, frame);
    c = toCanvas(buf);
    spriteCache.set(key, c);
    return c;
  }

  function blitSprite(ctx, canvas, x, y, flip, bob) {
    const dx = x | 0, dy = (y | 0) + (bob ? -1 : 0);
    ctx.fillStyle = 'rgba(10,16,10,0.45)';
    ctx.fillRect(dx + 9, (y | 0) + 29, 14, 2);
    if (!flip) ctx.drawImage(canvas, dx, dy);
    else {
      ctx.save();
      ctx.translate(dx + 32, dy);
      ctx.scale(-1, 1);
      ctx.drawImage(canvas, 0, 0);
      ctx.restore();
    }
  }

  function drawHero(ctx, dir, x, y, frame) {
    const key = dir === 'up' ? 'up' : dir === 'down' ? 'down' : 'side';
    blitSprite(ctx, spriteCanvas('hero', key, frame ? 1 : 0, 0), x, y, dir === 'right', !!frame);
  }
  function drawNpc(ctx, sprite, x, y, dir, frame, variant) {
    const role = roleDef(sprite, 0) ? sprite : 'man';
    const known = ['man', 'woman', 'child', 'guard', 'merchant', 'innkeeper', 'elder', 'priest', 'queen', 'captain', 'tailor', 'miner', 'hermit', 'keeper', 'bard'];
    const use = known.indexOf(sprite) >= 0 ? sprite : 'man';
    const key = dir === 'up' ? 'up' : (dir === 'down' || !dir) ? 'down' : 'side';
    blitSprite(ctx, spriteCanvas(use, key, frame ? 1 : 0, variant || 0), x, y, dir === 'right', !!frame);
    void role;
  }

  /* ---------- chests ---------- */
  const CHEST = {
    wood: { a: 0xc48448, b: 0x8a5428, c: 0xe8b878, d: 0x4a3018, m: 0xc0c8d0 },
    iron: { a: 0xb0b8c4, b: 0x68707c, c: 0xe8eef6, d: 0x3a424c, m: 0xf0d060 },
    gold: { a: 0xf0c048, b: 0xc08818, c: 0xffe898, d: 0x7a5010, m: 0xfff0c0 }
  };
  const chestCache = new Map();
  function chestCanvas(tier, frame) {
    const key = tier + ':' + frame;
    let c = chestCache.get(key);
    if (c) return c;
    const p = CHEST[tier] || CHEST.wood;
    const buf = new Buf(32, 32);
    blob(buf, p.b, null, null, pen => pen.rect(6, 26, 20, 3));
    blob(buf, p.a, p.c, p.b, pen => pen.rect(5, 14, 22, 13));
    blob(buf, p.d, null, null, pen => { pen.rect(5, 18, 22, 2); pen.rect(15, 16, 2, 10); });
    const lidY = frame === 0 ? 8 : frame === 1 ? 5 : 3;
    const lidH = frame === 2 ? 6 : 8;
    blob(buf, p.a, p.c, p.b, pen => pen.rect(5, lidY, 22, lidH));
    blob(buf, p.m, null, null, pen => pen.rect(13, 15, 6, 5));
    blob(buf, p.d, null, null, pen => pen.rect(15, 16, 2, 3));
    if (frame === 2) {
      blob(buf, 0x1a120c, null, null, pen => pen.rect(8, 12, 16, 6));
      blob(buf, 0xffe080, null, null, pen => pen.rect(14, 13, 4, 3));
    }
    c = toCanvas(buf);
    chestCache.set(key, c);
    return c;
  }
  function drawChest(ctx, x, y, tier, frame, gleam) {
    ctx.drawImage(chestCanvas(tier || 'wood', frame | 0), x | 0, y | 0);
    if (gleam && !(frame | 0)) {
      ctx.fillStyle = '#fff8d0';
      ctx.fillRect((x | 0) + 8, (y | 0) + 6, 2, 2);
      ctx.fillRect((x | 0) + 22, (y | 0) + 10, 2, 2);
    }
  }

  /* ---------- monsters ---------- */
  const LOOK = {
    puddlekin: 'grub', mireling: 'grub', brinejelly: 'crystal',
    dustnib: 'bat', fieldvole: 'vole', snowpip: 'vole', thornpup: 'pup', bogcroak: 'toad',
    strayhound: 'hound', ashhound: 'hound', frostwolf: 'wolf', craghorn: 'goat', briarstag: 'stag',
    coralbrute: 'coral', shivertroll: 'troll',
    sproutling: 'sprout', reedlurker: 'lurker', thornmauler: 'mauler', roottyrant: 'tyrant',
    mothbane: 'moth', sunmoth: 'moth', voidmoth: 'moth',
    copperant: 'ant', ledgecrawler: 'crawler', dunescuttler: 'beetle', glassbeetle: 'beetle',
    mudguard: 'armor', tombward: 'armor', palesentinel: 'golem',
    hedgebandit: 'bandit', gravelimp: 'imp', cinderimp: 'fireimp', lampthief: 'thief',
    scaremask: 'eye', pewhaunt: 'ghost', chorister: 'ghost', wreckghost: 'ghost',
    shadesoldier: 'bones', dreadbanner: 'shade',
    cavewick: 'wisp', sandwraith: 'wisp', icewisp: 'wisp', fragment: 'wisp',
    tidenipper: 'crab', gullraider: 'gull', gloomowl: 'owl',
    dewcap: 'dewcap', mirewarden: 'mirewarden', drownedcantor: 'cantor',
    gravemarch: 'gravemarch', ridgewyrm: 'wyrm', gullking: 'gullking',
    brinesovereign: 'brine', ashseraph: 'seraph', palewarden: 'palewarden',
    cindersaint: 'saint', sovereign: 'sovereign', unbound: 'unbound'
  };

  function eyes(buf, x, y, s, blink) {
    const w = Math.max(4, s | 0);
    blob(buf, 0xffffff, null, null, p => p.rect(x, y, w, w));
    blob(buf, 0xffffff, null, null, p => p.rect(x + w + 2, y, w, w));
    if (!blink) {
      blob(buf, 0x1a1020, null, null, p => p.rect(x + (w >> 1), y + (w >> 1), Math.max(2, w >> 1), Math.max(2, w >> 1)));
      blob(buf, 0x1a1020, null, null, p => p.rect(x + w + 2 + (w >> 1), y + (w >> 1), Math.max(2, w >> 1), Math.max(2, w >> 1)));
    }
    buf.set(x, y, 0xffffff);
    buf.set(x + w + 2, y, 0xffffff);
  }

  function paintMonster(buf, kind, col, hi, lo, accent, blink) {
    const w = buf.w, h = buf.h;
    const s = Math.min(w, h) / 32;
    const u = n => Math.max(1, Math.round(n * s));
    const cx = (w / 2) | 0;
    const foot = h - u(2);
    if (kind === 'grub') {
      blob(buf, col, hi, lo, p => {
        p.oval(cx - u(6), foot - u(8), u(7), u(5));
        p.oval(cx + u(4), foot - u(7), u(6), u(4));
        p.oval(cx - u(1), foot - u(12), u(5), u(4));
      });
      for (let i = 0; i < 4; i++) blob(buf, lo, null, null, p => p.rect(cx - u(10) + i * u(5), foot - u(4), u(2), u(4)));
      eyes(buf, cx - u(5), foot - u(16), u(4), blink);
      blob(buf, 0x3aaa48, 0x98e878, 0x1c6828, p => p.oval(cx + u(8), foot - u(16), u(4), u(3)));
      blob(buf, 0x1a1020, null, null, p => p.rect(cx - u(2), foot - u(10), u(3), u(1)));
    } else if (kind === 'crystal') {
      blob(buf, col, hi, lo, p => { p.oval(cx, foot - u(14), u(8), u(10)); p.oval(cx - u(8), foot - u(8), u(5), u(6)); p.oval(cx + u(8), foot - u(9), u(4), u(6)); });
      blob(buf, accent, null, null, p => p.rect(cx - u(1), foot - u(26), u(2), u(6)));
      eyes(buf, cx - u(5), foot - u(18), u(4), blink);
    } else if (kind === 'bat' || kind === 'moth') {
      blob(buf, accent, null, null, p => { p.oval(cx - u(10), foot - u(12), u(9), u(6)); p.oval(cx + u(10), foot - u(12), u(9), u(6)); });
      blob(buf, col, hi, lo, p => p.oval(cx, foot - u(10), u(6), u(7)));
      blob(buf, lo, null, null, p => { p.rect(cx - u(16), foot - u(14), u(4), u(2)); p.rect(cx + u(12), foot - u(14), u(4), u(2)); });
      eyes(buf, cx - u(4), foot - u(14), u(3), blink);
      if (kind === 'moth') blob(buf, hi, null, null, p => { p.oval(cx - u(8), foot - u(13), u(2), u(3)); p.oval(cx + u(8), foot - u(13), u(2), u(3)); });
    } else if (kind === 'toad') {
      blob(buf, col, hi, lo, p => p.oval(cx, foot - u(8), u(12), u(8)));
      blob(buf, hi, null, null, p => { p.oval(cx - u(6), foot - u(16), u(4), u(4)); p.oval(cx + u(6), foot - u(16), u(4), u(4)); });
      eyes(buf, cx - u(8), foot - u(18), u(4), blink);
      blob(buf, 0x1a1020, null, null, p => p.rect(cx - u(3), foot - u(8), u(6), u(2)));
    } else if (kind === 'beast' || kind === 'vole' || kind === 'pup' || kind === 'hound' || kind === 'wolf' || kind === 'goat' || kind === 'stag') {
      blob(buf, col, hi, lo, p => p.oval(cx + u(2), foot - u(8), u(10), u(6)));
      blob(buf, col, hi, lo, p => p.oval(cx - u(6), foot - u(16), u(7), u(6)));
      blob(buf, lo, null, null, p => { p.rect(cx - u(6), foot - u(4), u(3), u(5)); p.rect(cx + u(1), foot - u(4), u(3), u(5)); p.rect(cx + u(7), foot - u(4), u(3), u(5)); });
      blob(buf, col, hi, lo, p => p.rect(cx + u(10), foot - u(10), u(5), u(2)));
      if (kind === 'goat' || kind === 'stag' || kind === 'wolf') {
        blob(buf, accent, null, null, p => { p.rect(cx - u(10), foot - u(26), u(2), u(8)); p.rect(cx - u(4), foot - u(26), u(2), u(8)); });
      }
      blob(buf, lo, null, null, p => p.oval(cx - u(12), foot - u(14), u(2), u(2)));
      eyes(buf, cx - u(10), foot - u(18), kind === 'wolf' || kind === 'stag' ? u(4) : u(3), blink);
    } else if (kind === 'bird' || kind === 'gull' || kind === 'owl') {
      blob(buf, col, hi, lo, p => p.oval(cx, foot - u(12), u(8), u(9)));
      blob(buf, accent, null, null, p => { p.oval(cx - u(10), foot - u(12), u(7), u(4)); p.oval(cx + u(10), foot - u(12), u(7), u(4)); });
      blob(buf, BRONZE.mid, BRONZE.hi, null, p => p.rect(cx - u(2), foot - u(10), u(4), u(3)));
      eyes(buf, cx - u(5), foot - u(18), kind === 'owl' ? u(5) : u(3), blink);
      blob(buf, lo, null, null, p => { p.rect(cx - u(4), foot - u(3), u(2), u(4)); p.rect(cx + u(2), foot - u(3), u(2), u(4)); });
    } else if (kind === 'bug' || kind === 'ant' || kind === 'crawler' || kind === 'beetle') {
      blob(buf, col, hi, lo, p => { p.oval(cx, foot - u(7), u(8), u(5)); p.oval(cx, foot - u(14), u(5), u(5)); });
      if (kind === 'beetle') blob(buf, accent, null, null, p => p.oval(cx, foot - u(8), u(7), u(4)));
      for (let i = 0; i < 3; i++) {
        blob(buf, lo, null, null, p => { p.rect(cx - u(12), foot - u(12) + i * u(3), u(5), u(2)); p.rect(cx + u(7), foot - u(12) + i * u(3), u(5), u(2)); });
      }
      blob(buf, lo, null, null, p => { p.rect(cx - u(2), foot - u(22), u(1), u(4)); p.rect(cx + u(2), foot - u(22), u(1), u(4)); });
      eyes(buf, cx - u(4), foot - u(18), u(3), blink);
    } else if (kind === 'plant' || kind === 'sprout' || kind === 'lurker' || kind === 'mauler' || kind === 'tyrant') {
      blob(buf, 0x6a4428, 0xa07040, 0x3a2414, p => p.rect(cx - u(2), foot - u(12), u(4), u(12)));
      blob(buf, col, hi, lo, p => p.oval(cx, foot - u(18), u(9), u(8)));
      blob(buf, 0x40a848, 0x90e070, 0x1c6828, p => { p.oval(cx - u(10), foot - u(16), u(6), u(3)); p.oval(cx + u(10), foot - u(14), u(6), u(3)); });
      if (kind === 'mauler' || kind === 'tyrant' || kind === 'lurker') blob(buf, 0xffffff, null, null, p => p.rect(cx - u(4), foot - u(16), u(8), u(2)));
      eyes(buf, cx - u(5), foot - u(22), u(4), blink);
    } else if (kind === 'brute' || kind === 'troll') {
      blob(buf, col, hi, lo, p => { p.oval(cx, foot - u(14), u(9), u(10)); p.rect(cx - u(14), foot - u(18), u(6), u(10)); p.rect(cx + u(8), foot - u(18), u(6), u(10)); });
      blob(buf, lo, null, null, p => { p.rect(cx - u(6), foot - u(5), u(4), u(6)); p.rect(cx + u(2), foot - u(5), u(4), u(6)); });
      blob(buf, accent, null, null, p => p.rect(cx + u(10), foot - u(8), u(6), u(3)));
      eyes(buf, cx - u(5), foot - u(22), u(4), blink);
      blob(buf, 0xfff4e0, null, null, p => { p.rect(cx - u(3), foot - u(16), u(2), u(2)); p.rect(cx + u(1), foot - u(16), u(2), u(2)); });
    } else if (kind === 'human' || kind === 'bandit' || kind === 'thief' || kind === 'imp' || kind === 'fireimp') {
      blob(buf, col, hi, lo, p => { p.oval(cx, foot - u(20), u(8), u(8)); p.rect(cx - u(5), foot - u(14), u(10), u(8)); });
      blob(buf, lo, null, null, p => { p.rect(cx - u(5), foot - u(6), u(4), u(6)); p.rect(cx + u(1), foot - u(6), u(4), u(6)); });
      if (kind === 'imp' || kind === 'fireimp') {
        blob(buf, accent, null, null, p => { p.rect(cx - u(8), foot - u(30), u(3), u(6)); p.rect(cx + u(5), foot - u(30), u(3), u(6)); });
      }
      if (kind === 'bandit' || kind === 'thief') blob(buf, WOOD.mid, WOOD.hi, WOOD.lo, p => p.rect(cx + u(8), foot - u(22), u(2), u(14)));
      if (kind === 'fireimp') {
        blob(buf, 0xff8030, 0xffe080, 0xc04010, p => p.oval(cx, foot - u(30), u(4), u(5)));
        blob(buf, 0xffe040, null, null, p => p.oval(cx, foot - u(32), u(2), u(3)));
      }
      eyes(buf, cx - u(5), foot - u(24), u(4), blink);
      blob(buf, 0x1a1020, null, null, p => p.rect(cx - u(2), foot - u(18), u(4), u(1)));
    } else if (kind === 'knight' || kind === 'armor') {
      blob(buf, col, hi, lo, p => { p.rect(cx - u(7), foot - u(16), u(14), u(12)); p.oval(cx, foot - u(22), u(7), u(7)); });
      blob(buf, accent, null, null, p => p.rect(cx + u(6), foot - u(18), u(6), u(8)));
      blob(buf, STEEL.mid, STEEL.hi, STEEL.lo, p => p.rect(cx - u(12), foot - u(24), u(2), u(16)));
      blob(buf, 0x88c8ff, null, null, p => p.rect(cx - u(4), foot - u(24), u(8), u(3)));
      if (!blink) eyes(buf, cx - u(4), foot - u(24), u(3), false);
    } else if (kind === 'bones') {
      blob(buf, 0xf4f0e4, 0xffffff, 0xc8c0b0, p => p.oval(cx, foot - u(22), u(7), u(7)));
      blob(buf, 0x1a1020, null, null, p => { p.oval(cx - u(3), foot - u(23), u(2), u(2)); p.oval(cx + u(2), foot - u(23), u(2), u(2)); });
      for (let i = 0; i < 4; i++) blob(buf, 0xf4f0e4, 0xffffff, 0xc8c0b0, p => p.rect(cx - u(5), foot - u(14) + i * u(3), u(10), u(2)));
      blob(buf, 0xf4f0e4, 0xffffff, 0xc8c0b0, p => { p.rect(cx - u(10), foot - u(16), u(2), u(8)); p.rect(cx + u(8), foot - u(16), u(2), u(8)); p.rect(cx - u(3), foot - u(4), u(2), u(5)); p.rect(cx + u(2), foot - u(4), u(2), u(5)); });
    } else if (kind === 'ghost' || kind === 'shade') {
      blob(buf, col, hi, lo, p => p.oval(cx, foot - u(14), u(10), u(12)));
      for (let i = 0; i < 4; i++) blob(buf, lo, null, null, p => p.oval(cx - u(8) + i * u(5), foot - u(4), u(3), u(4)));
      eyes(buf, cx - u(6), foot - u(20), u(5), blink);
      blob(buf, 0x1a1020, null, null, p => p.oval(cx, foot - u(12), u(2), u(2)));
      blob(buf, 0xffe040, 0xfff6a0, 0xe08020, p => p.oval(cx, foot - u(28), u(3), u(4)));
    } else if (kind === 'wisp' || kind === 'fireimp') {
      blob(buf, 0xff8030, 0xffe080, 0xc04010, p => p.oval(cx, foot - u(10), u(8), u(10)));
      blob(buf, 0xffe040, 0xfff6c0, null, p => p.oval(cx, foot - u(16), u(5), u(7)));
      blob(buf, 0xfff6c0, null, null, p => p.oval(cx, foot - u(20), u(3), u(4)));
      eyes(buf, cx - u(4), foot - u(14), u(3), blink);
    } else if (kind === 'eye') {
      blob(buf, 0xfff8ee, 0xffffff, 0xe0d0c0, p => p.oval(cx, foot - u(12), u(11), u(10)));
      blob(buf, col, hi, lo, p => p.oval(cx, foot - u(12), u(6), u(6)));
      blob(buf, 0x1a1020, null, null, p => p.oval(cx, foot - u(12), u(3), u(3)));
      blob(buf, 0xffffff, null, null, p => p.rect(cx - u(2), foot - u(15), u(2), u(2)));
      blob(buf, accent, null, null, p => { p.oval(cx - u(12), foot - u(14), u(5), u(3)); p.oval(cx + u(12), foot - u(14), u(5), u(3)); });
      blob(buf, lo, null, null, p => { p.rect(cx - u(4), foot - u(3), u(2), u(3)); p.rect(cx + u(2), foot - u(3), u(2), u(3)); });
    } else if (kind === 'golem') {
      blob(buf, col, hi, lo, p => { p.rect(cx - u(8), foot - u(16), u(16), u(12)); p.rect(cx - u(6), foot - u(26), u(12), u(10)); p.rect(cx - u(14), foot - u(18), u(6), u(8)); p.rect(cx + u(8), foot - u(18), u(6), u(8)); });
      blob(buf, 0x3aaa48, 0x70d060, null, p => p.rect(cx - u(2), foot - u(24), u(4), u(3)));
      blob(buf, 0xffe040, null, null, p => { p.rect(cx - u(4), foot - u(22), u(3), u(2)); p.rect(cx + u(1), foot - u(22), u(3), u(2)); });
      blob(buf, lo, null, null, p => p.rect(cx - u(1), foot - u(10), u(2), u(6)));
    } else if (kind === 'crab') {
      blob(buf, col, hi, lo, p => p.oval(cx, foot - u(8), u(9), u(6)));
      blob(buf, accent, null, null, p => { p.oval(cx - u(12), foot - u(12), u(5), u(4)); p.oval(cx + u(12), foot - u(12), u(5), u(4)); });
      blob(buf, hi, null, null, p => { p.rect(cx - u(3), foot - u(18), u(2), u(6)); p.rect(cx + u(2), foot - u(18), u(2), u(6)); });
      eyes(buf, cx - u(4), foot - u(22), u(3), blink);
    } else if (kind === 'mask') {
      blob(buf, col, hi, lo, p => p.oval(cx, foot - u(14), u(9), u(10)));
      blob(buf, accent, null, null, p => { p.rect(cx - u(14), foot - u(16), u(4), u(12)); p.rect(cx + u(10), foot - u(16), u(4), u(12)); });
      eyes(buf, cx - u(5), foot - u(18), u(4), blink);
      blob(buf, 0x1a1020, null, null, p => p.rect(cx - u(3), foot - u(10), u(6), u(2)));
    } else if (kind === 'coral') {
      blob(buf, col, hi, lo, p => { p.rect(cx - u(3), foot - u(16), u(6), u(16)); p.rect(cx - u(10), foot - u(22), u(4), u(12)); p.rect(cx + u(7), foot - u(24), u(4), u(14)); });
      eyes(buf, cx - u(4), foot - u(12), u(3), blink);
    } else if (kind === 'shroom') {
      blob(buf, col, hi, lo, p => p.oval(cx, foot - u(20), u(13), u(8)));
      blob(buf, 0xfff0c8, 0xffffff, 0xe0c898, p => { p.rect(cx - u(4), foot - u(14), u(8), u(10)); p.rect(cx - u(8), foot - u(16), u(3), u(4)); p.rect(cx + u(5), foot - u(16), u(3), u(4)); });
      blob(buf, accent, null, null, p => { p.oval(cx - u(6), foot - u(22), u(3), u(2)); p.oval(cx + u(5), foot - u(24), u(2), u(2)); p.oval(cx, foot - u(18), u(2), u(2)); });
      eyes(buf, cx - u(3), foot - u(12), u(3), blink);
      blob(buf, lo, null, null, p => { p.rect(cx - u(4), foot - u(4), u(3), u(4)); p.rect(cx + u(2), foot - u(4), u(3), u(4)); });
    } else if (kind === 'drake') {
      blob(buf, col, hi, lo, p => { p.oval(cx + u(4), foot - u(10), u(11), u(7)); p.oval(cx - u(8), foot - u(18), u(8), u(7)); });
      blob(buf, accent, null, null, p => { p.oval(cx - u(2), foot - u(20), u(9), u(5)); p.oval(cx + u(12), foot - u(16), u(8), u(4)); });
      blob(buf, BRONZE.mid, BRONZE.hi, BRONZE.lo, p => { p.rect(cx - u(14), foot - u(28), u(3), u(8)); p.rect(cx - u(8), foot - u(28), u(3), u(8)); });
      eyes(buf, cx - u(12), foot - u(20), u(4), blink);
      blob(buf, lo, null, null, p => { p.rect(cx - u(2), foot - u(4), u(3), u(5)); p.rect(cx + u(6), foot - u(4), u(3), u(5)); });
      blob(buf, col, hi, lo, p => p.oval(cx + u(14), foot - u(6), u(4), u(3)));
    } else if (kind === 'serpent') {
      blob(buf, col, hi, lo, p => { p.oval(cx, foot - u(6), u(12), u(5)); p.oval(cx + u(4), foot - u(14), u(8), u(5)); p.oval(cx - u(6), foot - u(20), u(7), u(6)); });
      eyes(buf, cx - u(10), foot - u(24), u(4), blink);
      blob(buf, accent, null, null, p => p.rect(cx - u(14), foot - u(18), u(5), u(2)));
    } else if (kind === 'sovereign') {
      blob(buf, col, hi, lo, p => { p.oval(cx, foot - u(16), u(10), u(14)); p.rect(cx - u(12), foot - u(12), u(5), u(12)); p.rect(cx + u(7), foot - u(12), u(5), u(12)); });
      blob(buf, 0x201428, null, null, p => p.oval(cx, foot - u(28), u(6), u(7)));
      blob(buf, BRONZE.mid, BRONZE.hi, BRONZE.lo, p => p.rect(cx - u(7), foot - u(36), u(14), u(3)));
      for (let i = 0; i < 3; i++) blob(buf, 0xffe040, 0xfff6a0, null, p => p.oval(cx - u(5) + i * u(5), foot - u(40), u(2), u(3)));
      eyes(buf, cx - u(4), foot - u(30), u(3), blink);
    } else {
      blob(buf, col, hi, lo, p => p.oval(cx, foot - u(12), u(8), u(10)));
      eyes(buf, cx - u(4), foot - u(16), u(3), blink);
    }
  }

  function monsterKind(id) {
    const look = LOOK[id] || 'grub';
    if (look === 'dewcap') return { body: 'shroom', w: 120, h: 110, accent: 0x20b0a0 };
    if (look === 'wyrm' || look === 'seraph') return { body: 'drake', w: 140, h: 120, accent: 0xf0c040 };
    if (look === 'gullking') return { body: 'bird', w: 130, h: 120, accent: 0xf0e0a0 };
    if (look === 'brine') return { body: 'serpent', w: 140, h: 120, accent: 0xf0d070 };
    if (look === 'sovereign' || look === 'unbound' || look === 'saint' || look === 'cantor' || look === 'palewarden' || look === 'gravemarch' || look === 'mirewarden') {
      const body = look === 'mirewarden' ? 'brute' : look === 'gravemarch' || look === 'palewarden' ? 'knight' : look === 'cantor' ? 'ghost' : 'sovereign';
      return { body: body, w: 130, h: 140, accent: 0xf0c040 };
    }
    const small = {
      grub: ['grub', 84, 64], crystal: ['crystal', 80, 84], bat: ['bat', 96, 64], vole: ['vole', 80, 64],
      pup: ['pup', 84, 70], toad: ['toad', 88, 70], hound: ['hound', 96, 72], wolf: ['wolf', 104, 80],
      goat: ['goat', 96, 84], stag: ['stag', 108, 96], moth: ['moth', 100, 80], ant: ['ant', 84, 64],
      crawler: ['crawler', 96, 56], beetle: ['beetle', 88, 70], troll: ['troll', 96, 100],
      sprout: ['sprout', 72, 84], lurker: ['lurker', 88, 90], mauler: ['mauler', 100, 96], tyrant: ['tyrant', 112, 104],
      armor: ['armor', 88, 108], bandit: ['bandit', 80, 104], imp: ['imp', 80, 100], fireimp: ['fireimp', 88, 108],
      thief: ['thief', 80, 104], ghost: ['ghost', 88, 108], shade: ['shade', 100, 116], wisp: ['wisp', 80, 104],
      bones: ['bones', 80, 108], eye: ['eye', 104, 88], golem: ['golem', 104, 112],
      crab: ['crab', 108, 84], gull: ['gull', 100, 92], owl: ['owl', 88, 100], mask: ['mask', 96, 104],
      coral: ['coral', 96, 108]
    };
    const row = small[look] || ['grub', 80, 70];
    return { body: row[0], w: row[1], h: row[2], accent: 0xf0c040 };
  }

  const monCache = new Map();
  function monsterCanvas(mon, pose) {
    const id = (mon && (mon.id || mon.kind)) || 'puddlekin';
    const flash = pose && pose.flash;
    const blink = pose && pose.blink;
    const key = id + ':' + (flash ? 1 : 0) + ':' + (blink ? 1 : 0) + ':' + ((mon && mon.hue) || 0);
    let c = monCache.get(key);
    if (c) return c;
    const spec = monsterKind(id);
    const hue = (mon && mon.hue) || 28;
    const col = flash ? 0xffffff : hsl(hue, 62, 48);
    const hi = flash ? 0xffffff : hsl(hue, 70, 68);
    const lo = flash ? 0xf0f0f0 : hsl(hue, 50, 30);
    const accent = flash ? 0xffffff : (spec.accent || hsl((hue + 40) % 360, 70, 58));
    const buf = new Buf(spec.w, spec.h);
    paintMonster(buf, spec.body, col, hi, lo, accent, !!blink);
    c = toCanvas(buf);
    monCache.set(key, c);
    return c;
  }

  function drawMonster(ctx, mon, x, y, pose) {
    const p = (pose && typeof pose === 'object') ? pose : { bob: !pose };
    const nat = monsterCanvas(mon || {}, p);
    const dw = nat.width / 2, dh = nat.height / 2;
    const ground = (y | 0) + 54;
    const dx = (x | 0) + 24 - dw / 2;
    const dy = ground - dh + (p.bob ? -2 : 0);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(dx + dw * 0.2, ground - 3, dw * 0.6, 4);
    ctx.drawImage(nat, dx | 0, dy | 0, dw, dh);
  }

  /* Signs are authored at the old scale. Draw them twice as big on the 32px grid. */
  const prevSign = gfx.drawSign;
  gfx.drawSign = function (ctx, kind, text, sx, sy) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(sx | 0, sy | 0);
    ctx.scale(2, 2);
    prevSign(ctx, kind, text, 0, 0);
    ctx.restore();
  };

  gfx.drawTile = drawTile;
  gfx.drawHero = drawHero;
  gfx.drawNpc = drawNpc;
  gfx.drawChest = drawChest;
  gfx.drawMonster = drawMonster;
  LH.art32 = { spriteCanvas: spriteCanvas, paintTile: paintTile, monsterCanvas: monsterCanvas };
})();
