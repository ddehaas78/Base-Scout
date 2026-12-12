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
const mapBiomes = () => {
  const l = (xDim === -1 ? NETHER_BIOMES : xDim === 0 ? BIOMES : []).filter(b => inVer(b.key));
  if (xDim === 0) for (const e of MAP_EXTRA_BIOMES) { const i = l.findIndex(b => b.key === e.after); l.splice(i < 0 ? l.length : i + 1, 0, e); }
  return l;
};
function renderShowTab() {
  const bio = showTab === 'biome' && xDim !== 1;
  $('showS').setAttribute('aria-selected', !bio); $('showB').setAttribute('aria-selected', bio);
  $('showB').hidden = xDim === 1;   // the End has one biome look
  $('toggles').hidden = bio; document.querySelector('.showall').hidden = bio; $('btoggles').hidden = !bio; $('bHint').hidden = !bio;
  if ($('doneHide')) $('doneHide').closest('.donebar').hidden = bio;
  if (!bio) return;
  const box = $('btoggles'); box.innerHTML = '';
  let divided = '';
  for (const b of mapBiomes()) {
    const sect = b.cave ? 'Cave biomes · underground' : b.minor ? 'More biomes' : '';
    if (sect && sect !== divided) { divided = sect; const d = document.createElement('div'); d.className = 'pdiv'; d.textContent = sect; box.appendChild(d); }
    const t = document.createElement('button'); t.type = 'button'; t.className = 'tog';
    t.setAttribute('aria-pressed', shownBiomes.has(b.key));
    t.innerHTML = chipHTML({ kind: 'biome', key: b.key });
    t.onclick = () => {
      const caveBefore = xMap.caveOn();
      shownBiomes.has(b.key) ? shownBiomes.delete(b.key) : shownBiomes.add(b.key); try { localStorage.setItem('basescout.shownBiomes', JSON.stringify([...shownBiomes])); } catch {} renderShowTab();
      if (caveBefore !== xMap.caveOn()) { xMap.reset(); xMap.request(); }   // fresh tiles, with (or without) what is underground
      xMap.draw();
    };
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
  const idAt = (cx, cz) => {   // a cell of this scale, in whichever tile has it (null: not loaded); cave bits from 256 up
    for (const L of tiles) { const i = cx - L.cx0, j = cz - L.cz0; if (i >= 0 && j >= 0 && i < L.W && j < L.grid.length / L.W) return L.grid[j * L.W + i] | (L.cave ? L.cave[j * L.W + i] << 8 : 0); }
    return null;
  };
  return { k, tiles, idAt };
}
// the outline: every cell edge between a picked biome and anything else, in red, thick enough to see from far
// coral reefs: the game grows them (feature warm_ocean_vegetation) only in warm ocean chunks where a fixed noise is above 0:
// count = ceil(noise(chunk x / 400, chunk z / 400) × 20). That noise (Biome.BIOME_INFO_NOISE: simplex, seed 2345) is the same in
// every world, so the reefs' places only depend on where the warm oceans are.
const CORAL_NOISE = (() => {
  const r = new LootRand(2345n); r.nextDouble(); r.nextDouble(); r.nextDouble();   // its offsets (not used in 2D)
  const p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 0; i < 256; i++) { const j = r.nextInt(256 - i), t = p[i]; p[i] = p[i + j]; p[i + j] = t; }
  const P = i => p[i & 255], GR = [[1, 1], [-1, 1], [1, -1], [-1, -1], [1, 0], [-1, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0, 1], [0, -1]];
  const F2 = 0.5 * (Math.sqrt(3) - 1), G2 = (3 - Math.sqrt(3)) / 6;
  const corner = (g, x, y) => { let e = 0.5 - x * x - y * y; if (e < 0) return 0; e *= e; return e * e * (GR[g][0] * x + GR[g][1] * y); };
  return (x, y) => {   // SimplexNoise.getValue(x, y)
    const d = (x + y) * F2, i = Math.floor(x + d), j = Math.floor(y + d), e = (i + j) * G2, h = x - (i - e), k = y - (j - e);
    const [l, m] = h > k ? [1, 0] : [0, 1];
    const n = h - l + G2, o = k - m + G2, q = h - 1 + 2 * G2, r2 = k - 1 + 2 * G2, s0 = i & 255, t = j & 255;
    return 70 * (corner(P(s0 + P(t)) % 12, h, k) + corner(P(s0 + l + P(t + m)) % 12, n, o) + corner(P(s0 + 1 + P(t + 1)) % 12, q, r2));
  };
})();
const CORAL_CHUNK = new Map();
const coralChunk = (cx, cz) => {   // corals in this chunk (if it is warm ocean)?
  const key = cx + ',' + cz; let v = CORAL_CHUNK.get(key);
  if (v === undefined) { if (CORAL_CHUNK.size > 200000) CORAL_CHUNK.clear(); v = Math.ceil(CORAL_NOISE(cx * 16 / 400, cz * 16 / 400) * 20) > 0; CORAL_CHUNK.set(key, v); }
  return v;
};
function drawBiomeOutlines(M) {
  if (!shownBiomes.size || xDim === 1 || !M.layers.length) return;
  const keys = [...shownBiomes].filter(k => mapBiomes().some(b => b.key === k)), coral = keys.includes('coralreef');
  const CAVE_BITS = { dripstone: 1, lush: 2, deepdark: 4, sulfur: 8 }, caveWant = keys.reduce((a, k) => a | (CAVE_BITS[k] || 0), 0) << 8;   // underground (cave bits, as idAt gives them)
  const ids = new Set(keys.filter(k => !CAVE_BITS[k]).flatMap(k => MAP_BIOME_IDS[k] || []));
  if (!ids.size && !coral && !caveWant) return;
  const T = biomeTiles(M); if (!T) return;
  const { k, tiles } = T;
  const idAt = T.idAt;
  // a cell is picked for its biome, or (coral reef) for being warm ocean in a chunk where corals grow: its middle's chunk
  const isWant = (v, cx, cz) => ids.has(v & 255) || (v & caveWant) || (coral && (v & 255) === 44 && coralChunk(Math.floor((cx * k + k / 2) / 16), Math.floor((cz * k + k / 2) / 16)));
  const { ctx } = M, d = drawScale(), fill = new Path2D(), edge = new Path2D();
  for (const L of tiles) {
    const H = L.grid.length / L.W;
    for (let j = 0; j < H; j++) for (let i = 0; i < L.W; i++) {
      const cx = L.cx0 + i, cz = L.cz0 + j;
      if (!isWant(L.grid[j * L.W + i] | (L.cave ? L.cave[j * L.W + i] << 8 : 0), cx, cz)) continue;
      const [x0, y0] = M.scr(cx * k, cz * k), [x1, y1] = M.scr((cx + 1) * k, (cz + 1) * k);
      if (x1 < 0 || y1 < 0 || x0 > M.cv.width || y0 > M.cv.height) continue;
      fill.rect(x0, y0, x1 - x0, y1 - y0);
      const out = (a, b) => { const v = idAt(a, b); return v !== null && !isWant(v, a, b); };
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
renderShowTab();
