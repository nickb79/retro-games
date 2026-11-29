/* Lantern Heir — explore, talk, battle, save. */
(function () {
  const LH = window.LH;
  const gfx = LH.gfx;
  const T = LH.T;
  const SAVE_KEY = 'lantern-heir-save-v3';
  const SET_KEY = 'lantern-heir-settings-v1';
  const UIW = 192, UIH = 224;
  const TILE = 32, VW = UIW * 2, VH = UIH * 2;

  const canvas = document.getElementById('c');
  canvas.width = VW;
  canvas.height = VH;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  let settings = loadSettings();
  let state = null;
  let map = null;
  let mode = 'title';
  let titleCur = 0;
  let name = 'ALDER';
  let nameRow = 3, nameCol = 6;
  let menu = null;
  let battle = null;
  let box = { active: false, lines: [], i: 0, shown: 0, ready: false, onDone: null };
  let moveT = 0;
  let hop = 0;
  let walkT = 0;
  let step = null;
  let bumped = null;
  let encCd = 0;
  let warpLock = false;
  let toast = '';
  let toastT = 0;
  let fade = 0;
  let chestFx = null;
  let repT = 0;
  let anim = 0;
  let lastTs = 0;
  const held = { up: false, down: false, left: false, right: false, a: false, b: false };
  const edges = { up: false, down: false, left: false, right: false, a: false, b: false };
  let lastDir = 'down';

  const NAME_ROWS = [
    ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'],
    ['I', 'J', 'K', 'L', 'M', 'N', 'O', 'P'],
    ['Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X'],
    ['Y', 'Z', '-', "'", '.', 'DEL', 'OK']
  ];

  const WIN_LINES = {
    dewcap: 'THE DEWLAMP IS YOURS.',
    mirewarden: 'YOU TAKE THE CLIMBING HOOKS.',
    drownedcantor: 'THE SUN LENS CATCHES.',
    gravemarch: 'THE STONE LAMP IS YOURS.',
    gullking: 'YOU RECOVER THE HARBOR BELL.',
    brinesovereign: 'THE TIDE LAMP IS YOURS.',
    ashseraph: 'THE EMBER LAMP AND A SHARD.',
    palewarden: 'THE FROST LAMP IS YOURS.',
    cindersaint: 'DAWNBRAND COMES FREE.',
    ridgewyrm: 'THE RIDGE WYRM STILLS.',
    sovereign: 'THE SPIRE GOES QUIET.'
  };

  function spd() { return settings.speed || 1; }

  function loadSettings() {
    try {
      const s = JSON.parse(localStorage.getItem(SET_KEY) || 'null');
      if (s && s.speed) return { speed: s.speed, fast: !!s.fast, mute: !!s.mute };
    } catch (e) { /* ignore */ }
    return { speed: 1, fast: false, mute: false };
  }
  function saveSettings() {
    try { localStorage.setItem(SET_KEY, JSON.stringify(settings)); } catch (e) { /* ignore */ }
    const tag = document.getElementById('speedtag');
    if (tag) tag.textContent = settings.speed + '×';
    const mute = document.getElementById('btn-mute');
    if (mute) mute.textContent = settings.mute ? '×' : '♪';
    LH.audio.setMute(settings.mute);
    LH.audio.setSpeed(settings.speed);
  }

  function freshState(heroName) {
    const st = LH.START;
    return {
      v: 3,
      name: heroName,
      map: st.map,
      x: st.x,
      y: st.y,
      dir: 'up',
      level: 1,
      xp: 0,
      gold: 0,
      hp: 22,
      mp: 0,
      bonusHp: 0,
      weapon: 'stick',
      armor: 'cloth',
      shield: null,
      accessory: null,
      items: {},
      flags: {},
      opened: {},
      found: { firstkeep: 1 },
      seen: '',
      wx: LH.PLACES.castle[0],
      wy: LH.PLACES.castle[1] + 1,
      playMs: 0,
      steps: 0,
      poison: false,
      checkpoint: { map: st.map, x: st.x, y: st.y }
    };
  }

  function recompute() {
    const g = LH.growth(state.level);
    const w = LH.ITEMS[state.weapon] || {};
    const a = LH.ITEMS[state.armor] || {};
    const sh = LH.ITEMS[state.shield] || {};
    const ac = LH.ITEMS[state.accessory] || {};
    state.maxHp = g.hp + (state.bonusHp || 0) + (ac.hp || 0);
    state.maxMp = g.mp + (ac.mp || 0);
    state.atk = g.atk + (w.atk || 0) + (ac.atk || 0);
    state.def = g.def + (a.def || 0) + (sh.def || 0) + (ac.def || 0);
    state.agi = g.agi + (ac.agi || 0);
    state.wis = g.wis + (ac.wis || 0);
    state.luck = 5 + (ac.luck || 0);
    if (state.hp > state.maxHp) state.hp = state.maxHp;
    if (state.mp > state.maxMp) state.mp = state.maxMp;
  }

  let seenBits = null;

  function seenLen() {
    const w = LH.WORLD.w, h = LH.WORLD.h;
    return (w * h + 7) >> 3;
  }
  function ensureSeen() {
    const n = seenLen();
    if (!seenBits || seenBits.length !== n) seenBits = new Uint8Array(n);
  }
  function seenIndex(x, y) {
    return y * LH.WORLD.w + x;
  }
  function isSeen(x, y) {
    if (!seenBits) return false;
    if (x < 0 || y < 0 || x >= LH.WORLD.w || y >= LH.WORLD.h) return false;
    const i = seenIndex(x, y);
    return (seenBits[i >> 3] & (1 << (i & 7))) !== 0;
  }
  function revealAround(x, y) {
    ensureSeen();
    const R = 6;
    const w = LH.WORLD.w, h = LH.WORLD.h;
    for (let dy = -R; dy <= R; dy++) {
      for (let dx = -R; dx <= R; dx++) {
        if (dx * dx + dy * dy > R * R) continue;
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        const i = seenIndex(xx, yy);
        seenBits[i >> 3] |= 1 << (i & 7);
      }
    }
    if (state && LH.maps && LH.maps.world) {
      state.found = state.found || {};
      const lms = LH.maps.world.landmarks || [];
      for (let i = 0; i < lms.length; i++) {
        const lm = lms[i];
        if (Math.abs(lm.x - x) <= R && Math.abs(lm.y - y) <= R) state.found[lm.id] = 1;
      }
    }
  }
  function packSeen() {
    if (!seenBits) return '';
    let out = '';
    const chunk = 0x8000;
    for (let i = 0; i < seenBits.length; i += chunk) {
      const sub = seenBits.subarray(i, Math.min(seenBits.length, i + chunk));
      let bin = '';
      for (let j = 0; j < sub.length; j++) bin += String.fromCharCode(sub[j]);
      out += btoa(bin);
      if (i + chunk < seenBits.length) out += '.';
    }
    return out;
  }
  function decodeSeen(text) {
    ensureSeen();
    seenBits.fill(0);
    if (!text || typeof text !== 'string') return;
    const parts = text.split('.');
    let at = 0;
    for (let p = 0; p < parts.length; p++) {
      let bin = '';
      try { bin = atob(parts[p]); } catch (e) { return; }
      for (let j = 0; j < bin.length && at < seenBits.length; j++, at++) {
        seenBits[at] = bin.charCodeAt(j);
      }
    }
  }
  function hasChart() {
    return !!(state && LH.owned(state, 'chart'));
  }

  function saveGame() {
    if (!state) return;
    if (seenBits) state.seen = packSeen();
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }
  function eraseSave() {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
  }
  function hasSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const o = JSON.parse(raw);
      return !!(o && o.v === 3);
    } catch (e) { return false; }
  }
  function loadGame() {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!raw || raw.v !== 3) {
      mode = 'title';
      say(['THAT SAVE IS FROM AN OLDER LAND.']);
      return;
    }
    state = raw;
    state.found = state.found || {};
    decodeSeen(state.seen);
    recompute();
    mode = 'explore';
    enterMap(state.map, state.x, state.y, true);
    if (mode === 'explore') LH.audio.music((map && map.music) || 'field');
  }

  function gainGold(n) {
    if (settings.fast) n = Math.floor(n * LH.BALANCE.fastGold);
    state.gold = Math.max(0, Math.min(999999, state.gold + n));
  }

  function grantXp(n) {
    const ups = [];
    if (settings.fast) n = Math.floor(n * LH.BALANCE.fastXp);
    if (state.level >= LH.BALANCE.levelCap) return ups;
    state.xp += n;
    while (state.level < LH.BALANCE.levelCap && state.xp >= LH.xpToNext(state.level)) {
      state.xp -= LH.xpToNext(state.level);
      const prev = state.maxHp;
      const prevMp = state.maxMp;
      state.level++;
      recompute();
      state.hp += Math.max(0, state.maxHp - prev);
      state.mp += Math.max(0, state.maxMp - prevMp);
      ups.push(state.level);
    }
    if (state.level >= LH.BALANCE.levelCap) state.xp = 0;
    return ups;
  }

  function give(id, qty) {
    qty = qty || 1;
    const it = LH.ITEMS[id];
    if (!it) return false;
    if (it.unique && LH.owned(state, id)) return false;
    const have = state.items[id] || 0;
    if (have + qty > 20) return false;
    state.items[id] = have + qty;
    return true;
  }

  function wrap(text) {
    const words = String(text).split(' ');
    const lines = [];
    let cur = '';
    words.forEach(w => {
      const n = cur ? cur + ' ' + w : w;
      if (n.length > 28 && cur) { lines.push(cur); cur = w; }
      else cur = n;
    });
    if (cur) lines.push(cur);
    return lines.length ? lines : [''];
  }

  function say(lines, onDone) {
    const flat = [];
    (lines || []).forEach(l => wrap(l).forEach(w => flat.push(w)));
    box.lines = flat.length ? flat : ['...'];
    box.i = 0;
    box.shown = 0;
    box.ready = false;
    box.onDone = onDone || null;
    box.holdJingle = LH.audio.jingling();
    box.active = true;
  }

  function updateBox(dt, advance) {
    if (!box.active) return;
    const line = box.lines[box.i];
    const cps = LH.BALANCE.textCps * spd();
    if (box.shown < line.length) {
      box.shown += cps * dt;
      if (advance) box.shown = line.length;
      return;
    }
    if (!box.ready) {
      box.ready = true;
      box.wait = LH.BALANCE.msgHold / spd();
    }
    if (box.holdJingle && LH.audio.jingling()) return;
    box.wait -= dt;
    if (advance || box.wait <= 0) {
      box.i++;
      box.shown = 0;
      box.ready = false;
      if (box.i >= box.lines.length) {
        box.active = false;
        const cb = box.onDone;
        box.onDone = null;
        if (cb) cb();
      }
    }
  }

  function enterMap(id, x, y, quiet) {
    map = LH.maps[id];
    if (!map) { say(['LOST: ' + id]); return; }
    state.map = id;
    state.x = x;
    state.y = y;
    state.light = false;
    encCd = 5;
    warpLock = true;
    step = null;
    fade = 1;
    state.found = state.found || {};
    state.found[map.dungeon || id] = 1;
    if (id === 'world') {
      state.wx = x;
      state.wy = y;
      revealAround(x, y);
    }
    if (!quiet) {
      toast = map.floorLabel || map.name;
      toastT = 1.6;
      LH.audio.music(map.music || 'field');
    }
    ensureStanding();
    if (id === 'world' && !state.flags.tutorial) {
      state.flags.tutorial = true;
      saveGame();
      startBattle('puddlekin');
      return;
    }
    saveGame();
  }

  function ensureStanding() {
    if (!map || !state) return;
    if (LH.walkable(map, state.x, state.y, state)) return;
    const spot = map.stairsUp || map.enter;
    if (spot && LH.walkable(map, spot.x, spot.y, state)) {
      state.x = spot.x;
      state.y = spot.y;
      return;
    }
    for (let y = 0; y < map.h; y++) {
      for (let x = 0; x < map.w; x++) {
        if (LH.walkable(map, x, y, state)) { state.x = x; state.y = y; return; }
      }
    }
  }

  function blocked(x, y) {
    if (!map || x < 0 || y < 0 || x >= map.w || y >= map.h) return true;
    if (!LH.passable(map.tiles[y * map.w + x], state)) return true;
    if ((map.blocks || []).some(b => b.x === x && b.y === y && !state.flags[b.flag])) return true;
    if (map.npcs.some(n => n.x === x && n.y === y)) return true;
    if (map.chests.some(c => c.x === x && c.y === y)) return true;
    if (map.signs.some(s => s.x === x && s.y === y)) return true;
    return false;
  }
  function ahead(x, y, dir) {
    if (dir === 'up') return [x, y - 1];
    if (dir === 'down') return [x, y + 1];
    if (dir === 'left') return [x - 1, y];
    return [x + 1, y];
  }
  function warpAt(x, y) {
    return (map.warps || []).find(w => w.x === x && w.y === y) || null;
  }
  function triggerAt(x, y) {
    return (map.triggers || []).find(t => t.x === x && t.y === y) || null;
  }

  function tryMove(dir) {
    state.dir = dir;
    const nx = dir === 'left' ? state.x - 1 : dir === 'right' ? state.x + 1 : state.x;
    const ny = dir === 'up' ? state.y - 1 : dir === 'down' ? state.y + 1 : state.y;
    if (blocked(nx, ny)) {
      if (bumped !== dir) {
        bumped = dir;
        const b = (map.blocks || []).find(bl => bl.x === nx && bl.y === ny && !state.flags[bl.flag]);
        if (b && b.deny) say([b.deny]);
        else LH.audio.sfx('cancel');
      }
      return 'block';
    }
    bumped = null;
    const w = warpAt(nx, ny);
    state.x = nx;
    state.y = ny;
    state.steps = (state.steps || 0) + 1;
    if (map.id === 'world') {
      state.wx = nx;
      state.wy = ny;
      revealAround(nx, ny);
    }
    hop = 1;
    if (state.poison && state.steps % LH.BALANCE.poisonEvery === 0) {
      state.hp -= Math.max(1, Math.round(state.maxHp * 0.05));
      if (state.hp <= 0) { die(); return; }
    }
    const lily = (map.pickups || []).find(p => p.kind === 'lily' && p.x === nx && p.y === ny);
    if (lily && !state.opened[lily.id]) {
      state.opened[lily.id] = true;
      state.items.lily = (state.items.lily || 0) + 1;
      LH.audio.jingle('item');
      say(['YOU PICK A MARSH LILY.']);
      saveGame();
      return 'move';
    }
    const trig = triggerAt(nx, ny);
    if (trig && !state.flags[trig.flag]) {
      startBattle(trig.boss);
      return 'move';
    }
    const plate = (map.plates || []).find(p => p.x === state.x && p.y === state.y);
    if (plate && !state.flags[plate.flag]) {
      state.flags[plate.flag] = true;
      say(['A SWITCH CLICKS.']);
      saveGame();
      return 'move';
    }
    if (w) {
      if (!warpLock) {
        warpLock = true;
        enterMap(w.to, w.tx, w.ty);
        return 'warp';
      }
    } else warpLock = false;
    if (encCd > 0) encCd--;
    else rollEncounter();
    if (state.steps % 3 === 0) saveGame();
    return 'move';
  }

  function rollEncounter() {
    let rate = 0;
    let table = null;
    if (map.encRate) {
      rate = map.encRate;
      table = map.encTable;
    } else if (map.id === 'world') {
      const ter = map.tiles[state.y * map.w + state.x];
      const info = LH.TERRAIN[ter] || {};
      rate = info.enc || 0;
      if (ter === T.ROAD) table = 'scaled';
      else if (map.region) table = map.regionNames[map.region[state.y * map.w + state.x]] || 'vale';
    }
    if (!rate || !table || Math.random() >= rate) return;
    let id;
    if (table === 'scaled') {
      const pool = Object.keys(LH.MONSTERS).filter(k => {
        const m = LH.MONSTERS[k];
        return !m.boss && m.lv >= state.level - 2 && m.lv <= state.level + 1;
      });
      id = pool.length ? pool[(Math.random() * pool.length) | 0] : 'puddlekin';
    } else {
      const list = LH.ENCOUNTERS[table] || LH.ENCOUNTERS.vale;
      id = list[(Math.random() * list.length) | 0];
    }
    encCd = LH.BALANCE.encMinSteps;
    startBattle(id);
  }

  function interact() {
    const spots = [ahead(state.x, state.y, state.dir), [state.x, state.y]];
    for (let s = 0; s < spots.length; s++) {
      const x = spots[s][0], y = spots[s][1];
      const npc = map.npcs.find(n => n.x === x && n.y === y);
      if (npc) { talkNpc(npc); return; }
      const chest = map.chests.find(c => c.x === x && c.y === y);
      if (chest) { openChest(chest); return; }
      const sign = map.signs.find(sg => sg.x === x && sg.y === y);
      if (sign) { say([sign.text]); return; }
      const f = (map.pickups || []).find(p => p.kind === 'fountain' && p.x === x && p.y === y);
      if (f) { drink(f); return; }
    }
    LH.audio.sfx('cancel');
  }

  function cloneCarry(s) {
    return {
      gold: s.gold,
      items: Object.assign({}, s.items),
      flags: Object.assign({}, s.flags),
      weapon: s.weapon, armor: s.armor, shield: s.shield, accessory: s.accessory,
      name: s.name, level: s.level
    };
  }

  function gainedKeyOrItem(before, after) {
    const keys = ['lampDew', 'lampStone', 'lampTide', 'lampEmber', 'lampFrost', 'hooks', 'lens', 'chapelKey', 'bell', 'ferry', 'bridgeFixed', 'cloak', 'nightPass'];
    for (let i = 0; i < keys.length; i++) {
      if (!before.flags[keys[i]] && after.flags[keys[i]]) return 'item';
    }
    const ids = Object.keys(after.items || {});
    for (let i = 0; i < ids.length; i++) {
      if ((after.items[ids[i]] || 0) > ((before.items || {})[ids[i]] || 0)) return 'item';
    }
    if ((after.gold || 0) > (before.gold || 0)) return 'gold';
    return '';
  }

  function talkNpc(npc) {
    const fn = LH.talkers[npc.ref];
    if (!fn) { say(['...']); return; }
    const res = fn(state);
    const goldBefore = state.gold;
    let gift = '';
    if (res.apply) {
      const fake = cloneCarry(state);
      try { res.apply(fake); gift = gainedKeyOrItem(state, fake); } catch (e) { gift = ''; }
    }
    if (gift === 'item') LH.audio.jingle('item');
    say(res.lines, () => {
      if (res.apply) res.apply(state);
      if (gift === 'gold') LH.audio.sfx('buy');
      const delta = state.gold - goldBefore;
      if (settings.fast && delta > 0) gainGold(Math.floor(delta * (LH.BALANCE.fastGold - 1)));
      recompute();
      saveGame();
      if (res.shop) openShop(res.shop);
      else if (res.yes) openChoice(res.yes);
    });
  }

  function openChest(c) {
    if (state.opened[c.id]) { say(['EMPTY.']); return; }
    if (c.givesFlag) {
      state.opened[c.id] = true;
      state.flags[c.givesFlag] = true;
      chestFx = { id: c.id, t: 0 };
      LH.audio.jingle('item');
      say(['A KEY TURNS. THE WAY IS OPEN.']);
      saveGame();
      return;
    }
    if (c.item) {
      if (!give(c.item, c.qty || 1)) {
        if (LH.ITEMS[c.item] && LH.ITEMS[c.item].unique && LH.owned(state, c.item)) {
          state.opened[c.id] = true;
          say(['YOU ALREADY HOLD ' + LH.ITEMS[c.item].name + '.']);
          saveGame();
        } else say(['YOUR PACK IS FULL.']);
        return;
      }
    }
    state.opened[c.id] = true;
    if (c.gold) gainGold(c.gold);
    chestFx = { id: c.id, t: 0 };
    LH.audio.jingle('item');
    const bits = [];
    if (c.item) bits.push(LH.ITEMS[c.item].name);
    if (c.gold) bits.push(c.gold + ' GOLD');
    const lines = ['FOUND ' + (bits.join(' AND ') || 'DUST') + '.'];
    if (c.note) lines.push(c.note);
    say(lines);
    saveGame();
  }

  function drink(p) {
    if (state.opened[p.id]) { say(['THE SPRING IS STILL.']); return; }
    state.opened[p.id] = true;
    state.bonusHp = (state.bonusHp || 0) + 8;
    recompute();
    state.hp = state.maxHp;
    state.mp = state.maxMp;
    state.poison = false;
    LH.audio.sfx('heal');
    say(['YOU DRINK. VITALITY RISES.']);
    saveGame();
  }

  function openChoice(yes) {
    menu = {
      kind: 'choice',
      items: [{ id: 'yes', label: 'YES' }, { id: 'no', label: 'NO' }],
      cursor: 0,
      yes
    };
    mode = 'menu';
  }

  function doYes(yes) {
    mode = 'explore';
    menu = null;
    if (yes.inn != null) {
      const cost = yes.inn;
      if (state.gold < cost) { say(['NOT ENOUGH COIN.']); return; }
      state.gold -= cost;
      state.hp = state.maxHp;
      state.mp = state.maxMp;
      state.poison = false;
      state.checkpoint = { map: state.map, x: state.x, y: state.y };
      LH.audio.sfx('inn');
      say(['YOU WAKE RESTED.']);
      saveGame();
      return;
    }
    if (yes.warp) {
      const dest = LH.maps[yes.warp];
      if (dest) enterMap(yes.warp, dest.stairsUpLand.x, dest.stairsUpLand.y);
    }
  }

  function openShop(id) {
    const shop = LH.SHOPS[id];
    menu = { kind: 'shop', shop, tab: 'buy', cursor: 0 };
    mode = 'menu';
  }

  function gearDelta(it) {
    if (!it) return null;
    if (it.slot === 'weapon') {
      const cur = (LH.ITEMS[state.weapon] || {}).atk || 0;
      return { stat: 'ATK', d: (it.atk || 0) - cur };
    }
    if (it.slot === 'armor' || it.slot === 'shield') {
      const curId = it.slot === 'armor' ? state.armor : state.shield;
      const cur = (LH.ITEMS[curId] || {}).def || 0;
      return { stat: 'DEF', d: (it.def || 0) - cur };
    }
    return null;
  }
  function isEquipped(id) {
    return state.weapon === id || state.armor === id || state.shield === id || state.accessory === id;
  }
  function equippedLines() {
    const name = (slot) => {
      const it = LH.ITEMS[state[slot]];
      return it ? it.name : 'NONE';
    };
    return [
      'WPN ' + name('weapon'),
      'ARM ' + name('armor'),
      'SHD ' + name('shield'),
      'RNG ' + name('accessory')
    ];
  }

  function shopList() {
    if (!menu || menu.kind !== 'shop') return [];
    if (menu.tab === 'buy') {
      return menu.shop.items.map(id => {
        const it = LH.ITEMS[id];
        return { id, label: it.name, price: it.price, item: it };
      });
    }
    const list = [];
    Object.keys(state.items).forEach(id => {
      const it = LH.ITEMS[id];
      if (!it || !it.price || state.items[id] <= 0) return;
      if (it.slot === 'quest') return;
      if (state.weapon === id || state.armor === id || state.shield === id || state.accessory === id) return;
      list.push({ id, label: it.name, price: Math.floor(it.price / 2), qty: state.items[id], item: it });
    });
    return list;
  }

  function buyItem(it) {
    if (it.unique && LH.owned(state, it.id)) { say(['YOU HAVE ONE.']); return; }
    if (state.gold < it.price) { say(['NOT ENOUGH COIN.']); return; }
    if ((state.items[it.id] || 0) >= 20) { say(['YOUR PACK IS FULL.']); return; }
    state.gold -= it.price;
    state.items[it.id] = (state.items[it.id] || 0) + 1;
    LH.audio.sfx('buy');
    saveGame();
    if (it.slot === 'weapon' || it.slot === 'armor' || it.slot === 'shield' || it.slot === 'accessory') {
      say(['BOUGHT ' + it.name + '.', 'EQUIP IT?'], () => openChoice({ equip: it.id }));
    }
  }

  function sellItem(row) {
    const it = LH.ITEMS[row.id];
    if (!it || it.slot === 'quest' || !it.price) return;
    const have = state.items[row.id] || 0;
    if (have <= 0) return;
    state.items[row.id] = have - 1;
    if (state.items[row.id] <= 0) delete state.items[row.id];
    state.gold = Math.min(999999, state.gold + Math.floor((LH.ITEMS[row.id].price || 0) / 2));
    LH.audio.sfx('menu');
    saveGame();
  }

  function equipId(id) {
    const it = LH.ITEMS[id];
    if (!it) return;
    const slot = it.slot;
    if (slot !== 'weapon' && slot !== 'armor' && slot !== 'shield' && slot !== 'accessory') return;
    if ((state.items[id] || 0) <= 0 && state[slot] !== id) return;
    const prev = state[slot];
    if (prev && prev !== id) state.items[prev] = (state.items[prev] || 0) + 1;
    if (state[slot] !== id) {
      state.items[id] = (state.items[id] || 1) - 1;
      if (state.items[id] <= 0) delete state.items[id];
    }
    state[slot] = id;
    recompute();
    saveGame();
  }

  function openFieldMenu() {
    menu = {
      kind: 'field',
      cursor: 0,
      items: [
        { id: 'status', label: 'STATUS' },
        { id: 'map', label: 'MAP' },
        { id: 'spell', label: 'SPELL' },
        { id: 'item', label: 'ITEM' },
        { id: 'key', label: 'KEY' },
        { id: 'equip', label: 'EQUIP' },
        { id: 'options', label: 'OPTIONS' },
        { id: 'close', label: 'CLOSE' }
      ]
    };
    mode = 'menu';
  }

  function openOptions(back) {
    menu = { kind: 'options', cursor: 0, back: back || 'title' };
    mode = 'menu';
  }

  function optionRows() {
    return [
      { id: 'speed', label: 'SPEED ' + settings.speed + 'X' },
      { id: 'fast', label: 'FAST GROWTH ' + (settings.fast ? 'ON' : 'OFF') },
      { id: 'mute', label: 'SOUND ' + (settings.mute ? 'OFF' : 'ON') },
      { id: 'close', label: 'CLOSE' }
    ];
  }

  function cycleSpeed(dir) {
    const opts = [1, 2, 4, 8];
    let i = opts.indexOf(settings.speed);
    if (i < 0) i = 0;
    i = (i + dir + opts.length) % opts.length;
    settings.speed = opts[i];
    saveSettings();
    LH.audio.sfx('menu');
  }

  function learnedSpells() {
    return LH.SPELLS.filter(s => s.lv <= state.level);
  }

  function castField(sp) {
    if (state.mp < sp.mp) { say(['NOT ENOUGH MP.']); return; }
    if (sp.kind === 'heal') {
      state.mp -= sp.mp;
      const n = Math.min(state.maxHp - state.hp, sp.power + state.wis);
      state.hp += n;
      LH.audio.sfx('heal');
      say(['MEND RESTORES ' + n + '.']);
    } else if (sp.kind === 'cure') {
      state.mp -= sp.mp;
      state.poison = false;
      say(['THE POISON LEAVES.']);
    } else if (sp.kind === 'light') {
      state.mp -= sp.mp;
      state.light = true;
      say(['THE DARK RECEDES.']);
    } else if (sp.kind === 'waygate') {
      if (!map.return && !map.dungeon) { say(['NOTHING HAPPENS.']); return; }
      state.mp -= sp.mp;
      const dest = map.return;
      if (dest) enterMap(dest.map, dest.x, dest.y);
      else say(['NOTHING HAPPENS.']);
    } else say(['NOT HERE.']);
    saveGame();
  }

  function useItem(id, inBattle) {
    const it = LH.ITEMS[id];
    if (!it || (state.items[id] || 0) <= 0) return false;
    if (it.heal) {
      const n = Math.min(state.maxHp - state.hp, it.heal);
      state.hp += n;
      state.items[id]--;
      if (state.items[id] <= 0) delete state.items[id];
      LH.audio.sfx('heal');
      say([it.name + ' RESTORES ' + n + '.'], inBattle ? () => enemyTurn() : null);
      return true;
    }
    if (it.mp) {
      const n = Math.min(state.maxMp - state.mp, it.mp);
      state.mp += n;
      state.items[id]--;
      if (state.items[id] <= 0) delete state.items[id];
      say([it.name + ' RESTORES ' + n + ' MP.'], inBattle ? () => enemyTurn() : null);
      return true;
    }
    if (it.cure === 'poison') {
      state.poison = false;
      state.items[id]--;
      if (state.items[id] <= 0) delete state.items[id];
      say(['THE POISON CLEARS.'], inBattle ? () => enemyTurn() : null);
      return true;
    }
    if (it.cure === 'sleep' && inBattle) {
      battle.psleep = 0;
      state.items[id]--;
      if (state.items[id] <= 0) delete state.items[id];
      say(['YOU SHAKE AWAKE.'], () => enemyTurn());
      return true;
    }
    if (it.light && !inBattle) {
      state.light = true;
      state.items[id]--;
      if (state.items[id] <= 0) delete state.items[id];
      say(['THE TORCH CATCHES.']);
      return true;
    }
    if (it.flee && inBattle) {
      state.items[id]--;
      if (state.items[id] <= 0) delete state.items[id];
      if (battle.boss) { say(['IT WILL NOT LET YOU GO.'], () => enemyTurn()); }
      else { say(['YOU SLIP AWAY.'], () => endBattle(false)); }
      return true;
    }
    say(['NOT NOW.']);
    return false;
  }

  function usableItems(inBattle) {
    return Object.keys(state.items).filter(id => {
      const it = LH.ITEMS[id];
      if (!it || it.slot === 'quest') return false;
      if (it.heal || it.mp || it.cure || it.flee || it.light) return (state.items[id] || 0) > 0;
      return false;
    });
  }

  /* ---------- battle ---------- */
  function phys(atk, def) {
    const raw = atk * 1.12 - def * 0.5;
    const roll = 0.88 + Math.random() * 0.24;
    let d = Math.max(1, Math.round(raw * roll));
    if (Math.random() < 0.04 + (state.luck || 0) * 0.002) d = Math.round(d * 1.6);
    return d;
  }

  function startBattle(id) {
    const proto = LH.MONSTERS[id];
    if (!proto) return;
    battle = {
      id,
      name: proto.name,
      hp: proto.hp,
      maxHp: proto.hp,
      atk: proto.atk,
      def: proto.def,
      agi: proto.agi,
      res: proto.res || 0,
      kind: proto.kind,
      hue: proto.hue,
      boss: !!proto.boss,
      family: proto.family || '',
      spells: proto.spells || [],
      poison: proto.poison || 0,
      sleep: proto.sleep || 0,
      gold: proto.gold,
      xp: proto.xp,
      drop: proto.drop || null,
      weak: proto.weak || null,
      resist: proto.resist || null,
      phase2: proto.phase2 || null,
      phased: false,
      phase: 'busy',
      cursor: 0,
      ward: 0,
      haste: 0,
      stop: 0,
      esleep: 0,
      psleep: 0
    };
    mode = 'battle';
    step = null;
    LH.audio.music(proto.boss ? 'boss' : 'battle');
    saveGame();
    say([proto.name + ' DRAWS NEAR!'], () => beginCommand());
  }

  function beginCommand() {
    if (!battle) return;
    if (battle.psleep > 0) {
      if (Math.random() < 0.45) {
        battle.psleep = 0;
        say(['YOU WAKE.'], () => { battle.phase = 'command'; battle.cursor = 0; });
      } else {
        battle.psleep--;
        say(['YOU ARE ASLEEP.'], () => enemyTurn());
      }
      return;
    }
    battle.phase = 'command';
    battle.cursor = 0;
  }

  function playerAttack() {
    battle.phase = 'busy';
    let dmg = phys(state.atk + (battle.haste ? 2 : 0), battle.def);
    if (battle.ward > 0) { /* ward is defensive */ }
    battle.hp -= dmg;
    battle.flash = 0.16;
    LH.audio.sfx('hit');
    const lines = [state.name + ' ATTACKS!', battle.name + ' TAKES ' + dmg + '.'];
    if (battle.hp <= 0) say(lines, () => winBattle());
    else say(lines, () => enemyTurn());
  }

  function elemMod(elem) {
    let m = 1;
    if (battle.weak && battle.weak[elem]) m *= battle.weak[elem];
    if (battle.resist && battle.resist[elem]) m *= battle.resist[elem];
    if (elem === 'radiant' && battle.family === 'undead' && !(battle.weak && battle.weak.radiant)) m *= 1.5;
    if (elem === 'fire' && battle.family === 'plant' && !(battle.weak && battle.weak.fire)) m *= 1.25;
    return m;
  }

  function castBattle(sp) {
    if (state.mp < sp.mp) { say(['NOT ENOUGH MP.']); battle.phase = 'command'; return; }
    state.mp -= sp.mp;
    battle.phase = 'busy';
    if (sp.kind === 'dmg') {
      const mod = elemMod(sp.elem);
      let dmg = Math.max(1, Math.round((sp.power + state.wis * 0.85 - battle.res * 0.45) * mod * (0.9 + Math.random() * 0.2)));
      battle.hp -= dmg;
      battle.flash = 0.16;
      LH.audio.sfx('spell');
      const note = mod > 1.2 ? ' IT BITES DEEP.' : mod < 0.8 ? ' THE BLOW FADES.' : '';
      const lines = [state.name + ' CASTS ' + sp.name + '!', battle.name + ' TAKES ' + dmg + '.' + note];
      if (battle.hp <= 0) say(lines, () => winBattle());
      else say(lines, () => enemyTurn());
    } else if (sp.kind === 'heal') {
      const n = sp.power >= 999 ? (state.maxHp - state.hp) : Math.min(state.maxHp - state.hp, sp.power + state.wis);
      state.hp += n;
      LH.audio.sfx('heal');
      say([sp.name + ' RESTORES ' + n + '.'], () => enemyTurn());
    } else if (sp.kind === 'cure') {
      state.poison = false;
      say(['THE POISON LEAVES.'], () => enemyTurn());
    } else if (sp.kind === 'ward') {
      battle.ward = sp.turns;
      say(['A WARD RISES.'], () => enemyTurn());
    } else if (sp.kind === 'haste') {
      battle.haste = sp.turns;
      say(['YOUR STEP KINDLES.'], () => enemyTurn());
    } else if (sp.kind === 'sleep' || sp.kind === 'stop') {
      const chance = (sp.hit || 0.5) - battle.res * 0.012 - (battle.boss ? 0.15 : 0);
      if (Math.random() < chance) {
        if (sp.kind === 'sleep') battle.esleep = 2 + ((Math.random() * 2) | 0);
        else battle.stop = 1;
        say([battle.name + (sp.kind === 'sleep' ? ' SLEEPS.' : ' STILLS.')], () => enemyTurn());
      } else say(['IT RESISTS.'], () => enemyTurn());
    } else {
      state.mp += sp.mp;
      say(['NOT IN BATTLE.']);
      battle.phase = 'command';
    }
  }

  function tryRun() {
    battle.phase = 'busy';
    if (battle.boss) { say(['NO ESCAPE.'], () => enemyTurn()); return; }
    const chance = Math.max(0.12, Math.min(0.9, 0.42 + (state.agi - battle.agi) * 0.02 + state.luck * 0.005));
    if (Math.random() < chance) say(['YOU GOT AWAY.'], () => endBattle(false));
    else say(['CUT OFF!'], () => enemyTurn());
  }

  function enemyTurn() {
    if (!battle) return;
    if (battle.hp <= 0) { winBattle(); return; }
    if (battle.phase2 && !battle.phased && battle.hp <= battle.maxHp * 0.5) {
      battle.phased = true;
      battle.name = battle.phase2.name;
      battle.atk = battle.phase2.atk;
      battle.def = battle.phase2.def;
      battle.hue = battle.phase2.hue;
      battle.hp = Math.min(battle.maxHp, battle.hp + Math.round(battle.maxHp * 0.08));
      say(['THE CLOAK SPLITS. ' + battle.name + '!'], () => enemyAct());
      return;
    }
    enemyAct();
  }

  function enemyAct() {
    if (battle.esleep > 0) {
      battle.esleep--;
      if (Math.random() < 0.35) battle.esleep = 0;
      say([battle.esleep ? battle.name + ' SLEEPS.' : battle.name + ' WAKES.'], () => {
        if (battle.esleep) beginCommand(); else enemyAct();
      });
      return;
    }
    if (battle.stop > 0) {
      battle.stop--;
      say([battle.name + ' CANNOT MOVE.'], () => beginCommand());
      return;
    }
    const lines = [];
    if (battle.poisonOn) {
      const d = Math.max(1, Math.round(battle.maxHp * 0.05));
      battle.hp -= d;
      battle.flash = 0.12;
      lines.push('POISON WORRIES ' + battle.name + ' FOR ' + d + '.');
      if (battle.hp <= 0) { say(lines, () => winBattle()); return; }
    }
    let acted = false;
    if (battle.spells.length && Math.random() < 0.38) {
      const sp = battle.spells[(Math.random() * battle.spells.length) | 0];
      if (Math.random() < (sp.p || 0.4)) {
        const def = LH.ENEMY_SPELLS[sp.id];
        if (def) {
          let dmg = Math.max(1, Math.round(def.power + battle.atk * 0.12 - state.def * 0.2));
          if (battle.ward > 0) dmg = Math.max(1, Math.floor(dmg * 0.65));
          state.hp -= dmg;
          if (def.poison && Math.random() < def.poison) state.poison = true;
          if (def.sleep && Math.random() < def.sleep) battle.psleep = 2;
          lines.push(battle.name + ' USES ' + def.name + '!');
          lines.push(state.name + ' TAKES ' + dmg + '.');
          acted = true;
          LH.audio.sfx('hurt');
        }
      }
    }
    if (!acted) {
      let dmg = phys(battle.atk, state.def + (battle.ward > 0 ? 8 : 0));
      if (battle.ward > 0) {
        dmg = Math.max(1, Math.floor(dmg * 0.72));
        battle.ward--;
      }
      state.hp -= dmg;
      if (battle.poison && Math.random() < battle.poison) state.poison = true;
      if (battle.sleep && Math.random() < battle.sleep) battle.psleep = 2;
      lines.push(battle.name + ' STRIKES!');
      lines.push(state.name + ' TAKES ' + dmg + '.');
      LH.audio.sfx('hurt');
    }
    if (state.poison) lines.push('POISON BITES.');
    if (state.hp <= 0) {
      state.hp = 0;
      say(lines, () => loseBattle());
    } else say(lines, () => {
      if (battle.haste > 0) battle.haste--;
      beginCommand();
    });
  }

  function winBattle() {
    const proto = LH.MONSTERS[battle.id];
    const xp = battle.xp;
    const gold = battle.gold;
    const lines = [battle.name + ' FALLS.'];
    if (xp || gold) {
      const xg = settings.fast ? Math.floor(xp * LH.BALANCE.fastXp) : xp;
      const gg = settings.fast ? Math.floor(gold * LH.BALANCE.fastGold) : gold;
      lines.push('GAINED ' + xg + ' XP AND ' + gg + ' GOLD.');
    }
    gainGold(gold);
    const beforeCarry = { items: Object.assign({}, state.items), flags: Object.assign({}, state.flags), gold: state.gold };
    if (battle.drop && Math.random() < battle.drop.p) {
      if (give(battle.drop.item, 1)) lines.push('FOUND ' + LH.ITEMS[battle.drop.item].name + '.');
    }
    state.flags['dead-' + battle.id] = true;
    if (proto.win) proto.win(state);
    if (WIN_LINES[battle.id]) lines.push(WIN_LINES[battle.id]);
    const got = gainedKeyOrItem(beforeCarry, state);
    if (got === 'item') LH.audio.jingle('item');
    const ups = grantXp(xp);
    ups.forEach(lv => {
      lines.push(state.name + ' REACHES LEVEL ' + lv + '!');
      LH.audio.jingle('level');
      LH.SPELLS.filter(s => s.lv === lv).forEach(s => {
        lines.push('LEARNED ' + s.name + '.');
        LH.audio.jingle('spell');
      });
    });
    recompute();
    const bossId = battle.id;
    const jingled = got === 'item' || ups.length > 0;
    say(lines, () => {
      if (!jingled) LH.audio.sfx('victory');
      if (bossId === 'sovereign') startEnding();
      else endBattle(true);
    });
  }

  function loseBattle() {
    LH.audio.sfx('die');
    battle = null;
    die();
  }

  function endBattle() {
    battle = null;
    mode = 'explore';
    encCd = LH.BALANCE.encMinSteps + 2;
    LH.audio.music(map.music || 'field');
    saveGame();
  }

  function die() {
    battle = null;
    state.gold = Math.floor(state.gold / 2);
    state.poison = false;
    recompute();
    state.hp = state.maxHp;
    state.mp = state.maxMp;
    const c = state.checkpoint || { map: LH.START.map, x: LH.START.x, y: LH.START.y };
    mode = 'explore';
    enterMap(c.map, c.x, c.y);
    say(['THE LANTERN GOES DARK.', 'YOU WAKE UNDER A FAMILIAR ROOF. HALF YOUR GOLD WAS LOST.']);
  }

  function startEnding() {
    mode = 'ending';
    state.flags.ending = true;
    battle = null;
    LH.audio.music('ending');
    say([
      'THE SPIRE INHALES. THE FIVE LAMPS ANSWER.',
      'A THIN DAWN TOUCHES DUSKREACH.',
      state.name + ', THE LANTERN HOLDS.',
      'QUEEN MAELIS IS WAITING.',
      'THE END'
    ], () => {
      recompute();
      state.hp = state.maxHp;
      state.mp = state.maxMp;
      state.poison = false;
      state.checkpoint = { map: 'firstkeep', x: LH.START.x, y: LH.START.y };
      enterMap('firstkeep', LH.START.x, LH.START.y);
      mode = 'explore';
    });
  }

  function newGame(hero) {
    state = freshState(hero.slice(0, 8) || 'ALDER');
    recompute();
    state.hp = state.maxHp;
    state.mp = state.maxMp;
    mode = 'explore';
    revealAround(state.wx, state.wy);
    enterMap(LH.START.map, LH.START.x, LH.START.y);
    const queen = map.npcs.find(n => n.ref === 'queen');
    if (queen) talkNpc(queen);
  }

  /* ---------- input ---------- */
  function press(k) {
    if (!held[k]) edges[k] = true;
    held[k] = true;
    if (k === 'up' || k === 'down' || k === 'left' || k === 'right') lastDir = k;
  }
  function release(k) { held[k] = false; }
  function takeEdges() {
    const e = {
      up: edges.up, down: edges.down, left: edges.left, right: edges.right, a: edges.a, b: edges.b
    };
    edges.up = edges.down = edges.left = edges.right = edges.a = edges.b = false;
    return e;
  }
  function dirHeld() {
    if (held[lastDir]) return lastDir;
    if (held.up) return 'up';
    if (held.down) return 'down';
    if (held.left) return 'left';
    if (held.right) return 'right';
    return null;
  }

  function bindPad(pad) {
    if (!pad) return;
    const dirs = ['up', 'down', 'left', 'right'];
    let pid = null;
    function dirAt(cx, cy) {
      const padR = pad.getBoundingClientRect();
      if (cx < padR.left - 16 || cx > padR.right + 16 || cy < padR.top - 16 || cy > padR.bottom + 16) return null;
      const buttons = pad.querySelectorAll('button');
      let best = null;
      let bestD = 999;
      for (let i = 0; i < buttons.length; i++) {
        const r = buttons[i].getBoundingClientRect();
        const x = r.left + r.width / 2;
        const y = r.top + r.height / 2;
        const d = Math.hypot(cx - x, cy - y);
        if (d < bestD) { bestD = d; best = buttons[i].dataset.k; }
      }
      return best;
    }
    function setDir(d) {
      for (let i = 0; i < dirs.length; i++) {
        if (dirs[i] !== d && held[dirs[i]]) release(dirs[i]);
      }
      if (d && !held[d]) press(d);
    }
    pad.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      pid = e.pointerId;
      try { pad.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      LH.audio.unlock();
      setDir(dirAt(e.clientX, e.clientY));
    });
    pad.addEventListener('pointermove', e => {
      if (pid !== e.pointerId) return;
      e.preventDefault();
      setDir(dirAt(e.clientX, e.clientY));
    });
    const end = e => {
      if (pid !== e.pointerId) return;
      pid = null;
      dirs.forEach(k => release(k));
    };
    pad.addEventListener('pointerup', end);
    pad.addEventListener('pointercancel', end);
  }

  function bindHold(el, key) {
    if (!el) return;
    el.addEventListener('pointerdown', e => {
      e.preventDefault();
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      LH.audio.unlock();
      press(key);
    });
    const up = e => { e.preventDefault(); release(key); };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  }

  const KEYMAP = {
    ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
    w: 'up', W: 'up', s: 'down', S: 'down', a: 'left', A: 'left', d: 'right', D: 'right',
    z: 'a', Z: 'a', Enter: 'a', x: 'b', X: 'b', Escape: 'b', Backspace: 'b'
  };
  window.addEventListener('keydown', e => {
    if ((e.key === 'm' || e.key === 'M') && mode === 'explore' && !box.active) {
      e.preventDefault();
      openWorldMap();
      return;
    }
    if ((e.key === 'm' || e.key === 'M') && mode === 'map') {
      e.preventDefault();
      mode = 'explore';
      return;
    }
    const k = KEYMAP[e.key];
    if (!k) return;
    e.preventDefault();
    if (e.repeat) return;
    LH.audio.unlock();
    press(k);
  });
  window.addEventListener('keyup', e => {
    const k = KEYMAP[e.key];
    if (k) release(k);
  });
  window.addEventListener('pointerdown', () => LH.audio.unlock());

  /* ---------- update ---------- */
  function moveCursor(listLen, edge, dt) {
    if (!menu) return;
    if (edge.up || edge.down) {
      menu.cursor = (menu.cursor + (edge.up ? -1 : 1) + listLen) % listLen;
      repT = 0.28;
      LH.audio.sfx('menu');
      return;
    }
    const d = dirHeld();
    if ((d === 'up' || d === 'down') && listLen) {
      repT -= dt;
      if (repT <= 0) {
        menu.cursor = (menu.cursor + (d === 'up' ? -1 : 1) + listLen) % listLen;
        repT = 0.14 / Math.sqrt(spd());
        LH.audio.sfx('menu');
      }
    }
  }

  function heroMoving() {
    const d = dirHeld();
    return mode === 'explore' && !box.active && !!d && bumped !== d;
  }

  function walkFrame(t) {
    const beat = Math.floor((t || 0) * LH.BALANCE.walkFps) % 4;
    if (beat === 0) return 0;
    if (beat === 2) return 2;
    return 1;
  }

  function heroPixel() {
    const frame = heroMoving() ? walkFrame(walkT) : 1;
    if (!state) return { x: 0, y: 0, frame: frame };
    if (!step) return { x: state.x * TILE, y: state.y * TILE, frame: frame };
    const u = Math.max(0, Math.min(1, step.t / step.dur));
    return {
      x: step.x0 * TILE + Math.round((step.x1 - step.x0) * TILE * u),
      y: step.y0 * TILE + Math.round((step.y1 - step.y0) * TILE * u),
      frame: frame
    };
  }

  function beginStep(dir) {
    const ox = state.x, oy = state.y, om = state.map;
    const result = tryMove(dir);
    if (result === 'block') return;
    if (result === 'move' && state.map === om && (state.x !== ox || state.y !== oy) && mode === 'explore') {
      step = {
        x0: ox, y0: oy, x1: state.x, y1: state.y,
        t: 0,
        dur: (LH.BALANCE.stepMs / 1000) / spd()
      };
    }
  }

  function updateExplore(dt, edge) {
    if (!dirHeld()) bumped = null;
    if (!step) {
      const d = dirHeld();
      if (d) beginStep(d);
    }
    if (edge.a) interact();
    else if (edge.b) openFieldMenu();
  }

  function updateTitle(edge) {
    const items = titleItems();
    if (edge.up || edge.down) {
      titleCur = (titleCur + (edge.up ? -1 : 1) + items.length) % items.length;
      LH.audio.sfx('menu');
    }
    if (edge.a) {
      const it = items[titleCur];
      if (it.id === 'new') {
        if (hasSave()) {
          menu = {
            kind: 'choice',
            prompt: 'Start over? Your saved game will be erased',
            items: [{ id: 'yes', label: 'YES' }, { id: 'no', label: 'NO' }],
            cursor: 1,
            yes: { overwrite: true }
          };
          mode = 'menu';
        } else { mode = 'name'; name = 'ALDER'; nameRow = 3; nameCol = 6; }
      } else if (it.id === 'cont' && hasSave()) {
        try { loadGame(); } catch (e) { say(['SAVE COULD NOT BE READ.']); mode = 'title'; }
      } else if (it.id === 'opt') openOptions('title');
      else LH.audio.sfx('cancel');
    }
  }

  function titleItems() {
    return [
      { id: 'new', label: 'NEW GAME' },
      { id: 'cont', label: 'CONTINUE', disabled: !hasSave() },
      { id: 'opt', label: 'OPTIONS' }
    ];
  }

  function updateName(edge) {
    const row = NAME_ROWS[nameRow];
    if (edge.left) { nameCol = (nameCol - 1 + row.length) % row.length; LH.audio.sfx('menu'); }
    if (edge.right) { nameCol = (nameCol + 1) % row.length; LH.audio.sfx('menu'); }
    if (edge.up) {
      nameRow = (nameRow + NAME_ROWS.length - 1) % NAME_ROWS.length;
      nameCol = Math.min(nameCol, NAME_ROWS[nameRow].length - 1);
      LH.audio.sfx('menu');
    }
    if (edge.down) {
      nameRow = (nameRow + 1) % NAME_ROWS.length;
      nameCol = Math.min(nameCol, NAME_ROWS[nameRow].length - 1);
      LH.audio.sfx('menu');
    }
    if (edge.a) {
      const cell = NAME_ROWS[nameRow][nameCol];
      if (cell === 'OK') {
        if (!name.length) { LH.audio.sfx('cancel'); return; }
        newGame(name);
      } else if (cell === 'DEL') name = name.slice(0, -1);
      else if (name.length < 8) name += cell;
    }
    if (edge.b) name = name.slice(0, -1);
  }

  function updateMenu(edge, dt) {
    if (!menu) { mode = 'explore'; return; }
    if (menu.kind === 'shop') {
      const list = shopList();
      if (!list.length) menu.cursor = 0;
      else if (menu.cursor >= list.length) menu.cursor = list.length - 1;
      const len = Math.max(1, list.length);
      moveCursor(len, edge, dt);
      if (edge.left || edge.right) menu.tab = menu.tab === 'buy' ? 'sell' : 'buy';
      if (edge.b) { mode = 'explore'; menu = null; return; }
      if (edge.a && list.length) {
        const row = list[menu.cursor % list.length];
        if (menu.tab === 'buy') buyItem(row.item);
        else sellItem(row);
      }
      return;
    }
    if (menu.kind === 'options') {
      const rows = optionRows();
      moveCursor(rows.length, edge, dt);
      const id = rows[menu.cursor].id;
      const nudge = edge.left || edge.right || edge.a;
      if (id === 'speed' && nudge) cycleSpeed(edge.left ? -1 : 1);
      if (nudge && id === 'fast') { settings.fast = !settings.fast; saveSettings(); LH.audio.sfx('menu'); }
      if (nudge && id === 'mute') { settings.mute = !settings.mute; saveSettings(); LH.audio.sfx('menu'); }
      if ((edge.a && id === 'close') || edge.b) {
        if (menu.back === 'title') { mode = 'title'; menu = null; }
        else { openFieldMenu(); }
      }
      return;
    }
    if (menu.kind === 'choice') {
      moveCursor(2, edge, dt);
      if (edge.b || (edge.a && menu.items[menu.cursor].id === 'no')) {
        mode = menu.yes && menu.yes.overwrite ? 'title' : 'explore';
        menu = null;
        return;
      }
      if (edge.a && menu.items[menu.cursor].id === 'yes') {
        const yes = menu.yes;
        if (yes.overwrite) {
          eraseSave();
          mode = 'name';
          name = 'ALDER';
          nameRow = 3;
          nameCol = 6;
          menu = null;
          return;
        }
        if (yes.equip) { equipId(yes.equip); mode = 'explore'; menu = null; say(['EQUIPPED.']); return; }
        doYes(yes);
      }
      return;
    }
    const items = menu.kind === 'field' ? menu.items : menu.items;
    moveCursor(items.length, edge, dt);
    if (edge.b) {
      if (menu.kind === 'field') { mode = 'explore'; menu = null; }
      else if (menu.parent) menu = menu.parent;
      else { mode = 'explore'; menu = null; }
      return;
    }
    if (!edge.a) return;
    const pick = items[menu.cursor];
    if (menu.kind === 'field') {
      if (pick.id === 'close') { mode = 'explore'; menu = null; }
      else if (pick.id === 'map') { openWorldMap(); return; }
      else if (pick.id === 'status') menu = { kind: 'status', cursor: 0, items: [{ id: 'back', label: 'CLOSE' }], parent: menu };
      else if (pick.id === 'options') openOptions('field');
      else if (pick.id === 'spell') {
        const spells = learnedSpells().filter(s => s.field);
        menu = {
          kind: 'spell',
          cursor: 0,
          parent: menu,
          items: spells.map(s => ({ id: s.id, label: s.name + ' ' + s.mp + 'MP', spell: s })).concat([{ id: 'back', label: 'BACK' }])
        };
      } else if (pick.id === 'key') {
        const list = LH.keyItemList(state);
        menu = {
          kind: 'key',
          cursor: 0,
          parent: menu,
          items: list.map(k => ({ id: k.id, label: k.name, desc: k.desc })).concat([{ id: 'back', label: 'BACK' }])
        };
      } else if (pick.id === 'item') {
        const ids = usableItems(false);
        menu = {
          kind: 'item',
          cursor: 0,
          parent: menu,
          items: ids.map(id => ({ id, label: LH.ITEMS[id].name + ' x' + state.items[id] })).concat([{ id: 'back', label: 'BACK' }])
        };
      } else if (pick.id === 'equip') {
        menu = {
          kind: 'equip',
          cursor: 0,
          parent: menu,
          items: [
            { id: 'weapon', label: 'WEAPON' },
            { id: 'armor', label: 'ARMOR' },
            { id: 'shield', label: 'SHIELD' },
            { id: 'accessory', label: 'RING' },
            { id: 'back', label: 'BACK' }
          ]
        };
      }
      return;
    }
    if (pick.id === 'back') { menu = menu.parent || null; if (!menu) mode = 'explore'; return; }
    if (menu.kind === 'key') return;
    if (menu.kind === 'spell' && pick.spell) {
      const sp = pick.spell;
      mode = 'explore';
      const parent = null;
      menu = null;
      castField(sp);
      return;
    }
    if (menu.kind === 'item' && pick.id !== 'back') {
      const id = pick.id;
      mode = 'explore';
      menu = null;
      useItem(id, false);
      saveGame();
      return;
    }
    if (menu.kind === 'equip' && pick.id !== 'back') {
      const slot = pick.id;
      const choices = Object.keys(LH.ITEMS).filter(id => {
        const it = LH.ITEMS[id];
        return it.slot === slot && ((state.items[id] || 0) > 0 || state[slot] === id);
      }).map(id => ({ id, label: (state[slot] === id ? 'E ' : '') + LH.ITEMS[id].name }));
      choices.push({ id: 'none', label: 'UNEQUIP' });
      choices.push({ id: 'back', label: 'BACK' });
      menu = { kind: 'equip-pick', slot, cursor: 0, parent: menu, items: choices };
      return;
    }
    if (menu.kind === 'equip-pick') {
      if (pick.id === 'none') {
        const slot = menu.slot;
        if (state[slot]) {
          state.items[state[slot]] = (state.items[state[slot]] || 0) + 1;
          state[slot] = null;
          recompute();
          saveGame();
        }
      } else equipId(pick.id);
      menu = menu.parent;
    }
  }

  function updateBattle(edge) {
    if (!battle || battle.phase === 'busy') return;
    if (battle.phase === 'command') {
      const cmds = ['FIGHT', 'SPELL', 'ITEM', 'RUN'];
      if (edge.up || edge.down) {
        battle.cursor = (battle.cursor + (edge.up ? -1 : 1) + cmds.length) % cmds.length;
        LH.audio.sfx('menu');
      }
      if (edge.a) {
        const cmd = cmds[battle.cursor];
        if (cmd === 'FIGHT') playerAttack();
        else if (cmd === 'RUN') tryRun();
        else if (cmd === 'SPELL') { battle.phase = 'spell'; battle.sub = 0; }
        else if (cmd === 'ITEM') { battle.phase = 'item'; battle.sub = 0; }
      }
      return;
    }
    if (battle.phase === 'spell') {
      const spells = learnedSpells().filter(s => s.kind !== 'light' && s.kind !== 'waygate');
      const len = spells.length || 1;
      if (edge.up || edge.down) battle.sub = (battle.sub + (edge.up ? -1 : 1) + len) % len;
      if (edge.b) { battle.phase = 'command'; return; }
      if (edge.a && spells.length) castBattle(spells[battle.sub]);
      return;
    }
    if (battle.phase === 'item') {
      const ids = usableItems(true);
      const len = ids.length || 1;
      if (edge.up || edge.down) battle.sub = (battle.sub + (edge.up ? -1 : 1) + len) % len;
      if (edge.b) { battle.phase = 'command'; return; }
      if (edge.a && ids.length) useItem(ids[battle.sub], true);
    }
  }

  function update(dt, edge) {
    anim += dt;
    if (chestFx) {
      chestFx.t += dt * spd();
      if (chestFx.t > 0.52) chestFx = null;
    }
    if (battle && battle.flash > 0) battle.flash = Math.max(0, battle.flash - dt);
    if (step) {
      step.t += dt;
      if (step.t >= step.dur) step = null;
    }
    if (toastT > 0) toastT -= dt;
    if (fade > 0) fade = Math.max(0, fade - dt / (LH.BALANCE.fadeMs / 1000 / spd()));
    if (state && mode !== 'title' && mode !== 'name') state.playMs = (state.playMs || 0) + dt * 1000;
    if (box.active) {
      updateBox(dt, edge.a || edge.b);
      walkT = 0;
      return;
    }
    if (mode === 'title') updateTitle(edge);
    else if (mode === 'name') updateName(edge);
    else if (mode === 'menu') updateMenu(edge, dt);
    else if (mode === 'battle') updateBattle(edge);
    else if (mode === 'explore') {
      updateExplore(dt, edge);
      updateNpcs(dt);
    } else if (mode === 'map') updateWorldMap(edge, dt);
    if (heroMoving()) walkT += dt * spd();
    else walkT = 0;
  }

  function oppositeDir(dir) {
    if (dir === 'left') return 'right';
    if (dir === 'right') return 'left';
    if (dir === 'up') return 'down';
    return 'up';
  }

  function npcBlocked(n, x, y) {
    if (!map || x < 0 || y < 0 || x >= map.w || y >= map.h) return true;
    if (!LH.passable(map.tiles[y * map.w + x], state)) return true;
    if ((map.blocks || []).some(b => b.x === x && b.y === y && !state.flags[b.flag])) return true;
    if (map.npcs.some(o => o !== n && o.x === x && o.y === y)) return true;
    if (map.chests.some(c => c.x === x && c.y === y)) return true;
    if (map.signs.some(s => s.x === x && s.y === y)) return true;
    if (state && state.x === x && state.y === y) return true;
    return false;
  }

  function npcTryStep(n, dir, dur) {
    const nx = dir === 'left' ? n.x - 1 : dir === 'right' ? n.x + 1 : n.x;
    const ny = dir === 'up' ? n.y - 1 : dir === 'down' ? n.y + 1 : n.y;
    if (Math.abs(nx - n.homeX) + Math.abs(ny - n.homeY) > n.pace) return false;
    if (npcBlocked(n, nx, ny)) return false;
    n.dir = dir;
    n.stride = { x0: n.x, y0: n.y, x1: nx, y1: ny, t: 0, dur: dur };
    n.x = nx;
    n.y = ny;
    return true;
  }

  function updateNpcs(dt) {
    if (!map) return;
    const dur = (LH.BALANCE.stepMs / 1000) / spd();
    map.npcs.forEach(n => {
      if (!n.pace) return;
      if (n.stride) {
        n.stride.t += dt;
        n.walkT = (n.walkT || 0) + dt * spd();
        if (n.stride.t >= n.stride.dur) n.stride = null;
        return;
      }
      if (npcTryStep(n, n.dir, dur) || npcTryStep(n, oppositeDir(n.dir), dur)) {
        n.walkT = (n.walkT || 0) + dt * spd();
      } else n.walkT = 0;
    });
  }

  const MAP_S = 2, MAP_OX = 0, MAP_OY = 16, MAP_TW = 96, MAP_TH = 104;
  let mapCam = { x: 0, y: 0 };
  let mapPanT = 0;

  function clampMapCam() {
    const world = LH.maps.world;
    mapCam.x = Math.max(0, Math.min(world.w - MAP_TW, mapCam.x | 0));
    mapCam.y = Math.max(0, Math.min(world.h - MAP_TH, mapCam.y | 0));
  }

  function openWorldMap() {
    if (!state || box.active || mode === 'battle' || mode === 'title' || mode === 'name') return;
    const px = state.map === 'world' ? state.x : (state.wx || 0);
    const py = state.map === 'world' ? state.y : (state.wy || 0);
    mapCam.x = px - (MAP_TW >> 1);
    mapCam.y = py - (MAP_TH >> 1);
    clampMapCam();
    mode = 'map';
    menu = null;
    step = null;
    LH.audio.sfx('menu');
  }

  function updateWorldMap(edge, dt) {
    if (edge.b) {
      mode = 'explore';
      LH.audio.sfx('cancel');
      return;
    }
    let dx = 0, dy = 0;
    if (edge.left) dx = -8;
    if (edge.right) dx = 8;
    if (edge.up) dy = -8;
    if (edge.down) dy = 8;
    mapPanT -= dt;
    const held = dirHeld();
    if (!dx && !dy && held && mapPanT <= 0) {
      if (held === 'left') dx = -4;
      else if (held === 'right') dx = 4;
      else if (held === 'up') dy = -4;
      else if (held === 'down') dy = 4;
      mapPanT = 0.04;
    }
    if (dx || dy) {
      mapCam.x += dx;
      mapCam.y += dy;
      clampMapCam();
    }
  }

  const MAP_COLOR = {
    0: '#07060a',
    1: '#217244',
    2: '#143226',
    3: '#5a6274',
    4: '#174270',
    5: '#c4a15a',
    6: '#3a4a28',
    7: '#d5e4ee',
    8: '#c4a06a',
    9: '#6a4030',
    12: '#0c2418',
    17: '#c4a06a',
    18: '#3a5a28',
    19: '#e8f4ff',
    20: '#6a6088',
    21: '#6a5080',
    22: '#8a7048',
    23: '#c4a06a',
    24: '#2a2040',
    25: '#2a241c',
    26: '#4a3058',
    27: '#2f7a44',
    28: '#a04020',
    29: '#e2c888',
    30: '#6d8448',
    31: '#3d7a88'
  };

  function drawWorldMap() {
    const world = LH.maps.world;
    const chart = hasChart();
    ctx.fillStyle = '#07060a';
    ctx.fillRect(0, 0, UIW, UIH);
    gfx.drawText(ctx, chart ? 'CHARTED' : 'MAP', 4, 4, '#f2d36a', 1);
    gfx.drawText(ctx, 'B CLOSE', 132, 4, '#a89880', 1);
    const x0 = mapCam.x | 0;
    const y0 = mapCam.y | 0;
    for (let ty = 0; ty < MAP_TH; ty++) {
      const wy = y0 + ty;
      if (wy < 0 || wy >= world.h) continue;
      for (let tx = 0; tx < MAP_TW; tx++) {
        const wx = x0 + tx;
        if (wx < 0 || wx >= world.w) continue;
        if (!chart && !isSeen(wx, wy)) continue;
        const ter = world.tiles[wy * world.w + wx];
        ctx.fillStyle = MAP_COLOR[ter] || '#217244';
        ctx.fillRect(MAP_OX + tx * MAP_S, MAP_OY + ty * MAP_S, MAP_S, MAP_S);
      }
    }
    const lms = world.landmarks || [];
    for (let i = 0; i < lms.length; i++) {
      const lm = lms[i];
      const known = chart || (state.found && state.found[lm.id]);
      if (!known) continue;
      const sx = MAP_OX + (lm.x - x0) * MAP_S;
      const sy = MAP_OY + (lm.y - y0) * MAP_S;
      if (sx < MAP_OX - 2 || sy < MAP_OY - 2 || sx > UIW || sy > UIH) continue;
      ctx.fillStyle = lm.kind === 'dungeon' ? '#e07070' : '#f2d36a';
      ctx.fillRect(sx - 1, sy - 1, 4, 4);
      ctx.fillStyle = '#1a140c';
      ctx.fillRect(sx, sy, 2, 2);
    }
    const px = state.map === 'world' ? state.x : (state.wx || 0);
    const py = state.map === 'world' ? state.y : (state.wy || 0);
    const hx = MAP_OX + (px - x0) * MAP_S;
    const hy = MAP_OY + (py - y0) * MAP_S;
    ctx.fillStyle = '#1a140c';
    ctx.fillRect(hx - 2, hy - 2, 6, 6);
    ctx.fillStyle = '#fff2a8';
    ctx.fillRect(hx - 1, hy - 1, 4, 4);
  }

  /* ---------- draw ---------- */
  function clear() {
    ctx.fillStyle = '#07060a';
    ctx.fillRect(0, 0, UIW, UIH);
  }

  function drawMap() {
    if (!map || !state) return;
    gfx.theme = map.dungeon ? map.tileset : '';
    gfx.depth = map.floor || 1;
    gfx.tileAt = (x, y) => {
      if (x < 0 || y < 0 || x >= map.w || y >= map.h) return 0;
      return map.tiles[y * map.w + x];
    };
    const hp = heroPixel();
    let camX = hp.x - (VW >> 1) + (TILE >> 1);
    let camY = hp.y - (VH >> 1) + (TILE >> 1);
    camX = Math.max(0, Math.min(map.w * TILE - VW, camX)) | 0;
    camY = Math.max(0, Math.min(map.h * TILE - VH, camY)) | 0;
    const x0 = Math.max(0, (camX / TILE) | 0);
    const y0 = Math.max(0, (camY / TILE) | 0);
    const x1 = Math.min(map.w, x0 + (VW / TILE) + 2);
    const y1 = Math.min(map.h, y0 + (VH / TILE) + 2);
    const wave = (anim * 6) | 0;
    const dark = map.dark && !state.light;
    ctx.fillStyle = '#143018';
    ctx.fillRect(0, 0, VW, VH);
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        if (dark && (Math.abs(x - state.x) + Math.abs(y - state.y) > 3)) continue;
        const ter = map.tiles[y * map.w + x];
        gfx.drawTile(ctx, ter, x * TILE - camX, y * TILE - camY, wave, state, x, y);
      }
    }
    const drawObj = (x, y, fn) => fn(x * TILE - camX, y * TILE - camY);
    (map.pickups || []).forEach(p => {
      if (p.kind === 'fountain') {
        drawObj(p.x, p.y, (px, py) => {
          ctx.fillStyle = '#3a6a88';
          ctx.fillRect(px + 6, py + 16, 20, 12);
          ctx.fillStyle = state.opened[p.id] ? '#6aa0b8' : '#9ad0e8';
          ctx.fillRect(px + 10, py + 12, 12, 8);
        });
      } else if (p.kind === 'lily' && !state.opened[p.id]) {
        drawObj(p.x, p.y, (px, py) => {
          ctx.fillStyle = '#d8e8ff';
          ctx.fillRect(px + 14, py + 8, 4, 16);
          ctx.fillStyle = '#f4f0ff';
          ctx.fillRect(px + 10, py + 6, 12, 6);
        });
      }
    });
    map.chests.forEach(c => {
      drawObj(c.x, c.y, (px, py) => {
        let fr = state.opened[c.id] ? 2 : 0;
        if (chestFx && chestFx.id === c.id) {
          const u = chestFx.t / 0.52;
          fr = u < 0.34 ? 0 : u < 0.67 ? 1 : 2;
        }
        const gleam = fr === 0 && (((anim * 2) + c.x * 3 + c.y) % 9) < 1;
        gfx.drawChest(ctx, px, py, c.tier || LH.chestTier(c), fr, gleam);
      });
    });
    (map.blocks || []).forEach(b => {
      if (state.flags[b.flag]) return;
      drawObj(b.x, b.y, (px, py) => {
        ctx.fillStyle = '#d8dee8';
        ctx.fillRect(px + 2, py + 6, 28, 4);
        ctx.fillRect(px + 2, py + 20, 28, 4);
        ctx.fillStyle = '#140c18';
        ctx.fillRect(px + 4, py + 2, 4, 28);
        ctx.fillRect(px + 14, py + 2, 4, 28);
        ctx.fillRect(px + 24, py + 2, 4, 28);
      });
    });
    (map.decor || []).forEach(d => {
      if (d.kind !== 'torch') return;
      if (dark && Math.abs(d.x - state.x) + Math.abs(d.y - state.y) > 3) return;
      drawObj(d.x, d.y, (px, py) => {
        ctx.fillStyle = '#6a4424';
        ctx.fillRect(px + 14, py + 14, 4, 12);
        ctx.fillStyle = ((anim * 8) | 0) % 2 ? '#ffd060' : '#ff8020';
        ctx.fillRect(px + 12, py + 6, 8, 8);
        ctx.fillStyle = '#fff4c8';
        ctx.fillRect(px + 14, py + 8, 4, 4);
      });
    });
    map.signs.forEach(s => {
      drawObj(s.x, s.y, (px, py) => {
        ctx.fillStyle = '#6a5030';
        ctx.fillRect(px + 14, py + 8, 4, 20);
        ctx.fillStyle = '#e6d2a4';
        ctx.fillRect(px + 6, py + 6, 20, 12);
      });
    });
    (map.markers || []).forEach(m => {
      gfx.drawSign(ctx, m.kind, m.text, m.x * TILE - camX, m.y * TILE - camY);
    });
    const ents = map.npcs.map(n => ({ y: n.y, n })).concat([{ y: hp.y / TILE, hero: true }]);
    ents.sort((a, b) => a.y - b.y);
    ents.forEach(e => {
      if (e.hero) {
        gfx.drawHero(ctx, state.dir, hp.x - camX, hp.y - camY, hp.frame);
      } else if (!dark || Math.abs(e.n.x - state.x) + Math.abs(e.n.y - state.y) <= 3) {
        let variant = e.n.x * 5 + e.n.y;
        const ref = e.n.ref || '';
        for (let i = 0; i < ref.length; i++) variant = (variant + ref.charCodeAt(i) * 13) | 0;
        let nx = e.n.x * TILE;
        let ny = e.n.y * TILE;
        let bob = 0;
        if (e.n.stride) {
          const u = Math.max(0, Math.min(1, e.n.stride.t / e.n.stride.dur));
          nx = e.n.stride.x0 * TILE + Math.round((e.n.stride.x1 - e.n.stride.x0) * TILE * u);
          ny = e.n.stride.y0 * TILE + Math.round((e.n.stride.y1 - e.n.stride.y0) * TILE * u);
          const beat = Math.floor((e.n.walkT || 0) * LH.BALANCE.walkFps) % 4;
          bob = beat === 0 || beat === 2 ? 1 : 0;
        }
        gfx.drawNpc(ctx, e.n.sprite, nx - camX, ny - camY, e.n.dir || 'down', bob, variant);
      }
    });
  }

  function hud() {
    if (!state) return;
    ctx.fillStyle = 'rgba(8,6,12,0.88)';
    ctx.fillRect(0, 0, UIW, 18);
    gfx.drawText(ctx, state.name + ' LV' + state.level, 4, 2, '#f4e6c8', 1);
    gfx.drawText(ctx, 'HP' + state.hp, 4, 10, state.hp < state.maxHp * 0.3 ? '#e07070' : '#c8e0b0', 1);
    gfx.drawText(ctx, 'MP' + state.mp, 52, 10, '#a8c8f0', 1);
    gfx.drawText(ctx, 'G' + state.gold, 100, 10, '#f2d36a', 1);
    if (state.poison) gfx.drawText(ctx, 'PSN', 150, 2, '#80c060', 1);
    if (map && map.floorLabel) gfx.drawText(ctx, map.floorLabel, 158, 2, '#f2d36a', 1);
  }

  function drawBox() {
    if (!box.active) return;
    gfx.frameRect(ctx, 4, UIH - 52, UIW - 8, 48);
    const line = box.lines[box.i] || '';
    const shown = line.slice(0, Math.floor(box.shown));
    const parts = wrap(shown);
    gfx.drawText(ctx, parts[0] || '', 10, UIH - 44, '#f4e6c8', 1);
    if (parts[1]) gfx.drawText(ctx, parts[1], 10, UIH - 34, '#f4e6c8', 1);
    if (box.ready && (Math.floor(anim * 3) % 2 === 0)) gfx.drawText(ctx, '>', UIW - 16, UIH - 18, '#f2d36a', 1);
  }

  function drawToast() {
    if (toastT > 0 && toast) {
      gfx.frameRect(ctx, 36, 28, 120, 18);
      gfx.drawText(ctx, toast, 42, 33, '#f4e6c8', 1);
    }
  }

  function menuItemsNow() {
    if (!menu) return [];
    if (menu.kind === 'options') return optionRows();
    if (menu.kind === 'shop') return shopList();
    return menu.items || [];
  }

  function drawMenuBox(title, rows, cursor, height) {
    gfx.frameRect(ctx, 16, 36, 160, height || 150);
    if (title) gfx.drawText(ctx, title, 24, 42, '#f2d36a', 1);
    const start = Math.max(0, cursor - 6);
    rows.slice(start, start + 7).forEach((r, i) => {
      const on = start + i === cursor;
      const col = r.disabled ? '#6a6058' : on ? '#f2d36a' : '#f4e6c8';
      const label = (on ? '> ' : '  ') + (r.label || r.id || '');
      gfx.drawText(ctx, label, 24, 56 + i * 12, col, 1);
    });
  }

  function drawMenu() {
    if (!menu) return;
    if (menu.kind === 'status') {
      gfx.frameRect(ctx, 6, 22, 180, 196);
      const lines = statusLines();
      lines.forEach((l, i) => gfx.drawText(ctx, l, 12, 28 + i * 10, '#f4e6c8', 1));
      return;
    }
    if (menu.kind === 'shop') {
      const rows = shopList();
      gfx.frameRect(ctx, 8, 28, 176, 168);
      gfx.drawText(ctx, menu.shop.name, 14, 34, '#f2d36a', 1);
      gfx.drawText(ctx, menu.tab === 'buy' ? 'BUY' : 'SELL', 14, 46, '#f4e6c8', 1);
      gfx.drawText(ctx, 'G' + state.gold, 100, 46, '#f2d36a', 1);
      const start = Math.max(0, menu.cursor - 5);
      rows.slice(start, start + 6).forEach((r, i) => {
        const on = start + i === menu.cursor;
        const y = 62 + i * 16;
        gfx.drawText(ctx, (on ? '>' : ' ') + r.label, 14, y, on ? '#f2d36a' : '#f4e6c8', 1);
        if (isEquipped(r.id)) gfx.drawText(ctx, 'E', 14 + 6 * (1 + r.label.length), y, '#f2d36a', 1);
        const delta = gearDelta(r.item);
        if (delta) {
          const text = (delta.d > 0 ? '+' : '') + delta.d + ' ' + delta.stat;
          const col = delta.d > 0 ? '#70d070' : delta.d < 0 ? '#e07070' : '#a89880';
          gfx.drawText(ctx, text, 14, y + 8, col, 1);
        }
        gfx.drawText(ctx, String(r.price), 140, y, '#f2d36a', 1);
      });
      if (!rows.length) gfx.drawText(ctx, 'NOTHING', 14, 70, '#f4e6c8', 1);
      gfx.drawText(ctx, 'B CLOSE  L/R TAB', 14, 176, '#a89880', 1);
      return;
    }
    if (menu.kind === 'key') {
      gfx.frameRect(ctx, 8, 22, 176, 188);
      gfx.drawText(ctx, 'KEY ITEMS', 16, 28, '#f2d36a', 1);
      const rows = menu.items || [];
      if (rows.length === 1) gfx.drawText(ctx, 'NONE YET', 16, 48, '#f4e6c8', 1);
      const start = Math.max(0, menu.cursor - 4);
      rows.slice(start, start + 6).forEach((r, i) => {
        const on = start + i === menu.cursor;
        gfx.drawText(ctx, (on ? '> ' : '  ') + r.label, 16, 44 + i * 12, on ? '#f2d36a' : '#f4e6c8', 1);
      });
      const cur = rows[menu.cursor];
      if (cur && cur.desc) {
        wrap(cur.desc).slice(0, 3).forEach((l, i) => {
          gfx.drawText(ctx, l, 16, 150 + i * 10, '#c8b89a', 1);
        });
      }
      return;
    }
    if (menu.kind === 'equip' || menu.kind === 'item' || menu.kind === 'equip-pick') {
      gfx.frameRect(ctx, 8, 22, 176, 188);
      gfx.drawText(ctx, 'EQUIPPED', 16, 28, '#f2d36a', 1);
      equippedLines().forEach((l, i) => {
        gfx.drawText(ctx, l, 16, 40 + i * 10, '#f4e6c8', 1);
      });
      const rows = menuItemsNow();
      const start = Math.max(0, (menu.cursor || 0) - 5);
      rows.slice(start, start + 6).forEach((r, i) => {
        const on = start + i === menu.cursor;
        const col = r.disabled ? '#6a6058' : on ? '#f2d36a' : '#f4e6c8';
        gfx.drawText(ctx, (on ? '> ' : '  ') + (r.label || ''), 16, 86 + i * 12, col, 1);
      });
      return;
    }
    if (menu.kind === 'choice' && menu.prompt) {
      drawPrompt(menu.prompt);
      return;
    }
    const title = menu.kind === 'options' ? 'OPTIONS' : menu.kind === 'choice' ? 'CHOOSE' : '';
    drawMenuBox(title, menuItemsNow(), menu.cursor || 0, menu.kind === 'options' ? 176 : 150);
    if (menu.kind === 'options') {
      gfx.drawText(ctx, 'A CHANGE  B CLOSE', 24, 186, '#a89880', 1);
    }
  }

  function drawPrompt(text) {
    const lines = wrap(text);
    const rows = menu.items || [];
    const h = 22 + lines.length * 12 + rows.length * 16;
    gfx.frameRect(ctx, 8, 128, 176, h);
    lines.forEach((l, i) => gfx.drawText(ctx, l, 16, 136 + i * 12, '#f4e6c8', 1));
    const y0 = 136 + lines.length * 12 + 8;
    rows.forEach((r, i) => {
      const on = i === (menu.cursor || 0);
      gfx.drawText(ctx, (on ? '> ' : '  ') + r.label, 16, y0 + i * 14, on ? '#f2d36a' : '#f4e6c8', 1);
    });
  }

  function statusLines() {
    const w = LH.ITEMS[state.weapon];
    const a = LH.ITEMS[state.armor];
    const sh = LH.ITEMS[state.shield];
    const ac = LH.ITEMS[state.accessory];
    const next = state.level >= LH.BALANCE.levelCap ? 'MAX' : state.xp + '/' + LH.xpToNext(state.level);
    const goal = wrap(LH.goalText(state));
    const mins = Math.floor((state.playMs || 0) / 60000);
    const lines = [
      state.name + '  LV ' + state.level,
      'XP ' + next,
      'HP ' + state.hp + '/' + state.maxHp,
      'MP ' + state.mp + '/' + state.maxMp,
      'ATK ' + state.atk + ' DEF ' + state.def,
      'AGI ' + state.agi + ' WIS ' + state.wis,
      'GOLD ' + state.gold,
      w ? 'E ' + w.name : 'NO WEAPON',
      a ? 'E ' + a.name : 'NO ARMOR',
      sh ? 'E ' + sh.name : 'NO SHIELD',
      ac ? 'E ' + ac.name : 'NO RING',
      'LAMPS ' + LH.lampsSet(state) + '/5',
      'TIME ' + mins + ' MIN'
    ];
    goal.forEach(g => lines.push(g));
    return lines.slice(0, 16);
  }

  function drawBattle() {
    if (!battle) return;
    ctx.fillStyle = '#14101c';
    ctx.fillRect(0, 0, UIW, UIH);
    ctx.fillStyle = '#241c30';
    ctx.fillRect(0, 96, UIW, 40);
    gfx.drawMonster(ctx, {
      id: battle.id, name: battle.name, hue: battle.hue, kind: battle.kind, boss: battle.boss
    }, 72, 18, {
      bob: ((anim * 1.5) | 0) % 2 === 1,
      blink: (anim % 4.2) > 3.85,
      flash: battle.flash > 0
    });
    gfx.drawText(ctx, battle.name, 8, 78, '#f4e6c8', 1);
    const ratio = Math.max(0, battle.hp / battle.maxHp);
    ctx.fillStyle = '#2a2030';
    ctx.fillRect(8, 90, 100, 5);
    ctx.fillStyle = ratio > 0.5 ? '#70b060' : ratio > 0.25 ? '#d0a040' : '#c05050';
    ctx.fillRect(8, 90, Math.round(100 * ratio), 5);
    gfx.drawText(ctx, 'HP ' + state.hp + '/' + state.maxHp, 112, 100, '#c8e0b0', 1);
    gfx.drawText(ctx, 'MP ' + state.mp + '/' + state.maxMp, 112, 110, '#a8c8f0', 1);
    if (!box.active && battle.phase === 'command') {
      gfx.frameRect(ctx, 6, 130, 90, 70);
      ['FIGHT', 'SPELL', 'ITEM', 'RUN'].forEach((c, i) => {
        gfx.drawText(ctx, (battle.cursor === i ? '>' : ' ') + c, 12, 138 + i * 14, battle.cursor === i ? '#f2d36a' : '#f4e6c8', 1);
      });
    }
    if (!box.active && (battle.phase === 'spell' || battle.phase === 'item')) {
      gfx.frameRect(ctx, 6, 120, 180, 96);
      let rows = [];
      if (battle.phase === 'spell') {
        rows = learnedSpells().filter(s => s.kind !== 'light' && s.kind !== 'waygate')
          .map(s => s.name + ' ' + s.mp);
      } else {
        rows = usableItems(true).map(id => LH.ITEMS[id].name + ' x' + state.items[id]);
      }
      if (!rows.length) gfx.drawText(ctx, 'NONE', 14, 130, '#f4e6c8', 1);
      const start = Math.max(0, battle.sub - 4);
      rows.slice(start, start + 5).forEach((r, i) => {
        const on = start + i === battle.sub;
        gfx.drawText(ctx, (on ? '>' : ' ') + r, 12, 128 + i * 12, on ? '#f2d36a' : '#f4e6c8', 1);
      });
    }
  }

  function drawTitle() {
    clear();
    gfx.ell(ctx, 96, 48, 18, 22, '#3a2410');
    gfx.ell(ctx, 96, 40, 10, 12, '#e6a030');
    gfx.ell(ctx, 96, 36, 4, 6, '#fff0c0');
    ctx.fillStyle = '#6a4020';
    ctx.fillRect(90, 62, 12, 16);
    gfx.drawText(ctx, 'LANTERN', 42, 86, '#f2d36a', 2);
    gfx.drawText(ctx, 'HEIR', 66, 106, '#f4e6c8', 2);
    gfx.drawText(ctx, 'DUSKREACH', 60, 128, '#a89880', 1);
    const items = titleItems();
    items.forEach((it, i) => {
      const on = i === titleCur;
      const col = it.disabled ? '#5a5048' : on ? '#f2d36a' : '#f4e6c8';
      gfx.drawText(ctx, (on ? '> ' : '  ') + it.label, 52, 150 + i * 16, col, 1);
    });
    if (LH.buildErrors && LH.buildErrors.length) {
      gfx.drawText(ctx, 'MAP ERROR', 8, 210, '#e07070', 1);
    }
  }

  function drawName() {
    clear();
    gfx.drawText(ctx, 'NAME THE HEIR', 42, 8, '#f2d36a', 1);
    gfx.frameRect(ctx, 36, 22, 120, 16);
    gfx.drawText(ctx, name || '_', 42, 26, '#f4e6c8', 1);
    NAME_ROWS.forEach((row, r) => {
      row.forEach((cell, c) => {
        const on = r === nameRow && c === nameCol;
        gfx.drawText(ctx, cell, 16 + c * 22, 52 + r * 18, on ? '#f2d36a' : '#f4e6c8', 1);
      });
    });
    gfx.drawText(ctx, 'A PICK  B ERASE', 28, 200, '#a89880', 1);
  }

  function beginUi() {
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.imageSmoothingEnabled = false;
  }
  function endUi() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
  }

  function draw() {
    endUi();
    const exploring = state && map && mode !== 'ending' && mode !== 'battle' && mode !== 'title' && mode !== 'name' && mode !== 'map';
    if (exploring) {
      drawMap();
      beginUi();
      hud();
      drawToast();
      if (mode === 'menu') drawMenu();
      drawBox();
      endUi();
    } else {
      beginUi();
      if (mode === 'map') drawWorldMap();
      else if (mode === 'title') drawTitle();
      else if (mode === 'menu') { drawTitle(); drawMenu(); }
      else if (mode === 'name') drawName();
      else if (mode === 'battle') {
        drawBattle();
        drawBox();
      } else if (mode === 'ending') {
        ctx.fillStyle = '#1a140c';
        ctx.fillRect(0, 0, UIW, UIH);
        gfx.ell(ctx, 96, 70, 20, 24, '#e6b050');
        gfx.drawText(ctx, 'DAWN', 72, 110, '#f2d36a', 2);
        drawBox();
      }
      endUi();
    }
    if (fade > 0) {
      endUi();
      ctx.fillStyle = 'rgba(0,0,0,' + fade + ')';
      ctx.fillRect(0, 0, VW, VH);
    }
    const root = document.documentElement;
    root.dataset.mode = mode;
    root.dataset.box = box.active ? '1' : '0';
    root.dataset.map = (state && state.map) || '';
    root.dataset.floor = (map && map.floorLabel) || '';
    root.dataset.x = state ? String(state.x) : '';
    root.dataset.y = state ? String(state.y) : '';
    if (state && mode === 'explore') {
      const hp = heroPixel();
      root.dataset.offx = String(hp.x - state.x * TILE);
      root.dataset.offy = String(hp.y - state.y * TILE);
      root.dataset.walking = heroMoving() || step ? '1' : '0';
    } else {
      root.dataset.offx = '0';
      root.dataset.offy = '0';
      root.dataset.walking = '0';
    }
    root.dataset.floor = (map && map.floorLabel) || '';
    root.dataset.dir = state ? (state.dir || '') : '';
    root.dataset.jingle = LH.audio.jingling() ? (LH.audio.played[LH.audio.played.length - 1] || '1') : '';
    root.dataset.boxi = String(box.i);
    root.dataset.boxn = String(box.lines.length);
    root.dataset.speed = String(settings.speed);
    root.dataset.fast = settings.fast ? '1' : '0';
    root.dataset.mute = settings.mute ? '1' : '0';
    root.dataset.menu = mode === 'menu' && menu ? menu.kind : '';
    root.dataset.prompt = mode === 'menu' && menu && menu.prompt ? '1' : '0';
    if (state) {
      root.dataset.map = state.map || '';
      root.dataset.x = String(state.x);
      root.dataset.y = String(state.y);
      root.dataset.level = String(state.level);
      root.dataset.battle = battle ? battle.id : '';
    }
  }

  function frame(ts) {
    const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
    lastTs = ts;
    if (document.hidden) { requestAnimationFrame(frame); return; }
    const edge = takeEdges();
    try { update(dt, edge); }
    catch (err) {
      console.error(err);
      gfx.drawText(ctx, 'ERROR', 8, 8, '#e07070', 1);
    }
    try { draw(); }
    catch (err) { console.error(err); }
    requestAnimationFrame(frame);
  }

  function layout() {
    const stage = document.getElementById('stage');
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const sx = rect.width / VW;
    const sy = rect.height / VH;
    let scale = Math.min(sx, sy);
    const int = Math.floor(scale);
    if (int >= 2) scale = int;
    else if (int >= 1 && scale - int < 0.2) scale = int;
    canvas.style.width = Math.floor(VW * scale) + 'px';
    canvas.style.height = Math.floor(VH * scale) + 'px';
  }

  function boot() {
    const start = function () {
    LH.buildAll();
    if (LH.buildErrors && LH.buildErrors.length) console.warn(LH.buildErrors);
    saveSettings();
    bindPad(document.getElementById('dpad'));
    bindHold(document.getElementById('btn-a'), 'a');
    bindHold(document.getElementById('btn-b'), 'b');
    const mapBtn = document.getElementById('btn-map');
    if (mapBtn) {
      mapBtn.addEventListener('pointerdown', e => {
        e.preventDefault();
        LH.audio.unlock();
        if (mode === 'map') mode = 'explore';
        else openWorldMap();
      });
    }
    document.getElementById('btn-mute').addEventListener('pointerdown', e => {
      e.preventDefault();
      settings.mute = !settings.mute;
      saveSettings();
      LH.audio.unlock();
    });
    document.getElementById('btn-fs').addEventListener('pointerdown', e => {
      e.preventDefault();
      const el = document.documentElement;
      if (!document.fullscreenElement && el.requestFullscreen) el.requestFullscreen().catch(() => {});
      else if (document.exitFullscreen) document.exitFullscreen();
    });
    window.addEventListener('resize', layout);
    window.addEventListener('orientationchange', layout);
    document.addEventListener('visibilitychange', () => { if (document.hidden) saveGame(); });
    layout();
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
    LH.audio.music('title');
    requestAnimationFrame(frame);
    };
    const wait = LH.whenSheets ? LH.whenSheets() : Promise.resolve();
    wait.then(start, start);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
