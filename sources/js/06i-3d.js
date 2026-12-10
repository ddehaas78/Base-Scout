// ---------- structure plans in 3D: the "3D" button of the plan view ----------
// Loaded only when asked: the renderer is misode's deepslate (MIT), and the game's own files come from misode/mcmeta
// (block models, textures, and each piece's structure file). The pieces are put where the plan has them (js/06h-topview.js).

const D3_LIB = ['https://cdn.jsdelivr.net/npm/deepslate@0.27.3/dist/deepslate.umd.cjs', 'https://unpkg.com/deepslate@0.27.3/dist/deepslate.umd.cjs'];
const MCMETA = 'https://raw.githubusercontent.com/misode/mcmeta/';
const D3_SKIP = new Set(['minecraft:air', 'minecraft:structure_void', 'minecraft:jigsaw', 'minecraft:structure_block', 'minecraft:cave_air']);
const D3_LIMITS = "3D view: villages, camps and outposts stand on flat ground (the real hills are not known here). Strongholds, mineshafts, fortresses and jungle temples are built by the game's code, not from files: they show as simple rooms. Big structures, like ancient cities, can be slow on a weak computer. The first time, about 4 MB of game files are loaded from the internet (only into the browser, nothing is saved in your folders).";

function d3Script(urls) {
  return new Promise((ok, bad) => {
    if (window.deepslate) return ok();
    const s = document.createElement('script'); s.src = urls[0];
    s.onload = () => ok(); s.onerror = () => urls.length > 1 ? d3Script(urls.slice(1)).then(ok, bad) : bad(new Error('3D library'));
    document.head.append(s);
  });
}
let D3_RES = null;   // the game's block models and textures, once
function d3Resources() {
  if (!D3_RES) D3_RES = (async () => {
    await d3Script(D3_LIB);
    const ds = window.deepslate, json = u => fetch(MCMETA + u).then(r => { if (!r.ok) throw new Error(u); return r.json(); });
    // the models and the atlas are the icons' own (js/13b-maticons.js): loaded once for both
    const [states, { models, uv, atlas }] = await Promise.all([json('26.3-summary/assets/block_definition/data.min.json'), miResources()]);
    const defs = {}, mods = {};
    for (const id in states) defs['minecraft:' + id] = ds.BlockDefinition.fromJson(states[id]);
    for (const id in models) mods['minecraft:' + id] = ds.BlockModel.fromJson(models[id]);
    // blocks the game draws in code (chests, heads, banners…): the models of js/13b-maticons.js
    for (const id in states) {
      const sp = miSpecial(id, true); if (!sp) continue;
      const name = 'minecraft:block/bs_' + id;
      mods[name] = ds.BlockModel.fromJson(sp.M); defs['minecraft:' + id] = ds.BlockDefinition.fromJson(miSpecialDef(name, sp.turn));
    }
    // and the renderer's own drawings of those same blocks are left out (its beds and banners use pictures the game no longer has)
    if (ds.SpecialRenderers && !ds.SpecialRenderers.bsPatched) {
      const own = ds.SpecialRenderers.getBlockMesh;
      ds.SpecialRenderers.getBlockMesh = (state, ...a) => miSpecial(state.getName().path, true) ? new ds.Mesh() : own(state, ...a);
      ds.SpecialRenderers.bsPatched = true;
    }
    Object.values(mods).forEach(m => m.flatten({ getBlockModel: id => mods[id] }));
    // the renderer wants power-of-two sides (each one on its own: 2048 × 4096, not a 4096 square, half the memory)
    const p2 = v => { let n = 1; while (n < v) n *= 2; return n; }, W = p2(atlas.width), H = p2(atlas.height);
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(atlas, 0, 0);
    const map = {};
    for (const id in uv) { const [u, v, du, dv] = uv[id], dv2 = du !== dv && id.startsWith('block/') ? du : dv; map[ds.Identifier.create(id).toString()] = [u / W, v / H, (u + du) / W, (v + dv2) / H]; }
    const tex = new ds.TextureAtlas(g.getImageData(0, 0, W, H), map);
    c.width = c.height = 0;   // the canvas is not needed any more
    // blocks that are a plain full cube whatever their state (stone, planks…): the faces they touch can't be seen
    const els = m => { for (let k = 0; m && k < 30; k++) { if (m.elements) return m.elements; m = models[String(m.parent || '').replace(/^minecraft:/, '')]; } return null; };
    const cube = name => { const e = els(models[String(name).replace(/^minecraft:/, '')]); return !!e && e.length === 1 && e[0].from.every(v => v === 0) && e[0].to.every(v => v === 16); };
    const full = new Set();
    for (const id in states) {
      const v = states[id].variants; if (!v || /glass|leaves|ice$|slime|honey|spawner|vault|trial|barrier|roots|grate|beacon|scaffold/.test(id)) continue;
      if (Object.values(v).every(x => (Array.isArray(x) ? x : [x]).every(m => cube(m.model)))) full.add('minecraft:' + id);
    }
    // a face against a full block is left out (about 4 times fewer faces to build and draw on a big build)
    const OPAQUE = { opaque: true }, SEE = { opaque: false };
    return {
      getBlockDefinition: id => defs[id.toString()], getBlockModel: id => mods[id.toString()],
      getTextureUV: id => tex.getTextureUV(id), getTextureAtlas: () => tex.getTextureAtlas(), getPixelSize: () => 1 / W,
      getBlockFlags: id => full.has(id.toString()) ? OPAQUE : SEE, getBlockProperties: () => null, getDefaultBlockProperties: () => null,
    };
  })().catch(e => { D3_RES = null; throw e; });
  return D3_RES;
}
const D3_PIECES = new Map();   // a structure file → its blocks [[x, y, z, name, properties]]
function d3Piece(name) {
  if (!D3_PIECES.has(name)) D3_PIECES.set(name, fetch(MCMETA + '26.3-data/data/minecraft/structure/' + name + '.nbt').then(r => r.arrayBuffer()).then(b => {
    const ds = window.deepslate, root = ds.NbtFile.read(new Uint8Array(b)).root;
    if (!root.has('palette') && root.has('palettes')) root.set('palette', root.getList('palettes').get(0));
    return ds.Structure.fromNbt(root).getBlocks().filter(b => !D3_SKIP.has(b.state.getName().toString()))
      .map(b => [b.pos[0], b.pos[1], b.pos[2], b.state.getName().toString(), b.state.getProperties()]);
  }).catch(() => []));
  return D3_PIECES.get(name);
}
// a block's own turn (stairs, doors, logs...): the piece's mirror (x flipped) then its quarter turns
const D3_CW = { north: 'east', east: 'south', south: 'west', west: 'north' };
function d3Turn(props, rot, mir) {
  const p = { ...props };
  if (mir) {
    if (p.facing === 'east' || p.facing === 'west') p.facing = p.facing === 'east' ? 'west' : 'east';
    if ('east' in p && 'west' in p) [p.east, p.west] = [p.west, p.east];
    if (p.rotation !== undefined) p.rotation = String((16 - +p.rotation) % 16);
    if (p.hinge) p.hinge = p.hinge === 'left' ? 'right' : 'left';
  }
  for (let i = 0; i < rot; i++) {
    if (D3_CW[p.facing]) p.facing = D3_CW[p.facing];
    if (D3_CW[p.horizontal_facing]) p.horizontal_facing = D3_CW[p.horizontal_facing];
    if (p.axis === 'x' || p.axis === 'z') p.axis = p.axis === 'x' ? 'z' : 'x';
    if ('north' in p && 'east' in p && 'south' in p && 'west' in p) [p.north, p.east, p.south, p.west] = [p.west, p.north, p.east, p.south];
    if (p.rotation !== undefined) p.rotation = String((+p.rotation + 4) % 16);
  }
  return p;
}
// every block of the plan, in the world: [[x, y, z, name, properties]]
async function d3Blocks(S) {
  const out = [], jobs = [];
  for (const p of S.pieces) {
    for (const [i, rot, pos] of p.top || []) jobs.push(d3Piece(JIG.names[i]).then(bs => { for (const [x, y, z, n, pr] of bs) { const w = turnPos([x, y, z], rot); out.push([w[0] + pos[0], w[1] + pos[1], w[2] + pos[2], n, d3Turn(pr, rot, 0)]); } }));
    if (p.topx) {
      const [name, rot, mir, px, pz, vx, vz, py = 0] = p.topx;
      jobs.push(d3Piece(name).then(bs => { for (const [x, y, z, n, pr] of bs) { const w = turnPos([(mir ? -x : x) - vx, 0, z - vz], rot); out.push([px + vx + w[0], py + y, pz + vz + w[2], n, d3Turn(pr, rot, mir)]); } }));
    }
  }
  await Promise.all(jobs);
  // pieces the game builds in code (strongholds, mineshafts, fortresses, jungle temples): a room, its walls in the plan's block
  const look = LOOK[planKind(S.key)], boxes = S.pieces.filter(p => !(p.top && p.top.length) && !p.topx && !p.only3d);
  const bid = t => 'minecraft:' + t.replace(/^block\//, '').replace(/_(top|side|still|0)$/, '');
  for (const p of boxes) {
    const tex = look ? look(p)[1] : ['block/stone_bricks'], wall = bid(tex[tex.length - 1]);
    const [x0, y0, z0] = p.b0, [x1, , z1] = p.b1, y1 = Math.max(p.b1[1], y0 + 4);
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++)
      if (y === y0 || y === y1 || x === x0 || x === x1 || z === z0 || z === z1) out.push([x, y, z, wall, {}]);
  }
  for (const c of S.chests) if (c.y3 == null && boxes.length) {   // their chests: on the floor of the room they are in
    const p = boxes.find(p => c.x >= p.b0[0] && c.x <= p.b1[0] && c.z >= p.b0[2] && c.z <= p.b1[2]);
    if (p) out.push([c.x, p.b0[1] + 1, c.z, c.cart ? 'minecraft:chest' : 'minecraft:chest', {}]);
  }
  return out;
}
// column-major 4 × 4 matrices, like the renderer's
const m4mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
const m4t = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
const m4rx = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); };
const m4ry = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); };

