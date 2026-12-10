// ---------- Seed map > Show on map: slime chunks (Overworld) ----------
// Java's formula: new Random(seed + (int)(x*x*4987142) + (int)(x*5947611) + (long)(z*z)*4392871 + (int)(z*389711) ^ 987234911)
// .nextInt(10) == 0, for chunk x, z. Only the low 48 bits of the sum count (Random keeps 48), so it is done in exact Number
// arithmetic, mod 2^48, in two 24-bit halves (checked against cubiomes' isSlimeChunk). Slimes spawn there below y 40.
const SL48 = 2 ** 48, SL24 = 2 ** 24;
const slMod = v => ((v % SL48) + SL48) % SL48;
const slMul = (a, b) => { const al = a % SL24, ah = (a - al) / SL24, bl = b % SL24, bh = (b - bl) / SL24; return (al * bl + ((ah * bl + al * bh) % SL24) * SL24) % SL48; };
const slXor = (a, b) => { const al = a % SL24, bl = b % SL24; return (((a - al) / SL24) ^ ((b - bl) / SL24)) * SL24 + ((al ^ bl) >>> 0); };
function isSlimeChunk(seedLo, x, z) {
  let s = slMod(seedLo + Math.imul(Math.imul(x, x), 4987142) + Math.imul(x, 5947611) + Math.imul(z, 389711));
  s = (s + slMul(slMod(Math.imul(z, z)), 4392871)) % SL48;
  s = slXor(slXor(s, 987234911), 0x5DEECE66D);   // the salt, then Random's scramble
  for (;;) {
    s = (slMul(s, 0x5DEECE66D) + 11) % SL48;
    const bits = Math.floor(s / 131072), val = bits % 10;   // next(31), then nextInt(10)
    if (bits - val + 9 < 2 ** 31) return val === 0;
  }
}
// kept by squares of 16 × 16 chunks, one byte per chunk (a number key; forgotten when the seed changes)
const SLIME_REG = new Map();
let slimeSeed = null, slimeLo = 0, slimeCv = null, slimeLast = '', slimeList = [];
function slimeRegion(rx, rz) {
  const k = (rx + 1048576) * 2097152 + rz + 1048576; let r = SLIME_REG.get(k);
  if (r) return r;
  if (SLIME_REG.size > 4000) SLIME_REG.clear();
  r = new Uint8Array(256);
  for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) r[j * 16 + i] = isSlimeChunk(slimeLo, rx * 16 + i, rz * 16 + j) ? 1 : 0;
  SLIME_REG.set(k, r); return r;
}
// green squares on the slime chunks; returns false when zoomed out too far to show them. The picture (one pixel per chunk)
// is only made again when the chunks on screen change, not at each frame
function drawSlime(M) {
  const seed = parseSeed($('seed').value); if (seed === null) return true;
  const { ctx, cv } = M, s = M.view.s, d = drawScale();
  if (s * 16 < 6) return false;   // a chunk under 6 pixels: too small to read
  if (seed !== slimeSeed) { slimeSeed = seed; slimeLo = Number(BigInt.asUintN(48, BigInt(seed))); SLIME_REG.clear(); slimeLast = ''; }
  const [x0, z0] = M.toWorld(0, 0), [x1, z1] = M.toWorld(cv.width, cv.height);
  const c0 = Math.floor(x0 / 16), d0 = Math.floor(z0 / 16), W = Math.floor(x1 / 16) - c0 + 1, H = Math.floor(z1 / 16) - d0 + 1;
  const edges = s * 16 >= 10, key = [c0, d0, W, H, edges].join();
  if (key !== slimeLast) {
    slimeLast = key; slimeList = [];
    if (!slimeCv) slimeCv = document.createElement('canvas');
    if (slimeCv.width < W || slimeCv.height < H) { slimeCv.width = Math.max(W, slimeCv.width); slimeCv.height = Math.max(H, slimeCv.height); }
    const g = slimeCv.getContext('2d'), img = g.createImageData(W, H), px = new Uint32Array(img.data.buffer);
    const on = new Uint32Array(new Uint8Array([70, 230, 90, 120]).buffer)[0];
    const r0 = Math.floor(c0 / 16), r1 = Math.floor((c0 + W - 1) / 16), q0 = Math.floor(d0 / 16), q1 = Math.floor((d0 + H - 1) / 16);
    for (let rz = q0; rz <= q1; rz++) for (let rx = r0; rx <= r1; rx++) {   // square by square: one look-up for 256 chunks
      const R = slimeRegion(rx, rz);
      const i0 = Math.max(0, c0 - rx * 16), i1 = Math.min(15, c0 + W - 1 - rx * 16), j0 = Math.max(0, d0 - rz * 16), j1 = Math.min(15, d0 + H - 1 - rz * 16);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (R[j * 16 + i]) {
        const cx = rx * 16 + i, cz = rz * 16 + j; px[(cz - d0) * W + cx - c0] = on;
        if (edges) slimeList.push(cx, cz);
      }
    }
    g.putImageData(img, 0, 0);
  }
  const [sx, sy] = M.scr(c0 * 16, d0 * 16);
  ctx.save(); ctx.imageSmoothingEnabled = false;
  ctx.drawImage(slimeCv, 0, 0, W, H, sx, sy, W * 16 * s, H * 16 * s);
  if (slimeList.length) {   // close in: a dark green edge round each one
    ctx.beginPath();
    for (let k = 0; k < slimeList.length; k += 2) { const [a, b] = M.scr(slimeList[k] * 16, slimeList[k + 1] * 16); ctx.rect(a + .5, b + .5, 16 * s - 1, 16 * s - 1); }
    ctx.lineWidth = 1.5 * d; ctx.strokeStyle = 'rgba(20,110,40,.9)'; ctx.stroke();
  }
  ctx.restore();
  return true;
}
