// ---------- inventory icons, drawn like the game's: blocks in 3D (their own model, turned the way the inventory shows them) ----------
// The game's files come from misode/mcmeta (26.3): item definitions, block and item models, and the texture atlas.
// Each icon is drawn once on a canvas (faces of the model's cubes, lit like the inventory: top bright, sides darker) and kept.
const MI_BASE = 'https://raw.githubusercontent.com/misode/mcmeta/';
let MI_RES = null;
function miResources() {
  if (!MI_RES) MI_RES = (async () => {
    const json = u => fetch(MI_BASE + u).then(r => { if (!r.ok) throw new Error(u); return r.json(); });
    const [items, models, uv, atlas] = await Promise.all([json('26.3-summary/assets/item_definition/data.min.json'), json('26.3-summary/assets/model/data.min.json'),
      json('26.3-atlas/all/data.min.json'),
      // decoded by us (an ImageBitmap), not by an <img>: Chrome kept one more decoded copy (17 MB) of an <img> at each reload
      fetch(MI_BASE + '26.3-atlas/all/atlas.png').then(r => { if (!r.ok) throw new Error('atlas'); return r.blob(); }).then(b => createImageBitmap(b))]);
    return { items, models, uv, atlas };
  })().catch(e => { MI_RES = null; throw e; });
  return MI_RES;
}
const miBare = s => String(s || '').replace(/^minecraft:/, '');
// a model with its parents merged: textures, elements, the inventory view
function miModel(R, name) {
  const out = { textures: {}, elements: null, gui: null };
  for (let p = miBare(name), n = 0; p && n < 20; n++) {
    const m = R.models[p]; if (!m) break;
    for (const [k, v] of Object.entries(m.textures || {})) if (!(k in out.textures)) out.textures[k] = v;
    if (!out.elements && m.elements) out.elements = m.elements;
    if (!out.gui && m.display && m.display.gui) out.gui = m.display.gui;
    p = miBare(m.parent);
  }
  return out;
}
const miRef = t => (t && typeof t === 'object' ? t.sprite : t);   // 26.x can write { sprite, force_translucent }
const miTex = (M, t) => { t = miRef(t); for (let i = 0; i < 10 && t && t[0] === '#'; i++) t = miRef(M.textures[t.slice(1)]); return t && miBare(t); };
function miParts(d) {   // the models an item definition draws: [{ model, tr, tint }]
  const t = miBare(d && d.type);
  if (t === 'model') { const c = (d.tints || [])[0]; return [{ model: d.model, tint: c && (c.type === 'minecraft:constant' ? c.value : c.type === 'minecraft:grass' ? 0x91bd59 : c.default != null ? c.default : null) }]; }
  if (t === 'composite') return d.models.flatMap(m => miParts(m).map(p => ({ ...p, tr: m.transformation || p.tr })));
  if (t === 'select' || t === 'condition' || t === 'range_dispatch') return miParts(d.fallback || d.on_false || (d.cases && d.cases[0] && d.cases[0].model) || (d.entries && d.entries[0] && d.entries[0].model));
  if (t === 'special' && d.base) return [{ model: d.base }];
  return [];
}
// two canvases, used again for every icon (one per icon and per shade made Chrome keep thousands of them, more at each reload):
// MI_OUT gets the icon, MI_TMP one face at a time, shaded (darker sides, tinted grass and leaves) before it goes on MI_OUT
const miCanvas = () => { const c = document.createElement('canvas'); c.width = c.height = MI_SIZE; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return g; };
let MI_OUT = null, MI_TMP = null, MI_MASK = null;
function miShadeTmp(light, tint, paint) {   // paint(g) draws the picture on g; it is darkened / tinted, then put on MI_OUT
  const clear = g => { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, MI_SIZE, MI_SIZE); };
  if (!MI_MASK) MI_MASK = miCanvas();
  const m = MI_MASK, t = MI_TMP; clear(m); paint(m); m.setTransform(1, 0, 0, 1, 0, 0);
  if (light !== 1 || tint != null) {
    const r = tint != null ? ((tint >> 16) & 255) / 255 : 1, gg = tint != null ? ((tint >> 8) & 255) / 255 : 1, b = tint != null ? (tint & 255) / 255 : 1;
    clear(t); t.drawImage(m.canvas, 0, 0);
    t.globalCompositeOperation = 'multiply'; t.fillStyle = `rgb(${255 * r * light},${255 * gg * light},${255 * b * light})`; t.fillRect(0, 0, MI_SIZE, MI_SIZE);
    t.globalCompositeOperation = 'destination-in'; t.drawImage(m.canvas, 0, 0);   // keep the picture's own see-through parts
    t.globalCompositeOperation = 'source-over';
    MI_OUT.setTransform(1, 0, 0, 1, 0, 0); MI_OUT.drawImage(t.canvas, 0, 0);
  } else { MI_OUT.setTransform(1, 0, 0, 1, 0, 0); MI_OUT.drawImage(m.canvas, 0, 0); }
}
const MI_LIGHT = { up: 1, down: .5, north: .8, south: .8, east: .6, west: .6 };
const MI_FACES = {   // corner at uv (0,0), direction of u, direction of v, as seen from outside
  north: [(f, t) => [t[0], t[1], f[2]], [-1, 0, 0], [0, -1, 0]], south: [(f, t) => [f[0], t[1], t[2]], [1, 0, 0], [0, -1, 0]],
  west: [(f, t) => [f[0], t[1], f[2]], [0, 0, 1], [0, -1, 0]], east: [(f, t) => [t[0], t[1], t[2]], [0, 0, -1], [0, -1, 0]],
  up: [(f, t) => [f[0], t[1], f[2]], [1, 0, 0], [0, 0, 1]], down: [(f, t) => [f[0], f[1], t[2]], [1, 0, 0], [0, 0, -1]],
};
const miUV = (face, f, t) => ({ down: [f[0], 16 - t[2], t[0], 16 - f[2]], up: [f[0], f[2], t[0], t[2]], north: [16 - t[0], 16 - t[1], 16 - f[0], 16 - f[1]],
  south: [f[0], 16 - t[1], t[0], 16 - f[1]], west: [f[2], 16 - t[1], t[2], 16 - f[1]], east: [16 - t[2], 16 - t[1], 16 - f[2], 16 - f[1]] })[face];
