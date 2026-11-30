// ---------- Seed map, "Show on map" > Biomes: outline the biomes you pick ----------
// the biome ids behind each chip (same groups as the Spot finder; copied from worker.js)
const MAP_BIOME_IDS = {
  plains: [1, 129], meadow: [177], cherry: [185], flower: [132], forest: [4], birch: [27, 155], dark: [29], pale: [186],
  taiga: [5, 32, 160], jungle: [21, 23], bamboo: [168], savanna: [35, 36, 163], desert: [2], badlands: [37, 38, 165],
  swamp: [6], mangrove: [184], mushroom: [14], snowy: [12, 30], icespikes: [140], peaks: [180, 181, 182],
  slopes: [178, 179], windswept: [3, 131, 34], ocean: [0, 24, 10, 44, 45, 46, 47, 48, 49, 50], warmocean: [44, 47],
  river: [7, 11], beach: [16, 26], dappled: [187],
  dripstone: [174], lush: [175], deepdark: [183], sulfur: [188],
  sunflower: [129], snowytaiga: [30], oldbirch: [155], oldpine: [32], oldspruce: [160], sparsejungle: [23], savplateau: [36], wsavanna: [163], woodbad: [38], eroded: [165], grove: [178], jagged: [180], frozenpeaks: [181], stonypeaks: [182], wforest: [34], gravelly: [131], stonyshore: [25], snowybeach: [26], frozenriver: [11], deepocean: [24, 48, 49, 50], lukewarm: [45, 48], coldocean: [46, 49], frozenocean: [10, 50],
  nwastes: [8], soulsand: [170], crimson: [171], warped: [172], basalt: [173],
};
let showTab = 'structure', shownBiomes = new Set();
try { shownBiomes = new Set(JSON.parse(localStorage.getItem('basescout.shownBiomes') || '[]')); } catch {}
const mapBiomes = () => (xDim === -1 ? NETHER_BIOMES : xDim === 0 ? BIOMES.filter(b => !b.cave) : []).filter(b => inVer(b.key));
function renderShowTab() {
  const bio = showTab === 'biome' && xDim !== 1;
  $('showS').setAttribute('aria-selected', !bio); $('showB').setAttribute('aria-selected', bio);
  $('showB').hidden = xDim === 1;   // the End has one biome look
  $('toggles').hidden = bio; document.querySelector('.showall').hidden = bio; $('btoggles').hidden = !bio; $('bHint').hidden = !bio;
  if ($('doneHide')) $('doneHide').closest('.donebar').hidden = bio;
  if (!bio) return;
  const box = $('btoggles'); box.innerHTML = '';
  let divided = false;
  for (const b of mapBiomes()) {
    if (b.minor && !divided) { divided = true; const d = document.createElement('div'); d.className = 'pdiv'; d.textContent = 'More biomes'; box.appendChild(d); }
    const t = document.createElement('button'); t.type = 'button'; t.className = 'tog';
    t.setAttribute('aria-pressed', shownBiomes.has(b.key));
    t.innerHTML = chipHTML({ kind: 'biome', key: b.key });
    t.onclick = () => { shownBiomes.has(b.key) ? shownBiomes.delete(b.key) : shownBiomes.add(b.key); try { localStorage.setItem('basescout.shownBiomes', JSON.stringify([...shownBiomes])); } catch {} renderShowTab(); xMap.draw(); };
    box.appendChild(t);
  }
}
$('showS').onclick = () => { showTab = 'structure'; renderShowTab(); };
$('showB').onclick = () => { showTab = 'biome'; renderShowTab(); };
// the map tiles to read the biomes from: the finest scale that covers (nearly) the whole screen, so that even far out
// the outline is there everywhere, not only where finer tiles happen to be loaded
function biomeTiles(M) {
  const [ax, az] = M.toWorld(0, 0), [bx, bz] = M.toWorld(M.cv.width, M.cv.height), area = (bx - ax) * (bz - az);
  const seen = M.layers.filter(L => L.bx1 > ax && L.bx0 < bx && L.bz1 > az && L.bz0 < bz);
  if (!seen.length) return null;
  const cover = new Map();
  for (const L of seen) cover.set(L.scale, (cover.get(L.scale) || 0) + (Math.min(L.bx1, bx) - Math.max(L.bx0, ax)) * (Math.min(L.bz1, bz) - Math.max(L.bz0, az)));
  const scales = [...cover.keys()].sort((a, b) => a - b);
  const k = scales.find(s => cover.get(s) >= area * 0.9) ?? scales.reduce((a, b) => (cover.get(b) > cover.get(a) ? b : a));
  const tiles = seen.filter(L => L.scale === k);
  const idAt = (cx, cz) => {   // a cell of this scale, in whichever tile has it (null: not loaded)
    for (const L of tiles) { const i = cx - L.cx0, j = cz - L.cz0; if (i >= 0 && j >= 0 && i < L.W && j < L.grid.length / L.W) return L.grid[j * L.W + i]; }
    return null;
  };
  return { k, tiles, idAt };
}
// the outline: every cell edge between a picked biome and anything else, in red, thick enough to see from far
function drawBiomeOutlines(M) {
  if (!shownBiomes.size || xDim === 1 || !M.layers.length) return;
  const want = new Set([...shownBiomes].filter(k => mapBiomes().some(b => b.key === k)).flatMap(k => MAP_BIOME_IDS[k] || []));
  if (!want.size) return;
  const T = biomeTiles(M); if (!T) return;
  const { k, tiles } = T;
  const idAt = T.idAt;
  const { ctx } = M, d = drawScale(), fill = new Path2D(), edge = new Path2D();
  for (const L of tiles) {
    const H = L.grid.length / L.W;
    for (let j = 0; j < H; j++) for (let i = 0; i < L.W; i++) {
      if (!want.has(L.grid[j * L.W + i])) continue;
      const cx = L.cx0 + i, cz = L.cz0 + j, [x0, y0] = M.scr(cx * k, cz * k), [x1, y1] = M.scr((cx + 1) * k, (cz + 1) * k);
      if (x1 < 0 || y1 < 0 || x0 > M.cv.width || y0 > M.cv.height) continue;
      fill.rect(x0, y0, x1 - x0, y1 - y0);
      const out = (a, b) => { const v = idAt(a, b); return v !== null && !want.has(v); };
      if (out(cx, cz - 1)) { edge.moveTo(x0, y0); edge.lineTo(x1, y0); }
      if (out(cx, cz + 1)) { edge.moveTo(x0, y1); edge.lineTo(x1, y1); }
      if (out(cx - 1, cz)) { edge.moveTo(x0, y0); edge.lineTo(x0, y1); }
      if (out(cx + 1, cz)) { edge.moveTo(x1, y0); edge.lineTo(x1, y1); }
    }
  }
  ctx.save();
  ctx.fillStyle = 'rgba(255,40,40,.18)'; ctx.fill(fill);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.lineWidth = 4.5 * d; ctx.strokeStyle = 'rgba(0,0,0,.8)'; ctx.stroke(edge);
  ctx.lineWidth = 2.5 * d; ctx.strokeStyle = '#ff2a2a'; ctx.stroke(edge);
  ctx.restore();
}
// zoomed in close: each block drawn with its biome's ground (grass in the biome's own green, sand, snow, water...)
const GRASS_OF = c => 'block/grass_block_top|' + c, WATER_OF = c => 'block/water_still|' + c;
const BIOME_GROUND = {
  plains: GRASS_OF('91bd59'), sunflower: GRASS_OF('91bd59'), meadow: GRASS_OF('83bb6d'), flower: GRASS_OF('79c05a'), cherry: GRASS_OF('b6db61'), forest: GRASS_OF('79c05a'), birch: GRASS_OF('88bb67'),
  dark: GRASS_OF('507a32'), pale: GRASS_OF('778272'), dappled: GRASS_OF('79c05a'), taiga: GRASS_OF('86b783'), oldpine: GRASS_OF('86b87f'), oldspruce: GRASS_OF('86b87f'), oldbirch: GRASS_OF('88bb67'),
  jungle: GRASS_OF('59c93c'), sparsejungle: GRASS_OF('64c73f'), bamboo: GRASS_OF('59c93c'), savanna: GRASS_OF('bfb755'), savplateau: GRASS_OF('bfb755'), wsavanna: GRASS_OF('bfb755'),
  swamp: GRASS_OF('6a7039'), windswept: GRASS_OF('8ab689'), wforest: GRASS_OF('8ab689'), gravelly: 'block/gravel', mangrove: 'block/mud', mushroom: 'block/mycelium_top',
  desert: 'block/sand', beach: 'block/sand', badlands: 'block/red_sand', woodbad: 'block/red_sand', eroded: 'block/red_sand',
  snowy: 'block/snow', snowytaiga: 'block/snow', icespikes: 'block/packed_ice', grove: 'block/snow', slopes: 'block/snow', jagged: 'block/snow',
  frozenpeaks: 'block/packed_ice', stonypeaks: 'block/stone', peaks: 'block/snow', stonyshore: 'block/stone', snowybeach: 'block/snow',
  ocean: WATER_OF('3f76e4'), deepocean: WATER_OF('3a5fc4'), warmocean: WATER_OF('43d5ee'), lukewarm: WATER_OF('45adf2'), coldocean: WATER_OF('3d57d6'), frozenocean: 'block/ice',
  river: WATER_OF('3f76e4'), frozenriver: 'block/ice',
  nwastes: 'block/netherrack', soulsand: 'block/soul_sand', crimson: 'block/crimson_nylium', warped: 'block/warped_nylium', basalt: 'block/basalt_top',
};
const GROUND_OF = new Map();   // biome id → texture (the more precise groups win: listed after)
for (const [g, t] of Object.entries(BIOME_GROUND)) for (const id of MAP_BIOME_IDS[g] || []) GROUND_OF.set(id, t);
for (const g of ['sunflower', 'snowytaiga', 'oldbirch', 'oldpine', 'oldspruce', 'sparsejungle', 'savplateau', 'wsavanna', 'woodbad', 'eroded', 'grove', 'jagged', 'frozenpeaks', 'stonypeaks', 'wforest', 'gravelly', 'stonyshore', 'snowybeach', 'frozenriver', 'deepocean', 'lukewarm', 'coldocean', 'frozenocean', 'warmocean'])
  for (const id of MAP_BIOME_IDS[g] || []) GROUND_OF.set(id, BIOME_GROUND[g]);