// the camera: it looks at "center" from "dist" away. Left button: look around from where it stands; right button: turn around
// the build's middle, always the same point (no jump, even after walking with Z); wheel: walk forward or back (no stop). onTap: a click without moving
function d3Controls(me, cv, mid, draw, onTap) {
  const axes = () => { const M = m4mul(m4rx(me.pitch), m4ry(me.yaw)); return { fwd: [-M[2], -M[6], -M[10]] }; };
  const add = (a, v, k) => { a[0] += v[0] * k; a[1] += v[1] * k; a[2] += v[2] * k; };
  let drag = null, down = null;
  cv.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; drag = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => {
    if (!drag) return;
    const look = e.buttons & 1, turn = !look && (e.buttons & 2);
    if (!look && !turn) { drag = null; return; }   // the button was let go outside the view
    const dx = e.clientX - drag[0], dy = e.clientY - drag[1]; drag[0] = e.clientX; drag[1] = e.clientY;
    if (look) {   // the eye stays put, the point it looks at moves around it
      const eye = me.center.slice(); add(eye, axes().fwd, -me.dist);
      me.yaw += dx * 0.006; me.pitch = Math.max(-1.5, Math.min(1.5, me.pitch + dy * 0.006));
      me.center = eye; add(me.center, axes().fwd, me.dist);
    } else {   // right: always round the same point, the build's middle ("mid"), wherever the eye has walked to.
      // The middle keeps its place on screen (no jump): the eye moves so that, seen from the turned camera, it is where it was
      const rot = () => m4mul(m4rx(me.pitch), m4ry(me.yaw)), V0 = rot();
      const eye = me.center.slice(); add(eye, axes().fwd, -me.dist);
      const d = [mid[0] - eye[0], mid[1] - eye[1], mid[2] - eye[2]];
      const q = [0, 1, 2].map(r => V0[r] * d[0] + V0[4 + r] * d[1] + V0[8 + r] * d[2]);   // the middle, in the camera's frame
      me.yaw += dx * 0.01; me.pitch = Math.max(-1.5, Math.min(1.5, me.pitch + dy * 0.01));
      const V1 = rot(), w = [0, 1, 2].map(c => V1[c * 4] * q[0] + V1[c * 4 + 1] * q[1] + V1[c * 4 + 2] * q[2]);   // back to the world, turned
      const eye2 = [mid[0] - w[0], mid[1] - w[1], mid[2] - w[2]];
      me.center = eye2; add(me.center, axes().fwd, me.dist);
    }
    draw();
  });
  cv.addEventListener('pointerup', e => {
    const tap = down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) <= 4; down = null; drag = null;
    if (tap && onTap) onTap(e);
  });
  cv.addEventListener('pointercancel', () => { drag = null; down = null; });   // (not lostpointercapture: it can come after the next press)
  cv.addEventListener('contextmenu', e => e.preventDefault());
  const step = Math.max(1, Math.max(mid[0], mid[2]) * 0.03);
  cv.addEventListener('wheel', e => { e.preventDefault(); add(me.center, axes().fwd, -Math.sign(e.deltaY) * step); draw(); }, { passive: false });
  // Z (W on a QWERTY keyboard: the key's place counts, not its letter) or the up arrow: walk forward where the view looks
  cv.tabIndex = 0;
  cv.addEventListener('pointerdown', () => cv.focus({ preventScroll: true }));
  const held = new Set(), KEYS = { KeyW: 1, ArrowUp: 1 };
  let last = 0;
  const fly = t => {
    if (!held.size || !cv.isConnected) { last = 0; return; }
    const dt = last ? Math.min(0.1, (t - last) / 1000) : 0; last = t;
    add(me.center, axes().fwd, Math.max(6, Math.max(mid[0], mid[2]) * 0.6) * dt);
    draw(); requestAnimationFrame(fly);
  };
  cv.addEventListener('keydown', e => {
    if (!KEYS[e.code]) return;
    e.preventDefault();
    if (!held.size) requestAnimationFrame(fly);
    held.add(e.code);
  });
  cv.addEventListener('keyup', e => held.delete(e.code));
  cv.addEventListener('blur', () => held.clear());
}
const d3View = me => m4mul(m4mul(m4mul(m4t(0, 0, -me.dist), m4rx(me.pitch)), m4ry(me.yaw)), m4t(-me.center[0], -me.center[1], -me.center[2]));

