// Prozedurale Texturen (Asphalt, Pflaster, Gras, Ziegel, Fassaden, Laub)
import * as T from 'three';
import { rng } from './assets.js';
export function noise(n, cells, seed) { // kachelbares Wertrauschen
  const r = rng(seed), g = new Float32Array(cells * cells); for (let i = 0; i < g.length; i++) g[i] = r(); const o = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * cells, v = y / n * cells, i = u | 0, j = v | 0; let a = u - i, b = v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const p = (i + 1) % cells, q = (j + 1) % cells;
    o[y * n + x] = (g[j * cells + i] * (1 - a) + g[j * cells + p] * a) * (1 - b) + (g[q * cells + i] * (1 - a) + g[q * cells + p] * a) * b; } return o;
}
const fbm = (n, c, s, oct = 4) => { const o = new Float32Array(n * n); let a = .5; for (let k = 0; k < oct; k++) { const q = noise(n, Math.min(n, c << k), s + k); for (let i = 0; i < o.length; i++) o[i] += q[i] * a; a *= .5; } return o; };
function pack(n, h, str, alb, rough) { // RG Normal, B Albedo-Faktor, A Rauheit
  const d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, dx = h[y * n + (x + 1) % n] - h[y * n + (x + n - 1) % n], dy = h[((y + 1) % n) * n + x] - h[((y + n - 1) % n) * n + x];
    let a = -dx * str, b = -dy * str; const l = Math.hypot(a, b, 1); d[i * 4] = (a / l * .5 + .5) * 255; d[i * 4 + 1] = (b / l * .5 + .5) * 255; d[i * 4 + 2] = Math.max(0, Math.min(255, alb[i] * 127.5)); d[i * 4 + 3] = Math.max(0, Math.min(255, rough[i] * 255)); } return d;
}
export function detailArray(n = 512) { // 0 Asphalt 1 Pflaster 2 Gras 3 Schotter/Erde 4 Biberschwanzziegel 5 Bruchstein 6 Putz 7 Holz
  const L = 8, D = new Uint8Array(n * n * 4 * L), f1 = fbm(n, 8, 1), f2 = fbm(n, 64, 9, 3), f3 = noise(n, 256, 21), one = v => new Float32Array(n * n).fill(v), r = rng(5);
  const lay = (k, h, s, a, q) => D.set(pack(n, h, s, a, q), k * n * n * 4); let h, a, q;
  { h = one(0); a = one(0); q = one(0); const st = noise(n, 200, 77); for (let i = 0; i < h.length; i++) { const g = Math.pow(st[i], 2.2); h[i] = g * .7 + f3[i] * .4; a[i] = .80 + g * .42 + (f1[i] - .47) * .32 + (f3[i] - .5) * .16; q[i] = .90 - g * .16; } lay(0, h, 2.4, a, q); }
  { h = one(0); a = one(0); q = one(.85); const B = n / 16, C = n / 8, tone = {}; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const row = y / B | 0, u = (x + (row & 1) * C / 2) % n, col = u / C | 0, fx = Math.min(u % C, C - u % C), fy = Math.min(y % B, B - y % B), e = Math.min(1, Math.min(fx, fy) / 3), t = tone[row * 99 + col] ??= .88 + r() * .24, i = y * n + x; h[i] = e * 1.5 + f3[i] * .22; a[i] = t * (.5 + .5 * e) + (f3[i] - .5) * .14; } lay(1, h, 1.7, a, q); }
  { h = one(0); a = one(0); q = one(.95); const g = noise(n, 128, 31), g2 = noise(n, 170, 32); for (let i = 0; i < h.length; i++) { h[i] = g[i] + g2[i]; a[i] = .55 + g[i] * .5 + g2[i] * .35 + (f1[i] - .47) * .4; } lay(2, h, 1.6, a, q); }
  { h = one(0); a = one(0); q = one(.95); const g = noise(n, 90, 41); for (let i = 0; i < h.length; i++) { const s = Math.pow(g[i], 1.6); h[i] = s * 1.6 + f3[i] * .3; a[i] = .68 + s * .5 + (f1[i] - .47) * .4; } lay(3, h, 2, a, q); }
  { h = one(0); a = one(0); q = one(.8); const tw = n / 16, th = n / 16, tone = {}; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const row = y / th | 0, u = (x + (row & 1) * tw / 2) % n, col = u / tw | 0, fx = u % tw / tw - .5, fy = y % th / th, i = y * n + x, ed = .80 + .2 * Math.sqrt(Math.max(0, 1 - fx * fx * 4)), t = tone[row * 99 + col] ??= .84 + r() * .32; const gap = Math.abs(fx) > .46 ? .5 : 0, below = fy > ed ? 1 : 0; h[i] = below ? 0 : (fy * 1.5 + .4 - gap); a[i] = t * (below ? .5 : 1 - gap * .55) * (.93 + f3[i] * .14); } lay(4, h, 1.3, a, q); }
  { h = one(0); a = one(0); q = one(.92); const P = []; for (let j = 0; j < 9; j++) for (let i = 0; i < 6; i++) P.push([(i + (j & 1) * .5 + r() * .45) / 6 * n, (j + .3 + r() * .4) / 9 * n, .75 + r() * .45]); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let d1 = 1e9, d2 = 1e9, t = 1; for (const p of P) { let dx = Math.abs(x - p[0]), dy = Math.abs(y - p[1]); if (dx > n / 2) dx = n - dx; if (dy > n / 2) dy = n - dy; const d = dx * .72 + dy * 1.15 + Math.max(dx * .72, dy * 1.15) * .6; if (d < d1) { d2 = d1; d1 = d; t = p[2]; } else if (d < d2) d2 = d; } const e = Math.min(1, (d2 - d1) / 14), i = y * n + x; h[i] = e * 3 + f2[i] * 1.6; a[i] = (.42 + .58 * e) * t * (.8 + f2[i] * .4); } lay(5, h, 1.1, a, q); }
  { h = one(0); a = one(0); q = one(.93); for (let i = 0; i < h.length; i++) { h[i] = f3[i] * .5 + f2[i] * .4; a[i] = .93 + (f1[i] - .47) * .16 + (f3[i] - .5) * .07; } lay(6, h, 1.1, a, q); }
  { h = one(0); a = one(0); q = one(.8); const g = noise(n, 128, 61); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, b = n / 8, e = x % b < 3 ? 0 : 1, gr = g[(y >> 4) * n + x]; h[i] = e * 1.2 + gr * .5; a[i] = (.45 + .55 * e) * (.78 + gr * .35 + ((x / b | 0) * 37 % 7) / 30); } lay(7, h, 1.2, a, q); }
  const t = new T.DataArrayTexture(D, n, n, L); t.format = T.RGBAFormat; t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
