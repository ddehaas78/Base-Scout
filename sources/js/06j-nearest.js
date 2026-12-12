// ---------- Seed map > Picked point > Nearest: the closest structure of each kind, and of some biomes (this dimension and version) ----------
// Asked to a map engine as squares around the point, bigger each time (1,024 blocks across, then twice as wide, up to
// 65,536), and only for the kinds not settled yet: a structure nearer than half the square's side is the nearest one.
// The answers come back like the map's tiles (js/03-search.js sends the tags "near:…" to nearOnArea).
const NEAR_MAX = 32768;
// and the closest spot of these biomes (the rarer ones, and every Nether biome), read from the same squares' biome grids:
// to within a few blocks up close, about 128 blocks far away (the grid there has one cell per 256 blocks)
const NEAR_BIOMES = { 0: ['mushroom', 'cherry', 'pale', 'dappled', 'icespikes', 'badlands', 'jungle', 'bamboo', 'mangrove', 'flower', 'meadow', 'dark', 'warmocean',
  'lush', 'dripstone', 'deepdark', 'sulfur'],   // cave biomes: under the spot (any of the depths the Spot finder looks at)
  '-1': ['nwastes', 'soulsand', 'crimson', 'warped', 'basalt'] };
let nearJob = 0, nearOnArea = () => {};
function nearestFrom(p) {
  const seed = parseSeed($('seed').value), box = $('nearList');
  if (seed === null || !box) return;
  if (!mapReady || !mapWorker) { toast('The map is still starting.'); return; }
  const id = ++nearJob, dim = xDim, found = {}, bfound = {};
  let todo = dimKeys(), half = 512, btodo = (NEAR_BIOMES[dim] || []).filter(k => inVer(k));
  const idKeys = new Map();   // biome id → the chips it counts for
  const CAVE_BITS = { dripstone: 1, lush: 2, deepdark: 4, sulfur: 8 };
  for (const k of btodo) if (!CAVE_BITS[k]) for (const b of MAP_BIOME_IDS[k] || []) { if (!idKeys.has(b)) idKeys.set(b, []); idKeys.get(b).push(k); }
  const ask = () => mapWorker.postMessage({ type: 'area', seed, ver: curVer(), dim, tag: 'near:' + id, x: p.x, z: p.z,
    scale: half > 4096 ? 256 : half > 1024 ? 64 : 16, halfX: half, halfZ: half, keys: todo, sig: '', cave: btodo.some(k => CAVE_BITS[k]) });
  nearOnArea = m => {
    if (+String(m.tag).split(':')[1] !== nearJob || dim !== xDim || seed !== parseSeed($('seed').value)) return;   // another search, seed or dimension since
    for (const k of todo) {
      let best = null;
      for (const q of (m.structs && m.structs[k]) || []) {
        const d = Math.hypot(q.x - p.x, q.z - p.z);
        if (d >= 1 && (!best || d < best.d)) best = { ...q, key: k, d };   // not the picked structure itself
      }
      if (best) found[k] = best;
    }
    todo = todo.filter(k => !(found[k] && found[k].d <= half));
    if (btodo.length && m.grid) {
      const S = m.scale;
      for (let j = 0; j < m.H; j++) for (let i = 0; i < m.W; i++) {
        const c = m.cave ? m.cave[j * m.W + i] : 0, ks = (idKeys.get(m.grid[j * m.W + i]) || []).concat(c ? btodo.filter(k => c & CAVE_BITS[k]) : []);
        if (!ks.length) continue;
        const x = (m.cx0 + i + 0.5) * S, z = (m.cz0 + j + 0.5) * S, d = Math.hypot(x - p.x, z - p.z);
        for (const k of ks) if (!bfound[k] || d < bfound[k].d) bfound[k] = { key: k, x: Math.floor(x), z: Math.floor(z), d };
      }
      btodo = btodo.filter(k => !(bfound[k] && bfound[k].d <= half - S));   // nearer than the square's edge: nothing closer outside
    }
    if ((todo.length || btodo.length) && half < NEAR_MAX) { half *= 2; ask(); return; }
    showNearest(box, Object.values(found).filter(q => !todo.includes(q.key)), todo, Object.values(bfound).filter(q => !btodo.includes(q.key)), btodo);
  };
  box.innerHTML = '<p class="hint">Looking for the nearest structures…</p>';
  ask();
}
function showNearest(box, list, missing, blist = [], bmissing = []) {
  const name = k => (DIMS[xDim].structs.find(s => s.key === k) || {}).name || k;
  const bmeta = k => meta({ kind: 'biome', key: k }) || { name: k, swatch: 0 };
  list.sort((a, b) => a.d - b.d); blist.sort((a, b) => a.d - b.d);
  const all = list.concat(blist), row = (q, i, icon, label) => `<div class="nrow" role="button" tabindex="0" data-i="${i}" title="Show it on the map">
        ${icon}<span class="nn">${escH(label)}</span><span class="nd">${fmt(q.d)}</span><span class="nxz">${q.x}, ${q.z}</span></div>`;
  const lost = missing.map(name).concat(bmissing.map(k => bmeta(k).name));
  box.innerHTML = '<p class="hint">Distance in blocks. Click one to see it on the map.</p>'
    + list.map((q, i) => row(q, i, `<img class="ico" alt="" src="${ICONS[q.key] ? ICONS[q.key].url : ''}">`, q.deep ? 'Deep fossil' : name(q.key))).join('')
    + (blist.length ? '<div class="pdiv">Biomes</div>' : '')
    + blist.map((q, i) => { const m = bmeta(q.key); return row(q, list.length + i, `<span class="swatch" style="background:${m.color || rgb(m.swatch)}"></span>`, m.name); }).join('')
    + (lost.length ? `<p class="hint"><span>Not found within 32,768 blocks:</span> ${lost.map(n => `<span>${escH(n)}</span>`).join(', ')}</p>` : '');
  box.querySelectorAll('.nrow').forEach(r => {
    const go = () => { const q = all[+r.dataset.i]; xMap.centerOn(q.x, q.z); xMap.changed(); };
    r.onclick = go; r.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
  });
}
