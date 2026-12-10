// ---------- Seed map > Picked point > Nearest: the closest structure of each kind (this dimension and version) ----------
// Asked to a map engine as squares around the point, bigger each time (1,024 blocks across, then twice as wide, up to
// 65,536), and only for the kinds not settled yet: a structure nearer than half the square's side is the nearest one.
// The answers come back like the map's tiles (js/03-search.js sends the tags "near:…" to nearOnArea).
const NEAR_MAX = 32768;
let nearJob = 0, nearOnArea = () => {};
function nearestFrom(p) {
  const seed = parseSeed($('seed').value), box = $('nearList');
  if (seed === null || !box) return;
  if (!mapReady || !mapWorker) { toast('The map is still starting.'); return; }
  const id = ++nearJob, dim = xDim, found = {};
  let todo = dimKeys(), half = 512;
  const ask = () => mapWorker.postMessage({ type: 'area', seed, ver: curVer(), dim, tag: 'near:' + id, x: p.x, z: p.z,
    scale: half > 4096 ? 256 : half > 1024 ? 64 : 16, halfX: half, halfZ: half, keys: todo, sig: '' });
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
    if (todo.length && half < NEAR_MAX) { half *= 2; ask(); return; }
    showNearest(box, Object.values(found).filter(q => !todo.includes(q.key)), todo);
  };
  box.innerHTML = '<p class="hint">Looking for the nearest structures…</p>';
  ask();
}
function showNearest(box, list, missing) {
  const name = k => (DIMS[xDim].structs.find(s => s.key === k) || {}).name || k;
  list.sort((a, b) => a.d - b.d);
  box.innerHTML = '<p class="hint">Distance in blocks. Click one to see it on the map.</p>'
    + list.map((q, i) => `<div class="nrow" role="button" tabindex="0" data-i="${i}" title="Show it on the map">
        <img class="ico" alt="" src="${ICONS[q.key] ? ICONS[q.key].url : ''}"><span class="nn">${escH(q.deep ? 'Deep fossil' : name(q.key))}</span>
        <span class="nd">${fmt(q.d)}</span><span class="nxz">${q.x}, ${q.z}</span></div>`).join('')
    + (missing.length ? `<p class="hint"><span>Not found within 32,768 blocks:</span> ${missing.map(k => `<span>${escH(name(k))}</span>`).join(', ')}</p>` : '');
  box.querySelectorAll('.nrow').forEach(r => {
    const go = () => { const q = list[+r.dataset.i]; xMap.centerOn(q.x, q.z); xMap.changed(); };
    r.onclick = go; r.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
  });
}
