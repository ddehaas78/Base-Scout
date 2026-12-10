// ---------- Materials tab: drop a schematic, get the list of what to gather, tick what you have ----------
// Reads .litematic (Litematica), .schem (WorldEdit / Sponge 1-3), .nbt (the game's structure blocks) and old
// .schematic files (MCEdit / Schematica, block numbers before 1.13). Blocks become the items you need to place them:
// one door for its two halves, two slabs for a double slab, a torch for a wall torch, seeds for wheat, and so on.

// ---- NBT, the game's file format (gzip or not) ----
async function matUnzip(buf) {
  const b = new Uint8Array(buf);
  if (b[0] !== 0x1f || b[1] !== 0x8b) return b;
  const s = new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}
function matNbt(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), td = new TextDecoder();
  let p = 0;
  const str = () => { const n = v.getUint16(p); p += 2; const s = td.decode(b.subarray(p, p + n)); p += n; return s; };
  const read = t => {
    switch (t) {
      case 1: return v.getInt8(p++);
      case 2: p += 2; return v.getInt16(p - 2);
      case 3: p += 4; return v.getInt32(p - 4);
      case 4: p += 8; return { hi: v.getInt32(p - 8), lo: v.getUint32(p - 4) };
      case 5: p += 4; return v.getFloat32(p - 4);
      case 6: p += 8; return v.getFloat64(p - 8);
      case 7: { const n = v.getInt32(p); p += 4; const a = new Int8Array(b.buffer, b.byteOffset + p, n); p += n; return a; }
      case 8: return str();
      case 9: { const et = v.getInt8(p++), n = v.getInt32(p); p += 4; const a = []; for (let i = 0; i < n; i++) a.push(read(et)); return a; }
      case 10: { const o = {}; for (;;) { const tt = v.getInt8(p++); if (!tt) return o; const k = str(); o[k] = read(tt); } }
      case 11: { const n = v.getInt32(p); p += 4; const a = new Int32Array(n); for (let i = 0; i < n; i++, p += 4) a[i] = v.getInt32(p); return a; }
      case 12: {   // longs as pairs of 32-bit halves: [lo, hi, lo, hi…]
        const n = v.getInt32(p); p += 4; const a = new Uint32Array(n * 2);
        for (let i = 0; i < n; i++, p += 8) { a[2 * i + 1] = v.getUint32(p); a[2 * i] = v.getUint32(p + 4); }
        return { longs: a, n };
      }
    }
    throw new Error('Not an NBT file');
  };
  const t = v.getInt8(p++); if (t !== 10) throw new Error('Not an NBT file');
  str(); return read(10);
}
// "minecraft:oak_stairs[facing=north,half=top]" → ['oak_stairs', {facing:'north', half:'top'}]
function matState(s) {
  const m = /^(?:[a-z0-9_.-]+:)?([a-z0-9_]+)(?:\[(.*)\])?$/.exec(s); if (!m) return [s, {}];
  const props = {}; if (m[2]) for (const kv of m[2].split(',')) { const [k, val] = kv.split('='); props[k] = val; }
  return [m[1], props];
}