const miRot = (ax, a) => { const c = Math.cos(a), s = Math.sin(a); return ax === 'x' ? [[1, 0, 0], [0, c, -s], [0, s, c]] : ax === 'y' ? [[c, 0, s], [0, 1, 0], [-s, 0, c]] : [[c, -s, 0], [s, c, 0], [0, 0, 1]]; };
const miMul = (a, b) => a.map((r, i) => [0, 1, 2].map(j => r[0] * b[0][j] + r[1] * b[1][j] + r[2] * b[2][j]));
const miApply = (m, v) => [0, 1, 2].map(i => m[i][0] * v[0] + m[i][1] * v[1] + m[i][2] * v[2]);
const miQuat = ([x, y, z, w]) => [[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]];
const MI_SIZE = 96;
function miDraw3d(R, parts) {
  if (!MI_OUT) { MI_OUT = miCanvas(); MI_TMP = miCanvas(); }
  MI_OUT.setTransform(1, 0, 0, 1, 0, 0); MI_OUT.clearRect(0, 0, MI_SIZE, MI_SIZE);
  const gui = parts[0].M.gui || { rotation: [30, 225, 0], translation: [0, 0, 0], scale: [.625, .625, .625] };
  const [ax, ay, az] = (gui.rotation || [0, 0, 0]).map(d => d * Math.PI / 180);
  const Rg = miMul(miMul(miRot('x', ax), miRot('y', ay)), miRot('z', az)), Tg = (gui.translation || [0, 0, 0]).map(v => v / 16), Sg = gui.scale || [1, 1, 1];
  const quads = [];
  for (const { M, tr, tint } of parts) {
    const Rt = tr ? miMul(miQuat(tr.left_rotation || [0, 0, 0, 1]), miQuat(tr.right_rotation || [0, 0, 0, 1])) : null, Tt = (tr && tr.translation) || [0, 0, 0];
    const place = v => {   // model point (0-16) → screen (-0.5…0.5, y up, z toward the viewer)
      let p = v.map(x => x / 16); if (Rt) p = miApply(Rt, p).map((q, i) => q + Tt[i]);
      p = p.map((q, i) => (q - .5) * Sg[i]); return miApply(Rg, p).map((q, i) => q + Tg[i]);
    };
    for (const e of M.elements) {
      const f = e.from, t = e.to, er = e.rotation;
      const rot = v => { if (!er || !er.angle) return v; const m = miRot(er.axis, er.angle * Math.PI / 180), o = er.origin; return miApply(m, v.map((q, i) => q - o[i])).map((q, i) => q + o[i]); };
      for (const [name, fc] of Object.entries(e.faces || {})) {
        const tx = miTex(M, fc.texture), box = tx && R.uv[tx]; if (!box) continue;
        const [corner, du, dv] = MI_FACES[name], ext = [0, 1, 2].map(i => t[i] - f[i]), c0 = corner(f, t);
        const su = du.reduce((s, d, i) => s + Math.abs(d) * ext[i], 0), sv = dv.reduce((s, d, i) => s + Math.abs(d) * ext[i], 0);
        const P0 = place(rot(c0)), PU = place(rot(c0.map((q, i) => q + du[i] * su))), PV = place(rot(c0.map((q, i) => q + dv[i] * sv)));
        const E1 = [PU[0] - P0[0], PU[1] - P0[1]], E2 = [PV[0] - P0[0], PV[1] - P0[1]];
        if (E1[0] * E2[1] - E1[1] * E2[0] > 0 && su && sv) continue;   // facing away
        quads.push({ depth: P0[2] + (PU[2] - P0[2] + PV[2] - P0[2]) / 2, P0, PU, PV, box, uv: fc.uv || miUV(name, f, t), rot: fc.rotation || 0, light: MI_LIGHT[name], tint: fc.tintindex != null ? tint : null });
      }
    }
  }
  quads.sort((a, b) => a.depth - b.depth);
  const px = (x, y) => [(.5 - x) * MI_SIZE, (.5 - y) * MI_SIZE];   // seen from the inventory's side: fronts on the left, like the game
  for (const q of quads) {
    const [bx, by, bw, bh] = q.box, k = bw / 16, kh = (bh > bw ? bw : bh) / 16;
    let [u0, v0, u1, v1] = q.uv;
    // the face's corners in atlas pixels, turned if the face says so
    let A = [bx + u0 * k, by + v0 * kh], B = [bx + u1 * k, by + v0 * kh], C = [bx + u0 * k, by + v1 * kh];
    for (let r = 0; r < (q.rot / 90 | 0) % 4; r++) { const D = [B[0] + C[0] - A[0], B[1] + C[1] - A[1]]; [A, B, C] = [C, A, D]; }
    const s0 = px(q.P0[0], q.P0[1]), s1 = px(q.PU[0], q.PU[1]), s2 = px(q.PV[0], q.PV[1]);
    // the affine map atlas → screen that sends A, B, C to s0, s1, s2
    const ux = B[0] - A[0], uy = B[1] - A[1], vx = C[0] - A[0], vy = C[1] - A[1], det = ux * vy - uy * vx; if (!det) continue;
    const ia = vy / det, ib = -uy / det, ic = -vx / det, id = ux / det;   // inverse of [[ux vx],[uy vy]]
    const ex = [s1[0] - s0[0], s1[1] - s0[1]], ey = [s2[0] - s0[0], s2[1] - s0[1]];
    const a = ex[0] * ia + ey[0] * ib, b = ex[1] * ia + ey[1] * ib, cc = ex[0] * ic + ey[0] * id, d = ex[1] * ic + ey[1] * id;
    const x0 = Math.min(A[0], B[0], C[0], B[0] + C[0] - A[0]), y0 = Math.min(A[1], B[1], C[1], B[1] + C[1] - A[1]);
    const x1 = Math.max(A[0], B[0], C[0], B[0] + C[0] - A[0]), y1 = Math.max(A[1], B[1], C[1], B[1] + C[1] - A[1]);
    miShadeTmp(q.light, q.tint, g => {
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
      g.beginPath(); g.moveTo(...s0); g.lineTo(...s1); g.lineTo(s1[0] + s2[0] - s0[0], s1[1] + s2[1] - s0[1]); g.lineTo(...s2); g.closePath(); g.clip();
      g.setTransform(a, b, cc, d, s0[0] - a * A[0] - cc * A[1], s0[1] - b * A[0] - d * A[1]);
      g.drawImage(R.atlas, x0, y0, x1 - x0, y1 - y0, x0 - .02, y0 - .02, x1 - x0 + .04, y1 - y0 + .04);   // a hair bigger: no seams between faces
      g.restore();
    });
  }
  return MI_OUT.canvas.toDataURL();
}
function miDrawFlat(R, M, tint) {   // tint: the colour of the first layer (grass, vines, lily pads…)
  const layers = Object.keys(M.textures).filter(k => /^layer\d+$/.test(k)).sort().map(k => [k, R.uv[miBare(miRef(M.textures[k]))]]).filter(l => l[1]);
  if (!layers.length) return null;
  if (!MI_OUT) { MI_OUT = miCanvas(); MI_TMP = miCanvas(); }
  MI_OUT.setTransform(1, 0, 0, 1, 0, 0); MI_OUT.clearRect(0, 0, MI_SIZE, MI_SIZE);
  for (const [k, [x, y, w, h]] of layers) miShadeTmp(1, k === 'layer0' ? tint : null, g => g.drawImage(R.atlas, x, y, w, Math.min(w, h), 0, 0, MI_SIZE, MI_SIZE));
  return MI_OUT.canvas.toDataURL();
}
// chests are drawn by the game's own code from their entity picture: the same shape, as cubes (the picture is 64 px: uv = px / 4)
const miBoxUV = (x, y, w, h, d) => ({   // the usual layout of a box on an entity picture, at (x, y), w wide, h high, d deep
  down: [x + d, y, x + d + w, y + d], up: [x + d + w, y, x + d + 2 * w, y + d],   // entity pictures are drawn upside down: top and bottom swap
  east: [x, y + d, x + d, y + d + h], north: [x + d, y + d, x + d + w, y + d + h], west: [x + d + w, y + d, x + 2 * d + w, y + d + h], south: [x + 2 * d + w, y + d, x + 2 * d + 2 * w, y + d + h] });
