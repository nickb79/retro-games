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
    k: '#140c18', s: '#f0c8a0', d: '#e08a3a', g: '#2c6b4a', G: '#1b4030',
    a: '#ffd56a', p: '#2a2a40', b: '#4a3428', w: '#f4f0e4', r: '#a82838',
    c: '#f2d36a', u: '#6a3a8a', m: '#c8ccd4'
  };

  function blit(ctx, rows, dx, dy, flip) {
    const h = rows.length;
    const w = rows[0].length;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const ch = rows[y][flip ? (w - 1 - x) : x];
        const col = PAL[ch];
        if (!col || ch === '.') continue;
        ctx.fillStyle = col;
        ctx.fillRect(dx + x, dy + y, 1, 1);
      }
    }
  }

  const HERO = {
    down: [
      '......kkkk......',
      '.....kggggk.....',
      '....kgddddgk....',
      '....kgdssdgk....',
      '....kgsddsgk....',
      '....kgssssgk....',
      '.....kssssk.....',
      '....kggggggk....',
      '...kggaaaaggk...',
      '...kggggggggk...',
      '...kgggkkgggk...',
      '...kgg....ggk...',
      '...kpp....ppk...',
      '....kb....bk....',
      '....kk....kk....',
      '................'
    ],
    up: [
      '......kkkk......',
      '.....kddddk.....',
      '....kddddddk....',
      '....kddddddk....',
      '....kggggggk....',
      '....kggggggk....',
      '.....kggggk.....',
      '....kggggggk....',
      '...kggaaaaggk...',
      '...kggggggggk...',
      '...kgggkkgggk...',
      '...kgg....ggk...',
      '...kpp....ppk...',
      '....kb....bk....',
      '....kk....kk....',
      '................'
    ],
    side: [
      '......kkkk......',
      '.....kggggk.....',
      '....kgddddk.....',
      '....kgdsssk.....',
      '....kgsddk......',
      '....kgssk.......',
      '.....kgggk......',
      '....kgggggk.....',
      '...kgaaaaggk....',
      '...kgggggggk....',
      '...kggkggggk....',
      '...kgg..gggk....',
      '...kpp...ppk....',
      '....bb...bb.....',
      '................',
      '................'
    ]
  };

  const WALK = {
    down: [
      '...kpp......ppk.',
      '....kb......bk..',
      '....kk......kk..'
    ],
    up: [
      '..kpp......ppk..',
      '...kb......bk...',
      '...kk......kk...'
    ],
    side: [
      '..kpp....ppk....',
      '...bb....bb.....',
      '................'
    ]
  };

  function drawHero(ctx, dir, x, y, frame) {
    const key = dir === 'up' ? 'up' : dir === 'down' ? 'down' : 'side';
    const rows = HERO[key].slice();
    if (frame) {
      const legs = WALK[key];
      const at = rows.length - 4;
      for (let i = 0; i < legs.length; i++) rows[at + i] = legs[i];
    }
    blit(ctx, rows, x | 0, y | 0, dir === 'left');
  }

  const BODY = [
    '......kkkk......',
    '.....kddddk.....',
    '....kdssssdk....',
    '....kssssssk....',
    '.....kssssk.....',
    '....kcccccck....',
    '...kcccccccck...',
    '...kccckkccck...',
    '...kcc....cck...',
    '...kcc....cck...',
    '....bb....bb....',
    '................'
  ];

  function drawNpc(ctx, sprite, x, y, dir, frame) {
    const map = {
      queen: { hair: '#f2d36a', cloth: '#6a3a8a', skin: '#f0c8a0', trim: '#f2d36a' },
      elder: { hair: '#e8e8f0', cloth: '#5a6a78', skin: '#e0b898', trim: '#c8d0d8' },
      guard: { hair: '#c8ccd4', cloth: '#3a4a6a', skin: '#f0c8a0', trim: '#d8dce4' },
      priest: { hair: '#f4f0e4', cloth: '#d8d0c0', skin: '#f0c8a0', trim: '#f2d36a' },
      merchant: { hair: '#6a3a22', cloth: '#8a5a30', skin: '#f0c8a0', trim: '#e6c888' },
      child: { hair: '#e08a3a', cloth: '#3a8a6a', skin: '#f6d0b0', trim: '#f2d36a' },
      captain: { hair: '#4a3428', cloth: '#2a4a6a', skin: '#e8c0a0', trim: '#e6c888' },
      tailor: { hair: '#a82848', cloth: '#c45a78', skin: '#f0c8a0', trim: '#f4e6c8' },
      miner: { hair: '#6a5a48', cloth: '#5a5044', skin: '#e0b090', trim: '#a09070' },
      hermit: { hair: '#c8c8b0', cloth: '#4a5a40', skin: '#d8b898', trim: '#8aaa70' },
      keeper: { hair: '#f2d36a', cloth: '#3a3058', skin: '#f0c8a0', trim: '#f2d36a' }
    };
    const pal = map[sprite] || map.merchant;
    const face = dir === 'up' ? 'up' : dir === 'down' || !dir ? 'down' : 'side';
    const flip = dir === 'left';
    const ox = x | 0, oy = y | 0;
    const step = frame ? 1 : 0;
    const short = sprite === 'child' ? 2 : 0;
    function px(dx, dy, c) {
      const sx = flip ? (15 - dx) : dx;
      ctx.fillStyle = c;
      ctx.fillRect(ox + sx, oy + dy + short, 1, 1);
    }
    function box(dx, dy, w, h, c) {
      for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) px(dx + xx, dy + yy, c);
    }
    box(4, 1, 8, 14, '#140c18');
    box(5, 2, 6, 4, pal.hair);
    if (face !== 'up') {
      box(5, 3, 6, 3, pal.skin);
      if (face === 'down') {
        px(6, 4, '#140c18'); px(9, 4, '#140c18');
        px(7, 5, '#c08070');
      } else {
        px(9, 4, '#140c18');
        px(10, 5, '#c08070');
      }
    }
    box(4, 7, 8, 5, '#140c18');
    box(5, 7, 6, 4, pal.cloth);
    px(5, 8, pal.trim); px(10, 8, pal.trim);
    const leg = step ? 1 : 0;
    box(5, 11, 2, 3, '#140c18');
    box(9, 11, 2, 3, '#140c18');
    box(5, 11, 2, 2, '#2a2a40');
    box(9, 12 - leg, 2, 2, '#2a2a40');
    px(5, 14, '#4a3428'); px(6, 14, '#4a3428');
    px(9, 14 - leg, '#4a3428'); px(10, 14 - leg, '#4a3428');
    if (sprite === 'queen') box(6, 1, 4, 1, '#f2d36a');
    if (sprite === 'keeper') { px(7, 0, '#f2d36a'); px(8, 0, '#fff0c0'); }
  }

  function drawMonster(ctx, mon, x, y, frame) {
    const h = mon.hue || 0;
    const bob = frame ? 1 : 0;
    const kind = mon.kind;
    ctx.save();
    ctx.translate(0, bob);
    if (kind === 'blob') {
      ell(ctx, x + 24, y + 30, 18, 13, '#140c18');
      ell(ctx, x + 24, y + 28, 16, 11, hsl(h, 55, 38));
      ell(ctx, x + 18, y + 24, 7, 4, hsl(h, 70, 68));
      ell(ctx, x + 30, y + 32, 6, 3, hsl(h, 50, 28));
      ctx.fillStyle = '#140c18';
      ctx.fillRect(x + 16, y + 26, 3, 3);
      ctx.fillRect(x + 28, y + 26, 3, 3);
      ctx.fillStyle = '#f4e6c8';
      ctx.fillRect(x + 17, y + 27, 1, 1);
      ctx.fillRect(x + 29, y + 27, 1, 1);
      ctx.fillRect(x + 20, y + 32, 2, 1);
      ctx.fillRect(x + 26, y + 32, 2, 1);
    } else if (kind === 'bat') {
      ell(ctx, x + 12, y + 24, 10, 4, hsl(h, 40, 30));
      ell(ctx, x + 36, y + 24, 10, 4, hsl(h, 40, 30));
      ell(ctx, x + 24, y + 26, 8, 7, hsl(h, 45, 38));
      ctx.fillStyle = '#f4e6c8';
      ctx.fillRect(x + 20, y + 24, 2, 2);
      ctx.fillRect(x + 26, y + 24, 2, 2);
    } else if (kind === 'beast' || kind === 'dragon') {
      ell(ctx, x + 26, y + 32, 16, 10, '#140c18');
      ell(ctx, x + 26, y + 30, 14, 8, hsl(h, 45, 32));
      ell(ctx, x + 14, y + 22, 9, 8, '#140c18');
      ell(ctx, x + 14, y + 22, 7, 6, hsl(h, 45, 40));
      ctx.fillStyle = hsl(h, 40, 22);
      ctx.fillRect(x + 8, y + 14, 3, 7);
      ctx.fillRect(x + 16, y + 14, 3, 6);
      ctx.fillStyle = '#f4e040';
      ctx.fillRect(x + 10, y + 20, 2, 2);
      ctx.fillStyle = '#f4f0e4';
      ctx.fillRect(x + 6, y + 24, 2, 2);
      ctx.fillRect(x + 20, y + 36, 2, 2);
      ctx.fillRect(x + 30, y + 36, 2, 2);
      if (kind === 'dragon') {
        ctx.fillStyle = '#140c18';
        ctx.fillRect(x + 32, y + 16, 12, 5);
        ctx.fillStyle = hsl(h, 70, 50);
        ctx.fillRect(x + 34, y + 17, 8, 3);
        ctx.fillStyle = '#f2d36a';
        ctx.fillRect(x + 12, y + 12, 2, 3);
      }
    } else if (kind === 'plant') {
      ctx.fillStyle = '#3a2a18';
      ctx.fillRect(x + 22, y + 30, 4, 10);
      ell(ctx, x + 24, y + 22, 14, 12, hsl(h, 55, 36));
      ell(ctx, x + 16, y + 16, 6, 6, hsl(h, 60, 42));
      ctx.fillStyle = '#140c18';
      ctx.fillRect(x + 18, y + 20, 3, 3);
      ctx.fillRect(x + 28, y + 20, 3, 3);
    } else if (kind === 'insect' || kind === 'crab') {
      ell(ctx, x + 24, y + 28, 12, 8, hsl(h, 50, 34));
      ell(ctx, x + 10, y + 20, 6, 8, hsl(h, 45, 40));
      ell(ctx, x + 38, y + 20, 6, 8, hsl(h, 45, 40));
      ctx.fillStyle = '#140c18';
      ctx.fillRect(x + 18, y + 26, 2, 2);
      ctx.fillRect(x + 28, y + 26, 2, 2);
    } else if (kind === 'undead' || kind === 'armor') {
      ctx.fillStyle = hsl(h, 20, 70);
      ctx.fillRect(x + 16, y + 10, 16, 14);
      ctx.fillStyle = '#140c18';
      ctx.fillRect(x + 20, y + 15, 3, 3);
      ctx.fillRect(x + 27, y + 15, 3, 3);
      ctx.fillStyle = hsl(h, 25, 40);
      ctx.fillRect(x + 14, y + 24, 20, 16);
      ctx.fillStyle = hsl(h, 15, 55);
      ctx.fillRect(x + 18, y + 28, 12, 8);
    } else if (kind === 'wisp' || kind === 'elemental') {
      ell(ctx, x + 24, y + 24, 12, 14, hsl(h, 80, 58));
      ell(ctx, x + 24, y + 22, 6, 6, hsl(h, 90, 78));
      ctx.fillStyle = '#140c18';
      ctx.fillRect(x + 20, y + 22, 2, 3);
      ctx.fillRect(x + 27, y + 22, 2, 3);
    } else if (kind === 'bird') {
      ell(ctx, x + 20, y + 26, 8, 6, hsl(h, 40, 40));
      ctx.fillStyle = hsl(h, 50, 32);
      ctx.beginPath();
      ctx.moveTo(x + 8, y + 24); ctx.lineTo(x + 22, y + 20); ctx.lineTo(x + 22, y + 30); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x + 40, y + 22); ctx.lineTo(x + 24, y + 20); ctx.lineTo(x + 24, y + 30); ctx.fill();
      ctx.fillStyle = '#e8a030';
      ctx.fillRect(x + 12, y + 24, 6, 2);
    } else if (kind === 'serpent') {
      ell(ctx, x + 16, y + 30, 10, 6, hsl(h, 50, 34));
      ell(ctx, x + 28, y + 24, 10, 6, hsl(h, 50, 38));
      ell(ctx, x + 36, y + 16, 8, 6, hsl(h, 55, 42));
      ctx.fillStyle = '#f4e040';
      ctx.fillRect(x + 38, y + 14, 2, 2);
    } else if (kind === 'human') {
      ell(ctx, x + 24, y + 14, 7, 7, '#e0b898');
      ctx.fillStyle = hsl(h, 40, 32);
      ctx.fillRect(x + 14, y + 22, 20, 16);
      ctx.fillStyle = '#140c18';
      ctx.fillRect(x + 20, y + 13, 2, 2);
      ctx.fillRect(x + 27, y + 13, 2, 2);
    } else if (kind === 'sovereign') {
      ell(ctx, x + 24, y + 26, 16, 16, hsl(h, 35, 22));
      ell(ctx, x + 24, y + 16, 8, 9, hsl(h, 40, 30));
      ctx.fillStyle = '#f2d36a';
      ctx.fillRect(x + 18, y + 14, 3, 3);
      ctx.fillRect(x + 28, y + 14, 3, 3);
      ctx.fillStyle = hsl(h, 70, 50);
      ctx.fillRect(x + 8, y + 8, 4, 12);
      ctx.fillRect(x + 36, y + 8, 4, 12);
      ctx.fillRect(x + 22, y + 2, 4, 8);
    } else {
      ell(ctx, x + 24, y + 26, 12, 12, hsl(h, 40, 40));
    }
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