// ---- the formats: each gives every block with its place, { pal: [[name, props]], X, Y, Z, S, n } (S: index in pal) ----
function matGrid() {
  let cap = 1 << 14, n = 0, X = new Int32Array(cap), Y = new Int32Array(cap), Z = new Int32Array(cap), S = new Int32Array(cap);
  const grow = A => { const B = new Int32Array(cap); B.set(A); return B; };
  return {
    add(x, y, z, k) {
      if (n === cap) { cap *= 2; X = grow(X); Y = grow(Y); Z = grow(Z); S = grow(S); }
      X[n] = x; Y[n] = y; Z[n] = z; S[n++] = k;
    },
    done(pal) { return { pal, X: X.subarray(0, n), Y: Y.subarray(0, n), Z: Z.subarray(0, n), S: S.subarray(0, n), n }; },
  };
}
const MAT_AIR = new Set(['air', 'cave_air', 'void_air', 'structure_void']);
const matAirs = pal => pal.map(s => !s || MAT_AIR.has(s[0]));
function matLitematic(root) {
  const G = matGrid(), pal = [], key = new Map();
  for (const R of Object.values(root.Regions || {})) {
    const local = (R.BlockStatePalette || []).map(e => {   // regions have their own palettes: one for the whole file
      const st = [String(e.Name).replace(/^minecraft:/, ''), e.Properties || {}], k = st[0] + JSON.stringify(st[1]);
      if (!key.has(k)) { key.set(k, pal.length); pal.push(st); }
      return key.get(k);
    });
    const air = matAirs(local.map(i => pal[i]));
    const sx = R.Size.x, sy = R.Size.y, sz = R.Size.z, ax = Math.abs(sx), ay = Math.abs(sy), az = Math.abs(sz);
    const P = R.Position || { x: 0, y: 0, z: 0 }, ox = P.x + (sx < 0 ? sx + 1 : 0), oy = P.y + (sy < 0 ? sy + 1 : 0), oz = P.z + (sz < 0 ? sz + 1 : 0);
    const n = ax * ay * az, L = R.BlockStates.longs;
    const bits = Math.max(2, 32 - Math.clz32(local.length - 1)), mask = bits >= 32 ? 0xffffffff : (1 << bits) - 1;
    const word = w => L[w] || 0;   // 32-bit words, lowest first
    for (let i = 0; i < n; i++) {   // values packed one after the other, across longs (Litematica's way)
      const bit = i * bits, w = bit >>> 5, o = bit & 31;
      const v = ((o + bits <= 32 ? word(w) >>> o : (word(w) >>> o) | (word(w + 1) << (32 - o))) & mask) >>> 0;
      if (v >= local.length || air[v]) continue;
      G.add(ox + i % ax, oy + Math.floor(i / (ax * az)), oz + Math.floor(i / ax) % az, local[v]);
    }
  }
  return G.done(pal);
}
function matSponge(root) {
  const S = root.Schematic || root;
  const B = S.Blocks || S;   // version 3 keeps them under Blocks
  const palObj = B.Palette || S.Palette; if (!palObj) return null;
  const data = B.Data || S.BlockData; if (!data) return null;
  const pal = []; for (const [k, i] of Object.entries(palObj)) pal[i] = matState(k);
  for (let i = 0; i < pal.length; i++) if (!pal[i]) pal[i] = ['air', {}];
  const air = matAirs(pal), W = S.Width, L = S.Length, n = W * S.Height * L, G = matGrid();
  for (let i = 0, p = 0; i < n && p < data.length; i++) {   // varints, x first, then z, then y
    let v = 0, s = 0, byte;
    do { byte = data[p++] & 0xff; v |= (byte & 0x7f) << s; s += 7; } while (byte & 0x80);
    if (v < pal.length && !air[v]) G.add(i % W, Math.floor(i / (W * L)), Math.floor(i / W) % L, v);
  }
  return G.done(pal);
}
function matStructure(root) {
  const palList = root.palette || (root.palettes && root.palettes[0]); if (!palList || !root.blocks) return null;
  const pal = palList.map(e => [String(e.Name || e.id).replace(/^minecraft:/, ''), e.Properties || e.properties || {}]);
  const air = matAirs(pal), G = matGrid();
  for (const b of root.blocks) if (b.state < pal.length && !air[b.state]) G.add(b.pos[0], b.pos[1], b.pos[2], b.state);
  return G.done(pal);
}
function matLegacy(root) {
  if (!root.Blocks || !root.Data) return null;
  const ids = root.Blocks, data = root.Data, add = root.AddBlocks || root.Add, W = root.Width, L = root.Length;
  let map = null;   // Schematica writes its own numbers → names
  if (root.SchematicaMapping) { map = {}; for (const [k, v] of Object.entries(root.SchematicaMapping)) map[v] = k.replace(/^minecraft:/, ''); }
  const pal = [], key = new Map(), G = matGrid();
  for (let i = 0; i < ids.length; i++) {
    let id = ids[i] & 0xff;
    if (add) id |= ((add[i >> 1] >> ((i & 1) ? 0 : 4)) & 0xf) << 8;
    const k = id * 16 + (data[i] & 0xf);
    let s = key.get(k);
    if (s === undefined) {
      const d = data[i] & 0xf, st = map ? [map[id] || 'unknown_' + id, legacyProps(map[id], d)] : legacyState(id, d);
      s = st && !MAT_AIR.has(st[0]) ? pal.push(st) - 1 : -1; key.set(k, s);
    }
    if (s >= 0) G.add(i % W, Math.floor(i / (W * L)), Math.floor(i / W) % L, s);
  }
  return G.done(pal);
}
// how many of each block state
function matStates(g) {
  const c = new Array(g.pal.length).fill(0);
  for (let i = 0; i < g.n; i++) c[g.S[i]]++;
  return g.pal.map((s, i) => [s[0], s[1], c[i]]).filter(x => x[2]);
}

