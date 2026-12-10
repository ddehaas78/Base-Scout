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
const m3dClose = () => {
  if (M3 && M3.ro) M3.ro.disconnect();
  if (M3) d3Free(M3.gl);
  M3 = null; M3_GHOST = null;   // the pale copy of the textures (32 MB): made again the next time
  const b = $('mat3d'); if (b) b.remove(); $('mat3dBtn').classList.remove('on');
};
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
    const items = g.pal.map(([n, P]) => { const { half, part, ...q } = P; return matItemOf(n, half === 'upper' || part === 'head' ? q : P).map(x => x[0]); });   // each block → its items (both halves of a door)
    const gotNow = () => g.pal.map((_, s) => me.all || items[s].every(id => MAT && MAT.have && MAT.have[id]));   // per block kind: all its items ticked (none to gather: solid)
    let got = gotNow();
    // the renderer reads the blocks from two live views of the same blocks: the solid ones (gathered) and the ghost ones
    const ds = window.deepslate, states = g.pal.map(([n, P]) => new ds.BlockState('minecraft:' + n, P));
    const C = 8, ck = p => Math.floor(p[0] / C) + ',' + Math.floor(p[1] / C) + ',' + Math.floor(p[2] / C);   // a block's chunk
    const pos = new Array(g.n), chunk = new Array(g.n), at = new Int32Array(size[0] * size[1] * size[2]), idx = p => (p[0] * size[1] + p[1]) * size[2] + p[2];
    for (let i = 0; i < g.n; i++) { pos[i] = [g.X[i] - lo[0], g.Y[i] - lo[1], g.Z[i] - lo[2]]; chunk[i] = ck(pos[i]); at[idx(pos[i])] = i + 1; }
    let only = null;   // while a few chunks are built again: the blocks the renderer goes through are theirs only
    const view = solid => ({
      getSize: () => size,
      getBlocks: () => {
        const out = [];
        for (let i = 0; i < g.n; i++) if (got[g.S[i]] === solid && (!only || only.has(chunk[i]))) out.push({ pos: pos[i], state: states[g.S[i]] });
        return out;
      },
      getBlock: p => {
        if (p[0] < 0 || p[1] < 0 || p[2] < 0 || p[0] >= size[0] || p[1] >= size[1] || p[2] >= size[2]) return null;
        const i = at[idx(p)] - 1;
        return i >= 0 && got[g.S[i]] === solid ? { pos: pos[i], state: states[g.S[i]] } : null;
      },
    });
    const solid = view(true), ghost = view(false);
    const cv = $('m3dc'), gl = cv.getContext('webgl');
    if (!gl) throw new Error('webgl');
    const R = new ds.StructureRenderer(gl, solid, res, { chunkSize: C, useInvisibleBlockBuffer: false });
    const RG = new ds.StructureRenderer(gl, ghost, m3dGhost(res), { chunkSize: C, useInvisibleBlockBuffer: false });
    Object.assign(me, { R, RG, cv, gl, yaw: 0.7, pitch: 0.6, dist: Math.max(size[0], size[1], size[2]) * 0.8 + 6, center: [size[0] / 2, size[1] / 2, size[2] / 2] });
    // a tick: only the chunks (8 blocks a side) holding a block that changed, and the chunks beside it (the faces between
    // them show or hide), are built again; most of the build changing (Tick all, Whole build): everything
    const chunks = Math.ceil(size[0] / C) * Math.ceil(size[1] / C) * Math.ceil(size[2] / C);
    const NEAR = [[0, 0, 0], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    me.rebuild = () => {
      const now = gotNow(), changed = now.map((v, s) => v !== got[s]);
      got = now;
      const todo = new Map();
      for (let i = 0; i < g.n && todo.size <= chunks / 2; i++) if (changed[g.S[i]]) for (const d of NEAR) {
        const c = [Math.floor((pos[i][0] + d[0]) / C), Math.floor((pos[i][1] + d[1]) / C), Math.floor((pos[i][2] + d[2]) / C)];
        todo.set(c.join(','), c);
      }
      if (todo.size > chunks / 2) { R.setStructure(solid); RG.setStructure(ghost); }
      else if (todo.size) {
        const list = [...todo.values()];
        only = new Set(todo.keys());
        try { R.updateStructureBuffers(list); RG.updateStructureBuffers(list); } finally { only = null; }
      }
      m3dDraw();
    };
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
$('mat3dBtn').onpointerenter = d3Warm;   // the game's files start loading before the click (js/06i-3d.js)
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
