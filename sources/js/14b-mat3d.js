// ---------- Materials tab: the schematic in 3D, layer by layer ----------
// Uses the plan's 3D renderer (js/06i-3d.js). The dropped file is kept in this browser (IndexedDB) so the view still
// works after a reload. Click an item of the list while the view is open: its blocks get a yellow outline.

let MATG = null;   // the open schematic's blocks: { pal, X, Y, Z, S, n }
function matDb() {
  return new Promise((ok, bad) => { const r = indexedDB.open('basescout-schematic', 1); r.onupgradeneeded = () => r.result.createObjectStore('files'); r.onsuccess = () => ok(r.result); r.onerror = () => bad(r.error); });
}
async function matKeep(buf) {   // null: forget it
  try { const db = await matDb(), t = db.transaction('files', 'readwrite'); buf ? t.objectStore('files').put(buf, 'schematic') : t.objectStore('files').delete('schematic'); } catch (e) { console.error(e); }
}
async function matGridNow() {
  if (MATG) return MATG;
  const db = await matDb(), buf = await new Promise((ok, bad) => { const r = db.transaction('files').objectStore('files').get('schematic'); r.onsuccess = () => ok(r.result); r.onerror = () => bad(r.error); });
  if (!buf) return null;
  return MATG = (await matParse(buf)).grid;
}

