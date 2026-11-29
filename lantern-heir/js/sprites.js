/* Lantern Heir — pixel font, tiles, and sprites drawn in code. */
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

  function hsl(h, s, l) { return 'hsl(' + h + ',' + s + '%,' + l + '%)'; }

  function drawTile(ctx, ter, x, y, frame, state, tx, ty) {
    const open = LH.passable(ter, state) && LH.TERRAIN[ter] && LH.TERRAIN[ter].gate;
    if (open) ter = T.ROAD;
    const px = x | 0, py = y | 0;
    const n = ((tx * 17) ^ (ty * 31) ^ (tx * ty)) & 7;
    const f = frame | 0;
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

  const PAL = {
    k: '#140c18', h: '#c47a32', H: '#6a3818', i: '#f0c878',
    s: '#f0c4a0', S: '#c48464', f: '#ffe0c8', e: '#f8f6f2', y: '#140c18',
    m: '#c05860', t: '#2e8a44', T: '#1a582c', u: '#78d080',
    c: '#5a3484', C: '#2c1648', n: '#f0d070', N: '#a07830',
    p: '#2a344c', P: '#1a2032', b: '#4a3018', B: '#2a180e',
    w: '#d8dee8', W: '#7e8c9e', a: '#ecd8b4', A: '#c4a47c',
    L: '#e09838', l: '#fff0b0', r: '#c04048', q: '#3a8a44'
  };

  function blit(ctx, rows, dx, dy, flip, pal) {
    const book = pal || PAL;
    const h = rows.length;
    const w = rows[0].length;
    for (let y = 0; y < h; y++) {
      const row = rows[y];
      for (let x = 0; x < w; x++) {
        const ch = row[flip ? (w - 1 - x) : x];
        if (ch === '.' || ch === ' ') continue;
        const col = book[ch];
        if (!col) continue;
        ctx.fillStyle = col;
        ctx.fillRect(dx + x, dy + y, 1, 1);
      }
    }
  }

  function place(ctx, rows, x, y, flip, pal) {
    blit(ctx, rows, x | 0, (y | 0) + 16 - rows.length, !!flip, pal);
  }

  const CHAR = {};
  'khHiSsfeymTtuCcNnPpBbWwAaLlqroO'.split('').forEach(ch => { CHAR[ch] = 1; });

  function check(name, rows) {
    const bad = [];
    if (!rows || !rows.length) bad.push(name + ' empty');
    else {
      const w = rows[0].length;
      for (let i = 0; i < rows.length; i++) {
        if (rows[i].length !== w) bad.push(name + ' r' + i + ' len ' + rows[i].length + ' [' + rows[i] + ']');
        for (let c = 0; c < rows[i].length; c++) {
          const ch = rows[i][c];
          if (ch !== '.' && !CHAR[ch]) bad.push(name + ' r' + i + ' char ' + ch);
        }
      }
    }
    if (bad.length) throw new Error(bad.join('\n'));
    return rows;
  }

  function pair(stand, walk) {
    check('stand', stand);
    check('walk', walk);
    if (walk.length > stand.length) throw new Error('walk longer than stand');
    const next = stand.slice();
    const at = stand.length - walk.length;
    for (let i = 0; i < walk.length; i++) next[at + i] = walk[i];
    check('walked', next);
    return [stand, next];
  }

  function poke(rows, x, y, ch) {
    if (y < 0 || y >= rows.length) return;
    const a = rows[y].split('');
    if (x < 0 || x >= a.length) return;
    a[x] = ch;
    rows[y] = a.join('');
  }

  function humanPal(skin, hair, cloth, extra) {
    return Object.assign({
      k: '#140c18', e: '#f8f6f2', y: '#140c18', m: '#c05860',
      b: '#4a3018', B: '#2a180e', w: '#d8dee8', W: '#7e8c9e',
      n: '#f0d070', N: '#a07830', L: '#e09838', l: '#fff0b0',
      a: '#ecd8b4', A: '#c4a47c', p: '#2c3854', P: '#1a2236',
      r: '#c04048', q: '#3a8a44', c: '#5a3484', C: '#2c1648',
      o: '#6a4424', O: '#3a2814'
    }, skin, hair, cloth, extra || {});
  }

  const SKIN = [
    { s: '#f0c4a0', S: '#c48464', f: '#ffe0c8' },
    { s: '#e4b090', S: '#b47858', f: '#f6d0b4' },
    { s: '#f6d2b4', S: '#d09878', f: '#ffe6d2' }
  ];
  const HAIR = {
    brown: { h: '#c47a32', H: '#6a3818', i: '#f2c878' },
    black: { h: '#3a3030', H: '#1a1414', i: '#6a5c58' },
    auburn: { h: '#a84828', H: '#5c2414', i: '#e08848' },
    white: { h: '#e4e0d8', H: '#a8a8b0', i: '#ffffff' },
    gold: { h: '#e0b050', H: '#8a6418', i: '#f8e4a8' },
    rose: { h: '#a83858', H: '#5c2038', i: '#e08098' }
  };
  const CLOTH = {
    green: { t: '#2e8a44', T: '#1a582c', u: '#7ed488' },
    blue: { t: '#2c4e90', T: '#1a2c58', u: '#7090d8' },
    red: { t: '#8e343c', T: '#501820', u: '#d47878' },
    teal: { t: '#2a7a74', T: '#184844', u: '#74ccc0' },
    brown: { t: '#7a5430', T: '#4a3018', u: '#c49864' },
    purple: { t: '#5c387c', T: '#301848', u: '#a478cc' },
    white: { t: '#e6e0d4', T: '#b4aca0', u: '#fff6ee' },
    pink: { t: '#c45c78', T: '#7a304c', u: '#f0a4b4' },
    olive: { t: '#5c6c34', T: '#343c1c', u: '#a4b468' },
    navy: { t: '#243456', T: '#141c32', u: '#6880b0' },
    rust: { t: '#8a4828', T: '#4c2814', u: '#d09058' }
  };

  function pals(list) {
    return list.map(spec => humanPal(SKIN[spec.skin || 0], HAIR[spec.hair], CLOTH[spec.cloth], spec.extra));
  }

  /* Feet stay on the last row. A walk frame lifts one boot and leaves the other down. */
  const PANTS_W = [
    '...kpp....pk....',
    '...kPP....Pk....',
    '....bb....b.....',
    '....kk...bb.....',
    '........kk......'
  ];
  const PANTS_SW = [
    '..kpp...pk......',
    '..kPP...Pk......',
    '...bb...bb......',
    '...kk...kk......',
    '.......kk.......'
  ];
  const GOWN_W = [
    '..ktt....tk.....',
    '..kTT....Tk.....',
    '...tt....t......',
    '...kk...tt......',
    '........kk......'
  ];
  const GOWN_SW = [
    '..ktt..tk.......',
    '..kTT..Tk.......',
    '...tt..t........',
    '...kk..tt.......',
    '.......kk.......'
  ];
  const ARMOR_W = [
    '...kww....wk....',
    '...kWW....Wk....',
    '....ww....w.....',
    '....kk...ww.....',
    '........kk......'
  ];
  const ARMOR_SW = [
    '..kww...wk......',
    '..kWW...Wk......',
    '...ww...ww......',
    '...kk...kk......',
    '.......kk.......'
  ];

  const MAN_D = check('man-d', [
    '................',
    '......kkkk......',
    '.....kHHHHk.....',
    '....khiiiHk.....',
    '....kHssssHk....',
    '...kHseyseyHk...',
    '....kHssssHk....',
    '....ksSmmSsk....',
    '.....kssssk.....',
    '....kttttttk....',
    '..kttTttttTttk..',
    '..kttTuuuuTttk..',
    '..kt.TnnnT.tk...',
    '...k.TttttT.k...',
    '....kp....pk....',
    '....kP....Pk....',
    '.....b....b.....',
    '.....bb..bb.....',
    '.....kk..kk.....'
  ]);
  const MAN_S = check('man-s', [
    '................',
    '.....kkkk.......',
    '....kHHHHk......',
    '....khiHHHk.....',
    '....ksssHHk.....',
    '....kseyHHk.....',
    '....ksssHHk.....',
    '....ksmssk......',
    '.....ksssk......',
    '....kttttk......',
    '...kTtttttk.....',
    '...kTuuuttk.....',
    '...kTtnnttk.....',
    '...kt.tttk......',
    '...kp..pk.......',
    '...kP..Pk.......',
    '....b..bb.......',
    '....b..bb.......',
    '....k..kk.......'
  ]);
  const MAN_U = check('man-u', [
    '................',
    '......kkkk......',
    '.....kHHHHk.....',
    '....kHHHHHHk....',
    '....kHHHHHHk....',
    '....khiiiihk....',
    '....kHHHHHHk....',
    '.....kHHHHk.....',
    '......kkkk......',
    '....kttttttk....',
    '..kttTttttTttk..',
    '..kttTuuuuTttk..',
    '..kt.TttttT.tk..',
    '...k.TttttT.k...',
    '....kp....pk....',
    '....kP....Pk....',
    '.....b....b.....',
    '.....bb..bb.....',
    '.....kk..kk.....'
  ]);

  const WOMAN_D = check('woman-d', [
    '................',
    '.....kkkkkk.....',
    '....kHHHHHHk....',
    '....khiiiihk....',
    '....khsssshk....',
    '...khseyseyhk...',
    '....khsssshk....',
    '....khsmmshk....',
    '....kHHssHHk....',
    '....kttttttk....',
    '..kttTuuuuTttk..',
    '..kttTttttTttk..',
    '...kTttttttTk...',
    '..kkTttttttTkk..',
    '..kt........tk..',
    '..kT........Tk..',
    '...t........t...',
    '...tt......tt...',
    '...kk......kk...'
  ]);
  const WOMAN_S = check('woman-s', [
    '................',
    '....kkkkkk......',
    '...kHHHHHk......',
    '...khiiHHHk.....',
    '...kHssHHHk.....',
    '...kHseyHHk.....',
    '...kHssHHHk.....',
    '...kHsmmHk......',
    '...kHHHssk......',
    '....kttttk......',
    '...kTtttttk.....',
    '...kTuuuttk.....',
    '...kTtttttk.....',
    '..kTTtttttTk....',
    '..kt.....tk.....',
    '..kT.....Tk.....',
    '...t.....t......',
    '...tt...tt......',
    '...kk...kk......'
  ]);
  const WOMAN_U = check('woman-u', [
    '................',
    '.....kkkkkk.....',
    '....kHHHHHHk....',
    '....khHHHHhk....',
    '....khiHHHihk...',
    '....khiiiiihk...',
    '....kHHHHHHHk...',
    '....kHHHHHHk....',
    '.....kHHHHk.....',
    '....kttttttk....',
    '..kttTuuuuTttk..',
    '..kttTttttTttk..',
    '...kTttttttTk...',
    '..kkTttttttTkk..',
    '..kt........tk..',
    '..kT........Tk..',
    '...t........t...',
    '...tt......tt...',
    '...kk......kk...'
  ]);

  const CHILD_D = check('child-d', [
    '................',
    '................',
    '.....kkkkkk.....',
    '....kHHHHHHk....',
    '....khiiiihk....',
    '...kHseyseyHk...',
    '....kHssssHk....',
    '....ksSmmSsk....',
    '.....kttttk.....',
    '....kTuuuuTk....',
    '....kTttttTk....',
    '....kp....pk....',
    '.....b....b.....',
    '.....kk..kk.....',
    '................',
    '................'
  ]);
  const CHILD_S = check('child-s', [
    '................',
    '................',
    '....kkkkk.......',
    '...kHHHHk.......',
    '...khiHHHk......',
    '...kseyHHk......',
    '...ksssHk.......',
    '....ksmk........',
    '....kttk........',
    '...kTuuTk.......',
    '...kTttTk.......',
    '...kp.pk........',
    '....b.bb........',
    '....k.kk........',
    '................',
    '................'
  ]);
  const CHILD_U = check('child-u', [
    '................',
    '................',
    '.....kkkkkk.....',
    '....kHHHHHHk....',
    '....kHHHHHHk....',
    '....khiiiihk....',
    '....kHHHHHHk....',
    '.....kHHHHk.....',
    '.....kttttk.....',
    '....kTuuuuTk....',
    '....kTttttTk....',
    '....kp....pk....',
    '.....b....b.....',
    '.....kk..kk.....',
    '................',
    '................'
  ]);
  const CHILD_W = [
    '...kpp....pk....',
    '....bb....b.....',
    '....kk...bb.....',
    '........kk......'
  ];
  const CHILD_SW = [
    '..kpp..pk.......',
    '...bb..bb.......',
    '...kk..kk.......',
    '.......kk.......'
  ];

  const GUARD_D = check('guard-d', [
    '...............W',
    '......kkkk.....W',
    '.....kWWWWk....W',
    '....kWwwwwWk...w',
    '....kWssssWk....',
    '...kWseyseyWk...',
    '....kWssssWk....',
    '....ksSmmSsk....',
    '.....kssssk.....',
    '....kwwwwwwk....',
    '..kwWWwwwwWWwk..',
    '..kwWWuuuuWWwk..',
    '..kw.WnnnW.wk...',
    '...k.WwwwwW.k...',
    '....kw....wk....',
    '....kW....Wk....',
    '.....w....w.....',
    '.....ww..ww.....',
    '.....kk..kk.....'
  ]);
  const GUARD_S = check('guard-s', [
    '...............W',
    '.....kkkk......W',
    '....kWWWWk.....W',
    '....kWwWWWk....w',
    '....ksssWWk.....',
    '....kseyWWk.....',
    '....ksssWWk.....',
    '....ksmwsk......',
    '.....ksssk......',
    '...kkwwwwk......',
    '..kWWwwwwwk.....',
    '..kWWuuuwWk.....',
    '..kWWnnnwWk.....',
    '...kWwwwwk......',
    '...kw..wk.......',
    '...kW..Wk.......',
    '....w..ww.......',
    '....w..ww.......',
    '....k..kk.......'
  ]);
  const GUARD_U = check('guard-u', [
    '...............W',
    '......kkkk.....W',
    '.....kWWWWk....W',
    '....kWWWWWWk...w',
    '....kWWWWWWk....',
    '....kWwwwwwk....',
    '....kWWWWWWk....',
    '.....kWWWWk.....',
    '......kkkk......',
    '....kwwwwwwk....',
    '..kwWWwwwwWWwk..',
    '..kwWWuuuuWWwk..',
    '..kw.WwwwwW.wk..',
    '...k.WwwwwW.k...',
    '....kw....wk....',
    '....kW....Wk....',
    '.....w....w.....',
    '.....ww..ww.....',
    '.....kk..kk.....'
  ]);

  const HERO_D = check('hero-d', [
    '.......kk.......',
    '......kHHk......',
    '.....khiihk.....',
    '....kHiiiHHk....',
    '....kHssssHk....',
    '...kHseyseyHk...',
    '....kHssssHk....',
    '....ksSmmSsk....',
    '.....kssssk.....',
    '....kttttttk....',
    '..kcCttttttCck..',
    '..kcCtuuuuTCck..',
    '..kcCtTnnTtCck..',
    '..kc.tLLtt.ck...',
    '..k..tlltt..k...',
    '..kw......wpk...',
    '...kw....wPk....',
    '....kp....b.....',
    '....kP...bb.....',
    '.....b...kk.....',
    '.....bb.........',
    '.....kk.........',
    '................',
    '................'
  ]);
  const HERO_DW = check('hero-dw', [
    '..kww....wpk....',
    '...kw....wPk....',
    '....kpp...b.....',
    '....kPP..bb.....',
    '.....bb..kk.....',
    '.....kk.........',
    '................',
    '................'
  ]);
  const HERO_S = check('hero-s', [
    '......kk........',
    '.....kHHk.......',
    '....khiiHk......',
    '....kHiiHHk.....',
    '...c.sssHHk.....',
    '...ckseyHHk.....',
    '...c.sssHHk.....',
    '....ksmmsHk.....',
    '.....ksssck.....',
    '....kttttck.....',
    '...kCtttttck....',
    '...kCtuuutck....',
    '...kCtnnLtck....',
    '...kC.tl.tck....',
    '..kw...t..ck....',
    '..kww..p..k.....',
    '...kw..P..k.....',
    '....kp..b.k.....',
    '....kP.bb.k.....',
    '.....b.kk.......',
    '.....bk.........',
    '.....k..........',
    '................',
    '................'
  ]);
  const HERO_SW = check('hero-sw', [
    '..kww..p..k.....',
    '...kw..P..k.....',
    '....kpp.b.k.....',
    '....kPP.bk......',
    '.....bb.k.......',
    '.....kk.........',
    '................',
    '................'
  ]);
  const HERO_U = check('hero-u', [
    '.......kk.......',
    '......kHHk......',
    '.....kHHHHk.....',
    '....kHHHHHHk....',
    '....kHHHHHHk....',
    '....khiiiihk....',
    '....kHHHHHHk....',
    '.....kHHHHk.....',
    '......kkkk......',
    '....kttttttk....',
    '..kcCccccccCck..',
    '..kcCcuaauCCck..',
    '..kcCccccccCck..',
    '..kcCccccccCck..',
    '..k..ccccc..k...',
    '..kw......wpk...',
    '...k......wPk...',
    '....kp....b.....',
    '....kP...bb.....',
    '.....b...kk.....',
    '.....bb.........',
    '.....kk.........',
    '................',
    '................'
  ]);
  const HERO_UW = check('hero-uw', [
    '..kww.....pk....',
    '...k.....wPk....',
    '....kpp...b.....',
    '....kPP..bb.....',
    '.....bb..kk.....',
    '.....kk.........',
    '................',
    '................'
  ]);

  function clone(rows) { return rows.slice(); }

  function cap(rows, facing) {
    if (facing === 'down') {
      rows[1] = '....kkkkkkkk....';
      rows[2] = '....kHHHHHHk....';
      rows[3] = '.....kHHHHk.....';
    } else if (facing === 'side') {
      rows[1] = '...kkkkkkk......';
      rows[2] = '...kHHHHHk......';
      rows[3] = '....kHHHHk......';
    } else {
      rows[1] = '....kkkkkkkk....';
      rows[2] = '....kHHHHHHk....';
      rows[3] = '....kHHHHHHk....';
    }
  }

  function beard(rows, facing) {
    if (facing === 'down') {
      rows[7] = '....kHHHHHHk....';
      rows[8] = '.....kHHHHk.....';
    } else if (facing === 'side') {
      rows[7] = '....kHHHk.......';
      rows[8] = '.....kHHk.......';
    }
  }

  function staff(rows, facing) {
    const x = facing === 'side' ? 1 : 1;
    const y0 = 8;
    const y1 = rows.length - 2;
    for (let y = y0; y <= y1; y++) poke(rows, x, y, y === y0 ? 'n' : 'o');
    poke(rows, x, y1, 'k');
  }

  function crown(rows, facing) {
    if (facing === 'up') {
      rows[0] = '....k.n..n.k....';
      rows[1] = '....knnnnnnk....';
      return;
    }
    if (facing === 'side') {
      rows[0] = '....k.nk........';
      rows[1] = '....knnnk.......';
      return;
    }
    rows[0] = '....k.n..n.k....';
    rows[1] = '....knnnnnnk....';
  }

  function apron(rows, facing) {
    if (facing === 'down') {
      rows[11] = '..kttTaaaaTttk..';
      rows[12] = '..kt.TaaaT.tk...';
      rows[13] = '...k.TaaaaT.k...';
    } else if (facing === 'side') {
      rows[11] = '...kTaaattk.....';
      rows[12] = '...kTaaattk.....';
      rows[13] = '...kt.aatk......';
    } else {
      rows[11] = '..kttTttttTttk..';
      rows[12] = '..kt.TaaaaT.tk..';
    }
  }

  function stole(rows, facing) {
    if (facing === 'down' || facing === 'up') {
      poke(rows, 7, 10, 'n');
      poke(rows, 8, 10, 'n');
      poke(rows, 7, 11, 'n');
      poke(rows, 8, 11, 'n');
      poke(rows, 7, 12, 'N');
      poke(rows, 8, 12, 'N');
    } else {
      poke(rows, 6, 11, 'n');
      poke(rows, 6, 12, 'n');
      poke(rows, 6, 13, 'N');
    }
  }

  const ACTORS = {};

  function publish(name, down, side, up, walkD, walkS, walkU, palList) {
    ACTORS[name] = {
      frames: {
        down: pair(down, walkD),
        side: pair(side, walkS),
        up: pair(up, walkU || walkD)
      },
      pals: palList
    };
  }

  publish('man', MAN_D, MAN_S, MAN_U, PANTS_W, PANTS_SW, PANTS_W, pals([
    { hair: 'brown', cloth: 'green', skin: 0 },
    { hair: 'black', cloth: 'blue', skin: 1 },
    { hair: 'auburn', cloth: 'rust', skin: 2 }
  ]));

  publish('woman', WOMAN_D, WOMAN_S, WOMAN_U, GOWN_W, GOWN_SW, GOWN_W, pals([
    { hair: 'black', cloth: 'teal', skin: 0 },
    { hair: 'brown', cloth: 'rust', skin: 2 },
    { hair: 'auburn', cloth: 'blue', skin: 1 }
  ]));

  publish('child', CHILD_D, CHILD_S, CHILD_U, CHILD_W, CHILD_SW, CHILD_W, pals([
    { hair: 'auburn', cloth: 'green', skin: 2 },
    { hair: 'black', cloth: 'red', skin: 0 },
    { hair: 'brown', cloth: 'blue', skin: 1 }
  ]));

  publish('guard', GUARD_D, GUARD_S, GUARD_U, ARMOR_W, ARMOR_SW, ARMOR_W, pals([
    { hair: 'black', cloth: 'navy', skin: 0 },
    { hair: 'brown', cloth: 'blue', skin: 1 },
    { hair: 'black', cloth: 'red', skin: 2, extra: { u: '#c04048' } }
  ]));

  (function merchant() {
    const d = clone(MAN_D), s = clone(MAN_S), u = clone(MAN_U);
    cap(d, 'down'); cap(s, 'side'); cap(u, 'up');
    apron(d, 'down'); apron(s, 'side'); apron(u, 'up');
    d[7] = '....ksHmmHsk....';
    s[7] = '....kHmmsk......';
    publish('merchant', d, s, u, PANTS_W, PANTS_SW, PANTS_W, pals([
      { hair: 'brown', cloth: 'brown', skin: 0 },
      { hair: 'black', cloth: 'navy', skin: 1 },
      { hair: 'auburn', cloth: 'red', skin: 2 }
    ]));
  })();

  (function inn() {
    const d = clone(MAN_D), s = clone(MAN_S), u = clone(MAN_U);
    cap(d, 'down'); cap(s, 'side'); cap(u, 'up');
    d[11] = '..kttTnnnnTttk..';
    d[12] = '..kt.Tn.nT.tk...';
    poke(d, 14, 10, 'a'); poke(d, 14, 11, 'a'); poke(d, 14, 12, 'A');
    poke(s, 13, 10, 'a'); poke(s, 13, 11, 'a'); poke(s, 13, 12, 'A');
    publish('innkeeper', d, s, u, PANTS_W, PANTS_SW, PANTS_W, pals([
      { hair: 'brown', cloth: 'rust', skin: 0 },
      { hair: 'black', cloth: 'olive', skin: 1 },
      { hair: 'auburn', cloth: 'brown', skin: 2 }
    ]));
  })();

  (function elder() {
    const d = clone(WOMAN_D), s = clone(WOMAN_S), u = clone(WOMAN_U);
    beard(d, 'down'); beard(s, 'side');
    d[2] = '.....kHHHHk.....';
    d[3] = '....khHHHHhk....';
    staff(d, 'down'); staff(s, 'side'); staff(u, 'up');
    publish('elder', d, s, u, GOWN_W, GOWN_SW, GOWN_W, pals([
      { hair: 'white', cloth: 'navy', skin: 0 },
      { hair: 'white', cloth: 'olive', skin: 1 },
      { hair: 'white', cloth: 'brown', skin: 2 }
    ]));
  })();

  (function priest() {
    const d = clone(WOMAN_D), s = clone(WOMAN_S), u = clone(WOMAN_U);
    d[2] = '.....knnnnk.....';
    s[2] = '....knnnk.......';
    u[2] = '.....knnnnk.....';
    stole(d, 'down'); stole(s, 'side'); stole(u, 'up');
    publish('priest', d, s, u, GOWN_W, GOWN_SW, GOWN_W, pals([
      { hair: 'white', cloth: 'white', skin: 0, extra: { h: '#e8e4dc', H: '#b0b0b8', i: '#ffffff' } },
      { hair: 'gold', cloth: 'white', skin: 1 },
      { hair: 'white', cloth: 'navy', skin: 2 }
    ]));
  })();

  (function queen() {
    const d = clone(WOMAN_D), s = clone(WOMAN_S), u = clone(WOMAN_U);
    crown(d, 'down'); crown(s, 'side'); crown(u, 'up');
    poke(d, 1, 10, 'c'); poke(d, 2, 10, 'C'); poke(d, 13, 10, 'C'); poke(d, 14, 10, 'c');
    poke(d, 1, 11, 'c'); poke(d, 14, 11, 'c');
    poke(s, 2, 10, 'c'); poke(s, 2, 11, 'C'); poke(s, 2, 12, 'c');
    publish('queen', d, s, u, GOWN_W, GOWN_SW, GOWN_W, pals([
      { hair: 'gold', cloth: 'purple', skin: 0, extra: { c: '#6a3488', C: '#341848' } }
    ]));
  })();

  (function captain() {
    const d = clone(MAN_D), s = clone(MAN_S), u = clone(MAN_U);
    d[0] = '.....k.nn.k.....';
    d[1] = '....kkkkkkkk....';
    d[2] = '....kHHHHHHk....';
    s[0] = '....k.nk........';
    s[1] = '...kkkkkkk......';
    s[2] = '...kHHHHHk......';
    u[1] = '....kkkkkkkk....';
    u[2] = '....kHHHHHHk....';
    beard(d, 'down'); beard(s, 'side');
    poke(d, 7, 11, 'n'); poke(d, 8, 12, 'n');
    publish('captain', d, s, u, PANTS_W, PANTS_SW, PANTS_W, pals([
      { hair: 'black', cloth: 'navy', skin: 1 },
      { hair: 'brown', cloth: 'navy', skin: 0 }
    ]));
  })();

  (function tailor() {
    const d = clone(WOMAN_D), s = clone(WOMAN_S), u = clone(WOMAN_U);
    d[0] = '.......kk.......';
    d[1] = '......kHHk......';
    poke(d, 14, 12, 'w'); poke(d, 14, 13, 'n');
    publish('tailor', d, s, u, GOWN_W, GOWN_SW, GOWN_W, pals([
      { hair: 'rose', cloth: 'pink', skin: 2 },
      { hair: 'black', cloth: 'purple', skin: 0 }
    ]));
  })();

  (function miner() {
    const d = clone(MAN_D), s = clone(MAN_S), u = clone(MAN_U);
    d[1] = '.....kWWWWk.....';
    d[2] = '....kWwwwwWk....';
    d[3] = '....kWwlwWHk....';
    d[4] = '....kWssssWk....';
    s[1] = '....kWWWWk......';
    s[2] = '....kWwwWWk.....';
    s[3] = '....kWlwWHk.....';
    u[1] = '.....kWWWWk.....';
    u[2] = '....kWWWWWWk....';
    u[3] = '....kWWWWWWk....';
    poke(d, 0, 10, 'o'); poke(d, 0, 11, 'o'); poke(d, 0, 12, 'w'); poke(d, 1, 12, 'w');
    poke(s, 14, 11, 'o'); poke(s, 14, 12, 'w'); poke(s, 15, 12, 'w');
    publish('miner', d, s, u, PANTS_W, PANTS_SW, PANTS_W, pals([
      { hair: 'brown', cloth: 'brown', skin: 1 },
      { hair: 'black', cloth: 'olive', skin: 0 }
    ]));
  })();

  (function hermit() {
    const d = clone(WOMAN_D), s = clone(WOMAN_S), u = clone(WOMAN_U);
    d[1] = '.....kHHHHk.....';
    d[2] = '....kHHHHHHk....';
    d[3] = '....kHssssHk....';
    d[4] = '....khsssshk....';
    beard(d, 'down'); beard(s, 'side');
    staff(d, 'down'); staff(s, 'side'); staff(u, 'up');
    poke(d, 3, 17, '.'); poke(d, 12, 17, '.');
    publish('hermit', d, s, u, GOWN_W, GOWN_SW, GOWN_W, pals([
      { hair: 'white', cloth: 'olive', skin: 1 },
      { hair: 'brown', cloth: 'olive', skin: 0 }
    ]));
  })();

  (function keeper() {
    const d = clone(WOMAN_D), s = clone(WOMAN_S), u = clone(WOMAN_U);
    d[0] = '......kllk......';
    d[1] = '.....knnnnk.....';
    d[2] = '....kHHHHHHk....';
    s[0] = '.....kllk.......';
    s[1] = '....knnnk.......';
    u[0] = '......kllk......';
    u[1] = '.....knnnnk.....';
    publish('keeper', d, s, u, GOWN_W, GOWN_SW, GOWN_W, pals([
      { hair: 'gold', cloth: 'white', skin: 0, extra: { t: '#e6dcc8', T: '#b0a48c', u: '#fff6e4' } }
    ]));
  })();

  (function bard() {
    const d = clone(MAN_D), s = clone(MAN_S), u = clone(MAN_U);
    cap(d, 'down'); cap(s, 'side'); cap(u, 'up');
    poke(d, 9, 0, 'r'); poke(d, 10, 0, 'r'); poke(d, 10, 1, 'r');
    poke(s, 12, 0, 'r'); poke(s, 13, 1, 'r');
    poke(d, 1, 12, 'o'); poke(d, 1, 13, 'o'); poke(d, 2, 13, 'N'); poke(d, 2, 14, 'o');
    poke(s, 1, 12, 'o'); poke(s, 1, 13, 'N'); poke(s, 2, 13, 'o');
    publish('bard', d, s, u, PANTS_W, PANTS_SW, PANTS_W, pals([
      { hair: 'brown', cloth: 'red', skin: 0 },
      { hair: 'black', cloth: 'purple', skin: 1 }
    ]));
  })();

  const HERO_PAL = humanPal(SKIN[0], HAIR.brown, CLOTH.green, {
    c: '#5c3488', C: '#2e1648', i: '#f6d48a'
  });
  const HERO_FRAMES = {
    down: pair(HERO_D, HERO_DW),
    side: pair(HERO_S, HERO_SW),
    up: pair(HERO_U, HERO_UW)
  };

  function drawHero(ctx, dir, x, y, frame) {
    const key = dir === 'up' ? 'up' : dir === 'down' ? 'down' : 'side';
    const rows = HERO_FRAMES[key][frame ? 1 : 0];
    place(ctx, rows, x, y, dir === 'left', HERO_PAL);
  }

  function drawNpc(ctx, sprite, x, y, dir, frame, variant) {
    const def = ACTORS[sprite] || ACTORS.man;
    const key = dir === 'up' ? 'up' : dir === 'down' || !dir ? 'down' : 'side';
    const rows = def.frames[key][frame ? 1 : 0];
    const pal = def.pals[(variant >>> 0) % def.pals.length];
    place(ctx, rows, x, y, dir === 'left', pal);
  }

  function grid(w, h) {
    const g = new Array(h);
    for (let y = 0; y < h; y++) {
      g[y] = new Array(w);
      for (let x = 0; x < w; x++) g[y][x] = '.';
    }
    return g;
  }
  function pix(g, x, y, ch) {
    x = x | 0; y = y | 0;
    if (y < 0 || x < 0 || y >= g.length || x >= g[0].length) return;
    g[y][x] = ch;
  }
  function tone(x, y, cx, cy) {
    const light = (cx - x) * 0.24 + (cy - y) * 0.36;
    if (light > 2.2) return 'H';
    if (light > 0.45) return 'L';
    if (light > -1.5) return 'M';
    return 'D';
  }
  function metalTone(x, y, cx, cy) {
    return ((cx - x) * 0.3 + (cy - y) * 0.45) > 0.15 ? 'w' : 'W';
  }
  function goldTone(x, y, cx, cy) {
    return ((cx - x) * 0.3 + (cy - y) * 0.45) > 0.2 ? 'g' : 'G';
  }
  function accentTone(x, y, cx, cy) {
    return ((cx - x) * 0.24 + (cy - y) * 0.36) > 0.2 ? 'a' : 'A';
  }
  function woodTone(x, y, cx, cy) {
    return ((cx - x) + (cy - y)) > 0 ? 'o' : 'O';
  }
  function fillOval(g, cx, cy, rx, ry, fn) {
    if (rx < 0.6 || ry < 0.6) return;
    const paint = fn || tone;
    const x0 = Math.max(0, Math.floor(cx - rx - 1));
    const x1 = Math.min(g[0].length - 1, Math.ceil(cx + rx + 1));
    const y0 = Math.max(0, Math.floor(cy - ry - 1));
    const y1 = Math.min(g.length - 1, Math.ceil(cy + ry + 1));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const nx = (x - cx) / rx, ny = (y - cy) / ry;
        if (nx * nx + ny * ny <= 1) g[y][x] = paint(x, y, cx, cy);
      }
    }
  }
  function cutOval(g, cx, cy, rx, ry) {
    const x0 = Math.max(0, Math.floor(cx - rx - 1));
    const x1 = Math.min(g[0].length - 1, Math.ceil(cx + rx + 1));
    const y0 = Math.max(0, Math.floor(cy - ry - 1));
    const y1 = Math.min(g.length - 1, Math.ceil(cy + ry + 1));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const nx = (x - cx) / rx, ny = (y - cy) / ry;
        if (nx * nx + ny * ny <= 1) g[y][x] = '.';
      }
    }
  }
  function fillRect(g, x, y, w, h, fn) {
    const paint = fn || tone;
    const cx = x + w / 2, cy = y + h / 2;
    for (let yy = 0; yy < h; yy++) {
      for (let xx = 0; xx < w; xx++) pix(g, x + xx, y + yy, paint(x + xx, y + yy, cx, cy));
    }
  }
  function scrape(g, x, y, w, h) {
    for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) pix(g, x + xx, y + yy, '.');
  }
  function insidePoly(x, y, pts) {
    let c = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const yi = pts[i][1], yj = pts[j][1];
      if ((yi > y) !== (yj > y)) {
        const xi = pts[i][0], xj = pts[j][0];
        if (x < (xj - xi) * (y - yi) / ((yj - yi) || 0.0001) + xi) c = !c;
      }
    }
    return c;
  }
  function fillPoly(g, pts, fn) {
    let minX = 999, minY = 999, maxX = 0, maxY = 0;
    pts.forEach(p => {
      if (p[0] < minX) minX = p[0];
      if (p[1] < minY) minY = p[1];
      if (p[0] > maxX) maxX = p[0];
      if (p[1] > maxY) maxY = p[1];
    });
    const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
    const paint = fn || tone;
    for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
      for (let x = Math.floor(minX); x <= Math.ceil(maxX); x++) {
        if (insidePoly(x + 0.5, y + 0.5, pts)) pix(g, x, y, paint(x, y, cx, cy));
      }
    }
  }
  function outline(g) {
    const h = g.length, w = g[0].length;
    const src = g.map(row => row.slice());
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const ch = src[y][x];
        if (ch === '.') continue;
        let edge = x === 0 || y === 0 || x === w - 1 || y === h - 1;
        if (!edge) {
          if (src[y][x - 1] === '.' || src[y][x + 1] === '.' || src[y - 1][x] === '.' || src[y + 1][x] === '.') edge = true;
        }
        if (edge) g[y][x] = 'k';
      }
    }
  }
  function eye(g, x, y, big) {
    const w = big ? 5 : 3;
    const h = big ? 4 : 3;
    for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) pix(g, x + xx, y + yy, 'e');
    pix(g, x + (big ? 2 : 1), y + (big ? 2 : 1), 'y');
    if (big) pix(g, x + 3, y + 2, 'y');
    pix(g, x + 1, y, 'f');
  }
  function brow(g, x, y, w) {
    for (let i = 0; i < w; i++) pix(g, x + i, y, 'k');
  }
  function smile(g, x, y, w) {
    for (let i = 0; i < w; i++) pix(g, x + i, y + ((i === 0 || i === w - 1) ? 0 : 1), 'k');
  }
  function frown(g, x, y, w) {
    for (let i = 0; i < w; i++) pix(g, x + i, y + ((i === 0 || i === w - 1) ? 1 : 0), 'k');
  }
  function fang(g, x, y, len) {
    for (let i = 0; i < len; i++) pix(g, x, y + i, 't');
    pix(g, x, y + len, 'k');
  }
  function ink(g, x0, y0, x1, y1, ch) {
    ch = ch || 'k';
    let x = x0 | 0, y = y0 | 0;
    const dx = Math.abs((x1 | 0) - x), dy = Math.abs((y1 | 0) - y);
    const sx = x < (x1 | 0) ? 1 : -1, sy = y < (y1 | 0) ? 1 : -1;
    let err = dx - dy, guard = 0;
    while (guard++ < 80) {
      pix(g, x, y, ch);
      if (x === (x1 | 0) && y === (y1 | 0)) break;
      const e2 = err * 2;
      if (e2 > -dy) { err -= dy; x += sx; }
      if (e2 < dx) { err += dx; y += sy; }
    }
  }
  function ring(g, cx, cy, r, ch) {
    for (let a = 0; a < 28; a++) {
      const t = a / 28 * Math.PI * 2;
      pix(g, Math.round(cx + Math.cos(t) * r), Math.round(cy + Math.sin(t) * r * 0.42), ch);
    }
  }
  function rowsOf(g) { return g.map(row => row.join('')); }

  function leg(g, x, y, h) { fillRect(g, x, y, 3, h); }
  function boot(g, x, y) { pix(g, x, y, 'k'); pix(g, x + 1, y, 'k'); pix(g, x + 2, y, 'k'); }

  function slime() {
    const g = grid(42, 28);
    fillOval(g, 21, 14, 16, 10);
    scrape(g, 0, 21, 42, 7);
    fillRect(g, 6, 16, 30, 8);
    fillOval(g, 8, 16, 3, 2);
    fillOval(g, 34, 16, 3, 2);
    outline(g);
    eye(g, 13, 10, 1);
    eye(g, 24, 10, 1);
    brow(g, 13, 9, 3);
    brow(g, 24, 9, 3);
    smile(g, 17, 16, 8);
    return rowsOf(g);
  }
  function jelly() {
    const g = grid(36, 40);
    fillOval(g, 18, 16, 12, 14);
    fillOval(g, 18, 28, 10, 6);
    fillOval(g, 10, 8, 3, 3, accentTone);
    fillOval(g, 26, 12, 2, 2, accentTone);
    outline(g);
    eye(g, 12, 14, 1);
    eye(g, 20, 14, 1);
    smile(g, 14, 20, 7);
    return rowsOf(g);
  }
  function bat() {
    const g = grid(46, 32);
    fillPoly(g, [[4, 16], [18, 8], [18, 20]], accentTone);
    fillPoly(g, [[42, 16], [28, 8], [28, 20]], accentTone);
    fillOval(g, 23, 16, 8, 7);
    fillOval(g, 16, 8, 3, 4);
    fillOval(g, 30, 8, 3, 4);
    outline(g);
    eye(g, 18, 13, 1);
    eye(g, 26, 13, 1);
    fang(g, 21, 19, 3);
    fang(g, 25, 19, 3);
    return rowsOf(g);
  }
  function vole() {
    const g = grid(40, 28);
    fillOval(g, 22, 16, 12, 7);
    fillOval(g, 10, 14, 7, 6);
    fillOval(g, 6, 8, 3, 3);
    fillOval(g, 14, 8, 3, 3);
    leg(g, 12, 20, 5); leg(g, 20, 20, 5); leg(g, 28, 20, 4);
    outline(g);
    eye(g, 6, 12, 1);
    pix(g, 4, 16, 'r'); pix(g, 5, 16, 'k');
    fang(g, 5, 17, 2); fang(g, 8, 17, 2);
    ink(g, 2, 15, 6, 15); ink(g, 2, 17, 6, 16);
    return rowsOf(g);
  }
  function pup() {
    const g = grid(40, 30);
    fillOval(g, 22, 16, 11, 7);
    fillOval(g, 11, 15, 7, 6);
    fillPoly(g, [[8, 14], [3, 22], [11, 18]]);
    fillPoly(g, [[13, 14], [18, 24], [15, 17]]);
    fillOval(g, 34, 14, 4, 2);
    leg(g, 14, 20, 6); leg(g, 22, 20, 6); leg(g, 28, 21, 5);
    outline(g);
    eye(g, 7, 13, 1);
    pix(g, 4, 16, 'k');
    return rowsOf(g);
  }
  function toad() {
    const g = grid(44, 32);
    fillOval(g, 22, 18, 16, 9);
    fillOval(g, 12, 8, 5, 5);
    fillOval(g, 30, 8, 5, 5);
    outline(g);
    eye(g, 10, 6, 1);
    eye(g, 28, 6, 1);
    smile(g, 14, 18, 14);
    pix(g, 16, 22, 'D'); pix(g, 24, 20, 'D'); pix(g, 28, 23, 'A');
    return rowsOf(g);
  }
  function hound() {
    const g = grid(48, 32);
    fillOval(g, 26, 16, 14, 7);
    fillOval(g, 10, 15, 8, 5);
    fillOval(g, 4, 16, 4, 3);
    fillPoly(g, [[12, 10], [16, 4], [18, 12]]);
    fillPoly(g, [[18, 10], [22, 5], [22, 13]]);
    fillOval(g, 40, 14, 5, 2);
    leg(g, 16, 20, 8); leg(g, 24, 20, 8); leg(g, 32, 21, 7);
    outline(g);
    eye(g, 8, 12, 1);
    brow(g, 8, 11, 4);
    pix(g, 3, 16, 'k');
    fang(g, 6, 18, 2);
    return rowsOf(g);
  }
  function wolf() {
    const g = grid(50, 36);
    fillOval(g, 28, 18, 14, 8);
    fillPoly(g, [[18, 12], [28, 6], [34, 14], [22, 16]], accentTone);
    fillOval(g, 12, 16, 8, 6);
    fillOval(g, 5, 17, 4, 3);
    fillPoly(g, [[10, 10], [14, 2], [16, 12]]);
    fillPoly(g, [[16, 10], [22, 3], [20, 14]]);
    fillOval(g, 44, 16, 5, 2);
    leg(g, 18, 22, 9); leg(g, 26, 22, 9); leg(g, 34, 23, 8);
    outline(g);
    eye(g, 9, 14, 1);
    brow(g, 8, 13, 5);
    pix(g, 3, 17, 'k');
    fang(g, 6, 19, 3);
    return rowsOf(g);
  }
  function goat() {
    const g = grid(44, 36);
    fillOval(g, 24, 20, 12, 8);
    fillOval(g, 12, 16, 6, 5);
    fillPoly(g, [[10, 12], [8, 2], [14, 12]]);
    fillPoly(g, [[16, 12], [18, 1], [20, 13]]);
    ink(g, 8, 20, 6, 26);
    leg(g, 16, 24, 8); leg(g, 26, 24, 8);
    outline(g);
    eye(g, 9, 14, 1);
    pix(g, 6, 17, 'k');
    return rowsOf(g);
  }
  function stag() {
    const g = grid(52, 40);
    fillOval(g, 28, 24, 14, 8);
    fillOval(g, 14, 20, 7, 6);
    ink(g, 10, 14, 4, 4); ink(g, 8, 12, 2, 8); ink(g, 12, 10, 8, 4);
    ink(g, 18, 14, 16, 2); ink(g, 20, 12, 24, 4); ink(g, 18, 14, 22, 8);
    leg(g, 20, 28, 8); leg(g, 30, 28, 8); leg(g, 38, 29, 7);
    outline(g);
    eye(g, 10, 18, 1);
    pix(g, 7, 22, 'k');
    return rowsOf(g);
  }
  function coral() {
    const g = grid(44, 40);
    fillOval(g, 22, 24, 12, 10);
    fillRect(g, 10, 8, 5, 16, accentTone);
    fillRect(g, 20, 4, 5, 14, accentTone);
    fillRect(g, 30, 10, 4, 14, accentTone);
    fillOval(g, 12, 8, 4, 3, accentTone);
    fillOval(g, 22, 4, 4, 3, accentTone);
    outline(g);
    eye(g, 16, 22, 1);
    eye(g, 26, 22, 1);
    frown(g, 18, 28, 8);
    return rowsOf(g);
  }
  function troll() {
    const g = grid(44, 48);
    fillOval(g, 22, 26, 14, 12);
    fillOval(g, 22, 10, 8, 7);
    fillRect(g, 4, 20, 8, 6);
    fillRect(g, 32, 20, 8, 6);
    fillRect(g, 2, 24, 6, 14, woodTone);
    leg(g, 14, 36, 8); leg(g, 26, 36, 8);
    outline(g);
    eye(g, 17, 8, 1);
    eye(g, 24, 8, 1);
    brow(g, 16, 7, 10);
    fang(g, 19, 14, 3); fang(g, 24, 14, 3);
    return rowsOf(g);
  }
  function sprout() {
    const g = grid(36, 40);
    fillRect(g, 16, 22, 5, 14, woodTone);
    fillOval(g, 18, 16, 10, 9);
    fillOval(g, 8, 12, 6, 3, accentTone);
    fillOval(g, 28, 14, 6, 3, accentTone);
    outline(g);
    eye(g, 13, 14, 1);
    eye(g, 20, 14, 1);
    smile(g, 15, 19, 6);
    return rowsOf(g);
  }
  function lurker() {
    const g = grid(44, 40);
    fillRect(g, 20, 24, 5, 12, woodTone);
    fillOval(g, 22, 16, 8, 8);
    fillOval(g, 8, 14, 7, 4, accentTone);
    fillOval(g, 36, 14, 7, 4, accentTone);
    fillOval(g, 14, 8, 5, 4, accentTone);
    fillOval(g, 30, 8, 5, 4, accentTone);
    outline(g);
    eye(g, 17, 14, 1);
    eye(g, 24, 14, 1);
    smile(g, 18, 20, 8);
    fang(g, 20, 21, 3);
    return rowsOf(g);
  }
  function mauler() {
    const g = grid(48, 46);
    fillOval(g, 24, 24, 14, 12);
    fillPoly(g, [[10, 16], [4, 6], [16, 14]]);
    fillPoly(g, [[38, 16], [44, 6], [32, 14]]);
    fillPoly(g, [[20, 12], [24, 2], [28, 12]]);
    cutOval(g, 24, 28, 6, 4);
    outline(g);
    eye(g, 16, 18, 1);
    eye(g, 28, 18, 1);
    brow(g, 15, 17, 5);
    brow(g, 28, 17, 5);
    fang(g, 20, 26, 4); fang(g, 27, 26, 4);
    return rowsOf(g);
  }
  function tyrant() {
    const g = grid(52, 50);
    fillOval(g, 26, 22, 16, 13);
    fillRect(g, 8, 34, 6, 12, woodTone);
    fillRect(g, 22, 36, 7, 12, woodTone);
    fillRect(g, 36, 34, 6, 12, woodTone);
    fillPoly(g, [[12, 18], [2, 8], [16, 14]]);
    fillPoly(g, [[40, 18], [50, 6], [36, 14]]);
    cutOval(g, 26, 26, 7, 4);
    outline(g);
    eye(g, 16, 16, 2);
    eye(g, 30, 16, 2);
    brow(g, 16, 15, 6);
    brow(g, 30, 15, 6);
    fang(g, 22, 24, 5); fang(g, 30, 24, 5);
    return rowsOf(g);
  }
  function moth() {
    const g = grid(48, 36);
    fillOval(g, 10, 16, 10, 8, accentTone);
    fillOval(g, 38, 16, 10, 8, accentTone);
    fillOval(g, 12, 26, 7, 5, accentTone);
    fillOval(g, 36, 26, 7, 5, accentTone);
    fillOval(g, 24, 18, 5, 8);
    outline(g);
    eye(g, 21, 14, 1);
    eye(g, 26, 14, 1);
    ink(g, 20, 10, 14, 2);
    ink(g, 28, 10, 34, 2);
    pix(g, 14, 2, 'k'); pix(g, 34, 2, 'k');
    return rowsOf(g);
  }
  function ant() {
    const g = grid(46, 30);
    fillOval(g, 12, 16, 6, 5);
    fillOval(g, 24, 17, 7, 5);
    fillOval(g, 36, 16, 6, 4);
    ink(g, 10, 20, 6, 26); ink(g, 14, 20, 12, 27);
    ink(g, 22, 21, 18, 27); ink(g, 26, 21, 28, 27);
    ink(g, 34, 20, 32, 26); ink(g, 38, 20, 42, 26);
    outline(g);
    eye(g, 8, 14, 1);
    ink(g, 6, 14, 2, 18); ink(g, 10, 16, 4, 20);
    return rowsOf(g);
  }
  function crawler() {
    const g = grid(50, 24);
    for (let i = 0; i < 6; i++) fillOval(g, 8 + i * 7, 10, 4, 4);
    for (let i = 0; i < 6; i++) {
      ink(g, 6 + i * 7, 14, 4 + i * 7, 20);
      ink(g, 10 + i * 7, 14, 12 + i * 7, 20);
    }
    outline(g);
    eye(g, 4, 8, 1);
    fang(g, 3, 12, 2);
    return rowsOf(g);
  }
  function beetle() {
    const g = grid(42, 32);
    fillOval(g, 22, 18, 14, 9);
    fillOval(g, 10, 16, 6, 5);
    ink(g, 22, 10, 22, 26);
    fillPoly(g, [[18, 12], [22, 2], [26, 12]]);
    leg(g, 8, 22, 6); leg(g, 18, 24, 5); leg(g, 28, 24, 5);
    outline(g);
    eye(g, 6, 14, 1);
    return rowsOf(g);
  }
  function armor() {
    const g = grid(40, 48);
    fillRect(g, 12, 6, 16, 10);
    fillRect(g, 10, 16, 20, 18);
    fillRect(g, 4, 18, 6, 8);
    fillRect(g, 14, 34, 5, 10);
    fillRect(g, 22, 34, 5, 10);
    fillRect(g, 18, 2, 4, 5, accentTone);
    fillPoly(g, [[1, 18], [1, 36], [10, 28], [10, 18]], metalTone);
    outline(g);
    for (let i = 16; i < 25; i++) pix(g, i, 10, 'k');
    pix(g, 17, 9, 'e'); pix(g, 18, 9, 'y'); pix(g, 22, 9, 'y'); pix(g, 23, 9, 'e');
    pix(g, 17, 8, 'f');
    ink(g, 30, 8, 36, 40, 'W');
    pix(g, 34, 6, 'w'); pix(g, 36, 8, 'w');
    return rowsOf(g);
  }
  function bandit() {
    const g = grid(36, 44);
    fillOval(g, 18, 10, 7, 6);
    fillRect(g, 10, 16, 16, 16);
    fillRect(g, 4, 18, 6, 12);
    fillRect(g, 26, 20, 5, 10);
    leg(g, 12, 32, 8); leg(g, 20, 32, 8);
    scrape(g, 14, 6, 8, 3);
    outline(g);
    eye(g, 14, 9, 1);
    eye(g, 20, 9, 1);
    brow(g, 14, 8, 8);
    ink(g, 28, 22, 33, 36);
    pix(g, 32, 36, 'w');
    return rowsOf(g);
  }
  function imp() {
    const g = grid(36, 36);
    fillOval(g, 18, 16, 8, 8);
    fillOval(g, 18, 26, 7, 5);
    fillPoly(g, [[12, 10], [8, 2], [16, 10]]);
    fillPoly(g, [[24, 10], [28, 2], [20, 10]]);
    fillPoly(g, [[8, 18], [2, 14], [8, 24]]);
    fillPoly(g, [[28, 18], [34, 14], [28, 24]]);
    ink(g, 24, 28, 32, 32);
    outline(g);
    eye(g, 13, 14, 1);
    eye(g, 20, 14, 1);
    smile(g, 14, 19, 8);
    fang(g, 16, 20, 2);
    return rowsOf(g);
  }
  function fireimp() {
    const g = grid(36, 40);
    fillOval(g, 18, 22, 8, 8);
    fillOval(g, 18, 12, 5, 7, accentTone);
    fillOval(g, 12, 8, 3, 4, accentTone);
    fillOval(g, 24, 7, 3, 5, accentTone);
    fillPoly(g, [[12, 18], [6, 12], [12, 24]]);
    fillPoly(g, [[24, 18], [30, 12], [24, 24]]);
    outline(g);
    eye(g, 14, 20, 1);
    eye(g, 20, 20, 1);
    smile(g, 15, 25, 6);
    return rowsOf(g);
  }
  function thief() {
    const g = grid(36, 44);
    fillOval(g, 16, 10, 7, 6);
    fillRect(g, 10, 16, 14, 16);
    leg(g, 12, 32, 8); leg(g, 18, 32, 8);
    fillOval(g, 28, 28, 4, 5, goldTone);
    outline(g);
    eye(g, 12, 9, 1);
    eye(g, 18, 9, 1);
    pix(g, 28, 26, 'l'); pix(g, 29, 27, 'l');
    return rowsOf(g);
  }
  function mask() {
    const g = grid(36, 32);
    fillOval(g, 18, 14, 12, 10);
    cutOval(g, 18, 22, 5, 3);
    outline(g);
    eye(g, 10, 10, 2);
    eye(g, 20, 10, 2);
    fang(g, 14, 18, 3); fang(g, 20, 18, 3);
    return rowsOf(g);
  }
  function ghost() {
    const g = grid(36, 42);
    fillOval(g, 18, 14, 12, 10);
    fillRect(g, 6, 16, 24, 16);
    scrape(g, 6, 30, 4, 6);
    scrape(g, 14, 32, 4, 6);
    scrape(g, 22, 30, 4, 6);
    scrape(g, 28, 32, 6, 6);
    outline(g);
    eye(g, 10, 12, 1);
    eye(g, 20, 12, 1);
    pix(g, 16, 20, 'k'); pix(g, 17, 21, 'k'); pix(g, 18, 20, 'k');
    return rowsOf(g);
  }
  function shade() {
    const g = grid(40, 48);
    fillOval(g, 20, 10, 8, 6);
    fillRect(g, 10, 16, 20, 22);
    fillRect(g, 8, 8, 24, 6, metalTone);
    leg(g, 12, 38, 7); leg(g, 22, 38, 7);
    fillRect(g, 30, 18, 4, 20, metalTone);
    outline(g);
    eye(g, 15, 9, 1);
    eye(g, 22, 9, 1);
    return rowsOf(g);
  }
  function wisp() {
    const g = grid(32, 40);
    fillOval(g, 16, 26, 10, 8);
    fillOval(g, 16, 16, 7, 8, accentTone);
    fillOval(g, 16, 8, 4, 5, accentTone);
    outline(g);
    eye(g, 12, 22, 1);
    eye(g, 18, 22, 1);
    return rowsOf(g);
  }
  function crab() {
    const g = grid(48, 32);
    fillOval(g, 24, 18, 10, 7);
    fillOval(g, 8, 14, 6, 5);
    fillOval(g, 40, 14, 6, 5);
    cutOval(g, 8, 16, 2, 2);
    cutOval(g, 40, 16, 2, 2);
    fillOval(g, 16, 8, 2, 3);
    fillOval(g, 32, 8, 2, 3);
    ink(g, 16, 22, 10, 28); ink(g, 20, 24, 16, 30);
    ink(g, 28, 24, 32, 30); ink(g, 32, 22, 38, 28);
    outline(g);
    eye(g, 14, 5, 1);
    eye(g, 30, 5, 1);
    return rowsOf(g);
  }
  function gull() {
    const g = grid(52, 36);
    fillPoly(g, [[4, 18], [24, 12], [24, 22]], accentTone);
    fillPoly(g, [[48, 16], [28, 12], [28, 22]], accentTone);
    fillOval(g, 30, 20, 8, 5);
    fillOval(g, 16, 18, 6, 4);
    fillPoly(g, [[6, 16], [6, 20], [0, 18]]);
    leg(g, 26, 24, 6); leg(g, 32, 24, 6);
    outline(g);
    eye(g, 12, 16, 1);
    return rowsOf(g);
  }
  function owl() {
    const g = grid(40, 40);
    fillOval(g, 20, 22, 12, 12);
    fillOval(g, 20, 12, 10, 8);
    fillPoly(g, [[10, 8], [8, 2], [14, 8]]);
    fillPoly(g, [[30, 8], [32, 2], [26, 8]]);
    outline(g);
    eye(g, 10, 10, 2);
    eye(g, 22, 10, 2);
    fillPoly(g, [[18, 16], [22, 16], [20, 20]], goldTone);
    return rowsOf(g);
  }

  function dewcap() {
    const g = grid(56, 52);
    fillOval(g, 28, 16, 22, 12);
    fillRect(g, 22, 26, 12, 20, woodTone);
    fillOval(g, 16, 12, 4, 3, accentTone);
    fillOval(g, 36, 10, 3, 2, accentTone);
    fillOval(g, 28, 8, 3, 2);
    outline(g);
    eye(g, 22, 28, 1);
    eye(g, 30, 28, 1);
    smile(g, 24, 34, 8);
    pix(g, 14, 14, 'f'); pix(g, 40, 12, 'f'); pix(g, 28, 6, 'f');
    return rowsOf(g);
  }
  function mirewarden() {
    const g = grid(52, 56);
    fillOval(g, 26, 34, 16, 12);
    fillOval(g, 16, 14, 6, 6);
    fillOval(g, 36, 14, 6, 6);
    fillRect(g, 16, 22, 20, 14, metalTone);
    fillRect(g, 6, 24, 8, 8);
    fillRect(g, 38, 24, 8, 8);
    fillRect(g, 4, 8, 4, 28, woodTone);
    outline(g);
    eye(g, 14, 12, 1);
    eye(g, 34, 12, 1);
    smile(g, 18, 36, 14);
    pix(g, 8, 6, 'w');
    return rowsOf(g);
  }
  function cantor() {
    const g = grid(40, 58);
    fillOval(g, 20, 12, 8, 8);
    fillRect(g, 10, 18, 20, 32);
    fillRect(g, 6, 20, 6, 16);
    fillRect(g, 28, 18, 6, 18);
    scrape(g, 12, 46, 6, 6);
    scrape(g, 22, 46, 6, 6);
    ink(g, 8, 8, 4, 16, 'a'); ink(g, 32, 6, 36, 18, 'a');
    outline(g);
    for (let yy = 0; yy < 5; yy++) for (let xx = 0; xx < 4; xx++) pix(g, 14 + xx, 10 + yy, 'y');
    for (let yy = 0; yy < 5; yy++) for (let xx = 0; xx < 4; xx++) pix(g, 22 + xx, 10 + yy, 'y');
    pix(g, 15, 11, 'e'); pix(g, 23, 11, 'e');
    frown(g, 16, 18, 8);
    return rowsOf(g);
  }
  function gravemarch() {
    const g = grid(48, 58);
    fillRect(g, 14, 4, 20, 14, metalTone);
    fillRect(g, 10, 18, 28, 24, metalTone);
    fillRect(g, 4, 20, 8, 18, metalTone);
    fillRect(g, 14, 42, 8, 12, metalTone);
    fillRect(g, 26, 42, 8, 12, metalTone);
    fillRect(g, 36, 6, 6, 40, metalTone);
    outline(g);
    pix(g, 20, 10, 'a'); pix(g, 21, 10, 'a'); pix(g, 26, 10, 'a'); pix(g, 27, 10, 'a');
    ink(g, 18, 22, 30, 36, 'a');
    ink(g, 30, 24, 18, 38, 'a');
    pix(g, 40, 4, 'g'); pix(g, 41, 6, 'g');
    return rowsOf(g);
  }
  function wyrm() {
    const g = grid(60, 52);
    fillOval(g, 34, 34, 16, 10);
    fillOval(g, 22, 24, 8, 6);
    fillOval(g, 14, 16, 7, 5);
    fillOval(g, 12, 10, 6, 4);
    fillPoly(g, [[8, 8], [4, 0], [12, 6]]);
    fillPoly(g, [[14, 6], [18, 0], [16, 8]]);
    fillPoly(g, [[20, 20], [46, 8], [52, 22], [28, 28]], accentTone);
    fillOval(g, 4, 12, 3, 2, accentTone);
    leg(g, 28, 40, 8); leg(g, 40, 40, 8);
    outline(g);
    eye(g, 8, 8, 1);
    brow(g, 7, 7, 4);
    fang(g, 2, 12, 3);
    fillOval(g, 2, 16, 3, 2, accentTone);
    return rowsOf(g);
  }
  function gullking() {
    const g = grid(60, 48);
    fillPoly(g, [[2, 22], [26, 12], [26, 26]], accentTone);
    fillPoly(g, [[58, 20], [32, 12], [32, 26]], accentTone);
    fillOval(g, 34, 24, 10, 7);
    fillOval(g, 16, 22, 8, 5);
    fillPoly(g, [[6, 20], [6, 26], [0, 23]], goldTone);
    fillRect(g, 12, 8, 14, 4, goldTone);
    pix(g, 14, 6, 'g'); pix(g, 18, 4, 'g'); pix(g, 22, 6, 'g');
    leg(g, 30, 32, 8); leg(g, 38, 32, 8);
    outline(g);
    eye(g, 12, 20, 1);
    brow(g, 11, 19, 5);
    return rowsOf(g);
  }
  function brine() {
    const g = grid(56, 52);
    fillOval(g, 16, 36, 10, 6);
    fillOval(g, 30, 28, 10, 6);
    fillOval(g, 40, 18, 8, 5);
    fillOval(g, 36, 10, 7, 5);
    fillPoly(g, [[30, 8], [26, 2], [34, 6]], goldTone);
    fillPoly(g, [[36, 6], [40, 0], [42, 8]], goldTone);
    fillPoly(g, [[44, 16], [54, 12], [50, 22]], accentTone);
    outline(g);
    eye(g, 32, 8, 1);
    brow(g, 31, 7, 4);
    fang(g, 28, 12, 2);
    return rowsOf(g);
  }
  function seraph() {
    const g = grid(60, 56);
    fillPoly(g, [[4, 28], [22, 12], [24, 36]], accentTone);
    fillPoly(g, [[56, 28], [38, 12], [36, 36]], accentTone);
    fillOval(g, 30, 14, 7, 7);
    fillRect(g, 22, 20, 16, 24);
    ring(g, 30, 6, 8, 'g');
    outline(g);
    eye(g, 26, 12, 1);
    eye(g, 32, 12, 1);
    smile(g, 27, 17, 5);
    fillOval(g, 18, 16, 3, 4, accentTone);
    return rowsOf(g);
  }
  function palewarden() {
    const g = grid(52, 60);
    fillRect(g, 16, 6, 20, 14, metalTone);
    fillRect(g, 12, 20, 28, 22, metalTone);
    fillRect(g, 4, 22, 8, 16, metalTone);
    fillRect(g, 16, 42, 8, 14, metalTone);
    fillRect(g, 28, 42, 8, 14, metalTone);
    fillPoly(g, [[14, 4], [18, 0], [22, 6]], metalTone);
    fillPoly(g, [[30, 4], [34, 0], [38, 6]], metalTone);
    fillPoly(g, [[24, 2], [26, 0], [28, 6]], metalTone);
    fillRect(g, 40, 8, 5, 36, metalTone);
    outline(g);
    pix(g, 22, 12, 'a'); pix(g, 23, 12, 'e'); pix(g, 28, 12, 'e'); pix(g, 29, 12, 'a');
    return rowsOf(g);
  }
  function saint() {
    const g = grid(48, 58);
    fillOval(g, 24, 12, 8, 7);
    fillRect(g, 14, 18, 20, 28);
    fillOval(g, 24, 48, 14, 6, accentTone);
    fillOval(g, 10, 46, 5, 4, accentTone);
    fillOval(g, 38, 46, 5, 4, accentTone);
    ring(g, 24, 4, 7, 'g');
    outline(g);
    eye(g, 19, 10, 1);
    eye(g, 26, 10, 1);
    smile(g, 21, 15, 6);
    return rowsOf(g);
  }
  function sovereign() {
    const g = grid(48, 62);
    fillOval(g, 24, 12, 9, 8);
    fillRect(g, 12, 18, 24, 40);
    fillPoly(g, [[12, 20], [2, 28], [10, 48]]);
    fillPoly(g, [[36, 20], [46, 28], [38, 48]]);
    fillPoly(g, [[16, 2], [20, 0], [22, 6]], goldTone);
    fillPoly(g, [[26, 2], [30, 0], [28, 6]], goldTone);
    fillPoly(g, [[22, 1], [24, 0], [25, 6]], goldTone);
    outline(g);
    for (let yy = 0; yy < 4; yy++) for (let xx = 0; xx < 4; xx++) pix(g, 18 + xx, 10 + yy, 'y');
    for (let yy = 0; yy < 4; yy++) for (let xx = 0; xx < 4; xx++) pix(g, 26 + xx, 10 + yy, 'y');
    pix(g, 19, 11, 'g'); pix(g, 27, 11, 'g');
    ring(g, 24, 28, 5, 'g');
    pix(g, 24, 28, 'l');
    return rowsOf(g);
  }
  function unbound() {
    const g = grid(60, 62);
    fillOval(g, 30, 12, 9, 8);
    fillRect(g, 22, 18, 16, 36);
    fillPoly(g, [[22, 22], [4, 16], [8, 40], [20, 36]], accentTone);
    fillPoly(g, [[38, 22], [56, 16], [52, 40], [40, 36]], accentTone);
    outline(g);
    for (let yy = 0; yy < 4; yy++) for (let xx = 0; xx < 4; xx++) pix(g, 24 + xx, 10 + yy, 'y');
    for (let yy = 0; yy < 4; yy++) for (let xx = 0; xx < 4; xx++) pix(g, 32 + xx, 10 + yy, 'y');
    eye(g, 10, 24, 1);
    eye(g, 46, 24, 1);
    eye(g, 26, 30, 1);
    eye(g, 32, 36, 1);
    pix(g, 25, 11, 'a'); pix(g, 33, 11, 'a');
    return rowsOf(g);
  }

  const BUILD = {
    slime, jelly, bat, vole, pup, toad, hound, wolf, goat, stag, coral, troll,
    sprout, lurker, mauler, tyrant, moth, ant, crawler, beetle, armor, bandit,
    imp, fireimp, thief, mask, ghost, shade, wisp, crab, gull, owl,
    dewcap, mirewarden, cantor, gravemarch, wyrm, gullking, brine, seraph,
    palewarden, saint, sovereign, unbound
  };
  const LOOK = {
    puddlekin: 'slime', mireling: 'slime', brinejelly: 'jelly',
    dustnib: 'bat',
    fieldvole: 'vole', snowpip: 'vole',
    thornpup: 'pup',
    bogcroak: 'toad',
    strayhound: 'hound', ashhound: 'hound',
    frostwolf: 'wolf',
    craghorn: 'goat', briarstag: 'stag',
    coralbrute: 'coral', shivertroll: 'troll',
    sproutling: 'sprout', reedlurker: 'lurker', thornmauler: 'mauler', roottyrant: 'tyrant',
    mothbane: 'moth', sunmoth: 'moth', voidmoth: 'moth',
    copperant: 'ant', ledgecrawler: 'crawler',
    dunescuttler: 'beetle', glassbeetle: 'beetle',
    mudguard: 'armor', tombward: 'armor', palesentinel: 'armor',
    hedgebandit: 'bandit', gravelimp: 'imp', cinderimp: 'fireimp', lampthief: 'thief',
    scaremask: 'mask',
    pewhaunt: 'ghost', chorister: 'ghost', wreckghost: 'ghost',
    shadesoldier: 'shade', dreadbanner: 'shade',
    cavewick: 'wisp', sandwraith: 'wisp', icewisp: 'wisp', fragment: 'wisp',
    tidenipper: 'crab', gullraider: 'gull', gloomowl: 'owl',
    dewcap: 'dewcap', mirewarden: 'mirewarden', drownedcantor: 'cantor',
    gravemarch: 'gravemarch', ridgewyrm: 'wyrm', gullking: 'gullking',
    brinesovereign: 'brine', ashseraph: 'seraph', palewarden: 'palewarden',
    cindersaint: 'saint', sovereign: 'sovereign', unbound: 'unbound'
  };
  const MOPT = {
    wisp: { lift: 16, sat: 72 },
    ghost: { lift: 20, sat: 26 },
    mask: { lift: 6, sat: 18 },
    gravemarch: { sat: 20, lift: 0 },
    palewarden: { sat: 30, lift: 4 },
    sovereign: { sat: 24, lift: -6 },
    unbound: { sat: 46, lift: 8 },
    jelly: { lift: 8, sat: 62 },
    armor: { sat: 22, lift: 4 },
    cantor: { sat: 18, lift: 8 },
    saint: { sat: 48, lift: 6 }
  };
  const MON_CACHE = {};

  function monsterPal(hue, flash, opt) {
    opt = opt || {};
    const sat = opt.sat != null ? opt.sat : 56;
    const lift = opt.lift || 0;
    const L = n => Math.max(8, Math.min(90, n + lift));
    if (flash) {
      return {
        k: '#140c18', D: '#fff6ea', M: '#fffaf2', L: '#fff', H: '#fff',
        a: '#fff', A: '#fff6ea', e: '#fff', y: '#fff', f: '#fff', t: '#fff',
        g: '#fff', G: '#fff', r: '#fff', w: '#fff', W: '#fff', o: '#fff', O: '#fff', l: '#fff'
      };
    }
    return {
      k: '#140c18',
      D: hsl(hue, sat, L(18)),
      M: hsl(hue, sat, L(34)),
      L: hsl(hue, Math.min(82, sat + 8), L(50)),
      H: hsl(hue, Math.min(88, sat + 14), L(70)),
      a: hsl((hue + 32) % 360, 70, L(52)),
      A: hsl((hue + 32) % 360, 62, L(30)),
      e: '#f7f4ec',
      y: '#140c18',
      f: '#fffef8',
      t: '#f4eee4',
      g: '#f2d36a',
      G: '#a07828',
      r: '#d04848',
      w: '#e6ebf2',
      W: '#8a94a6',
      o: '#6a4424',
      O: '#3a2814',
      l: '#fff0b0'
    };
  }

  function monsterArt(mon) {
    const unbound = mon.name && String(mon.name).indexOf('UNBOUND') >= 0;
    const id = unbound ? 'unbound' : (mon.id || mon.kind || 'slime');
    if (MON_CACHE[id]) return MON_CACHE[id];
    const look = LOOK[id] || LOOK[mon.kind] || 'slime';
    const fn = BUILD[look] || slime;
    const art = { rows: fn(), opt: MOPT[look] || {} };
    MON_CACHE[id] = art;
    return art;
  }

  function drawMonster(ctx, mon, x, y, pose) {
    const p = (pose && typeof pose === 'object') ? pose : { bob: !pose };
    const art = monsterArt(mon || {});
    const rows = art.rows;
    const w = rows[0].length;
    const h = rows.length;
    const pal = monsterPal((mon && mon.hue) || 0, !!p.flash, art.opt);
    if (p.blink && !p.flash) {
      pal.e = pal.M;
      pal.f = pal.M;
      pal.y = '#140c18';
    }
    const ground = (y | 0) + 54;
    const dx = ((x | 0) + 24 - (w >> 1));
    const dy = ground - h;
    ctx.save();
    ell(ctx, dx + (w >> 1), ground - 1, Math.max(8, w >> 2), 3, 'rgba(0,0,0,0.4)');
    ctx.translate(0, p.bob ? (mon && mon.boss ? -2 : -1) : 0);
    blit(ctx, rows, dx, dy, false, pal);
    ctx.restore();
  }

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

  LH.gfx = { drawText, textWidth, drawTile, drawHero, drawNpc, drawMonster, frameRect, drawSign, ell };
})(typeof window !== 'undefined' ? window : globalThis);
