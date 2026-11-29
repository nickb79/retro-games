/* Lantern Heir — pixel font and tiles. People and monsters come from the painted sheets. */
(function (root) {
  const LH = root.LH = root.LH || {};
  const T = LH.T;

  /* 5x7 glyphs, original. Each entry is 7 rows of 5 bits. */
  const G = {};
  const RAW = {
    ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
    A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
    B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
    C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
    D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
    E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
    F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
    G: ['01111', '10000', '10000', '10111', '10001', '10001', '01111'],
    H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
    I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
    J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
    K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
    L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
    M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
    N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
    O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
    P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
    Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
    R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
    S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
    T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
    U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
    V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
    W: ['10001', '10001', '10001', '10101', '10101', '10101', '01010'],
    X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
    Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
    Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
    '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
    '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
    '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
    '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
    '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
    '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
    '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
    '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
    '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
    '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
    '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
    ',': ['00000', '00000', '00000', '00000', '00100', '00100', '01000'],
    '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
    '?': ['01110', '10001', '00010', '00100', '00100', '00000', '00100'],
    '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
    "'": ['00100', '00100', '01000', '00000', '00000', '00000', '00000'],
    ':': ['00000', '01100', '01100', '00000', '01100', '01100', '00000'],
    '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'],
    '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
    '(': ['00010', '00100', '01000', '01000', '01000', '00100', '00010'],
    ')': ['01000', '00100', '00010', '00010', '00010', '00100', '01000'],
    '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011']
  };
  Object.keys(RAW).forEach(ch => { G[ch] = RAW[ch].map(r => parseInt(r, 2)); });

  function textWidth(text, scale) {
    return text.length * 6 * (scale || 1);
  }

  function drawText(ctx, text, x, y, color, scale) {
    const s = scale || 1;
    ctx.fillStyle = color || '#f4e6c8';
    const str = String(text).toUpperCase();
    let cx = x | 0;
    for (let i = 0; i < str.length; i++) {
      const glyph = G[str[i]] || G[' '];
      for (let row = 0; row < 7; row++) {
        const bits = glyph[row];
        for (let col = 0; col < 5; col++) {
          if (bits & (1 << (4 - col))) ctx.fillRect(cx + col * s, y + row * s, s, s);
        }
      }
      cx += 6 * s;
    }
  }

  function ell(ctx, cx, cy, rx, ry, color) {
    ctx.fillStyle = color;
    const rrx = Math.max(1, rx), rry = Math.max(1, ry);
    for (let y = -rry; y <= rry; y++) {
      const yy = 1 - (y * y) / (rry * rry);
      if (yy <= 0) continue;
      const w = Math.round(rrx * Math.sqrt(yy));
      ctx.fillRect((cx - w) | 0, (cy + y) | 0, w * 2, 1);
    }
  }

  const DUNGEON_THEME = {
    cave: { floor: ['#4a4036', '#3a322c', '#5c5044'], wall: ['#6a5844', '#4a3c30', '#8a7860'], water: '#243830', step: ['#c8b498', '#8a7860', '#4a3c30'] },
    swamp: { floor: ['#3a4428', '#2c381c', '#4e5c34'], wall: ['#4a5838', '#2e3c22', '#6a7848'], water: '#1a3028', step: ['#8aa060', '#4a6838', '#243018'] },
    ruins: { floor: ['#4a4458', '#3a3448', '#5c566c'], wall: ['#6a6478', '#4a4458', '#8c86a0'], water: '#303058', step: ['#d0c8dc', '#8a8498', '#4a4458'] },
    crypt: { floor: ['#3a3844', '#2a2834', '#4c4a58'], wall: ['#5a5868', '#3a3848', '#7c7a8c'], water: '#202038', step: ['#b8b4c4', '#6a6878', '#2a2834'], ladder: true },
    nest: { floor: ['#5a4030', '#4a3424', '#6e5440'], wall: ['#7a5840', '#5a3828', '#a07858'], water: '#3a2820', step: ['#e0b888', '#a07850', '#5a3828'] },
    wreck: { floor: ['#6a5438', '#5a4430', '#7e6848'], wall: ['#8a6840', '#5a4028', '#c4a070'], water: '#1a3858', step: ['#e8d0a0', '#a08050', '#5a4028'], ladder: true },
    tide: { floor: ['#3a4858', '#2a3848', '#4c5c6c'], wall: ['#5a6878', '#3a4858', '#7c8c9c'], water: '#163858', step: ['#c0d0dc', '#6a7c8c', '#2a3848'] },
    pyramid: { floor: ['#c4a060', '#b08848', '#d8b878'], wall: ['#e0c080', '#a08040', '#f0d8a0'], water: '#c05828', step: ['#fff0c0', '#e0b060', '#8a6428'] },
    ice: { floor: ['#c8d8e8', '#b0c4d8', '#e4f2fc'], wall: ['#e8f4ff', '#a8c0d4', '#ffffff'], water: '#78b0d4', step: ['#ffffff', '#c0d4e8', '#7090a8'] },
    fortress: { floor: ['#5a3830', '#4a2820', '#6e4c40'], wall: ['#7a4838', '#5a3028', '#a06850'], water: '#a02818', step: ['#e8c0a0', '#a06048', '#4a2820'] },
    night: { floor: ['#2a1840', '#1a1028', '#3c2860'], wall: ['#4a2870', '#2a1848', '#6a48a0'], water: '#401868', step: ['#e0b0f0', '#7848a0', '#2a1848'] }
  };

  function shadeHex(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const f = (c) => Math.max(0, Math.min(255, c + amt));
    const r = f((n >> 16) & 255), g = f((n >> 8) & 255), b = f(n & 255);
    return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
  }

  function themeColors() {
    const base = DUNGEON_THEME[LH.gfx.theme];
    if (!base) return null;
    const amt = -Math.min(40, Math.max(0, (LH.gfx.depth || 1) - 1) * 8);
    return {
      floor: base.floor.map(c => shadeHex(c, amt)),
      wall: base.wall.map(c => shadeHex(c, amt)),
      water: shadeHex(base.water, amt),
      step: base.step,
      ladder: !!base.ladder
    };
  }

  function drawThemedTile(ctx, ter, px, py, f, tx, ty, th) {
    function r(dx, dy, w, h, c) {
      ctx.fillStyle = c;
      ctx.fillRect(px + dx, py + dy, w, h);
    }
    const n = ((tx * 17) ^ (ty * 31)) & 7;
    const ink = '#140c18';
    if (ter === T.WALL) {
      r(0, 0, 16, 16, th.wall[0]);
      r(0, 0, 16, 3, th.wall[1]);
      r(0, 4, 16, 1, ink);
      r(0, 5, 16, 3, th.wall[0]);
      r(1, 5, 6, 2, th.wall[2]);
      r(0, 9, 16, 1, ink);
      r(0, 10, 16, 3, th.wall[1]);
      r(8, 10, 6, 2, th.wall[2]);
      r(0, 14, 16, 2, ink);
      if ((LH.gfx.depth || 1) >= 3 && n === 1) r(4, 6, 2, 6, shadeHex(th.wall[1], -20));
      return;
    }
    if (ter === T.WATER) {
      r(0, 0, 16, 16, th.water);
      r(0, (2 + f * 3) & 15, 16, 2, shadeHex(th.water, 28));
      r((f * 3) & 7, (8 + f) & 15, 8, 1, shadeHex(th.water, 50));
      return;
    }
    if (ter === T.PLATE) {
      r(0, 0, 16, 16, th.floor[0]);
      r(3, 3, 10, 10, th.floor[1]);
      r(5, 5, 6, 6, th.step[0]);
      r(7, 7, 2, 2, ink);
      return;
    }
    if (ter === T.STAIRU || ter === T.STAIRD) {
      const down = ter === T.STAIRD;
      r(0, 0, 16, 16, th.floor[0]);
      if (th.ladder) {
        r(3, 1, 2, 14, th.step[2]);
        r(11, 1, 2, 14, th.step[2]);
        r(3, 3, 10, 2, th.step[1]);
        r(3, 7, 10, 2, th.step[1]);
        r(3, 11, 10, 2, th.step[1]);
        r(4, 3, 8, 1, th.step[0]);
        if (down) r(5, 5, 6, 6, ink);
        else r(6, 1, 4, 2, th.step[0]);
        return;
      }
      if (down) {
        r(1, 1, 14, 14, th.step[1]);
        r(2, 2, 12, 1, th.step[0]);
        r(2, 13, 12, 1, th.step[2]);
        r(4, 4, 8, 8, ink);
        r(5, 5, 6, 6, '#0a0810');
        r(6, 6, 2, 1, th.step[1]);
      } else {
        r(1, 11, 14, 4, th.step[2]);
        r(1, 11, 14, 1, ink);
        r(2, 7, 12, 4, th.step[1]);
        r(2, 7, 12, 1, ink);
        r(4, 3, 8, 4, th.step[0]);
        r(4, 3, 8, 1, ink);
        r(6, 1, 4, 2, '#fff6e0');
      }
      return;
    }
    r(0, 0, 16, 16, th.floor[n & 1 ? 0 : 1]);
    r(0, 0, 8, 8, th.floor[0]);
    r(8, 8, 8, 8, th.floor[0]);
    r(0, 7, 16, 1, th.floor[2]);
    r(7, 0, 1, 16, th.floor[2]);
    if ((LH.gfx.depth || 1) >= 2 && (n === 2 || n === 5)) {
      r(3, 4, 2, 7, shadeHex(th.floor[1], -18));
      r(8, 9, 5, 2, shadeHex(th.floor[1], -18));
    }
    if ((LH.gfx.depth || 1) >= 4 && n === 0) r(11, 3, 2, 2, th.water);
  }

  function drawTile(ctx, ter, x, y, frame, state, tx, ty) {
    const open = LH.passable(ter, state) && LH.TERRAIN[ter] && LH.TERRAIN[ter].gate;
    if (open) ter = T.ROAD;
    const px = x | 0, py = y | 0;
    const n = ((tx * 17) ^ (ty * 31) ^ (tx * ty)) & 7;
    const f = frame | 0;
    const th = themeColors();
    if (th && (ter === T.FLOOR || ter === T.WALL || ter === T.WATER || ter === T.STAIRU || ter === T.STAIRD || ter === T.PLATE)) {
      drawThemedTile(ctx, ter, px, py, f, tx | 0, ty | 0, th);
      return;
    }
    function r(dx, dy, w, h, c) {
      ctx.fillStyle = c;
      ctx.fillRect(px + dx, py + dy, w, h);
    }
    switch (ter) {
      case T.GRASS:
      case T.FLOWER: {
        r(0, 0, 16, 16, (n & 1) ? '#1a4e32' : '#217244');
        r(1 + (n % 4), 3, 2, 1, '#0e3020');
        r(3 + (n % 3), 6, 1, 4, '#4ea868');
        r(4 + (n % 3), 7, 1, 2, '#2f7a44');
        r(10, 4, 1, 3, '#3c9458');
        r(11, 5, 1, 2, '#1e5a34');
        r(7, 11, 1, 3, '#67c070');
        r(6, 12, 3, 1, '#2a6a3c');
        if ((n % 3) === 0) r(12, 10, 2, 2, '#d8e080');
        if (ter === T.FLOWER || n === 7) {
          r(8, 6, 2, 2, (n & 1) ? '#e2c14a' : '#d24a58');
          r(8, 8, 1, 2, '#2f7a44');
        }
        break;
      }
      case T.FOREST:
        r(0, 0, 16, 16, '#143226');
        r(3, 3, 10, 8, '#0c2418');
        ell(ctx, px + 8, py + 7, 6, 5, '#1a4a30');
        ell(ctx, px + 6, py + 6, 4, 3, '#2a6a40');
        ell(ctx, px + 10, py + 8, 3, 2, '#143c28');
        r(7, 10, 2, 5, '#3a2a18');
        r(6, 14, 4, 1, '#2a1c10');
        r(5, 6, 1, 1, '#8fd080');
        break;
      case T.MOUNTAIN:
        r(0, 0, 16, 16, '#3e4554');
        r(2, 6, 12, 9, '#5a6274');
        r(4, 3, 8, 6, '#6c7488');
        r(6, 1, 4, 4, '#8a93a6');
        r(7, 1, 2, 2, '#d5dde8');
        r(3, 8, 4, 7, '#2e3442');
        r(10, 9, 1, 4, '#7d8698');
        r(5, 13, 6, 2, '#2a303c');
        break;
      case T.WATER:
        r(0, 0, 16, 16, (f & 1) ? '#174270' : '#12365e');
        r(0, (2 + f * 3) & 15, 16, 2, '#2a6aaa');
        r((f * 3) & 7, (8 + f * 2) & 15, 10, 1, '#8ec8e8');
        r(0, (12 + f) & 15, 16, 1, '#0e2c4c');
        break;
      case T.SAND:
        r(0, 0, 16, 16, (n & 1) ? '#d0ae64' : '#c4a15a');
        r(2 + (n % 4), 4, 3, 1, '#a88640');
        r(9, 11, 4, 1, '#e2c888');
        r(6, 8, 1, 1, '#8a6a30');
        break;
      case T.SHORE:
        r(0, 0, 16, 16, '#e2c888');
        r(0, 0, 16, 4, (f & 1) ? '#2a6aaa' : '#174270');
        r(0, 4, 16, 1, '#f7fbff');
        r(3, 9, 3, 1, '#c4a15a');
        r(10, 12, 2, 1, '#a88640');
        break;
      case T.HILL:
        r(0, 0, 16, 16, '#3d6a38');
        r(2, 8, 12, 7, '#5a7a40');
        r(4, 5, 8, 5, '#6d8448');
        r(6, 3, 4, 4, '#8a9460');
        r(3, 12, 4, 3, '#2a4a28');
        r(10, 10, 3, 2, '#243820');
        r(8, 11, 1, 2, '#4ea868');
        break;
      case T.SHALLOW:
        r(0, 0, 16, 16, '#c4a15a');
        r(0, 0, 16, 16, (f & 1) ? '#2a6a8a' : '#245e7c');
        r(2, 6, 5, 2, '#d8c088');
        r(9, 10, 4, 2, '#e2c888');
        r(0, (4 + f * 3) & 15, 16, 1, '#8ec8e8');
        break;
      case T.SWAMP:
        r(0, 0, 16, 16, '#3a4a28');
        r(0, 7 + (f & 1), 16, 3, '#2a3818');
        r(3, 3, 1, 5, '#6a8a40');
        r(11, 5, 1, 4, '#88a858');
        r(7, 10, 2, 1, '#1a2810');
        if (n === 3) r(5, 2, 2, 2, '#c8d070');
        break;
      case T.SNOW:
        r(0, 0, 16, 16, '#d5e4ee');
        r(1, 2, 3, 2, '#f7fbff');
        r(9, 8, 4, 2, '#ffffff');
        r(5, 12, 2, 1, '#b8c8d8');
        r(12, 4, 1, 1, '#eef6ff');
        break;
      case T.ROAD:
        r(0, 0, 16, 16, '#8a7048');
        r(0, 0, 16, 1, '#6a5434');
        r(0, 15, 16, 1, '#6a5434');
        r(1, 3, 6, 4, '#a08050');
        r(8, 9, 6, 4, '#7a623c');
        r(3, 8, 2, 1, '#c4a070');
        r(11, 4, 2, 1, '#5c4630');
        break;
      case T.WALL:
        r(0, 0, 16, 16, '#6a6058');
        r(0, 0, 7, 3, '#8a8074');
        r(8, 0, 8, 3, '#7a7068');
        r(0, 4, 16, 1, '#3a342c');
        r(0, 5, 4, 3, '#7a7064');
        r(5, 5, 7, 3, '#8a8074');
        r(13, 5, 3, 3, '#6a6058');
        r(0, 9, 16, 1, '#3a342c');
        r(0, 10, 7, 3, '#8a8074');
        r(8, 10, 8, 3, '#7a7068');
        r(0, 14, 16, 1, '#3a342c');
        r(0, 15, 16, 1, '#5a5248');
        break;
      case T.ROOF:
        r(0, 0, 16, 16, '#7a2830');
        r(0, 0, 16, 2, '#c45a58');
        r(0, 3, 16, 1, '#4a1820');
        r(0, 5, 16, 2, '#a84848');
        r(0, 8, 16, 1, '#4a1820');
        r(0, 10, 16, 2, '#c45a58');
        r(0, 13, 16, 1, '#4a1820');
        r(0, 14, 16, 2, '#8c3038');
        r(2, 1, 2, 1, '#f0c0b0');
        break;
      case T.DOOR:
      case T.CAVE:
        ctx.fillStyle = ter === T.CAVE ? '#5c6374' : '#6a5438';
        ctx.fillRect(px, py, 16, 16);
        ctx.fillStyle = '#120c14';
        ctx.fillRect(px + 4, py + 3, 8, 12);
        ctx.fillStyle = '#e6b44a';
        ctx.fillRect(px + 10, py + 8, 2, 2);
        break;
      case T.TREE:
        r(0, 0, 16, 16, '#1c4a34');
        r(6, 10, 4, 5, '#3a2a18');
        r(5, 14, 6, 1, '#2a1c10');
        ell(ctx, px + 8, py + 7, 7, 6, '#0c2418');
        ell(ctx, px + 8, py + 6, 5, 4, '#1e5834');
        ell(ctx, px + 6, py + 5, 2, 2, '#3a8a48');
        r(4, 3, 1, 1, '#c8e080');
        break;
      case T.FLOOR:
        r(0, 0, 16, 16, '#3a3e48');
        r(0, 0, 7, 7, '#4a5060');
        r(8, 0, 8, 7, '#343844');
        r(0, 8, 8, 8, '#343844');
        r(8, 8, 8, 8, '#4a5060');
        r(0, 7, 16, 1, '#22262e');
        r(7, 0, 1, 16, '#22262e');
        r(2, 2, 2, 1, '#6a7080');
        break;
      case T.WOOD:
        r(0, 0, 16, 16, '#8a6240');
        r(0, 0, 16, 1, '#c49060');
        r(0, 5, 16, 1, '#5c3e26');
        r(0, 6, 16, 1, '#a87848');
        r(0, 11, 16, 1, '#5c3e26');
        r(3, 2, 1, 1, '#3a2818');
        r(11, 8, 1, 1, '#3a2818');
        break;
      case T.CARPET:
        r(0, 0, 16, 16, '#6a2434');
        r(1, 1, 14, 1, '#c4a050');
        r(1, 14, 14, 1, '#c4a050');
        r(1, 1, 1, 14, '#c4a050');
        r(14, 1, 1, 14, '#c4a050');
        r(7, 4, 2, 8, '#8a3044');
        break;
      case T.STONE:
        r(0, 0, 16, 16, '#6a6458');
        r(0, 0, 7, 7, '#7a7468');
        r(8, 0, 8, 7, '#5a5448');
        r(0, 8, 8, 8, '#5a5448');
        r(8, 8, 8, 8, '#7a7468');
        r(0, 7, 16, 1, '#3a342c');
        r(7, 0, 1, 16, '#3a342c');
        r(2, 2, 2, 1, '#b0a898');
        break;
      case T.CLIFF:
        ctx.fillStyle = '#5a5048';
        ctx.fillRect(px, py, 16, 16);
        ctx.fillStyle = '#2a241c';
        ctx.fillRect(px + 2, py, 3, 16);
        ctx.fillStyle = '#8a8078';
        ctx.fillRect(px + 10, py + 4, 4, 3);
        break;
      case T.THORN:
        ctx.fillStyle = '#1a3020';
        ctx.fillRect(px, py, 16, 16);
        ctx.fillStyle = '#6a2030';
        ctx.fillRect(px + 3, py + 2, 2, 10);
        ctx.fillRect(px + 8, py + 6, 2, 8);
        ctx.fillRect(px + 5, py + 4, 6, 2);
        break;
      case T.WHITEOUT:
        ctx.fillStyle = '#eef6ff';
        ctx.fillRect(px, py, 16, 16);
        ctx.fillStyle = '#b8c8d8';
        ctx.fillRect(px, py + (frame ? 2 : 6), 16, 3);
        ctx.fillRect(px, py + (frame ? 10 : 12), 16, 2);
        break;
      case T.STORM:
        ctx.fillStyle = '#6a5878';
        ctx.fillRect(px, py, 16, 16);
        ctx.fillStyle = '#d8e0ff';
        ctx.fillRect(px + (frame ? 2 : 8), py + 4, 6, 2);
        ctx.fillRect(px + (frame ? 8 : 2), py + 10, 5, 2);
        break;
      case T.DUSK:
        ctx.fillStyle = '#2a1840';
        ctx.fillRect(px, py, 16, 16);
        ctx.fillStyle = '#6a3088';
        ctx.fillRect(px + 4, py + 2, 8, 12);
        ctx.fillStyle = '#120810';
        ctx.fillRect(px + 7, py + 4, 2, 8);
        break;
      case T.SLIDE:
        ctx.fillStyle = '#6a6058';
        ctx.fillRect(px, py, 16, 16);
        ctx.fillStyle = '#3a342c';
        ctx.fillRect(px + 2, py + 8, 6, 4);
        ctx.fillRect(px + 8, py + 4, 5, 5);
        break;
      case T.BRIDGE:
        ctx.fillStyle = '#5c4030';
        ctx.fillRect(px, py, 16, 16);
        ctx.fillStyle = '#2a6aaa';
        ctx.fillRect(px, py, 16, 4);
        ctx.fillRect(px, py + 12, 16, 4);
        ctx.fillStyle = '#c8a070';
        ctx.fillRect(px, py + 5, 16, 6);
        break;
      case T.NIGHT:
        ctx.fillStyle = '#100818';
        ctx.fillRect(px, py, 16, 16);
        ctx.fillStyle = '#c84ad0';
        ctx.fillRect(px + 6, py + 2, 4, 12);
        ctx.fillRect(px + 2, py + 6, 12, 4);
        break;
      case T.CRACK:
        ctx.fillStyle = '#2a2430';
        ctx.fillRect(px, py, 16, 16);
        ctx.fillStyle = '#4a2060';
        ctx.fillRect(px + 3, py + 2, 2, 12);
        ctx.fillRect(px + 8, py + 6, 5, 2);
        break;
      case T.LAVA:
        ctx.fillStyle = '#6a2010';
        ctx.fillRect(px, py, 16, 16);
        ctx.fillStyle = frame ? '#ffb040' : '#e06020';
        ctx.fillRect(px + 3, py + 5, 10, 4);
        break;
      default:
        ctx.fillStyle = '#000';
        ctx.fillRect(px, py, 16, 16);
    }
  }

  function drawHero() {}
  function drawNpc() {}
  function drawMonster() {}

  function frameRect(ctx, x, y, w, h) {
    ctx.fillStyle = '#0c0a10';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#f4e6c8';
    ctx.fillRect(x, y, w, 1);
    ctx.fillRect(x, y + h - 1, w, 1);
    ctx.fillRect(x, y, 1, h);
    ctx.fillRect(x + w - 1, y, 1, h);
    ctx.fillStyle = '#6a4a28';
    ctx.fillRect(x + 1, y + 1, w - 2, 1);
    ctx.fillRect(x + 1, y + h - 2, w - 2, 1);
    ctx.fillRect(x + 1, y + 1, 1, h - 2);
    ctx.fillRect(x + w - 2, y + 1, 1, h - 2);
    ctx.fillStyle = '#18141c';
    ctx.fillRect(x + 3, y + 3, w - 6, h - 6);
  }

  function drawSign(ctx, kind, text, sx, sy) {
    const label = String(text || '').toUpperCase();
    const w = 16 + label.length * 6;
    const h = 12;
    const x = (sx + 8 - (w >> 1)) | 0;
    const y = (sy + 2) | 0;
    ctx.fillStyle = '#2a160c';
    ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = '#f0d090';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#a87840';
    ctx.fillRect(x, y + h - 1, w, 1);
    const ix = x + 2, iy = y + 2;
    ctx.fillStyle = '#3a2414';
    if (kind === 'weapon') {
      ctx.fillRect(ix + 3, iy, 1, 6);
      ctx.fillRect(ix + 1, iy + 3, 5, 1);
      ctx.fillRect(ix + 2, iy + 6, 3, 1);
    } else if (kind === 'armor') {
      ctx.fillRect(ix + 1, iy, 5, 2);
      ctx.fillRect(ix + 1, iy + 2, 5, 4);
      ctx.fillRect(ix + 2, iy + 3, 3, 2);
      ctx.fillStyle = '#f0d090';
      ctx.fillRect(ix + 3, iy + 3, 1, 2);
    } else if (kind === 'item') {
      ctx.fillRect(ix + 2, iy, 3, 1);
      ctx.fillRect(ix + 3, iy + 1, 1, 2);
      ctx.fillRect(ix + 1, iy + 3, 5, 4);
    } else if (kind === 'inn' || kind === 'rest') {
      ctx.fillRect(ix + 1, iy + 3, 6, 3);
      ctx.fillRect(ix + 1, iy + 2, 2, 2);
      ctx.fillStyle = '#f0d090';
      ctx.fillRect(ix + 2, iy + 4, 4, 1);
    } else if (kind === 'chapel' || kind === 'shrine') {
      ctx.fillRect(ix + 3, iy, 1, 6);
      ctx.fillRect(ix + 1, iy + 2, 5, 1);
      ctx.fillStyle = '#e07030';
      ctx.fillRect(ix + 3, iy, 1, 2);
    } else if (kind === 'heal') {
      ctx.fillRect(ix + 3, iy, 1, 7);
      ctx.fillRect(ix + 1, iy + 2, 5, 1);
    } else if (kind === 'ferry') {
      ctx.fillRect(ix + 1, iy + 4, 6, 2);
      ctx.fillRect(ix + 4, iy + 1, 1, 4);
      ctx.fillRect(ix + 4, iy + 1, 3, 1);
    } else if (kind === 'cloth') {
      ctx.fillRect(ix + 1, iy + 1, 5, 5);
      ctx.fillRect(ix + 3, iy, 1, 2);
      ctx.fillStyle = '#f0d090';
      ctx.fillRect(ix + 2, iy + 3, 3, 1);
    } else {
      ctx.fillRect(ix + 1, iy + 1, 5, 5);
    }
    drawText(ctx, label, x + 12, y + 2, '#2a160c', 1);
  }

  const CHEST_PAL = {
    wood: { base: '#a06c3c', light: '#e0b070', dark: '#5c3c20', grain: '#c49058', metal: '#d8dce4', metalDark: '#6a707c', lock: '#f0d060' },
    iron: { base: '#8a94a4', light: '#d8e0ec', dark: '#3e4858', grain: '#b0bac8', metal: '#f4f7fb', metalDark: '#5a6474', lock: '#e0b040' },
    gold: { base: '#e0b040', light: '#fff0b0', dark: '#7a5418', grain: '#f0d070', metal: '#fff8dc', metalDark: '#a07828', lock: '#c03040' }
  };

  function drawChest(ctx, x, y, tier, frame, gleam) {
    const px = x | 0, py = y | 0;
    const pal = CHEST_PAL[tier] || CHEST_PAL.wood;
    const ink = '#140c18';
    function r(dx, dy, w, h, c) {
      ctx.fillStyle = c;
      ctx.fillRect(px + dx, py + dy, w, h);
    }
    r(2, 13, 12, 2, pal.dark);
    r(2, 8, 12, 6, pal.base);
    r(3, 9, 10, 3, pal.grain);
    r(2, 8, 12, 1, pal.light);
    r(3, 8, 1, 6, pal.metal);
    r(12, 8, 1, 6, pal.metal);
    r(2, 12, 12, 1, pal.metalDark);
    r(2, 8, 2, 2, ink);
    r(12, 8, 2, 2, ink);
    r(2, 12, 2, 2, ink);
    r(12, 12, 2, 2, ink);
    if (frame === 0) {
      r(1, 4, 14, 5, pal.base);
      r(1, 3, 14, 1, ink);
      r(1, 4, 14, 1, pal.light);
      r(2, 5, 12, 1, pal.grain);
      r(1, 8, 14, 1, ink);
      r(6, 6, 4, 4, pal.metal);
      r(7, 7, 2, 2, pal.lock);
      r(7, 8, 2, 1, ink);
      if (gleam) {
        r(4, 5, 1, 1, '#fffce8');
        r(10, 4, 1, 1, '#fffce8');
      }
    } else if (frame === 1) {
      r(1, 1, 14, 4, pal.base);
      r(1, 0, 14, 1, ink);
      r(1, 1, 14, 1, pal.light);
      r(2, 2, 12, 1, pal.grain);
      r(3, 6, 10, 2, '#1a120c');
      r(6, 4, 4, 3, pal.metal);
      r(7, 5, 2, 1, pal.lock);
      if (gleam) r(5, 2, 2, 1, '#fffce8');
    } else {
      r(1, 0, 14, 3, pal.dark);
      r(2, 1, 12, 1, pal.base);
      r(1, 0, 14, 1, pal.light);
      r(3, 6, 10, 2, '#1a120c');
      r(4, 6, 8, 1, pal.light);
      r(6, 6, 4, 1, pal.lock);
      if (gleam) r(5, 6, 2, 1, '#fff6c0');
    }
    r(1, 3, 1, 10, ink);
    r(14, 3, 1, 10, ink);
  }

  LH.gfx = { drawText, textWidth, drawTile, drawHero, drawNpc, drawMonster, frameRect, drawSign, ell, drawChest };
})(typeof window !== 'undefined' ? window : globalThis);
