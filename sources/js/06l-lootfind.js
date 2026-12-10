// ---------- Seed map > Picked point > Find loot: the nearest chests that hold an item (this dimension and version) ----------
// Structures with chests are asked to a map engine in squares around the point, bigger each time (like Nearest,
// js/06j-nearest.js), and only the kinds whose loot tables can hold the item. Their chests are then worked out nearest
// first (js/06b-structs.js), until 5 structures hold it, the search reaches 8,192 blocks or it has run 20 seconds.
// Structures marked as done are left out: their chests were opened.
const LF_TABLES = { pyramid: /desert_pyramid/, treasure: /buried_treasure/, outpost: /pillager_outpost/, bastion: /bastion_/, endcity: /end_city/,
  stronghold: /stronghold_/, mineshaft: /abandoned_mineshaft/, jungle: /jungle_temple/, igloo: /igloo/, shipwreck: /shipwreck_/, portal: /ruined_portal/,
  nportal: /ruined_portal/, fortress: /nether_bridge/, camp: /abandoned_camp/, ancient: /ancient_city/, village: /\/village\//, trial: /trial_chambers/ };
// items that share a name in the game: their own description after it
const LF_DETAIL = { music_disc_pigstep: 'Pigstep', music_disc_otherside: 'otherside', music_disc_13: '13', music_disc_cat: 'cat', music_disc_precipice: 'Precipice',
  music_disc_creator_music_box: 'Creator (Music Box)', piglin_banner_pattern: 'Snout', guster_banner_pattern: 'Guster', netherite_upgrade_smithing_template: 'Netherite Upgrade' };
const LF_SHOW = 5, LF_MAX = 8192, LF_TIME = 20000;
let lfJob = 0, lfWant = '', lootOnArea = () => {};
// what this dimension's chests can hold in this version: 'i:<item>' or 'e:<enchantment>' (an enchanted book) → the kinds of structure
function lfWhat() {
  const out = new Map(), add = (key, k) => { if (!out.has(key)) out.set(key, new Set()); out.get(key).add(k); };
  for (const k of dimKeys().filter(k => LOOT_KEYS.has(k))) {
    const re = LF_TABLES[planKind(k)], seen = new Set();
    const walk = name => {
      if (seen.has(name)) return; seen.add(name);
      for (const [, ents, poolFns] of lootTableFor(name, VER) || []) for (const e of ents) {
        if (typeof e[0] === 'string') { walk(e[0]); continue; }   // another table (trial chambers' reward chests)
        if (e[0] < 0) continue;
        const ench = [];
        for (const f of poolFns ? e[2].concat(poolFns) : e[2]) if (f[0] === 'er') ench.push(...LOOT_LISTS[f[1]]); else if (f[0] === 'el') ench.push(...LOOT_FOR[f[1]].c);
        if (LOOT_ITEMS[e[0]][0] === 'book' && ench.length) ench.forEach(x => add('e:' + x, k)); else add('i:' + e[0], k);
      }
    };
    if (re) Object.keys(LOOT_TABLES).filter(n => re.test(n)).forEach(walk);
  }
  return out;
}
const lfLabel = w => { const [t, n] = w.split(':'); if (t === 'e') return `Enchanted Book (${LOOT_ENCH[n][1]})`; const it = LOOT_ITEMS[n]; return LF_DETAIL[it[0]] ? `${it[1]} (${LF_DETAIL[it[0]]})` : it[1]; };
const lfHas = (w, s) => { if (!s) return 0; const [t, n] = w.split(':'), book = LOOT_ITEMS[s.i][0] === 'book' && s.ench.length;
  return (t === 'e' ? book && s.ench.some(([e]) => e === +n) : s.i === +n && !book) ? s.n : 0; };
function lootFinder(p) {
  const box = $('nearList'); if (!box) return;
  if (!verAtLeast(VER, LOOT_FROM)) { box.innerHTML = `<p class="hint"><span>Chest contents are worked out from Java</span> ${LOOT_FROM}. <span>Pick a newer version at the top to see them.</span></p>`; return; }
  const what = lfWhat(), opt = w => `<option value="${w}"${w === lfWant ? ' selected' : ''}>${escH(lfLabel(w))}</option>`;
  const sorted = ws => ws.sort((a, b) => tr(lfLabel(a)).localeCompare(tr(lfLabel(b)), uiLang));
  const keys = [...what.keys()], rare = sorted(keys.filter(w => w[0] === 'i' && LOOT_BEST.test(LOOT_ITEMS[w.slice(2)][0]))),
    books = sorted(keys.filter(w => w[0] === 'e')), rest = sorted(keys.filter(w => w[0] === 'i' && !rare.includes(w)));
  if (!what.has(lfWant)) lfWant = '';
  box.innerHTML = `<select id="lootItem" aria-label="Item to find"><option value="" hidden${lfWant ? '' : ' selected'}>Pick an item</option>
      <optgroup label="Rare items">${rare.map(opt).join('')}</optgroup><optgroup label="Enchanted books">${books.map(opt).join('')}</optgroup><optgroup label="Other items">${rest.map(opt).join('')}</optgroup></select>
    <div class="nearlist" id="lootList"></div>`;
  $('lootItem').onchange = () => { lfWant = $('lootItem').value; lootSearch(p, lfWant, what.get(lfWant)); };
  if (lfWant) lootSearch(p, lfWant, what.get(lfWant));
}
async function lootSearch(p, want, kinds) {
  const seed = parseSeed($('seed').value), box = $('lootList');
  if (seed === null || !box || !kinds) return;
  if (!mapReady || !mapWorker) { toast('The map is still starting.'); return; }
  const id = ++lfJob, dim = xDim, ver = VER, keys = [...kinds], t0 = performance.now(), done = new Set(), found = [];
  const stale = () => id !== lfJob || dim !== xDim || ver !== VER || seed !== parseSeed($('seed').value) || !box.isConnected;
  const ask = half => new Promise(ok => {
    lootOnArea = m => { if (m.tag === 'loot:' + id) ok(m); };
    mapWorker.postMessage({ type: 'area', seed, ver: curVer(), dim, tag: 'loot:' + id, x: p.x, z: p.z, scale: half > 4096 ? 256 : half > 1024 ? 64 : 16, halfX: half, halfZ: half, keys, sig: '' });
  });
  const progress = d => { box.innerHTML = `<p class="hint"><span>Looking through the chests…</span> ${fmt(d)} <span>blocks</span></p>`; };
  let half = 256, reach = 0, last = performance.now();
  progress(0);
  search: while (half < LF_MAX) {
    half *= 2;
    const m = await ask(half); if (stale()) return;
    const list = [];
    for (const k of keys) for (const q of (m.structs && m.structs[k]) || []) {
      const d = Math.hypot(q.x - p.x, q.z - p.z), id2 = k + ',' + q.x + ',' + q.z;
      if (d <= half && !done.has(id2) && !(typeof isDone === 'function' && isDone(k, q))) list.push({ ...q, key: k, d, id2 });
    }
    list.sort((a, b) => a.d - b.d);
    const shafts = list.filter(q => q.key === 'mineshaft'), bios = shafts.length ? await exactBiomes(shafts.map(q => [(q.x & ~15) + 8, 50, (q.z & ~15) + 8])) : [];   // the game picks the badlands mineshaft by the biome at y 50
    if (stale()) return;
    shafts.forEach((q, i) => { q.biome = bios[i] || ''; });
    for (const q of list) {
      done.add(q.id2); reach = q.d;
      let S = null;
      if (q.key === 'village') { const V = await villageResolve(seed, q.x, q.z, ver); S = V && lootStructure('village', BigInt(seed), q.x, q.z, ver, '', V); }
      else if (q.key === 'camp') {
        const g = m.grid && m.grid[(Math.floor(q.z / m.scale) - m.cz0) * m.W + Math.floor(q.x / m.scale) - m.cx0], guess = String((names && names[g]) || '').toLowerCase().replace(/ /g, '_');
        const C = await campResolve(seed, q.x, q.z, guess); S = C && lootStructure('camp', BigInt(seed), q.x, q.z, ver, C.biome, C);
      }
      else S = q.key === 'endship' ? lootStructure('endship', BigInt(seed), q.cx, q.cz, ver, '') : lootStructure(q.key, BigInt(seed), q.x, q.z, ver, q.biome || '');   // a ship's city starts at cx, cz
      if (stale()) return;
      let best = null;
      if (S) S.chests.forEach((c, k) => {
        const cnt = c.items ? c.items.slots.reduce((s, sl) => s + lfHas(want, sl), 0) : 0;
        const d = Math.hypot(c.x - p.x, c.z - p.z);
        if (cnt && (!best || d < best.d)) best = { k, cnt, d, x: c.x, z: c.z };
      });
      if (best) { found.push({ q, S, ...best }); if (found.length >= LF_SHOW) { reach = 0; break search; } }
      if (performance.now() - t0 > LF_TIME) break search;
      if (performance.now() - last > 30) {   // let the page breathe, and show how far it got
        progress(q.d); await new Promise(r => setTimeout(r)); last = performance.now(); if (stale()) return;
      }
    }
    reach = half; progress(half);
  }
  showLoot(box, found, reach);
}
function showLoot(box, list, reach) {
  const name = k => (DIMS[xDim].structs.find(s => s.key === k) || {}).name || k;
  list.sort((a, b) => a.d - b.d);
  box.innerHTML = (list.length ? '<p class="hint">Distance in blocks. Click one to open its chest.</p>' : '<p class="hint">None found.</p>')
    + list.map((r, i) => `<div class="nrow" role="button" tabindex="0" data-i="${i}" title="Open this chest">
        <img class="ico" alt="" src="${ICONS[r.q.key] ? ICONS[r.q.key].url : ''}"><span class="nn"><span>${escH(name(r.q.key))}</span> · <span>${chestName(r.S, r.k)}</span> ${r.k + 1}${r.cnt > 1 ? ' · ×' + r.cnt : ''}</span><span class="nd">${fmt(r.d)}</span><span class="nxz">${r.x}, ${r.z}</span></div>`).join('')
    + (reach ? `<p class="hint">Searched up to ${fmt(reach)} blocks away.</p>` : '');
  box.querySelectorAll('.nrow').forEach(el => {
    const go = () => {
      const r = list[+el.dataset.i];
      xMap.centerOn(r.x, r.z); xMap.changed();
      planQ = { key: r.q.key, x: r.q.x, z: r.q.z };   // for "Mark as done" (js/06e-done.js)
      delete r.S.drawn; showPlan(r.S); planSel = r.k; renderPlan();
    };
    el.onclick = go; el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
  });
}