// ---- old block numbers (before 1.13) → today's names (the usual building blocks) ----
const COLORS = ['white', 'orange', 'magenta', 'light_blue', 'yellow', 'lime', 'pink', 'gray', 'light_gray', 'cyan', 'purple', 'blue', 'brown', 'green', 'red', 'black'];
const WOODS = ['oak', 'spruce', 'birch', 'jungle', 'acacia', 'dark_oak'];
const legacyProps = (name, d) => (/slab$/.test(name || '') && d >= 8 ? { type: 'top' } : /door$/.test(name || '') && d >= 8 ? { half: 'upper' } : {});
function legacyState(id, d) {
  const c = COLORS[d], w = WOODS[d & 7] || 'oak';
  const T = {
    0: 'air', 1: ['stone', 'granite', 'polished_granite', 'diorite', 'polished_diorite', 'andesite', 'polished_andesite'][d] || 'stone', 2: 'grass_block',
    3: ['dirt', 'coarse_dirt', 'podzol'][d] || 'dirt', 4: 'cobblestone', 5: w + '_planks', 6: w + '_sapling', 7: 'bedrock', 8: 'water', 9: 'water', 10: 'lava', 11: 'lava',
    12: d ? 'red_sand' : 'sand', 13: 'gravel', 14: 'gold_ore', 15: 'iron_ore', 16: 'coal_ore', 17: (WOODS[d & 3]) + '_log', 18: (WOODS[d & 3]) + '_leaves', 19: 'sponge', 20: 'glass',
    21: 'lapis_ore', 22: 'lapis_block', 23: 'dispenser', 24: ['sandstone', 'chiseled_sandstone', 'cut_sandstone'][d & 3] || 'sandstone', 25: 'note_block', 26: 'red_bed',
    27: 'powered_rail', 28: 'detector_rail', 29: 'sticky_piston', 30: 'cobweb', 31: ['dead_bush', 'short_grass', 'fern'][d] || 'short_grass', 32: 'dead_bush', 33: 'piston', 34: 'piston_head',
    35: c + '_wool', 37: 'dandelion', 38: ['poppy', 'blue_orchid', 'allium', 'azure_bluet', 'red_tulip', 'orange_tulip', 'white_tulip', 'pink_tulip', 'oxeye_daisy'][d] || 'poppy',
    39: 'brown_mushroom', 40: 'red_mushroom', 41: 'gold_block', 42: 'iron_block',
    43: ['smooth_stone_slab', 'sandstone_slab', 'oak_slab', 'cobblestone_slab', 'brick_slab', 'stone_brick_slab', 'nether_brick_slab', 'quartz_slab'][d & 7],
    44: ['smooth_stone_slab', 'sandstone_slab', 'oak_slab', 'cobblestone_slab', 'brick_slab', 'stone_brick_slab', 'nether_brick_slab', 'quartz_slab'][d & 7],
    45: 'bricks', 46: 'tnt', 47: 'bookshelf', 48: 'mossy_cobblestone', 49: 'obsidian', 50: 'torch', 51: 'fire', 52: 'spawner', 53: 'oak_stairs', 54: 'chest', 55: 'redstone_wire',
    56: 'diamond_ore', 57: 'diamond_block', 58: 'crafting_table', 59: 'wheat', 60: 'farmland', 61: 'furnace', 62: 'furnace', 63: 'oak_sign', 64: 'oak_door', 65: 'ladder', 66: 'rail',
    67: 'cobblestone_stairs', 68: 'oak_wall_sign', 69: 'lever', 70: 'stone_pressure_plate', 71: 'iron_door', 72: 'oak_pressure_plate', 73: 'redstone_ore', 74: 'redstone_ore',
    75: 'redstone_torch', 76: 'redstone_torch', 77: 'stone_button', 78: 'snow', 79: 'ice', 80: 'snow_block', 81: 'cactus', 82: 'clay', 83: 'sugar_cane', 84: 'jukebox', 85: 'oak_fence',
    86: 'carved_pumpkin', 87: 'netherrack', 88: 'soul_sand', 89: 'glowstone', 90: 'nether_portal', 91: 'jack_o_lantern', 92: 'cake', 93: 'repeater', 94: 'repeater',
    95: c + '_stained_glass', 96: 'oak_trapdoor', 97: 'infested_stone', 98: ['stone_bricks', 'mossy_stone_bricks', 'cracked_stone_bricks', 'chiseled_stone_bricks'][d] || 'stone_bricks',
    99: 'brown_mushroom_block', 100: 'red_mushroom_block', 101: 'iron_bars', 102: 'glass_pane', 103: 'melon', 104: 'pumpkin_stem', 105: 'melon_stem', 106: 'vine', 107: 'oak_fence_gate',
    108: 'brick_stairs', 109: 'stone_brick_stairs', 110: 'mycelium', 111: 'lily_pad', 112: 'nether_bricks', 113: 'nether_brick_fence', 114: 'nether_brick_stairs', 115: 'nether_wart',
    116: 'enchanting_table', 117: 'brewing_stand', 118: 'cauldron', 119: 'end_portal', 120: 'end_portal_frame', 121: 'end_stone', 122: 'dragon_egg', 123: 'redstone_lamp', 124: 'redstone_lamp',
    125: w + '_planks', 126: w + '_slab', 127: 'cocoa', 128: 'sandstone_stairs', 129: 'emerald_ore', 130: 'ender_chest', 131: 'tripwire_hook', 132: 'tripwire', 133: 'emerald_block',
    134: 'spruce_stairs', 135: 'birch_stairs', 136: 'jungle_stairs', 137: 'command_block', 138: 'beacon', 139: d ? 'mossy_cobblestone_wall' : 'cobblestone_wall', 140: 'flower_pot',
    141: 'carrots', 142: 'potatoes', 143: 'oak_button', 144: 'skeleton_skull', 145: 'anvil', 146: 'trapped_chest', 147: 'light_weighted_pressure_plate', 148: 'heavy_weighted_pressure_plate',
    149: 'comparator', 150: 'comparator', 151: 'daylight_detector', 152: 'redstone_block', 153: 'nether_quartz_ore', 154: 'hopper',
    155: ['quartz_block', 'chiseled_quartz_block', 'quartz_pillar'][d] || 'quartz_pillar', 156: 'quartz_stairs', 157: 'activator_rail', 158: 'dropper', 159: c + '_terracotta',
    160: c + '_stained_glass_pane', 161: (d & 1 ? 'dark_oak' : 'acacia') + '_leaves', 162: (d & 1 ? 'dark_oak' : 'acacia') + '_log', 163: 'acacia_stairs', 164: 'dark_oak_stairs',
    165: 'slime_block', 166: 'barrier', 167: 'iron_trapdoor', 168: ['prismarine', 'prismarine_bricks', 'dark_prismarine'][d] || 'prismarine', 169: 'sea_lantern', 170: 'hay_block',
    171: c + '_carpet', 172: 'terracotta', 173: 'coal_block', 174: 'packed_ice', 175: ['sunflower', 'lilac', 'tall_grass', 'large_fern', 'rose_bush', 'peony'][d & 7] || 'sunflower',
    176: 'white_banner', 177: 'white_wall_banner', 178: 'daylight_detector', 179: ['red_sandstone', 'chiseled_red_sandstone', 'cut_red_sandstone'][d & 3] || 'red_sandstone', 180: 'red_sandstone_stairs',
    181: 'red_sandstone_slab', 182: 'red_sandstone_slab', 183: 'spruce_fence_gate', 184: 'birch_fence_gate', 185: 'jungle_fence_gate', 186: 'dark_oak_fence_gate', 187: 'acacia_fence_gate',
    188: 'spruce_fence', 189: 'birch_fence', 190: 'jungle_fence', 191: 'dark_oak_fence', 192: 'acacia_fence', 193: 'spruce_door', 194: 'birch_door', 195: 'jungle_door', 196: 'acacia_door',
    197: 'dark_oak_door', 198: 'end_rod', 199: 'chorus_plant', 200: 'chorus_flower', 201: 'purpur_block', 202: 'purpur_pillar', 203: 'purpur_stairs', 204: 'purpur_slab', 205: 'purpur_slab',
    206: 'end_stone_bricks', 207: 'beetroots', 208: 'dirt_path', 209: 'end_gateway', 210: 'repeating_command_block', 211: 'chain_command_block', 212: 'frosted_ice', 213: 'magma_block',
    214: 'nether_wart_block', 215: 'red_nether_bricks', 216: 'bone_block', 217: 'structure_void', 218: 'observer', 219: c + '_shulker_box',
    235: c + '_glazed_terracotta', 251: c + '_concrete', 252: c + '_concrete_powder', 255: 'structure_block',
  };
  if (id >= 219 && id <= 234) return [COLORS[id - 219] + '_shulker_box', {}];
  if (id >= 235 && id <= 250) return [COLORS[id - 235] + '_glazed_terracotta', {}];
  let n = T[id]; if (!n) return ['unknown_' + id, {}];
  const props = {};
  if (id === 43 || id === 125 || id === 181) props.type = 'double';
  if ([44, 126, 182, 205].includes(id) && d >= 8) props.type = 'top';
  if ([26].includes(id) && d >= 8) props.part = 'head';
  if ([64, 71, 193, 194, 195, 196, 197].includes(id) && d >= 8) props.half = 'upper';
  if (id === 175 && d >= 8) props.half = 'upper';
  if (id === 78) props.layers = String((d & 7) + 1);
  return [n, props];
}

