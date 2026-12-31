// Rechenarbeit je Kachel: entpacken, Normalen, Häuser, Bäume und Reben. Läuft im Worker, notfalls im Hauptprozess.
import { ShapeUtils, Vector2 } from '../lib/three.module.min.js';
import { paket } from './paket.js';
import { wege } from './wege.js';
const C = 256, SC = 384, Y0 = 240;
const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
async function unpack(buf) {
  const dv = new DataView(buf), n = dv.getUint32(4, true), raw = new Uint8Array(await new Response(new Blob([new Uint8Array(buf, 8, n)]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()), d = new DataView(raw.buffer), k = d.getUint32(0, true) & 255, s = []; s.eng = d.getUint32(0, true) > 255;
  for (let i = 0; i < k; i++) { const o = d.getUint32(4 + i * 8, true), l = d.getUint32(8 + i * 8, true); s.push(raw.slice(o, o + l)); } return s;
}
// Sparsam gepackte Kacheln der öffentlichen Seite: Höhen in 2 cm mit weicherer Vorhersage, Kanten in halber Feinheit
function heightsEng(b) {
  const n = C * C, q = new Int32Array(n), h = new Float32Array(n);
  for (let z = 0; z < C; z++) for (let x = 0; x < C; x++) { const k = z * C + x, p = x && z ? 3 * (q[k - 1] + q[k - C]) - 2 * q[k - C - 1] + 2 >> 2 : x ? q[k - 1] : z ? q[k - C] : 0; q[k] = p + (b[k] | b[n + k] << 8) & 65535; h[k] = q[k] / 50 + 200 - Y0; } return h;
}
function surfacesEng(b) { const o = surfaces(b); for (let i = 0; i < o.length; i++) if ((i & 3) < 3) o[i] *= 2; return o; }
function heights(b) { // Reste der Flächenvorhersage, untere und obere Bytes getrennt
  const n = C * C, q = new Uint16Array(n), h = new Float32Array(n);
  for (let z = 0; z < C; z++) for (let x = 0; x < C; x++) { const k = z * C + x, a = x ? q[k - 1] : z ? q[k - C] : 0, p = x && z ? a + q[k - C] - q[k - C - 1] : a; q[k] = p + (b[k] | b[n + k] << 8); h[k] = q[k] / 100 + 200 - Y0; } return h;
}
function surfaces(b) {
  const n = SC * SC, o = new Uint8Array(n * 4); for (let c = 0; c < 3; c++) for (let z = 0; z < SC; z++) for (let x = 0; x < SC; x++) { const k = z * SC + x, j = k * 4 + c, a = x ? o[j - 4] : z ? o[j - SC * 4] : 0; o[j] = (x && z ? a + o[j - SC * 4] - o[j - SC * 4 - 4] : a) + b[c * n + k]; } for (let i = 3; i < n * 4; i += 4) o[i] = 255; return o;
}
function mips(a, n, lv) { const o = [a]; let s = a, w = n; for (let l = 1; l <= lv; l++) { const m = w >> 1, d = new Uint8Array(m * m * 4); for (let z = 0; z < m; z++) for (let x = 0; x < m; x++) { const p = (z * 2 * w + x * 2) * 4, r = p + w * 4, q = (z * m + x) * 4; for (let c = 0; c < 4; c++) d[q + c] = s[p + c] + s[p + 4 + c] + s[r + c] + s[r + 4 + c] + 2 >> 2; } o.push(d); s = d; w = m; } return o; }
const sampler = (h, X, Z) => (x, z) => { let u = x - X - .5, v = z - Z - .5; u = u < 0 ? 0 : u > 254.999 ? 254.999 : u; v = v < 0 ? 0 : v > 254.999 ? 254.999 : v; const i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * C + i; return (h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + C] * (1 - a) + h[k + C + 1] * a) * b; };
const belag = (s, X, Z) => (x, z) => { const k = (Math.max(0, Math.min(SC - 1, (z - Z) * 1.5 | 0)) * SC + Math.max(0, Math.min(SC - 1, (x - X) * 1.5 | 0))) * 4; return [(s[k] - 128) / 16, (s[k + 1] - 128) / 16, s[k + 2] / 32]; };
export async function run(m) {
  if (m.pack) { const parts = await paket(m.pack); return [{ parts }, parts]; }
  const S = await unpack(m.buf), X = m.cx * C, Z = m.cz * C, h = m.h || (S.eng ? heightsEng : heights)(S[0]), out = { cx: m.cx, cz: m.cz }, move = [], sf = m.base || m.bld ? m.s || (S.eng ? surfacesEng : surfaces)(S[1]) : null, f = m.base ? JSON.parse(new TextDecoder().decode(S[3])) : null; if (m.weg) try { wege(m.weg, X, Z, h, S[2], sf, f); } catch (e) { console.warn('Straßen', e); } const T = sampler(h, X, Z);
  if (m.base) {
    const veg = S[2], nm = new Uint8Array(C * C * 4), bb = new Float32Array(32);
    for (let z = 0; z < C; z++) for (let x = 0; x < C; x++) { const k = z * C + x, a = x === 0 ? 2 * (h[k] - h[k + 1]) : x === C - 1 ? 2 * (h[k - 1] - h[k]) : h[k - 1] - h[k + 1], b = z === 0 ? 2 * (h[k] - h[k + C]) : z === C - 1 ? 2 * (h[k - C] - h[k]) : h[k - C] - h[k + C], l = Math.hypot(a / 2, b / 2, 1), c = (z >> 6) * 4 + (x >> 6) << 1, y = h[k]; nm[k * 4] = (a / 2 / l * .5 + .5) * 255; nm[k * 4 + 1] = (b / 2 / l * .5 + .5) * 255; nm[k * 4 + 2] = veg[k] * 50; nm[k * 4 + 3] = 255; if (!(x & 63) && !(z & 63)) { bb[c] = 1e9; bb[c + 1] = -1e9; } if (y < bb[c]) bb[c] = y; if (y > bb[c + 1]) bb[c + 1] = y; }
    delete f.b; out.h = h; out.veg = veg; out.f = f; out.bb = bb; out.n = mips(nm, C, 8); out.s = mips(sf, SC, 7); out.trees = baeume(S[4], X, Z, T); move.push(h.buffer, veg.buffer, bb.buffer, ...out.n.map(a => a.buffer), ...out.s.map(a => a.buffer), out.trees.t.buffer, out.trees.m.buffer, out.trees.c.buffer);
  }
  if (m.bld) { out.bld = haeuser(JSON.parse(new TextDecoder().decode(S[3])).b, T, belag(sf, X, Z)); for (const k in out.bld) if (out.bld[k].buffer) move.push(out.bld[k].buffer); }
  if (m.vine) { out.vine = reben(S[5], X, Z, T); for (const c of out.vine) move.push(c.m.buffer, c.c.buffer); }
  return [out, move];
}
// Bäume: nach 64-m-Feldern sortiert; t = Werte für nahe Modelle, m und c = Matrizen und Farben der Fernbilder
// Auf Landescheiben und vor dem Tunnel stehen keine Bäume: x, z, Radius
const LICHTUNG = [[-686, -1530, 19], [-284, 546, 19], [-330, 516, 19], [266, 377, 9],
  ...[-22, -13, -4, 5, 14, 23].map(v => [-342.5 + v * .96, -606.5 + v * .28, 6]), [-337, -598, 5], [-15306, 2544, 8], [-15457, 2973, 7], [-15469, 3000, 8], [-15444, 2944, 8]];
function baeume(b, X, Z, T) {
  let n = b.length / 8 | 0; const u = new Uint16Array(b.buffer, 0, n * 3), w = new Uint8Array(b.buffer, n * 6, n * 2), r = rng(X * 7 + Z + 8), L = [];
  for (let i = 0; i < n; i++) { const x = u[i * 3] / 10, z = u[i * 3 + 1] / 10, q = u[i * 3 + 2], cr = (q >> 11) * 8.2, cg = (q >> 5 & 63) * 4.05, cb = (q & 31) * 8.2, hh = w[i * 2] / 5, R = w[i * 2 + 1] / 40; if (LICHTUNG.some(l => Math.hypot(X + x - l[0], Z + z - l[1]) < l[2])) continue; const k = hh > 9 && cr + cg + cb < 235 && r() < .3 ? 1 : hh < 7 ? 2 : 0; L.push([(z / 64 | 0) * 4 + (x / 64 | 0), X + x, T(X + x, Z + z) - .12, Z + z, Math.max(.9, R) / 2.75 * (.95 + r() * .2), hh / 9.9, r() * 6.283, k, Math.min(1.35, Math.max(.6, cr / 82)), Math.min(1.3, Math.max(.65, cg / 100)), Math.min(1.25, Math.max(.55, cb / 78)), r()]); }
  n = L.length; const t = new Float32Array(n * 10), o = new Int32Array(17), m = new Float32Array(n * 16), c = new Float32Array(n * 3); const S = [...L].sort((a, b) => a[0] - b[0]); let k = 0; for (let i = 0; i < 16; i++) { o[i] = k; while (k < n && S[k][0] === i) k++; } o[16] = n; S.forEach((q, i) => { for (let j = 0; j < 10; j++) t[i * 10 + j] = q[j + 1]; });
  // zufällige Reihenfolge, damit sich der Wald in der Ferne gleichmäßig ausdünnen lässt
  L.sort((a, b) => a[11] - b[11]).forEach((q, i) => { const p = i * 16; m[p] = q[4] * 8; m[p + 4] = q[7]; m[p + 5] = q[5] * 10; m[p + 10] = 1; m[p + 12] = q[1]; m[p + 13] = q[2]; m[p + 14] = q[3]; m[p + 15] = 1; c[i * 3] = q[8]; c[i * 3 + 1] = q[9]; c[i * 3 + 2] = q[10]; }); return { n, t, o, m, c };
}
function reben(b, X, Z, T) {
  const n = b.length / 5 | 0, u = new Uint16Array(b.buffer, 0, n * 2), w = new Uint8Array(b.buffer, n * 4, n), r = rng(X * 3 + Z + 12), F = Array.from({ length: 16 }, () => []); for (let i = 0; i < n; i++) F[Math.min(3, u[i * 2 + 1] / 640 | 0) * 4 + Math.min(3, u[i * 2] / 640 | 0)].push(i);
  return F.map((L, f) => { const m = new Float32Array(L.length * 16), c = new Float32Array(L.length * 3); let ym = 0; L.forEach((i, j) => {
    const px = X + u[i * 2] / 10, pz = Z + u[i * 2 + 1] / 10, a = Math.PI * w[i] / 24, dx = -Math.sin(a), dz = Math.cos(a), y = T(px, pz), s = .88 + r() * .24, l = .8 + r() * .4, sl = (T(px + dx * .7, pz + dz * .7) - T(px - dx * .7, pz - dz * .7)) / 1.4, k = 1 / Math.hypot(dx, sl, dz), X0 = dx * k, X1 = sl * k, X2 = dz * k, o = j * 16; ym += y / L.length; // Y = Z × X mit Z = (-dz, 0, dx)
    m[o] = X0; m[o + 1] = X1; m[o + 2] = X2; m[o + 4] = -dx * X1 * s; m[o + 5] = (dx * X0 + dz * X2) * s; m[o + 6] = -dz * X1 * s; m[o + 8] = -dz; m[o + 10] = dx; m[o + 12] = px; m[o + 13] = y - .03; m[o + 14] = pz; m[o + 15] = 1; c[j * 3] = l * (.95 + r() * .2); c[j * 3 + 1] = l; c[j * 3 + 2] = l * .9; });
    return { x: X + (f % 4) * 64 + 32, y: ym, z: Z + (f >> 2) * 64 + 32, m, c, n: L.length }; }).filter(q => q.n);
}
const PAL = [[.90, .88, .83], [.88, .82, .70], [.92, .90, .87], [.86, .77, .60], [.80, .79, .76], [.88, .76, .66], [.78, .80, .72], [.93, .89, .78], [.72, .70, .66], [.84, .70, .55]];
// Alte Ortskerne: dort steht Fachwerk [x, z, Radius]
const OLD = [[-185, -40, 230], [-300, -1530, 230], [1130, 1830, 220], [-1790, 2350, 330], [-1850, -640, 230], [2230, -1330, 260], [-1190, -2690, 170], [2300, -3170, 150], [745, -2590, 110], [33440, 20900, 330], [31980, 19580, 200], [30150, 22560, 240], [27640, 21700, 170], [35760, 18330, 260], [34450, 20790, 170], [30480, 24160, 200], [27640, 24140, 200], [27420, 19540, 170], [28900, 20420, 130], [34680, 16600, 170], [38180, 18600, 150],
  [10030, -110, 330], [6540, 580, 230], [15225, 5170, 190], [15420, 4720, 190], [4900, -600, 170], [3810, -720, 220], [8150, 740, 160], [5600, 1520, 120], [8290, 3650, 150], [12150, 3000, 140], [5390, -1190, 110],
  [27010, 13780, 230], [25700, 12340, 200], [30960, 12990, 260], [28745, 15960, 190], [30170, 18560, 230], [29690, 17460, 110], [31600, 15890, 150], [29167, 14060, 60], [33177, 14645, 120],
  [24200, 6960, 230], [24290, 5010, 110], [26430, 7650, 260], [29640, 5520, 170], [31060, 7930, 230], [31727, 10077, 200], [29965, 10422, 120], [25425, 10599, 130], [28350, 4270, 110], [27013, 4404, 90]];
// Stuttgart: Naturstein und Putzfarben bekannter Bauten [x, z, Radius, Farbe, Fensterart]; der Fernsehturm entsteht in stuttgart.js
const STEIN = [[-15310, 3040, 95, [.88, .76, .54], 6], [-15505, 3142, 62, [.72, .62, .46], 0], [-15329, 2410, 130, [.74, .67, .53], 6], [-15590, 2915, 70, [.86, .79, .64], 6], [-15111, 2858, 60, [.85, .77, .60], 6], [-14942, 2821, 60, [.82, .68, .46], 2], [-15500, 3245, 50, [.84, .78, .64], 6], [-15719, 3608, 12, [.76, .69, .58], 2], [-15594, 3366, 45, [.82, .78, .68], 2], [-15624.8, 3000.3, 6, [.34, .38, .40], 10], [-15221.5, 1681.9, 6, [.62, .62, .60], 10], [-15191, 2966, 32, [.13, .11, .10], 2]], // Geislingen und Bad Überkingen: Burgmauern aus Bruchstein, Fachwerkbauten, Schlösser
  STEINA = [[33787, 20711, 6, [.62, .58, .49], 7], [33788, 20687.5, 6, [.62, .58, .49], 7], [33797.2, 20711, 5, [.62, .58, .49], 7], [33804.9, 20726.4, 6, [.62, .58, .49], 7], [33815.8, 20719, 5, [.62, .58, .49], 7], [33749.2, 20681.2, 5, [.64, .60, .50], 7], [33354.2, 20654.3, 9, [.93, .90, .82], 5], [33476.4, 20935, 9, [.93, .90, .82], 5], [33350.8, 20695, 6, [.93, .90, .82], 5], [35753, 18182.9, 9, [.90, .86, .74], 6], [33501.3, 20794.3, 6, [.90, .85, .72], 0], [33344.5, 20315.9, 6, [.85, .77, .61], 0], [27765.3, 12431.5, 5, [.66, .61, .50], 7], [31074, 14832, 34, [.63, .58, .48], 7], [29616.6, 17177, 5, [.66, .61, .51], 7], [28810, 5226, 62, [.66, .61, .51], 7]];
// Diese Körper aus dem Gebäudemodell sind durch eigene Modelle ersetzt: Fernsehturm, Ödenturm, Schillertempel, Fernmeldeturm Schorndorf
export const ERSATZ = [[-14692.8, 5504.4], [33936.5, 21073.8], [30235.1, 21659], [8922, -263.9], [35036, 15305]];
export function haeuser(B, terrain, surface) {
  const v2 = (x, y) => new Vector2(x, y), h = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); }, W = { p: [], n: [], a: [], b: [], c: [], i: [] }, D = { p: [], n: [], a: [], i: [] }, seg = [], rf = [], rr = [], kp = []; let bi = 0;
  for (const [kind, cx, cz, z0, S] of B) { bi++; if (ERSATZ.some(e => Math.hypot(cx / 100 - e[0], cz / 100 - e[1]) < 3)) continue;
    const X = cx / 100, Z = cz / 100, Yb = z0 / 100 - 240, wd = W, rd = D, seed = h(X, Z), roofs = [], walls = []; let old = 9; for (const o of OLD) old = Math.min(old, Math.hypot(X - o[0], (Z - o[1]) * .8) / o[2]);
    for (const s of S) { const rings = s.slice(1).map(q => { const o = []; for (let i = 0; i < q.length; i += 3) o.push([q[i] / 100, q[i + 2] / 100, q[i + 1] / 100]); return o; }); (s[0] === 1 ? roofs : walls).push(rings); }
    let pitched = false, top = 0; for (const [r] of roofs) { const n = newell(r); if (n[1] < .97 && n[1] > .2) pitched = true; for (const p of r) top = Math.max(top, p[1]); }
    let style = kind === 2 && (X > 26000 || (X > 3072 && Z < 5700)) && pitched && old < 1 ? 0 : kind; /* große Häuser in den alten Ortskernen haben keine Fensterbänder */ const heritage = Math.hypot(X + 250, Z + 170) < 22 || Math.hypot(X + 139, Z + 69) < 12;
    if ((kind === 0 && pitched && old < 1 && h(X * 3, Z) < .5 - old * .255) || heritage) style = 5; if (kind === 4 && old < 1.13 && h(X * 3, Z) < .35) style = 5;
    let tint = kind === 3 ? [.83, .75, .60] : style === 5 ? [.93, .90, .82] : PAL[h(X, Z * 2) * PAL.length | 0]; if (kind === 2 && !heritage) tint = [[.82, .81, .78], [.74, .74, .73], [.86, .83, .76]][seed * 3 | 0]; if (kind === 1) tint = h(X, 5) < .3 ? [.45, .31, .20] : [.80, .78, .74];
    if ((X < -13000 || X > 26000) && kind !== 3) for (const q of X < 0 ? STEIN : STEINA) if (Math.hypot(X - q[0], Z - q[1]) < q[2]) { tint = q[3]; style = q[4]; break; }
    // Straßenseite für Haustür / Garagentor
    let best = null, bd = 1e9; const W0 = walls.map(rings => { const r = rings[0], n = newell(r), l = Math.hypot(n[0], n[2]) || 1, N = [n[0] / l, 0, n[2] / l], R = [N[2], 0, -N[0]]; let u0 = 1e9, u1 = -1e9; for (const p of r) { const u = p[0] * R[0] + p[2] * R[2]; if (u < u0) u0 = u; if (u > u1) u1 = u; } const wl = u1 - u0; let c0 = 0, c1 = 0, pk = 0; for (const p of r) { const u = p[0] * R[0] + p[2] * R[2] - u0; pk = Math.max(pk, p[1]); if (u < .08) c0 = Math.max(c0, p[1]); if (u > wl - .08) c1 = Math.max(c1, p[1]); }
      let sx = 0, sz = 0; for (const p of r) { sx += p[0]; sz += p[2]; } sx = X + sx / r.length + N[0] * 1.6; sz = Z + sz / r.length + N[2] * 1.6; const base = Math.max(0, terrain(sx, sz) - Yb), sf = surface(sx, sz), o = { rings, N, R, u0, wl, eave: Math.min(c0, c1), pk, base, d: Math.min(sf[0], sf[1]) + (sf[2] < .6 ? 6 : 0), door: 0 };
      if (wl > (kind === 1 ? 2.2 : 2.8) && o.eave - base > 1.7 && o.d < bd) { bd = o.d; best = o; } return o; }); if (best && (kind !== 1 || bd < 7)) best.door = 1;
    const col = c => [c[0] * 255, c[1] * 255, c[2] * 255, 255], nn = n => [n[0] * 127, n[1] * 127, n[2] * 127, 0], tc = col(tint), sd = seed * 65535;
    const innen = new Set(), key = (a, b) => { const q = [a, b].map(p => p.map(v => Math.round(v * 12)).join()).sort(); return q.join('|'); };
    for (const w of W0) { if (w.wl < .05) continue; wand(seg, w, X, Yb, Z); for (const q of w.rings) for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; if (w.pk > Math.max(a[1], b[1]) + .3 && Math.hypot(a[0] - b[0], a[2] - b[2]) > .3) innen.add(key(a, b)); } const { R, N } = w, hole = w.rings.slice(1).map(q => q.map(p => v2(p[0] * R[0] + p[2] * R[2], p[1]))), c = w.rings[0].map(p => v2(p[0] * R[0] + p[2] * R[2], p[1])), all = w.rings.flat(), k = wd.p.length / 3, tri = ShapeUtils.triangulateShape(c, hole);
      const wnd = ShapeUtils.area(c) > 0, n4 = nn(N); for (const p of all) { wd.p.push(X + p[0], Yb + p[1], Z + p[2]); wd.n.push(...n4); wd.a.push(p[0] * R[0] + p[2] * R[2] - w.u0, p[1] - w.base, w.wl, Math.max(.5, w.eave - w.base)); wd.b.push(Math.max(0, w.pk - w.base) * 200, sd, style, w.door); wd.c.push(...tc); }
      for (const t of tri) wnd ? wd.i.push(k + t[0], k + t[1], k + t[2]) : wd.i.push(k + t[0], k + t[2], k + t[1]); }
    const trim = (a, b, c, d, n, cl) => { const k = wd.p.length / 3, n4 = nn(n), c4 = col(cl); for (const p of [a, b, c, d]) { wd.p.push(X + p[0], Yb + p[1], Z + p[2]); wd.n.push(...n4); wd.a.push(0, 0, 1, 1); wd.b.push(200, sd, 10, 0); wd.c.push(...c4); } wd.i.push(k, k + 1, k + 2, k, k + 2, k + 3); };
    const tcol = style === 5 || seed < .45 ? [.24, .15, .09] : [.80, .78, .74], ec = new Map(), first = new Map(), RL = (t, a, b) => rr.push(t, bi, X + a[0], Yb + a[1], Z + a[2], X + b[0], Yb + b[1], Z + b[2]);
    for (const [r] of roofs) for (let i = 0; i < r.length; i++) { const k = key(r[i], r[(i + 1) % r.length]); ec.set(k, (ec.get(k) || 0) + 1); }
    let ridge = null, rh = 0;
    for (const rings of roofs) { let r = rings[0]; const n = newell(r); if (n[1] < .02) continue; const flat = n[1] > .985, m = r.length, tl = kind === 1 && h(X, Z) < .4 ? 3 : flat ? 3 : 4;
      if (!flat) { const a = r[0], D = a[0] * n[0] + a[1] * n[1] + a[2] * n[2], ar = area(r) > 0 ? 1 : -1, off = [], nx = [], nz = []; for (let i = 0; i < m; i++) { const p = r[i], q = r[(i + 1) % m], dx = q[0] - p[0], dz = q[2] - p[2], l = Math.hypot(dx, dz) || 1, sh = ec.get(key(p, q)) > 1; nx.push(dz / l * ar); nz.push(-dx / l * ar); off.push(sh ? 0 : Math.abs(q[1] - p[1]) < .12 * l ? (n[1] < .97 ? .46 : .2) : .26); if (Math.abs(q[1] - p[1]) < .1 && p[1] > rh && l > 2) { rh = p[1]; ridge = [(p[0] + q[0]) / 2 + (q[0] - p[0]) * .22 + n[0] / Math.hypot(n[0], n[2]) * .95, p[1], (p[2] + q[2]) / 2 + (q[2] - p[2]) * .22 + n[2] / Math.hypot(n[0], n[2]) * .95]; } }
        const nr = r.map((p, i) => { const j = (i + m - 1) % m, a1 = nx[j], b1 = nz[j], c1 = off[j], a2 = nx[i], b2 = nz[i], c2 = off[i], det = a1 * b2 - a2 * b1; let ox, oz; if (Math.abs(det) < .08) { const c = Math.max(c1, c2); ox = a2 * c; oz = b2 * c; } else { ox = (c1 * b2 - c2 * b1) / det; oz = (a1 * c2 - a2 * c1) / det; } const l = Math.hypot(ox, oz); if (l > .9) { ox *= .9 / l; oz *= .9 / l; } const x = p[0] + ox, z = p[2] + oz; return [x, (D - x * n[0] - z * n[2]) / n[1], z]; });
        for (let i = 0; i < m; i++) if (off[i]) { const p = nr[i], q = nr[(i + 1) % m], p0 = r[i], q0 = r[(i + 1) % m], t = .17, dn = v => [v[0], v[1] - t, v[2]]; const N = [nx[i], 0, nz[i]]; trim(dn(p), dn(q), q, p, N, tcol); trim(dn(q), dn(p), dn(p0), dn(q0), [0, -1, 0], tcol); }
        // Kanten zum Grinden: First und Grat zwischen zwei Flächen, Dachrinne an der Traufe
        const mx = r.reduce((s, p) => s + p[0], 0) / m, mz = r.reduce((s, p) => s + p[2], 0) / m; for (let i = 0; i < m; i++) { const p = r[i], q = r[(i + 1) % m], l = Math.hypot(q[0] - p[0], q[2] - p[2]); if (l < 2.6) continue; const dy = Math.abs(p[1] - q[1]), dn = n[0] * (mx - (p[0] + q[0]) / 2) + n[2] * (mz - (p[2] + q[2]) / 2); if (off[i]) { if (dy < .12 * l && dn < 0) RL(1, nr[i], nr[(i + 1) % m]); } else if (dn > .05) { const k = key(p, q); if (first.has(k)) RL(0, p, q); else first.set(k, 1); } } r = nr; }
      else for (let i = 0; i < m; i++) { const p = r[i], q = r[(i + 1) % m], k = key(p, q); if (ec.get(k) < 2 && !innen.has(k) && Math.hypot(q[0] - p[0], q[2] - p[2]) > 2.6) RL(2, p, q); }
      { const all = [...r]; for (const o of rings.slice(1)) all.push(r[0], ...o, o[0]); if (rings.length > 1) all.push(r[0]); const p = r[0]; rf.push(all.length, bi, X + p[0], Yb + p[1], Z + p[2], -n[0] / n[1], -n[2] / n[1], n[1]); for (const q of all) rf.push(X + q[0], Z + q[2]); }
      // UV entlang Traufe / Falllinie
      let ex = -n[2], ez = n[0]; const l = Math.hypot(ex, ez); if (l < .05) { ex = 1; ez = 0; } else { ex /= l; ez /= l; } const k = rd.p.length / 3, sl = Math.max(.2, n[1]), c = r.map(p => v2(p[0], -p[2])), ho = rings.slice(1).map(q => q.map(p => v2(p[0], -p[2]))), tri = ShapeUtils.triangulateShape(c, ho), lift = flat ? 0 : .02, n4 = nn(n);
      for (const p of [...r, ...rings.slice(1).flat()]) { rd.p.push(X + p[0], Yb + p[1] + lift, Z + p[2]); rd.n.push(...n4); rd.a.push(p[0] * ex + p[2] * ez, (p[0] * n[0] + p[2] * n[2]) / Math.max(l, .05) / sl, tl, seed); } const wnd = ShapeUtils.area(c) > 0; for (const t of tri) wnd ? rd.i.push(k + t[0], k + t[1], k + t[2]) : rd.i.push(k + t[0], k + t[2], k + t[1]); }
    if (ridge && pitched && kind !== 1 && kind !== 3 && seed < .8 && rh > 5) { const [x, y, z] = ridge, a = .28, q = .7, cl = seed < .4 ? [.42, .24, .17] : [.55, .53, .50], P = (i, j, k) => [x + i * a, y + k, z + j * a]; kp.push(X + x, Z + z, Yb + y + q); for (const [i, j] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) trim(P(i - j, j + i, -2), P(i + j, j - i, -2), P(i + j, j - i, q), P(i - j, j + i, q), [i, 0, j], cl); trim(P(-1, 1, q), P(1, 1, q), P(1, -1, q), P(-1, -1, q), [0, 1, 0], [.1, .1, .1]); }
  }
  const F = a => Float32Array.from(a), I = (a, n) => n > 65535 ? Uint32Array.from(a) : Uint16Array.from(a);
  return { wp: F(W.p), wn: Int8Array.from(W.n), wa: F(W.a), wb: Uint16Array.from(W.b), wc: Uint8Array.from(W.c), wi: I(W.i, W.p.length / 3), rp: F(D.p), rn: Int8Array.from(D.n), ra: F(D.a), ri: I(D.i, D.p.length / 3), seg: F(seg), rf: F(rf), rr: F(rr), kp: F(kp) };
}
// Wand als Kollisionsstrecken mit echtem Höhenverlauf der Oberkante (Traufe, Giebel, Absätze)
function wand(seg, w, X, Yb, Z) {
  const { R, u0, wl } = w, E = [], us = [0, wl]; let lo = 1e9; for (const q of w.rings) for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length], ua = a[0] * R[0] + a[2] * R[2] - u0, ub = b[0] * R[0] + b[2] * R[2] - u0; lo = Math.min(lo, a[1]); if (!us.some(u => Math.abs(u - ua) < .06)) us.push(ua); if (Math.abs(ua - ub) > .02) E.push(ua < ub ? [ua, a[1], ub, b[1]] : [ub, b[1], ua, a[1]]); }
  us.sort((a, b) => a - b); const p = w.rings[0][0], d = p[0] * R[0] + p[2] * R[2] - u0, at = u => [X + p[0] + R[0] * (u - d), Z + p[2] + R[2] * (u - d)], out = [], L = Yb + lo - (lo < 1 ? 2 : 0);
  for (let i = 0; i < us.length - 1; i++) { const a = us[i], b = us[i + 1], m = (a + b) / 2; if (b - a < .02) continue; let hm = -1e9, h0 = 0, h1 = 0; for (const e of E) { if (e[0] > m || e[2] < m) continue; const f = u => e[1] + (e[3] - e[1]) * (u - e[0]) / (e[2] - e[0]), v = f(m); if (v > hm) { hm = v; h0 = f(a); h1 = f(b); } } if (hm < -1e8) continue; const o = out[out.length - 1]; if (o && Math.abs(o[3] - h0) < .03 && Math.abs((o[3] - o[2]) / (o[1] - o[0]) - (h1 - h0) / (b - a)) < .02) { o[1] = b; o[3] = h1; } else out.push([a, b, h0, h1]); }
  for (const [a, b, h0, h1] of out) seg.push(...at(a), ...at(b), L, Yb + h0, Yb + h1);
}
function newell(r) { let x = 0, y = 0, z = 0; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; x += (a[1] - b[1]) * (a[2] + b[2]); y += (a[2] - b[2]) * (a[0] + b[0]); z += (a[0] - b[0]) * (a[1] + b[1]); } const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; }
function area(r) { let s = 0; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; s += a[0] * b[2] - b[0] * a[2]; } return s; }