function miChestModel(tex) {
  const el = (from, to, uv) => ({ from, to, faces: Object.fromEntries(Object.entries(uv).map(([f, u]) => [f, { texture: '#c', uv: u.map(v => v / 4) }])) });
  return { textures: { c: tex }, gui: null,   // seen like a block: its front (with the latch) on the left
    elements: [el([1, 0, 1], [15, 10, 15], miBoxUV(0, 19, 14, 10, 14)), el([1, 9, 1], [15, 14, 15], miBoxUV(0, 0, 14, 5, 14)), el([7, 7, 0], [9, 11, 1], miBoxUV(0, 0, 2, 4, 1))] };
}
const MI_CHESTS = { chest: 'entity/chest/normal', trapped_chest: 'entity/chest/trapped', ender_chest: 'entity/chest/ender' };
const miCopper = (id, what) => { const m = new RegExp('^(?:waxed_)?(?:(exposed|weathered|oxidized)_)?copper_' + what + '$').exec(id); return m ? (m[1] ? '_' + m[1] : '') : null; };
// the copper golem statue, from its entity picture (64 px), standing
function miGolemModel(tex) {
  const el = (from, to, uv) => ({ from, to, faces: Object.fromEntries(Object.entries(uv).map(([f, u]) => [f, { texture: '#c', uv: u.map(v => v / 4) }])) });
  return { textures: { c: tex }, gui: null, elements: [
    el([4, 0, 6], [8, 5, 10], miBoxUV(0, 27, 4, 5, 4)), el([8, 0, 6], [12, 5, 10], miBoxUV(16, 27, 4, 5, 4)),   // legs
    el([4, 5, 5], [12, 11, 11], miBoxUV(0, 15, 8, 6, 6)),   // body
    el([1, 1, 6], [4, 11, 10], miBoxUV(36, 16, 3, 10, 4)), el([12, 1, 6], [15, 11, 10], miBoxUV(50, 16, 3, 10, 4)),   // arms
    el([4, 11, 3], [12, 16, 13], miBoxUV(0, 0, 8, 5, 10)) ] };   // head
}
// blocks the game draws with its own code (no block model): a model made here, for the icons and the 3D views.
// → { M: model (0-16 units, front to the north), turn: 'facing' | 'rotation' | null, gui } or null
const miEl = (tex, tw, th) => (from, to, [x, y, w, h, d]) => {   // a box, its faces cut from an entity picture (tw × th px)
  const kx = tw / 16, ky = th / 16, b = miBoxUV(x, y, w, h, d);
  return { from, to, faces: Object.fromEntries(Object.entries(b).map(([f, u]) => [f, { texture: tex, uv: [u[0] / kx, u[1] / ky, u[2] / kx, u[3] / ky] }])) };
};
const miCube = (from, to, tex) => ({ from, to, faces: Object.fromEntries(['up', 'down', 'north', 'south', 'east', 'west'].map(f => [f, { texture: tex, uv: [0, 0, 16, 16] }])) });
const MI_HEADS = { skeleton: ['entity/skeleton/skeleton', 64, 32], wither_skeleton: ['entity/skeleton/wither_skeleton', 64, 32], zombie: ['entity/zombie/zombie', 64, 64],
  creeper: ['entity/creeper/creeper', 64, 32], player: ['entity/player/wide/steve', 64, 64], piglin: ['entity/piglin/piglin', 64, 64] };