[9, 40, 41, 42, 43].forEach(id => GROUND_OF.set(id, 'block/end_stone'));   // the End
const GROUND_IMG = new Map();   // texture → canvas, once loaded (js/06h-topview.js loads and paints them)
const GROUND_ZOOM = 6;   // screen pixels a block: from there on, textures
function drawBiomeGround(M) {
  if (M.view.s < GROUND_ZOOM || !M.layers.length || typeof topTexture !== 'function') return;
  const T = biomeTiles(M); if (!T) return;
  const { k, idAt } = T, { ctx } = M, s = M.view.s;
  const [ax, az] = M.toWorld(0, 0), [bx, bz] = M.toWorld(M.cv.width, M.cv.height);
  ctx.save(); ctx.imageSmoothingEnabled = false;
  let waiting = false;
  for (let z = Math.floor(az); z < bz; z++) for (let x = Math.floor(ax); x < bx; x++) {
    const id = idAt(Math.floor(x / k), Math.floor(z / k)); if (id == null) continue;
    const t = GROUND_OF.get(id); if (!t) continue;
    let im = GROUND_IMG.get(t);
    if (im === undefined) { GROUND_IMG.set(t, null); topTexture(t).then(c => { GROUND_IMG.set(t, c || false); M.draw(); }); }
    if (!im) { waiting = true; continue; }
    const [px, py] = M.scr(x, z); ctx.drawImage(im, Math.floor(px), Math.floor(py), Math.ceil(s), Math.ceil(s));
  }
  ctx.restore();
}
renderShowTab();