const cv = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
// Fassadenfelder: Farbe (A = Putzmaske) und Material (R Höhe, G Rauheit, B Glas)
export function facadeArrays(n = 256) {
  const L = 14, A = new Uint8Array(n * n * 4 * L), M = new Uint8Array(n * n * 4 * L), r = rng(77), s = n / 256;
  const draw = (k, fn) => { const [c, g] = cv(n), [c2, g2] = cv(n), [c3, g3] = cv(n); g.scale(s, s); g2.scale(s, s); g3.scale(s, s); g2.fillStyle = '#80e000'; g2.fillRect(0, 0, 256, 256);
    // R(x,y,w,h,Farbe,Höhe 0-255,Rauheit,Glas)
    const R = (x, y, w, h, col, hh = 128, ro = 200, gl = 0) => { g.fillStyle = col; g.fillRect(x, y, w, h); g2.fillStyle = `rgb(${hh},${ro},${gl})`; g2.fillRect(x, y, w, h); g3.fillStyle = '#fff'; g3.fillRect(x, y, w, h); };
    const P = (pts, col, hh = 150, ro = 190, gl = 0) => { for (const [q, f] of [[g, col], [g2, `rgb(${hh},${ro},${gl})`], [g3, '#fff']]) { q.fillStyle = f; q.beginPath(); pts.forEach((p, i) => i ? q.lineTo(...p) : q.moveTo(...p)); q.closePath(); q.fill(); } };
    fn(R, P, g, g2, g3); const a = g.getImageData(0, 0, n, n).data, b = g2.getImageData(0, 0, n, n).data, m = g3.getImageData(0, 0, n, n).data, D = new Uint8Array(n * n * 4), hh = (x, y) => b[(Math.max(0, Math.min(n - 1, y)) * n + Math.max(0, Math.min(n - 1, x))) * 4];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; a[i + 3] = 255 - m[i + 3]; const dx = (hh(x + 1, y) - hh(x - 1, y)) / 255 * 2.4, dy = (hh(x, y + 1) - hh(x, y - 1)) / 255 * 2.4, l = Math.hypot(dx, dy, 1); D[i] = (-dx / l * .5 + .5) * 255; D[i + 1] = (-dy / l * .5 + .5) * 255; D[i + 2] = b[i + 1]; D[i + 3] = b[i + 2]; }
    A.set(a, k * n * n * 4); M.set(D, k * n * n * 4); };
  const glass = (R, x, y, w, h, bars = 1, cur = true, cross = false) => { R(x - 7, y - 7, w + 14, h + 14, '#e9e6df', 150, 120); R(x, y, w, h, '#1d2730', 70, 14, 255); const pw = w / bars;
    if (cur) for (let i = 0; i < bars; i++) { R(x + i * pw + 4, y + 4, pw * .3, h - 8, '#8b9094', 70, 60, 150); if (i % 2) R(x + i * pw + pw * .66, y + 4, pw * .3, h - 8, '#7b8185', 70, 60, 150); }
    for (let i = 1; i < bars; i++) R(x + i * pw - 4, y, 8, h, '#ece9e2', 145, 120); if (cross) R(x, y + h * .32, w, 6, '#ece9e2', 145, 120); };
  const sill = (R, x, y, w) => { R(x, y, w, 8, '#c6c2b8', 220, 170); R(x, y + 8, w, 5, 'rgba(60,55,50,.55)', 118, 220); };
  const shut = (R, x, y, w, h, c, d) => { R(x, y, w, h, c, 190, 170); for (let j = y + 6; j < y + h - 6; j += 7) R(x + 5, j, w - 10, 3, d, 150, 180); };
  draw(0, () => { });
  draw(1, R => { glass(R, 88, 66, 80, 112, 2, true, true); shut(R, 40, 62, 38, 120, '#5b3b27', '#3e281a'); shut(R, 178, 62, 38, 120, '#5b3b27', '#3e281a'); sill(R, 76, 187, 104); });
  draw(2, R => { R(64, 50, 128, 14, '#cfccc4', 175, 160); glass(R, 70, 68, 116, 108, 2); sill(R, 56, 186, 144); });
  draw(3, R => { glass(R, 88, 66, 80, 112, 2, true, true); shut(R, 40, 62, 38, 120, '#3f5a45', '#2b4031'); shut(R, 178, 62, 38, 120, '#3f5a45', '#2b4031'); sill(R, 76, 187, 104); });
  draw(4, R => { // Haustür
    R(78, 36, 100, 220, '#d9d4c8', 170, 170); R(88, 46, 80, 206, '#4a2f1f', 100, 130); R(98, 60, 60, 60, '#26313a', 80, 20, 255); R(98, 134, 60, 46, '#3b2518', 80, 130); R(98, 190, 60, 48, '#3b2518', 80, 130); R(156, 146, 6, 18, '#c9c9c9', 200, 60); R(66, 248, 124, 8, '#8d8a84', 210, 220); R(60, 24, 136, 10, '#6a6660', 235, 150); });
  draw(5, R => { // Garagentor
    R(14, 40, 228, 216, '#b9b6ae', 160, 170); R(22, 48, 212, 208, '#dcdad4', 100, 120); for (let y = 60; y < 250; y += 24) R(24, y, 208, 3, '#a9a69f', 60, 130); R(118, 226, 20, 5, '#444', 160, 60); });
  draw(6, R => { // Schaufenster
    R(6, 16, 244, 34, '#7a756c', 190, 170); R(10, 56, 236, 190, '#8f8a82', 170, 130); for (const x of [16, 134]) { R(x, 62, 106, 170, '#1b2229', 80, 10, 255); R(x + 8, 170, 90, 56, '#6b6152', 80, 60, 130); R(x + 8, 74, 90, 12, '#e8d9a8', 80, 60, 90); } R(10, 236, 236, 12, '#6e6a64', 200, 190); });
  draw(7, (R, P, g, g2, g3) => { // Kirchenfenster
    for (const [q, f] of [[g, '#cdb792'], [g2, 'rgb(190,200,0)'], [g3, '#fff']]) { q.fillStyle = f; q.beginPath(); q.moveTo(80, 246); q.lineTo(80, 70); q.quadraticCurveTo(84, 26, 128, 4); q.quadraticCurveTo(172, 26, 176, 70); q.lineTo(176, 246); q.fill(); }
    for (const [q, f] of [[g, '#222a33'], [g2, 'rgb(70,40,220)']]) { q.fillStyle = f; q.beginPath(); q.moveTo(94, 234); q.lineTo(94, 74); q.quadraticCurveTo(98, 38, 128, 20); q.quadraticCurveTo(158, 38, 162, 74); q.lineTo(162, 234); q.fill(); }
    R(125, 30, 6, 204, '#bda784', 170, 200); for (let y = 80; y < 230; y += 22) R(94, y, 68, 2, '#0d1013', 100, 120); });
  const wood = '#4b2d1d', beam = (R, x, y, w, h) => { R(x, y, w, h, wood, 178, 215); R(x, y, Math.min(2, w), h, '#2e1a10', 150, 215); };
  const fach = (win, br) => (R, P) => { beam(R, 0, 0, 256, 20); beam(R, 0, 236, 256, 20); beam(R, 0, 0, 16, 256); beam(R, 240, 0, 16, 256); beam(R, 0, 150, 256, 14);
    if (win) { beam(R, 66, 20, 14, 216); beam(R, 176, 20, 14, 216); glass(R, 90, 38, 76, 104, 2, true, true); P([[16, 236], [36, 236], [66, 168], [66, 164], [48, 164]], wood, 178, 215); P([[240, 236], [220, 236], [190, 168], [190, 164], [208, 164]], wood, 178, 215); }
    else if (br === 1) { beam(R, 121, 20, 14, 216); P([[16, 236], [36, 236], [121, 40], [121, 20], [110, 20]], wood, 178, 215); P([[240, 236], [220, 236], [135, 40], [135, 20], [146, 20]], wood, 178, 215); }
    else { P([[16, 164], [34, 164], [240, 236], [222, 236]], wood, 178, 215); P([[240, 164], [222, 164], [16, 236], [34, 236]], wood, 178, 215); beam(R, 121, 20, 14, 130); } };
  draw(8, fach(true, 0)); draw(9, fach(false, 1)); draw(10, fach(false, 2));
  draw(11, R => { R(0, 78, 256, 96, '#41474c', 90, 130); for (let i = 0; i < 4; i++) { R(i * 64 + 4, 84, 56, 84, '#1b242c', 60, 12, 255); if (i % 3 === 1) R(i * 64 + 4, 84, 56, 34, '#c9c9c4', 75, 120); } for (let y = 12; y < 74; y += 20) R(0, y, 256, 2, 'rgba(90,90,90,.35)', 100, 150); for (let y = 186; y < 256; y += 20) R(0, y, 256, 2, 'rgba(90,90,90,.35)', 100, 150); });
  draw(12, (R) => { for (let x = 0; x < 256; x += 21) { const t = 70 + (x * 7 % 34); R(x, 0, 19, 256, `rgb(${t + 28},${t + 2},${t - 22})`, 160, 210); R(x + 19, 0, 2, 256, '#22150d', 40, 230); } });
  draw(13, R => { // Balkon/Fenstertür
    R(52, 34, 152, 14, '#cfccc4', 175, 160); glass(R, 62, 52, 132, 190, 2); for (let x = 30; x <= 226; x += 14) R(x, 160, 4, 84, '#5d6166', 230, 90); R(26, 152, 204, 8, '#6b6f74', 240, 90); R(20, 242, 216, 14, '#b7b3aa', 235, 190); });
  const mk = (d, srgb) => { const t = new T.DataArrayTexture(d, n, n, L); t.format = T.RGBAFormat; if (srgb) t.colorSpace = T.SRGBColorSpace; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };
  return [mk(A, true), mk(M, false)];
}
// Kahle Zweige im Winter: art 0 Laubbaum, 2 Rebe, 3 niedriger Baum
export function zweigTex(kind, n = 256) {
  const [c, g] = cv(n), r = rng(kind * 57 + 11), s = n / 256; g.scale(s, s); g.lineCap = 'round'; const ton = () => { const q = .75 + r() * .5; return `rgb(${98 * q | 0},${92 * q | 0},${84 * q | 0})`; };
  const ast = (x, y, a, l, w, t) => { if (t < 0 || l < 5) return; let px = x, py = y; g.strokeStyle = ton(); for (let i = 0; i < 4; i++) { a += (r() - .5) * .5; const nx = px + Math.cos(a) * l / 4, ny = py + Math.sin(a) * l / 4; g.lineWidth = w * (1 - i * .16); g.beginPath(); g.moveTo(px, py); g.lineTo(nx, ny); g.stroke(); px = nx; py = ny; if (i) ast(px, py, a + (r() < .5 ? -1 : 1) * (.45 + r() * .5), l * (.45 + r() * .2), w * .62, t - 1); } };
  if (kind === 2) { for (let i = 0; i < 7; i++) ast(30 + i * 33, 235 - r() * 30, -1.57 + (r() - .5) * .7, 120 + r() * 80, 4.2, 1); } else for (let i = 0; i < 4; i++) ast(128, 128, i * 1.57 + r() * .8, 92 + r() * 30, 3.8, 2);
  const im = g.getImageData(0, 0, n, n), d = im.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8) { d[i] = 92; d[i + 1] = 80; d[i + 2] = 68; d[i + 3] = 0; } for (let y = 0; y < n / 14; y++) for (let x = 0; x < n / 14; x++) { const i = (y * n + x) * 4, q = .8 + r() * .4; d[i] = 88 * q; d[i + 1] = 74 * q; d[i + 2] = 60 * q; d[i + 3] = 255; }
  const t = new T.DataTexture(new Uint8Array(d), n, n, T.RGBAFormat); t.colorSpace = T.SRGBColorSpace; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
