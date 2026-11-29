/* Lantern Heir — painted sprites. The sheets are sliced offline by tools/slice_sprites.py. */
(function () {
  const LH = window.LH;
  const gfx = LH.gfx;
  const images = {};

  function load(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(src));
      img.src = src;
    });
  }

  LH.whenSheets = function () {
    if (images.ready) return images.ready;
    images.ready = Promise.all([
      load('assets/hero.png'),
      load('assets/npcs.png'),
      load('assets/npcs-back.png'),
      load('assets/monsters.png'),
      load('assets/monsters-boss.png')
    ]).then(list => {
      images.hero = list[0];
      images.npc = list[1];
      images.back = list[2];
      images.mon = list[3];
      images.boss = list[4];
      return images;
    });
    return images.ready;
  };
  LH.whenSheets().catch(err => console.error(err));

  /* Nick's sheet, top to bottom: up, left, right, down. Four frames each. */
  const HERO_ROW = { up: 0, left: 1, right: 2, down: 3 };

  /* Sheet order matches tools/slice_sprites.py. */
  const NPC_INDEX = {
    man: 0, woman: 1, child: 2, elder: 3,
    guard: 4, merchant: 5, innkeeper: 6, priest: 7,
    queen: 8, captain: 9, tailor: 10, miner: 11,
    hermit: 12, scholar: 13, bard: 14, blacksmith: 15, smith: 15
  };
  /* The keeper wears the priest's robe, tinted at the body so the beard stays. */
  const NPC_TINT = {
    keeper: { i: 7, hue: 214, sat: 0.42, body: true }
  };

  const MON = {
    puddlekin: { i: 2 },
    dustnib: { i: 4 },
    fieldvole: { i: 0 },
    thornpup: { i: 0, hue: 108, sat: 0.45 },
    sproutling: { i: 1, hue: 118, sat: 0.5 },
    mireling: { i: 2, hue: 145, sat: 0.4, lift: -0.05 },
    bogcroak: { i: 2, hue: 128, sat: 0.55, lift: -0.03 },
    reedlurker: { i: 11, hue: 132, sat: 0.45 },
    mothbane: { i: 4, hue: 278, sat: 0.34 },
    mudguard: { i: 8, hue: 28, sat: 0.22, lift: -0.06 },
    hedgebandit: { i: 5 },
    copperant: { i: 12, hue: 28, sat: 0.55 },
    strayhound: { i: 14, hue: 24, sat: 0.4 },
    sunmoth: { i: 4, hue: 46, sat: 0.48, lift: 0.06 },
    scaremask: { i: 13, hue: 275, sat: 0.3 },
    pewhaunt: { i: 7 },
    chorister: { i: 7, hue: 216, sat: 0.3 },
    gravelimp: { i: 5, hue: 32, sat: 0.16, lift: -0.04 },
    craghorn: { i: 14, hue: 26, sat: 0.16 },
    cavewick: { i: 10, hue: 50, sat: 0.5, lift: -0.04 },
    tombward: { i: 6, hue: 208, sat: 0.14 },
    ledgecrawler: { i: 12, hue: 32, sat: 0.3, lift: -0.06 },
    tidenipper: { i: 12, hue: 198, sat: 0.42 },
    gullraider: { i: 4, hue: 204, sat: 0.14, lift: 0.16 },
    brinejelly: { i: 2, hue: 188, sat: 0.45 },
    wreckghost: { i: 7, hue: 176, sat: 0.24 },
    coralbrute: { i: 8, hue: 10, sat: 0.4 },
    dunescuttler: { i: 12, hue: 40, sat: 0.42 },
    glassbeetle: { i: 12, hue: 186, sat: 0.28, lift: 0.12 },
    cinderimp: { i: 10 },
    sandwraith: { i: 7, hue: 34, sat: 0.24 },
    ashhound: { i: 14, hue: 22, sat: 0.1, lift: -0.14 },
    snowpip: { i: 0, hue: 206, sat: 0.1, lift: 0.22 },
    frostwolf: { i: 14, hue: 206, sat: 0.24, lift: 0.1 },
    icewisp: { i: 9 },
    palesentinel: { i: 8, hue: 206, sat: 0.12, lift: 0.1 },
    shivertroll: { i: 8, hue: 210, sat: 0.22, lift: 0.02 },
    thornmauler: { i: 3 },
    briarstag: { i: 14, hue: 112, sat: 0.34 },
    gloomowl: { i: 4, hue: 268, sat: 0.24, lift: -0.14 },
    roottyrant: { i: 3, hue: 122, sat: 0.5, lift: -0.08 },
    shadesoldier: { i: 6, hue: 272, sat: 0.18, lift: -0.08 },
    voidmoth: { i: 4, hue: 282, sat: 0.42, lift: -0.12 },
    lampthief: { i: 5, hue: 274, sat: 0.2, lift: -0.06 },
    dreadbanner: { i: 6, hue: 4, sat: 0.3, lift: -0.05 },
    fragment: { i: 9, hue: 282, sat: 0.42 },
    dewcap: { i: 1, hue: 168, sat: 0.45 },
    mirewarden: { i: 8, hue: 96, sat: 0.34 },
    drownedcantor: { i: 7, hue: 222, sat: 0.36 },
    gravemarch: { i: 6, hue: 42, sat: 0.16 },
    ridgewyrm: { i: 15 },
    gullking: { i: 15, hue: 46, sat: 0.2, lift: 0.14 },
    brinesovereign: { i: 11, hue: 202, sat: 0.42 },
    ashseraph: { i: 10, hue: 42, sat: 0.55, lift: 0.08 },
    palewarden: { i: 8, hue: 202, sat: 0.12, lift: 0.14 },
    cindersaint: { i: 10, hue: 44, sat: 0.38, lift: 0.16 },
    sovereign: { i: 6, hue: 276, sat: 0.24, lift: -0.1 },
    unbound: { i: 13, hue: 318, sat: 0.52, lift: 0.04 }
  };

  const cache = new Map();

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const l = (max + min) / 2;
    let h = 0, s = 0;
    const d = max - min;
    if (d) {
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
    }
    return [h, s, l];
  }

  function hslToRgb(h, s, l) {
    h = ((h % 360) + 360) % 360;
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
    return [(r + m) * 255 + 0.5 | 0, (g + m) * 255 + 0.5 | 0, (b + m) * 255 + 0.5 | 0];
  }

  function isSkin(r, g, b) {
    return r > 150 && g > 90 && b > 60 && r > g - 8 && g + 14 > b && (r - b) > 18 && (r - g) < 110;
  }

  function painted(img, sx, sy, size, spec, flash) {
    const key = (img === images.boss ? 'B' : img === images.mon ? 'M' : img === images.back ? 'U' : 'N')
      + ':' + sx + ':' + sy + ':' + size
      + ':' + (flash ? 1 : 0)
      + ':' + (spec ? (spec.hue + ',' + spec.sat + ',' + spec.lift + ',' + (spec.body ? 1 : 0) + ',' + (spec.delta || 0) + ',' + (spec.skin ? 1 : 0)) : '');
    let canvas = cache.get(key);
    if (canvas) return canvas;
    canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const g = canvas.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(img, sx, sy, size, size, 0, 0, size, size);
    if (spec || flash) {
      const data = g.getImageData(0, 0, size, size);
      const d = data.data;
      for (let i = 0; i < d.length; i += 4) {
        if (!d[i + 3]) continue;
        if (flash) { d[i] = d[i + 1] = d[i + 2] = 255; continue; }
        const r = d[i], gc = d[i + 1], b = d[i + 2];
        const hsl = rgbToHsl(r, gc, b);
        const S = hsl[1], L = hsl[2];
        if (L < 0.16) continue;
        if (spec.skin && isSkin(r, gc, b)) continue;
        const y = ((i >> 2) / size) | 0;
        let nh = spec.hue != null ? spec.hue : hsl[0];
        let ns = spec.sat != null ? spec.sat : S;
        let nl = L + (spec.lift || 0);
        if (spec.body) {
          // Only the pale robe. The head, the beard, and the gold sun stay.
          if (y < size * 0.42 || S > 0.28 || L < 0.58) continue;
          ns = spec.sat != null ? spec.sat : 0.45;
          nl = Math.min(nl * 0.78, 0.62);
        } else if (S < 0.1 && L > 0.84) continue;
        if (spec.delta) nh += spec.delta;
        nl = Math.max(0.05, Math.min(0.9, nl));
        const rgb = hslToRgb(nh, Math.max(0, Math.min(1, ns)), nl);
        d[i] = rgb[0];
        d[i + 1] = rgb[1];
        d[i + 2] = rgb[2];
      }
      g.putImageData(data, 0, 0);
    }
    cache.set(key, canvas);
    return canvas;
  }

  function shadow(ctx, x, y, w) {
    ctx.fillStyle = 'rgba(8,12,16,0.45)';
    ctx.fillRect((x + w * 0.28) | 0, (y + w - 3) | 0, (w * 0.44) | 0, 2);
  }

  function drawHero(ctx, dir, x, y, frame) {
    if (!images.hero) return;
    const row = HERO_ROW[dir] != null ? HERO_ROW[dir] : 3;
    const cols = 4;
    const cellW = (images.hero.width / cols) | 0;
    const cellH = (images.hero.height / cols) | 0;
    const col = Math.max(0, Math.min(cols - 1, frame | 0));
    const dx = (x + Math.round((32 - cellW) / 2)) | 0;
    const dy = (y + 32 - cellH) | 0;
    ctx.fillStyle = 'rgba(8,12,16,0.45)';
    ctx.fillRect((x + 9) | 0, (y + 29) | 0, 14, 2);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      images.hero,
      col * cellW, row * cellH, cellW, cellH,
      dx, dy, cellW, cellH
    );
  }

  function drawNpc(ctx, sprite, x, y, dir, frame, variant) {
    if (!images.npc) return;
    const tint = NPC_TINT[sprite];
    const index = tint ? tint.i : (NPC_INDEX[sprite] != null ? NPC_INDEX[sprite] : 0);
    const back = dir === 'up';
    const img = back ? images.back : images.npc;
    if (!img) return;
    const sx = (index % 4) * 32;
    const sy = ((index / 4) | 0) * 32;
    const delta = (((variant >>> 0) % 5) - 2) * 8;
    const spec = {};
    if (tint) {
      spec.hue = tint.hue;
      spec.sat = tint.sat;
      spec.body = !!tint.body;
      spec.skin = true;
    }
    if (delta && !back) {
      spec.delta = (spec.delta || 0) + delta;
      spec.skin = true;
    }
    const useSpec = spec.hue != null || spec.delta ? spec : null;
    const bob = frame ? -1 : 0;
    shadow(ctx, x, y, 32);
    ctx.imageSmoothingEnabled = false;
    const flip = dir === 'left';
    const dx = x | 0, dy = (y | 0) + bob;
    if (!useSpec && !flip) {
      ctx.drawImage(img, sx, sy, 32, 32, dx, dy, 32, 32);
      return;
    }
    const canvas = painted(img, sx, sy, 32, useSpec, false);
    if (!flip) ctx.drawImage(canvas, dx, dy);
    else {
      ctx.save();
      ctx.translate(dx + 32, dy);
      ctx.scale(-1, 1);
      ctx.drawImage(canvas, 0, 0);
      ctx.restore();
    }
  }

  function monSpec(mon) {
    if (mon && mon.name && String(mon.name).indexOf('UNBOUND') >= 0) return MON.unbound;
    return MON[(mon && mon.id) || 'puddlekin'] || MON.puddlekin;
  }

  function drawMonster(ctx, mon, x, y, pose) {
    const p = (pose && typeof pose === 'object') ? pose : { bob: !pose };
    const spec = monSpec(mon || {});
    const boss = !!(mon && mon.boss);
    const size = boss ? 96 : 64;
    const img = boss ? images.boss : images.mon;
    if (!img) return;
    const sx = (spec.i % 4) * size;
    const sy = ((spec.i / 4) | 0) * size;
    const paint = spec.hue != null || spec.sat != null || spec.lift || p.flash;
    const frame = paint ? painted(img, sx, sy, size, paint && !p.flash ? spec : null, !!p.flash) : null;
    const ground = boss ? size : 90;
    // A boss fills the cell, so it sits to the right of its name.
    const dx = boss ? (192 - size - 2) : ((192 - size) >> 1);
    const dy = ground - size + (p.bob ? (boss ? -3 : -2) : 0);
    void x;
    void y;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(dx + size * 0.22, ground - 3, size * 0.56, 3);
    if (frame) ctx.drawImage(frame, dx, dy);
    else ctx.drawImage(img, sx, sy, size, size, dx, dy, size, size);
  }

  gfx.drawHero = drawHero;
  gfx.drawNpc = drawNpc;
  gfx.drawMonster = drawMonster;
  LH.sheets = { monsters: MON, npcIndex: NPC_INDEX };
})();
