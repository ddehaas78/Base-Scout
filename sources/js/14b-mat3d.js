// ---------- Materials tab: the schematic in 3D ----------
// Uses the plan's 3D renderer (js/06i-3d.js). The dropped file is kept in this browser (IndexedDB) so the view still
// works after a reload.

let MATG = null;   // the open schematic's blocks: { pal, X, Y, Z, S, n }
function matDb() {
  return new Promise((ok, bad) => { const r = indexedDB.open('basescout-schematic', 1); r.onupgradeneeded = () => r.result.createObjectStore('files'); r.onsuccess = () => ok(r.result); r.onerror = () => bad(r.error); });
}
async function matKeep(bufs) {   // the open schematics' files (null: forget them)
  try { const db = await matDb(), t = db.transaction('files', 'readwrite'); bufs ? t.objectStore('files').put(bufs, 'schematic') : t.objectStore('files').delete('schematic'); } catch (e) { console.error(e); }
}
async function matStored() {   // an array of files (one file alone: kept by older versions)
  const db = await matDb(), v = await new Promise((ok, bad) => { const r = db.transaction('files').objectStore('files').get('schematic'); r.onsuccess = () => ok(r.result); r.onerror = () => bad(r.error); });
  return !v ? [] : Array.isArray(v) ? v : [v];
}
async function matGridNow() {
  if (MATG) return MATG;
  const bufs = await matStored();
  if (!bufs.length) return null;
  return MATG = matJoin(await Promise.all(bufs.map(async b => (await matParse(b)).grid)));
}
function matJoin(grids) {   // several schematics in a row along X, 4 blocks apart
  if (grids.length === 1) return grids[0];
  const G = matGrid(), pal = []; let x0 = 0;
  for (const g of grids) {
    let lx = Infinity, hx = -Infinity, ly = Infinity, lz = Infinity;
    for (let i = 0; i < g.n; i++) { lx = Math.min(lx, g.X[i]); hx = Math.max(hx, g.X[i]); ly = Math.min(ly, g.Y[i]); lz = Math.min(lz, g.Z[i]); }
    for (let i = 0; i < g.n; i++) G.add(g.X[i] - lx + x0, g.Y[i] - ly, g.Z[i] - lz, g.S[i] + pal.length);
    pal.push(...g.pal); if (g.n) x0 += hx - lx + 5;
  }
  return G.done(pal);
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
const m3dClose = () => { if (M3 && M3.ro) M3.ro.disconnect(); if (M3) d3Free(M3.gl); M3 = null; const b = $('mat3d'); if (b) b.remove(); $('mat3dBtn').classList.remove('on'); };
async function m3dOpen() {
  if (M3) return m3dClose();
  const box = document.createElement('div'); box.className = 'mat3d'; box.id = 'mat3d';
  box.innerHTML = `<canvas id="m3dc"></canvas><p class="p3dkeys">${escH(tr('Click the view, then hold Z (W on a QWERTY keyboard) to move forward.'))}</p><button type="button" class="m3dall" id="m3dAll">${escH(tr('Whole build'))}</button><p class="p3dmsg" id="m3dmsg">${escH(tr('Loading the 3D view…'))}</p>`;
  $('matHead').after(box);   // above the list $('mat3dBtn').classList.add('on');
  const me = M3 = {};
  $('m3dAll').onclick = () => { me.all = !me.all; $('m3dAll').classList.toggle('on', me.all); if (me.rebuild) me.rebuild(); };   // every block solid, as if all gathered
  try {
    const [res, g] = await Promise.all([d3Resources(), matGridNow()]);
    if (M3 !== me) return;
    if (!g || !g.n) { $('m3dmsg').textContent = tr('Drop the schematic again to see it in 3D.'); return; }
    let lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < g.n; i++) { lo = [Math.min(lo[0], g.X[i]), Math.min(lo[1], g.Y[i]), Math.min(lo[2], g.Z[i])]; hi = [Math.max(hi[0], g.X[i]), Math.max(hi[1], g.Y[i]), Math.max(hi[2], g.Z[i])]; }
    const size = [hi[0] - lo[0] + 1, hi[1] - lo[1] + 1, hi[2] - lo[2] + 1];
    const names = g.pal.map(p => 'minecraft:' + p[0]);
    const items = g.pal.map(([n, P]) => { const { half, part, ...q } = P; return matItemOf(n, half === 'upper' || part === 'head' ? q : P).map(x => x[0]); });   // each block → its items (both halves of a door)
    const got = i => me.all || items[g.S[i]].every(id => MAT && MAT.have && MAT.have[id]);   // all its items ticked in the list (none to gather: solid)
    const build = () => {
      const st = new window.deepslate.Structure(size), ghost = new window.deepslate.Structure(size);
      for (let i = 0; i < g.n; i++) {
        const y = g.Y[i] - lo[1];
        (got(i) ? st : ghost).addBlock([g.X[i] - lo[0], y, g.Z[i] - lo[2]], names[g.S[i]], g.pal[g.S[i]][1]);
      }
      me.ghost = ghost;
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
    me.mid = [size[0] / 2, size[1] / 2, size[2] / 2];
    d3Controls(me, cv, me.mid, m3dDraw);
    me.ro = new ResizeObserver(() => m3dDraw()); me.ro.observe(cv);
    m3dDraw();
  } catch (e) {
    console.error(e);
    if (M3 === me && $('m3dmsg')) $('m3dmsg').textContent = tr('The 3D view could not load (no internet, or WebGL is off).');
  }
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
  });
}
$('mat3dBtn').onclick = m3dOpen;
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