function miSpecial(id, in3d) {
  const bed = in3d && /^(\w+?)_bed$/.exec(id);
  if (bed && COLORS.includes(bed[1])) return { M: { textures: { w: 'block/' + bed[1] + '_wool', p: 'block/oak_planks' }, elements: [{ from: [0, 3, 0], to: [16, 9, 16], faces: { up: { texture: '#w' }, north: { texture: '#w' }, south: { texture: '#w' }, east: { texture: '#w' }, west: { texture: '#w' }, down: { texture: '#p' } } }, miCube([0, 0, 0], [3, 3, 3], '#p'), miCube([13, 0, 0], [16, 3, 3], '#p'), miCube([0, 0, 13], [3, 3, 16], '#p'), miCube([13, 0, 13], [16, 3, 16], '#p')] }, turn: null };
  const chest = MI_CHESTS[id] || (miCopper(id, 'chest') != null && 'entity/chest/copper' + miCopper(id, 'chest'));
  if (chest) return { M: miChestModel(chest), turn: 'facing' };
  const golem = miCopper(id, 'golem_statue');
  if (golem != null) return { M: miGolemModel('entity/copper_golem/copper_golem' + golem), turn: 'facing' };
  if (/shulker_box$/.test(id)) return { M: { textures: { a: 'block/' + id }, elements: [miCube([0, 0, 0], [16, 16, 16], '#a')] }, turn: null };
  let m = /^(\w+?)_(wall_)?(skull|head)$/.exec(id);
  if (m && MI_HEADS[m[1]]) {
    const [tex, tw, th] = MI_HEADS[m[1]], el = miEl('#h', tw, th), wide = m[1] === 'piglin' ? 1 : 0, wall = !!m[2];
    return { M: { textures: { h: tex }, elements: [el([4 - wide, wall ? 4 : 0, wall ? 8 : 4], [12 + wide, wall ? 12 : 8, wall ? 16 : 12], [0, 0, 8 + 2 * wide, 8, 8])] }, turn: wall ? 'facing' : 'rotation' };
  }
  m = /^(\w+?)_(wall_)?banner$/.exec(id);
  if (m && COLORS.includes(m[1])) {   // the cloth in the colour's wool, the pole from the banner picture
    const wall = !!m[2];
    const cloth = wall ? miCube([-2, -24, 14], [18, 14, 15], '#w') : miCube([-2, 2, 6], [18, 42, 7], '#w');
    const pole = wall ? miCube([-2, 14, 14], [18, 16, 16], '#p') : miCube([7, 0, 7], [9, 42, 9], '#p');
    const top = wall ? null : miCube([-2, 42, 6], [18, 44, 8], '#p');
    return { M: { textures: { w: 'block/' + m[1] + '_wool', p: 'block/oak_planks' }, elements: [cloth, pole, top].filter(Boolean) }, turn: wall ? 'facing' : 'rotation',
      gui: { rotation: [30, 225, 0], translation: [0, -4, 0], scale: [.3, .3, .3] } };
  }
  if (id === 'decorated_pot') return { M: { textures: { s: 'entity/decorated_pot/decorated_pot_side', b: 'entity/decorated_pot/decorated_pot_base' }, elements: [
    { from: [1, 0, 1], to: [15, 16, 15], faces: Object.fromEntries(['north', 'south', 'east', 'west'].map(f => [f, { texture: '#s' }]).concat([['up', { texture: '#b', uv: [0, 6.5, 7, 13.5] }], ['down', { texture: '#b', uv: [7, 6.5, 14, 13.5] }]])) },
    miEl('#b', 32, 32)([4, 16, 4], [12, 20, 12], [0, 0, 8, 4, 8])] }, turn: 'facing' };
  if (id === 'conduit') return { M: { textures: { c: 'block/conduit' }, elements: [miCube([5, 5, 5], [11, 11, 11], '#c')] }, turn: null };
  return null;
}
// the block states → how to turn the model: for deepslate's BlockDefinition
function miSpecialDef(model, turn) {
  if (turn === 'facing') return { variants: Object.fromEntries([['north', 0], ['east', 90], ['south', 180], ['west', 270]].map(([f, y]) => ['facing=' + f, { model, y }])) };
  if (turn === 'rotation') return { variants: Object.fromEntries([...Array(16).keys()].map(r => ['rotation=' + r, { model, y: (Math.round(r / 4) * 90 + 180) % 360 }])) };
  return { variants: { '': { model } } };
}
const MI_CACHE = new Map();
async function miIcon(id) {   // → data URL, or null when the game draws it some other way
  if (MI_CACHE.has(id)) return MI_CACHE.get(id);
  const R = await miResources(), def = R.items[id];
  let url = null;
  const sp = miSpecial(id);
  if (sp && Object.values(sp.M.textures).every(t => R.uv[t])) url = miDraw3d(R, [{ M: { ...sp.M, gui: sp.gui || null } }]);
  else if (def) {
    const parts = miParts(def.model).map(p => ({ ...p, M: miModel(R, p.model) }));
    const solid = parts.filter(p => p.M.elements);
    url = solid.length ? miDraw3d(R, solid) : parts[0] ? miDrawFlat(R, parts[0].M, parts[0].tint) : null;
  }
  MI_CACHE.set(id, url); return url;
}
// swap the pictures of a list for the drawn ones, once the game's files are here
async function miUpgrade(root) {
  let R; try { R = await miResources(); } catch { return; }
  for (const img of root.querySelectorAll('img[data-mi]')) {
    const id = img.dataset.mi; img.removeAttribute('data-mi');
    try { const u = await miIcon(id); if (u) { img.onerror = null; img.src = u; img.classList.remove('none'); img.classList.add('mi'); } } catch (e) { console.error(id, e); }
  }
}