// blocks not ticked yet are drawn like Litematica's ghost: see-through, light blue. Same atlas, its pixels paled and
// made half transparent (made once, the first time it is needed)
let M3_GHOST = null;
function m3dGhost(res) {
  if (!M3_GHOST) {
    const a = res.getTextureAtlas(), d = new Uint8ClampedArray(a.data);
    for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { d[i] = d[i] * 0.45 + 95; d[i + 1] = d[i + 1] * 0.45 + 125; d[i + 2] = d[i + 2] * 0.45 + 140; d[i + 3] = d[i + 3] * 0.5; }
    const g = new ImageData(d, a.width, a.height);
    M3_GHOST = { ...res, getTextureAtlas: () => g };
  }
  return M3_GHOST;
}
let M3 = null;   // the open view
const m3dClose = () => { if (M3 && M3.ro) M3.ro.disconnect(); if (M3) d3Free(M3.gl); M3 = null; const b = $('mat3d'); if (b) b.remove(); $('mat3dBtn').classList.remove('on'); document.querySelectorAll('.matrow.sel').forEach(r => r.classList.remove('sel')); };
async function m3dOpen() {
  if (M3) return m3dClose();
  const box = document.createElement('div'); box.className = 'mat3d'; box.id = 'mat3d';
  box.innerHTML = `<canvas id="m3dc"></canvas><p class="p3dkeys">${escH(tr('Click the view, then hold Z (W on a QWERTY keyboard) to move forward.'))}</p><p class="p3dmsg" id="m3dmsg">${escH(tr('Loading the 3D view…'))}</p>
    <div class="p3dbar m3dbar"><label>${escH(tr('Layer'))} <input type="range" id="m3dcut" min="0" max="1" value="1"> <b id="m3dlay"></b></label>
    <label class="check" for="m3donly"><input type="checkbox" id="m3donly"> <span>${escH(tr('This layer only'))}</span></label>
    <label class="check" for="m3dpick" hidden id="m3dpickL"><input type="checkbox" id="m3dpick"> <span>${escH(tr('Only the picked block'))}</span></label>
    <span id="m3dinfo" class="m3dinfo">${escH(tr('Click an item in the list: its blocks get outlined.'))}</span></div>`;
  $('matHead').after(box);   // above the list $('mat3dBtn').classList.add('on');
  const me = M3 = { pick: null };
  try {
    const [res, g] = await Promise.all([d3Resources(), matGridNow()]);
    if (M3 !== me) return;
    if (!g || !g.n) { $('m3dmsg').textContent = tr('Drop the schematic again to see it in 3D.'); return; }
    let lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < g.n; i++) { lo = [Math.min(lo[0], g.X[i]), Math.min(lo[1], g.Y[i]), Math.min(lo[2], g.Z[i])]; hi = [Math.max(hi[0], g.X[i]), Math.max(hi[1], g.Y[i]), Math.max(hi[2], g.Z[i])]; }
    const size = [hi[0] - lo[0] + 1, hi[1] - lo[1] + 1, hi[2] - lo[2] + 1];
    const names = g.pal.map(p => 'minecraft:' + p[0]);
    const items = g.pal.map(([n, P]) => { const { half, part, ...q } = P; return matItemOf(n, half === 'upper' || part === 'head' ? q : P).map(x => x[0]); });   // each block → its items (both halves of a door)
    const cut = $('m3dcut'), only = $('m3donly'), pickOnly = $('m3dpick');
    cut.max = size[1] - 1; cut.value = size[1] - 1;
    const shown = (i, y) => y <= +cut.value && (!only.checked || y === +cut.value);
    const isPick = i => me.pick && items[g.S[i]].includes(me.pick);
    const got = i => items[g.S[i]].length && items[g.S[i]].every(id => MAT && MAT.have && MAT.have[id]);   // all its items ticked in the list
    const build = () => {
      const st = new window.deepslate.Structure(size), ghost = new window.deepslate.Structure(size), marks = []; let count = 0;
      for (let i = 0; i < g.n; i++) {
        const y = g.Y[i] - lo[1]; if (!shown(i, y)) continue;
        const p = isPick(i);
        if (p) { count++; if (marks.length < 400) marks.push([g.X[i] - lo[0], y, g.Z[i] - lo[2]]); }
        if (pickOnly.checked && me.pick && !p) continue;
        (got(i) ? st : ghost).addBlock([g.X[i] - lo[0], y, g.Z[i] - lo[2]], names[g.S[i]], g.pal[g.S[i]][1]);
      }
      me.marks = marks; me.ghost = ghost;
      $('m3dlay').textContent = (+cut.value + 1) + ' / ' + size[1];
      $('m3dinfo').textContent = me.pick ? `${tr(matName(me.pick))}: ${fmt(count)} ${tr(only.checked ? 'on this layer' : 'blocks')}` : tr('Click an item in the list: its blocks get outlined.');
      return st;
    };
    const cv = $('m3dc'), gl = cv.getContext('webgl');
    if (!gl) throw new Error('webgl');
    const res2 = { ...res, getBlockFlags: id => ({ opaque: res.isFull(id) }) };   // faces between full blocks are left out: big builds stay quick
    const R = new window.deepslate.StructureRenderer(gl, build(), res2, { chunkSize: 16, useInvisibleBlockBuffer: false });
    const RG = new window.deepslate.StructureRenderer(gl, me.ghost, m3dGhost(res2), { chunkSize: 16, useInvisibleBlockBuffer: false });
    Object.assign(me, { R, RG, cv, gl, yaw: 0.7, pitch: 0.6, dist: Math.max(size[0], size[1], size[2]) * 0.8 + 6, center: [size[0] / 2, size[1] / 2, size[2] / 2] });
    me.rebuild = () => { R.setStructure(build()); RG.setStructure(me.ghost); m3dDraw(); };
    $('m3dmsg').remove();
    let t = 0; cut.oninput = () => { $('m3dlay').textContent = (+cut.value + 1) + ' / ' + size[1]; clearTimeout(t); t = setTimeout(me.rebuild, 120); };   // rebuilt when the slider stops
    only.onchange = me.rebuild; pickOnly.onchange = me.rebuild;
    me.mid = [size[0] / 2, size[1] / 2, size[2] / 2];
    d3Controls(me, cv, me.mid, m3dDraw);
    me.ro = new ResizeObserver(() => m3dDraw()); me.ro.observe(cv);
    m3dDraw();
  } catch (e) {
    console.error(e);
    if (M3 === me && $('m3dmsg')) $('m3dmsg').textContent = tr('The 3D view could not load (no internet, or WebGL is off).');
  }
}
function m3dPick(id) {
  if (!M3 || !M3.rebuild) return;
  M3.pick = M3.pick === id ? null : id;
  document.querySelectorAll('.matrow').forEach(r => r.classList.toggle('sel', r.dataset.id === M3.pick));
  $('m3dpickL').hidden = !M3.pick; if (!M3.pick) $('m3dpick').checked = false;
  M3.rebuild();
}
function m3dDraw() {
  const me = M3; if (!me || !me.R || me.raf) return;
  me.raf = requestAnimationFrame(() => {
    me.raf = 0;
    const { cv, R } = me, w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    R.setViewport(0, 0, w, h);
    const view = d3View(me);
    R.drawStructure(view);
    if (me.RG) me.RG.drawStructure(view);   // the ghost blocks after the solid ones, so the solid ones show through
    for (const p of me.marks || []) R.drawOutline(view, p);
  });
}
$('mat3dBtn').onclick = m3dOpen;
// with the view open, a click on an item (not its tick box) picks it instead of ticking it
$('matList').addEventListener('click', e => {
  if (!M3 || e.target.closest('input')) return;
  const row = e.target.closest('.matrow'); if (!row) return;
  e.preventDefault(); m3dPick(row.dataset.id);
});

// leaving or reloading the page: give back the graphics memory and stop the engines at once, without waiting for the
// browser to notice (with a 3D view open, each reload kept a little more)
window.addEventListener('pagehide', () => {
  try { m3dClose(); } catch {}
  try { d3Close(); } catch {}
  try { if (worker) worker.terminate(); } catch {}
  try { MAPQ.workers.forEach(w => w && w.terminate()); } catch {}
  try { if (seedPool) seedPool.forEach(e => e.w.terminate()); } catch {}
  try { if (MI_RES) MI_RES.then(R => R.atlas.close && R.atlas.close(), () => {}); } catch {}
});