// ---- blocks → the items you place them with ----
const MAT_SKIP = new Set(['air', 'cave_air', 'void_air', 'structure_void', 'water', 'lava', 'bubble_column', 'fire', 'soul_fire', 'nether_portal', 'end_portal', 'end_gateway',
  'piston_head', 'moving_piston', 'frosted_ice', 'barrier', 'light', 'jigsaw', 'structure_block', 'bedrock', 'spawner', 'unknown']);
const MAT_AS = {   // blocks placed with another item
  wall_torch: 'torch', soul_wall_torch: 'soul_torch', redstone_wall_torch: 'redstone_torch', copper_wall_torch: 'copper_torch', redstone_wire: 'redstone', tripwire: 'string',
  wheat: 'wheat_seeds', carrots: 'carrot', potatoes: 'potato', beetroots: 'beetroot_seeds', cocoa: 'cocoa_beans', sweet_berry_bush: 'sweet_berries', pumpkin_stem: 'pumpkin_seeds',
  attached_pumpkin_stem: 'pumpkin_seeds', melon_stem: 'melon_seeds', attached_melon_stem: 'melon_seeds', torchflower_crop: 'torchflower_seeds', pitcher_crop: 'pitcher_pod',
  kelp_plant: 'kelp', bamboo_sapling: 'bamboo', cave_vines: 'glow_berries', cave_vines_plant: 'glow_berries', twisting_vines_plant: 'twisting_vines', weeping_vines_plant: 'weeping_vines',
  big_dripleaf_stem: 'big_dripleaf', farmland: 'dirt', dirt_path: 'dirt', powder_snow: 'powder_snow_bucket', tall_seagrass: 'seagrass', infested_stone: 'stone',
  infested_cobblestone: 'cobblestone', infested_stone_bricks: 'stone_bricks', infested_deepslate: 'deepslate', redstone_lamp: 'redstone_lamp', lit_furnace: 'furnace',
  chorus_plant: 'chorus_fruit', water_cauldron: 'cauldron', lava_cauldron: 'cauldron', powder_snow_cauldron: 'cauldron', budding_amethyst: 'amethyst_block',
};
// one block → the items it is placed with: [[id, how many]]
function matItemOf(name0, P) {
  let name = name0;
  if (MAT_SKIP.has(name) || name.startsWith('unknown_')) return [];
  if (P.half === 'upper' || P.part === 'head') return [];   // doors, tall flowers, beds: counted once, by their lower part
  if (/candle_cake$/.test(name)) return [['cake', 1], [name.replace('_cake', ''), 1]];   // a cake with a candle on it
  if (name.startsWith('potted_')) { const f = name.slice(7); return [['flower_pot', 1], [f === 'azalea_bush' ? 'azalea' : f === 'flowering_azalea_bush' ? 'flowering_azalea' : f, 1]]; }
  if (/_wall_sign$/.test(name)) name = name.replace('_wall_sign', '_sign');
  else if (/_wall_hanging_sign$/.test(name)) name = name.replace('_wall_hanging_sign', '_hanging_sign');
  else if (/_wall_banner$/.test(name)) name = name.replace('_wall_banner', '_banner');
  else if (/_wall_head$|_wall_skull$/.test(name)) name = name.replace('_wall_', '_');
  else if (/_wall_fan$/.test(name)) name = name.replace('_wall_fan', '_fan');
  else if (MAT_AS[name]) name = MAT_AS[name];
  let n = 1;
  if (P.type === 'double' && /slab$/.test(name)) n = 2;
  if (P.candles) n = +P.candles;
  if (P.pickles) n = +P.pickles;
  if (P.eggs) n = +P.eggs;
  if (P.flower_amount) n = +P.flower_amount;
  if (P.segment_amount) n = +P.segment_amount;
  if (name === 'snow' && P.layers) n = +P.layers;
  return [[name, n]];
}
function matItems(states) {
  const items = new Map();
  for (const [name, P, c] of states) for (const [id, n] of matItemOf(name, P)) items.set(id, (items.get(id) || 0) + n * c);
  return [...items].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

// ---- reading a dropped file ----
async function matParse(buf) {
  const root = matNbt(await matUnzip(buf));
  const grid = root.Regions ? matLitematic(root) : (root.Schematic || root.Palette || root.BlockData) ? matSponge(root)
    : (root.palette || root.palettes) && root.blocks ? matStructure(root) : matLegacy(root);
  if (!grid) throw new Error('Unknown schematic format');
  return { root, grid };
}
async function matRead(file) {
  const buf = await file.arrayBuffer(), { root, grid } = await matParse(buf);
  const meta = root.Metadata || {};
  return { name: String(meta.Name || file.name.replace(/\.[^.]+$/, '')), file: file.name, items: matItems(matStates(grid)), grid, buf };
}

// ---- the list ----
let MAT = null;   // { name, file, items: [[id, count]], have: { id: 1 }, part: { id: how many gathered so far } }
try { MAT = JSON.parse(localStorage.getItem('basescout.mats') || 'null'); } catch {}
const matSave = () => { try { localStorage.setItem('basescout.mats', JSON.stringify(MAT)); } catch {} };
const matName = id => (typeof MAT_NAMES !== 'undefined' && MAT_NAMES[id]) || id.replace(/_/g, ' ').replace(/^./, c => c.toUpperCase());   // the game's name (js/13a-matnames.js)
const matStack = id => MAT_16.has(id) || /_sign$|_banner$|snowball|ender_pearl|egg$|bucket$/.test(id) ? 16 : MAT_1.test(id) ? 1 : 64;
function matStacks(n, id) {   // "3 stacks + 12", or in shulker boxes when it's a lot
  const S = matStack(id);
  if (S === 1) return '';
  const sh = Math.floor(n / (27 * S)), st = Math.floor((n % (27 * S)) / S), r = n % S, out = [];
  if (sh) out.push(`${sh} <span>${sh > 1 ? 'shulker boxes' : 'shulker box'}</span>`);
  if (st) out.push(`${st} <span>${st > 1 ? 'stacks' : 'stack'}</span>`);
  if (r && (sh || st)) out.push(String(r));
  return out.join(' + ');
}
const MAT_16 = new Set(['snowball', 'ender_pearl', 'egg', 'armor_stand', 'honey_bottle']);
const MAT_1 = /_bed$|_door$|^cake$|_boat$|minecart|_banner_pattern|_shulker_box$|^shulker_box$|_bucket$/;
// a picture for an item or block: the item's own, else the block's (its face, its top…), else the block it's made of
function matTex(id) {
  const base = id.replace(/_(stairs|slab|wall|fence_gate|fence|button|pressure_plate)$/, ''), out = [];
  if (typeof LOOT_ICONS !== 'undefined' && LOOT_ICONS[id]) return [LOOT_ICONS[id]];
  out.push('item/' + id, 'block/' + id, 'block/' + id + '_front', 'block/' + id + '_top', 'block/' + id + '_side');
  if (base !== id) out.push('block/' + base + '_planks', 'block/' + base + 's', 'block/' + base, 'block/' + base.replace(/_brick$/, '_bricks'), 'block/' + base + '_block');
  if (/_wool$|_carpet$/.test(id)) out.push('block/' + id.replace(/_carpet$/, '_wool'));
  if (/_bed$/.test(id)) out.push('block/' + id.replace(/_bed$/, '_wool'));   // beds have no flat picture: their colour's wool
  return out.map(t => texUrl(t));
}
function matImg(id) {
  const drawn = typeof MI_CACHE !== 'undefined' && MI_CACHE.get(id);   // already drawn like the game's (js/13b-maticons.js)
  if (drawn) return `<img alt="" class="mi" src="${drawn}">`;
  const list = matTex(id);
  return `<img alt="" data-mi="${id}" src="${list[0]}" data-alt="${escH(JSON.stringify(list.slice(1)))}" onerror="const a=JSON.parse(this.dataset.alt);if(a.length){this.src=a.shift();this.dataset.alt=JSON.stringify(a)}else{this.onerror=null;this.classList.add('none')}">`;
}
function matCount() {   // "3 / 13 gathered" and the bar
  const have = MAT.have || {}, total = MAT.items.length, got = MAT.items.filter(([id]) => have[id]).length;
  const blocks = MAT.items.reduce((s, [, n]) => s + n, 0);
  $('matProgress').innerHTML = `<b>${got}</b> / ${total} <span>gathered</span> · ${fmt(blocks)} <span>blocks</span>`;
  $('matBar').style.width = (total ? 100 * got / total : 0) + '%';
}
// every change of the ticks: kept for Revert (up to 50 steps back); the 3D view redrawn after the list has shown the tick
let matBefore = [];
function matSet(have, full, undo, part = MAT.part || {}) {
  if (!undo) { matBefore.push({ have: { ...(MAT.have || {}) }, part: { ...(MAT.part || {}) } }); if (matBefore.length > 50) matBefore.shift(); }
  $('matUndo').disabled = !matBefore.length;
  MAT.have = have; MAT.part = part; matSave();
  if (full) renderMat(); else matCount();
  if (typeof M3 !== 'undefined' && M3 && M3.rebuild) setTimeout(M3.rebuild, 30);   // the ticked blocks turn solid
}
function renderMat() {
  const box = $('matList'), on = !!(MAT && MAT.items.length);
  $('matHead').hidden = !on; $('matEmpty').hidden = on;
  if (!on) { box.innerHTML = ''; return; }
  const have = MAT.have || (MAT.have = {}), part = MAT.part || {}, q = $('matFind').value.trim().toLowerCase(), hide = $('matHide').checked;
  $('matTitle').textContent = MAT.name;
  matCount();
  const shown = id => (typeof tr === 'function' ? tr(matName(id)) : matName(id)).toLowerCase();
  const left = ([id, n]) => have[id] ? -1 : n - (part[id] || 0);   // most left to gather first, what you have at the bottom
  const rows = MAT.items.filter(([id]) => (!hide || !have[id]) && (!q || id.includes(q.replace(/ /g, '_')) || matName(id).toLowerCase().includes(q) || shown(id).includes(q)))
    .sort((a, b) => left(b) - left(a) || b[1] - a[1]);
  box.innerHTML = rows.map(([id, n]) => { const p = !have[id] && part[id];   // some gathered already: orange, what's left
    return `<label class="matrow${have[id] ? ' got' : p ? ' part' : ''}" data-id="${id}" title="Double-click to say how many you have">
    <input type="checkbox"${have[id] ? ' checked' : ''}><i class="slot">${matImg(id)}</i>
    <span class="mn">${escH(matName(id))}</span><span class="mc">${p ? fmt(p) + ' / ' : ''}${fmt(n)}</span><span class="ms">${matStacks(p ? n - p : n, id)}${p ? ' <span>left</span>' : ''}</span></label>`; }).join('')
    || '<p class="hint">Nothing left to show.</p>';
  if (typeof miUpgrade === 'function') miUpgrade(box);   // blocks in 3D, like in the game's inventory
}
$('matList').addEventListener('change', e => {
  const row = e.target.closest('.matrow'); if (!row || !MAT) return;
  const id = row.dataset.id, have = { ...(MAT.have || {}) }, part = { ...(MAT.part || {}) }, wasPart = id in part;
  if (e.target.checked) have[id] = 1; else delete have[id];
  delete part[id];   // ticked or unticked: no longer partly gathered
  row.classList.toggle('got', e.target.checked);   // only this row changes (redrawing the whole list was slow)
  matSet(have, $('matHide').checked || wasPart, false, part);
});
// a click ticks the item a moment later, so that a double-click (how many you have, below) never ticks and unticks it
let matClick = 0;
$('matList').addEventListener('click', e => {
  const row = e.target.closest('.matrow'); if (!row || !e.detail) return;   // detail 0: the keyboard, ticked at once
  e.preventDefault(); clearTimeout(matClick);
  if (e.detail === 1) matClick = setTimeout(() => { const c = row.querySelector('input'); c.checked = !c.checked; c.dispatchEvent(new Event('change', { bubbles: true })); }, 230);
}, true);
$('matList').addEventListener('dblclick', e => {
  const row = e.target.closest('.matrow'); if (!row || !MAT) return;
  const id = row.dataset.id;
  const S = matStack(id), n = (MAT.items.find(x => x[0] === id) || [])[1] || 0, now = (MAT.have || {})[id] ? n : (MAT.part || {})[id] || 0;
  const a = document.createElement('div'); a.className = 'matask';
  a.innerHTML = `<div class="panel p3daskbox" role="dialog" aria-labelledby="mataskT">${row.querySelector('.slot').outerHTML}<h3 id="mataskT">${escH(tr(matName(id)))}</h3>
    <p>${escH(tr('How many do you have?'))}</p><p class="matnum">${S > 1 ? `<input type="number" id="mataskS" min="0" value="${Math.floor(now / S)}"> ${escH(tr('stacks'))} +` : ''}
      <input type="number" id="mataskN" min="0" value="${S > 1 ? now % S : now}"> ${escH(tr('blocks'))} / ${fmt(n)}</p>
    <div class="p3daskbtns"><button type="button" id="mataskOk">OK</button><button type="button" id="mataskNo">${escH(tr('Cancel'))}</button></div></div>`;
  document.body.append(a);
  const inp = $('mataskN'), inS = $('mataskS'), first = inS || inp; first.focus(); first.select();
  const end = ok => {
    if (ok) {
      const v = Math.max(0, Math.min(n, Math.floor((inS ? +inS.value * S : 0) + (+inp.value || 0)))), have = { ...(MAT.have || {}) }, part = { ...(MAT.part || {}) };
      delete have[id]; delete part[id];
      if (v >= n) have[id] = 1; else if (v > 0) part[id] = v;
      matSet(have, true, false, part);
    }
    a.remove();
  };
  $('mataskOk').onclick = () => end(true); $('mataskNo').onclick = () => end(false);
  a.addEventListener('pointerdown', ev => { if (ev.target === a) end(false); });
  a.addEventListener('keydown', ev => { if (ev.key === 'Enter') end(true); else if (ev.key === 'Escape') { ev.stopPropagation(); end(false); } });
});
// several schematics (dropped together, or added to the open list): their lists add up, the 3D view puts them side by side
async function matLoad(files, add) {
  files = [...files]; if (!files.length) return;
  try {
    const got = await Promise.all(files.map(matRead)), old = add && MAT ? MAT : null;
    const sum = new Map(old ? old.items : []);
    for (const r of got) for (const [id, n] of r.items) sum.set(id, (sum.get(id) || 0) + n);
    const items = [...sum].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])), was = new Map(old ? old.items : []);
    const have = { ...(old && old.have) }, part = { ...(old && old.part) };
    for (const [id, n] of items) if (have[id] && n > was.get(id)) { delete have[id]; part[id] = was.get(id); }   // ticked, but now more is needed: orange
    const bufs = (old ? await matStored() : []).concat(got.map(r => r.buf));
    MAT = { name: (old ? [old.name] : []).concat(got.map(r => r.name)).join(' + '), file: (old ? [old.file] : []).concat(got.map(r => r.file)).join(', '), items, have, part };
    MATG = old ? null : matJoin(got.map(r => r.grid));
    matBefore = []; $('matUndo').disabled = true; matSave(); matKeep(bufs); m3dClose(); renderMat();
    toast(old ? 'Schematic added' : 'Schematic loaded');
  }
  catch (err) { console.error(err); toast('This file could not be read as a schematic.', 'bad'); }
}
$('matFile').onchange = e => { matLoad(e.target.files); e.target.value = ''; };
$('matAddFile').onchange = e => { matLoad(e.target.files, true); e.target.value = ''; };
$('matAdd').onclick = () => $('matAddFile').click();
const dz = $('matDrop');
dz.addEventListener('dragover', e => { e.preventDefault(); dz.classList.add('over'); });
dz.addEventListener('dragleave', () => dz.classList.remove('over'));
dz.addEventListener('drop', e => { e.preventDefault(); dz.classList.remove('over'); matLoad(e.dataTransfer.files); });
$('matFind').oninput = renderMat;
$('matHide').onchange = renderMat;
$('matAll').onclick = () => { if (MAT) matSet(Object.fromEntries(MAT.items.map(([id]) => [id, 1])), true); };
$('matNone').onclick = () => { if (MAT) matSet({}, true, false, {}); };
$('matUndo').onclick = () => { if (MAT && matBefore.length) { const b = matBefore.pop(); matSet(b.have, true, true, b.part); } };
$('matCopy').onclick = () => {   // what's left to gather, as a Discord message (Discord takes at most 2000 characters)
  if (!MAT) return;
  const part = MAT.part || {}, left = MAT.items.filter(([id]) => !(MAT.have || {})[id]);
  const lines = left.map(([id, n]) => {
    n -= part[id] || 0;
    const st = matStacks(n, id).replace(/<span>([^<]*)<\/span>/g, (_, w) => tr(w));
    return `- ${tr(matName(id))}: **${fmt(n)}**${st ? ` (${st})` : ''}`;
  });
  const title = MAT.name.replace(/[*_~`|\\]/g, '\\$&');   // kept as typed: no bold or italics from its own characters
  let txt = `**${title}** · ${tr('Left to gather')}`, i = 0;
  for (; i < lines.length && txt.length + 1 + lines[i].length <= 1980; i++) txt += '\n' + lines[i];
  if (i < lines.length) txt += `\n… +${lines.length - i}`;
  copy(txt, 'List copied, ready to paste on Discord');
};

try { renderMat(); } catch (e) { console.error(e); }   // a list kept from last time: shown at once (a fault here must not stop the page)