export function leafTex(kind, n = 256) { // Laubbüschel mit Alpha
  const [c, g] = cv(n), r = rng(kind * 91 + 3), s = n / 256; g.scale(s, s);
  const N = kind === 1 ? 300 : kind === 2 ? 95 : 460; const pal = [[78, 98, 46], [92, 112, 54], [62, 82, 40], [108, 124, 64]], pc = [[40, 66, 38], [52, 80, 46], [34, 56, 34], [62, 90, 52]], pv = [[72, 98, 42], [90, 114, 50], [58, 82, 36], [108, 126, 60]], P = kind === 1 ? pc : kind === 2 ? pv : pal;
  if (kind !== 2) { g.strokeStyle = '#43352a'; g.lineWidth = 3; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + (r() - .5) * 180, 128 + (r() - .5) * 180); g.stroke(); } }
  for (let i = 0; i < N; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 108, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d * (kind === 2 ? 1.05 : .92), q = P[r() * 4 | 0], l = .72 + r() * .5; g.save(); g.translate(x, y); g.rotate(r() * 6.283); g.fillStyle = `rgb(${q[0] * l | 0},${q[1] * l | 0},${q[2] * l | 0})`; g.beginPath();
    if (kind === 1) g.ellipse(0, 0, 16, 2.6, 0, 0, 7); else if (kind === 2) { const R = 11 + r() * 8; for (let k = 0; k <= 10; k++) { const w = k / 10 * 6.283, q2 = k % 2 ? R * .62 : R; g.lineTo(Math.cos(w) * q2, Math.sin(w) * q2); } } else { const w = 6 + r() * 5; g.moveTo(-w, 0); g.quadraticCurveTo(0, -w * .75, w, 0); g.quadraticCurveTo(0, w * .75, -w, 0); }
    g.fill(); g.strokeStyle = 'rgba(200,220,140,.22)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-6, 0); g.lineTo(6, 0); g.stroke(); g.restore(); }
  // Farbsaum gegen dunkle Alpharänder
  const im = g.getImageData(0, 0, n, n), d = im.data, b = P[0]; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8) { d[i] = b[0]; d[i + 1] = b[1]; d[i + 2] = b[2]; d[i + 3] = 0; }
  for (let y = 0; y < n / 14; y++) for (let x = 0; x < n / 14; x++) { const i = (y * n + x) * 4, q = .8 + r() * .4; d[i] = 88 * q; d[i + 1] = 74 * q; d[i + 2] = 60 * q; d[i + 3] = 255; }
  const t = new T.DataTexture(new Uint8Array(d), n, n, T.RGBAFormat); t.colorSpace = T.SRGBColorSpace; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