// roofs and ceilings off: in each column, the top blocks when there is air under them (a room), like the plan from above
function d3NoCeilings(blocks) {
  const cols = new Map();
  blocks.forEach((b, i) => { const k = b[0] + ',' + b[2]; let c = cols.get(k); if (!c) cols.set(k, c = []); c.push(i); });
  const off = new Set();
  for (const c of cols.values()) {
    c.sort((a, b) => blocks[b][1] - blocks[a][1]);   // top down
    let n = 1; while (n < c.length && blocks[c[n]][1] === blocks[c[n - 1]][1] - 1) n++;   // the top run
    if (n < c.length) for (let i = 0; i < n; i++) off.add(c[i]);   // more below, past some air: that run was a roof or a ceiling
  }
  return blocks.filter((b, i) => !off.has(i));
}
// the warning before the 3D view, in the site's own look (not the browser's grey box): resolves true for OK
function d3Ask(v) {
  return new Promise(done => {
    const old = $('p3dask'); if (old) old.remove();
    const a = document.createElement('div'); a.className = 'p3dask'; a.id = 'p3dask';
    a.innerHTML = `<div class="panel p3daskbox" role="alertdialog" aria-labelledby="p3daskT"><h3 id="p3daskT">${escH(tr('3D view'))}</h3><p>${escH(tr(D3_LIMITS))}</p>
      <div class="p3daskbtns"><button type="button" id="p3daskOk">OK</button><button type="button" id="p3daskNo">${escH(tr('Cancel'))}</button></div></div>`;
    v.append(a);
    const end = ok => { a.remove(); done(ok); };
    $('p3daskOk').onclick = () => end(true); $('p3daskNo').onclick = () => end(false);
    a.addEventListener('pointerdown', e => { e.stopPropagation(); if (e.target === a) end(false); });
    $('p3daskOk').focus();
  });
}
let D3 = null;   // the open 3D view
const has3d = S => S.key !== 'pyramid' && S.key !== 'treasure' && S.pieces.length > 0;
const d3Warm = () => d3Resources().catch(() => {});   // start loading the game's files early (pointer on a 3D button, the warning)
async function d3Open(S) {
  const v = $('pview'); if (!v) return;
  d3Warm();
  if (!await d3Ask(v)) return;
  d3Close();
  const box = document.createElement('div'); box.className = 'p3d'; box.id = 'p3d';
  box.innerHTML = `<canvas id="p3dc"></canvas><p class="p3dkeys">${escH(tr('Click the view, then hold Z (W on a QWERTY keyboard) to move forward.'))}</p><div class="p3dmarks" id="p3dmarks"></div><p class="p3dmsg" id="p3dmsg">${escH(tr('Loading the 3D view…'))}</p>
    <div class="p3dbar"><label class="check" for="p3droof"><input type="checkbox" id="p3droof" checked> <span>${escH(tr('No ceilings'))}</span></label><label>${escH(tr('Cut above'))} <input type="range" id="p3dcut" min="0" max="1" value="1"></label><button type="button" id="p3dback">${escH(tr('Top view'))}</button></div>`;
  v.append(box);
  $('p3dback').onclick = d3Close;
  const me = D3 = { S };
  try {
    const [res, blocks] = await Promise.all([d3Resources(), d3Resources().then(() => d3Blocks(S))]);
    if (D3 !== me) return;
    if (!blocks.length) throw new Error('no blocks');
    let lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (const b of blocks) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], b[i]); hi[i] = Math.max(hi[i], b[i]); }
    const size = [hi[0] - lo[0] + 1, hi[1] - lo[1] + 1, hi[2] - lo[2] + 1];
    const open = d3NoCeilings(blocks);
    const build = cut => { const st = new window.deepslate.Structure(size); for (const [x, y, z, n, p] of $('p3droof').checked ? open : blocks) if (y - lo[1] <= cut) st.addBlock([x - lo[0], y - lo[1], z - lo[2]], n, p); return st; };
    const cv = $('p3dc'), gl = cv.getContext('webgl');
    if (!gl) throw new Error('webgl');
    const R = new window.deepslate.StructureRenderer(gl, build(size[1]), res, { chunkSize: 16, useInvisibleBlockBuffer: false });
    // where each chest is, in the view's own blocks (the plan does not always know its height: then the container block found there)
    const at = new Map(); for (const b of blocks) if (/chest|barrel|shulker|decorated_pot|dispenser/.test(b[3])) at.set(b[0] + ',' + b[2], b[1]);
    me.chestPos = S.chests.map(c => { const y = c.y3 != null ? c.y3 : at.get(c.x + ',' + c.z); return y == null ? null : [c.x - lo[0] + .5, y - lo[1] + .5, c.z - lo[2] + .5]; });
    $('p3dmarks').innerHTML = S.chests.map((c, j) => `<button type="button" class="pchest${c.cart ? ' cart' : ''}" data-chest3="${j}" title="${escH(chestName(S, j))} ${j + 1}">${j + 1}</button>`).join('');
    Object.assign(me, { R, cv, gl, lo, size, yaw: 0.7, pitch: 0.6, dist: Math.max(size[0], size[2]) * 0.85 + 10, center: [size[0] / 2, size[1] / 2, size[2] / 2] });
    $('p3dmsg').remove();
    const cut = $('p3dcut'); cut.max = size[1] - 1; cut.value = size[1] - 1;
    $('p3droof').onchange = () => { R.setStructure(build(+cut.value)); d3Draw(); };
    let t = 0; cut.oninput = () => { clearTimeout(t); t = setTimeout(() => { R.setStructure(build(+cut.value)); d3Draw(); }, 120); };   // rebuilt when the slider stops
    d3Controls(me, cv, [size[0] / 2, size[1] / 2, size[2] / 2], d3Draw, e => {   // a click without moving: the chest number under it
      const hit = [...$('p3dmarks').querySelectorAll('[data-chest3]')].find(b => { if (b.hidden) return false; const r = b.getBoundingClientRect(); return e.clientX >= r.left - 2 && e.clientX <= r.right + 2 && e.clientY >= r.top - 2 && e.clientY <= r.bottom + 2; });
      if (hit) { planSel = +hit.dataset.chest3; renderPlan(); d3Draw(); }   // its contents, on the right
    });
    me.ro = new ResizeObserver(() => d3Draw()); me.ro.observe(cv);
    d3Draw();
  } catch (e) {
    console.error(e);
    if (D3 === me && $('p3dmsg')) $('p3dmsg').textContent = tr('The 3D view could not load (no internet, or WebGL is off).');
  }
}
function d3Draw() {
  const me = D3; if (!me || !me.R) return;
  if (me.raf) return;
  me.raf = requestAnimationFrame(() => {
    me.raf = 0;
    const { cv, R } = me, w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    R.setViewport(0, 0, w, h);
    const view = d3View(me);
    R.drawStructure(view);
    const p = me.chestPos && me.chestPos[planSel];   // the chest picked: outlined
    if (p) R.drawOutline(view, [p[0] - .5, p[1] - .5, p[2] - .5]);
    // every chest's number, seen through the blocks (x-ray), where the camera puts it
    const f = 1 / Math.tan(35 * Math.PI / 180), asp = w / h;
    $('p3dmarks').querySelectorAll('[data-chest3]').forEach(b => {
      const j = +b.dataset.chest3, q = me.chestPos[j]; b.classList.toggle('on', j === planSel);
      if (!q || !planShown(planCur, j)) { b.hidden = true; return; }
      const vx = view[0] * q[0] + view[4] * q[1] + view[8] * q[2] + view[12], vy = view[1] * q[0] + view[5] * q[1] + view[9] * q[2] + view[13], vz = view[2] * q[0] + view[6] * q[1] + view[10] * q[2] + view[14];
      if (vz > -0.2) { b.hidden = true; return; }   // behind the camera
      b.hidden = false; b.style.left = ((f / asp * vx / -vz + 1) / 2 * w) + 'px'; b.style.top = ((1 - f * vy / -vz) / 2 * h) + 'px';
    });
  });
}
// a closed view gives its graphics memory back at once (the browser would keep it until it runs out)
const d3Free = gl => { try { const x = gl && gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch {} };
function d3Close() {
  if (D3 && D3.ro) D3.ro.disconnect();
  if (D3) d3Free(D3.gl);
  D3 = null; const b = $('p3d'); if (b) b.remove();
}
