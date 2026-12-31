// Geisterfahrer: eine Fahrt aufzeichnen, klein verpacken, als durchsichtige Figur abspielen und als Herausforderung per Link verschicken
import * as T from 'three';
import { terrain, cellAt } from './assets.js';
import { DECK } from './character.js';
import { RACES, PAR } from './race.js';
const cl = (v, a, b) => v < a ? a : v > b ? b : v, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0);
export const SEITE = 'https://dennism713.github.io/schwabenslide/', OHNE_LINK = '', LAGER = 'beutelsbach-geister', TAKT = .2;
// --- Lage entlang der Rennstrecke: s = Meter ab Start, q = seitlicher Abstand ---
const LINIEN = new WeakMap();
export function linie(P) {
  let L = LINIEN.get(P); if (L) return L; const n = P.length, s = new Float64Array(n), N = [];
  for (let i = 0; i < n; i++) { if (i) s[i] = s[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; N.push([-(b[1] - a[1]) / l, (b[0] - a[0]) / l]); }
  L = { P, s, N, l: s[n - 1] }; LINIEN.set(P, L); return L;
}
function stueck(L, s) { let a = 0, b = L.s.length - 2; while (a < b) { const m = a + b + 1 >> 1; if (L.s[m] <= s) a = m; else b = m - 1; } return a; }
export function punkt(L, s, q) {
  s = cl(s, 0, L.l); const i = stueck(L, s), t = (s - L.s[i]) / (L.s[i + 1] - L.s[i] || 1), A = L.P[i], B = L.P[i + 1], a = L.N[i], b = L.N[i + 1]; let nx = a[0] + (b[0] - a[0]) * t, nz = a[1] + (b[1] - a[1]) * t; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
  return [A[0] + (B[0] - A[0]) * t + nx * q, A[1] + (B[1] - A[1]) * t + nz * q, nx, nz];
}
// Nächste Stelle der Strecke, nur in der Umgebung der letzten gesucht: Kehren liegen oft dicht nebeneinander
function finde(L, x, z, i0) {
  const suche = (a, b) => { let best = 1e9, s = 0; for (let i = Math.max(0, a); i < Math.min(L.P.length - 1, b); i++) { const [ax, az] = L.P[i], dx = L.P[i + 1][0] - ax, dz = L.P[i + 1][1] - az, t = cl(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1), d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < best) { best = d; s = L.s[i] + t * (L.s[i + 1] - L.s[i]); } } return [s, best]; };
  let [s, d] = suche(i0 - 10, i0 + 30); if (d > 40) { const [s2, d2] = suche(i0 - 300, i0 + 120); if (d2 < d - 15) s = s2; }
  let q = 0; for (let k = 0; k < 3; k++) { const [px, pz, nx, nz] = punkt(L, s, 0), ex = x - px, ez = z - pz; s = cl(s + (ex * nz - ez * nx) * .8, 0, L.l); q = ex * nx + ez * nz; } return [s, q, stueck(L, s)];
}
// --- Verpacken: gleich lange Zeitschritte, Änderungen statt Werte, dann verdichtet ---
export class Schreiber { constructor() { this.b = []; } u(v) { v = Math.max(0, Math.round(v)); while (v > 127) { this.b.push(v % 128 | 128); v = Math.floor(v / 128); } this.b.push(v); } z(v) { v = Math.round(v); this.u(v < 0 ? -v * 2 - 1 : v * 2); } }
export class Leser { constructor(b) { this.b = b; this.i = 0; } u() { let v = 0, f = 1; for (let k = 0; k < 7; k++) { if (this.i >= this.b.length) throw new Error('zu kurz'); const c = this.b[this.i++]; v += (c & 127) * f; if (c < 128) return v; f *= 128; } throw new Error('Zahl'); } z() { const v = this.u(); return v % 2 ? -(v + 1) / 2 : v / 2; } }
export async function strom(b, S, max = 65536) { const r = new Blob([b]).stream().pipeThrough(new S('deflate-raw')).getReader(), t = []; let n = 0; for (; ;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > max) { r.cancel().catch(() => { }); throw new Error('zu lang'); } t.push(value); } const o = new Uint8Array(n); let i = 0; for (const q of t) { o.set(q, i); i += q.length; } return o; }
// Am Schluss steht eine 0: ein Link, der auf - oder _ endet, wird in manchen Apps abgeschnitten
export const text = b => { let s = ''; for (const c of b) s += String.fromCharCode(c); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') + '0'; };
export const bytes = s => Uint8Array.from(atob(s.slice(0, -1).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
export async function packen(lauf, P, t, max) {
  const L = linie(P), n = cl(Math.ceil(t / .25), 8, max), dt = Math.ceil(t * 1000 / n) / 1000, w = new Schreiber(), S = [], O = [], Y = [], B = []; let j = 0;
  for (let i = 0; i <= n; i++) { const u = Math.min(t, i * dt) / TAKT; while (j < lauf.length - 1 && lauf[j + 1][4] <= u * TAKT) j++; const a = lauf[j], b = lauf[Math.min(lauf.length - 1, j + 1)], f = b === a ? 0 : cl((u * TAKT - a[4]) / (b[4] - a[4]), 0, 1), g = Math.abs(b[0] - a[0]) > 40 ? 0 : f; S.push(Math.round((a[0] + (b[0] - a[0]) * g) * 4)); O.push(Math.round((a[1] + (b[1] - a[1]) * g) * 5)); Y.push(Math.round((a[2] + (b[2] - a[2]) * g) * 5)); B.push(a[3] && b[3] ? 1 : 0); }
  w.u(1); w.u(P.length); w.u(n); w.u(dt * 1000); let a = 0, v = 0; for (const s of S) { w.z(s - a - v); v = s - a; a = s; } a = 0; for (const s of O) { w.z(s - a); a = s; } a = 0; for (const s of Y) { w.z(s - a); a = s; } for (let i = 0; i <= n; i += 7) { let c = 0; for (let k = 0; k < 7; k++) c |= (B[i + k] || 0) << k; w.u(c); }
  return text(await strom(new Uint8Array(w.b), CompressionStream));
}
export async function auspacken(s, P) {
  if (!/^[\w-]{12,9000}$/.test(s)) throw new Error('Zeichen'); const r = new Leser(await strom(bytes(s), DecompressionStream)); if (r.u() !== 1 || r.u() !== P.length) throw new Error('andere Strecke');
  const n = r.u(), dt = r.u() / 1000; if (n < 8 || n > 4000 || !(dt > .05 && dt < 30)) throw new Error('Länge'); const S = new Float32Array(n + 1), O = new Float32Array(n + 1), Y = new Float32Array(n + 1), B = new Uint8Array(n + 1), L = linie(P); let a = 0, v = 0;
  for (let i = 0; i <= n; i++) { v += r.z(); a += v; S[i] = cl(a / 4, 0, L.l); } a = 0; for (let i = 0; i <= n; i++) { a += r.z(); O[i] = cl(a / 5, -400, 400); } a = 0; for (let i = 0; i <= n; i++) { a += r.z(); Y[i] = cl(a / 5, -500, 2000); } for (let i = 0; i <= n; i += 7) { const c = r.u(); for (let k = 0; k < 7 && i + k <= n; k++) B[i + k] = c >> k & 1; }
  const M = new Float32Array(n + 1); let m = 0; for (let i = 0; i <= n; i++) M[i] = m = Math.max(m, S[i]); return { n, dt, S, O, Y, B, M, L };
}
const weich = (A, i, n, f, dt, top) => { const a = A[i], b = A[Math.min(n, i + 1)], p = A[Math.max(0, i - 1)], q = A[Math.min(n, i + 2)], d = b - a; let u = (b - p) / 2, v = (q - a) / 2; if (Math.abs(a - p) > top) u = d; if (Math.abs(q - b) > top) v = d; if (Math.abs(d) > top) return f < .5 ? a : b; const g = f * f, h = g * f; return a * (2 * h - 3 * g + 1) + u * (h - 2 * g + f) + b * (3 * g - 2 * h) + v * (h - g); };
// Lage zur Zeit t: x, z, Höhe, Boden
export function lage(D, t) { const u = cl(t / D.dt, 0, D.n), i = Math.min(D.n - 1, Math.floor(u)), f = u - i, top = 100 * D.dt, s = weich(D.S, i, D.n, f, D.dt, top), [x, z] = punkt(D.L, s, weich(D.O, i, D.n, f, D.dt, 60)); return { s, x, z, y: weich(D.Y, i, D.n, f, D.dt, 200), am: D.B[i] && D.B[i + 1] }; }
// Wann war der Geist zum ersten Mal an dieser Stelle?
export function zeitBei(D, s) { const M = D.M; if (s >= M[D.n]) return D.n * D.dt; let a = 0, b = D.n; while (a < b) { const m = a + b >> 1; if (M[m] < s) a = m + 1; else b = m; } if (!a) return 0; return (a - 1 + (s - M[a - 1]) / (M[a] - M[a - 1] || 1)) * D.dt; }
// --- Herausforderung im Link: #duell-<Rennen>-<Hundertstel>-<Fahrt> ---
export function duellAus(hash) { const m = /^#duell-([a-z]+)-(\d{3,6})(?:-([\w-]*))?$/.exec(hash || ''); if (!m || !Object.hasOwn(RACES, m[1]) || m[1] === 'tag' || m[1] === OHNE_LINK) return null; const t = +m[2] / 100; return t >= PAR[m[1]][0] * .2 ? { id: m[1], t, g: m[3] || '' } : null; }
const duellLink = (id, t, g) => { const hier = location.hostname.endsWith('.github.io') ? location.origin + location.pathname : SEITE; return `${hier}#duell-${id}-${Math.ceil(t * 100 - 1e-6)}${g ? '-' + g : ''}`; };

export class Geist {
  constructor(scene, rider, routes, w) {
    this.R = routes; this.w = w; this.an = true; this.duell = null; this.D = null; this.lauf = null; this.lager = {}; try { const d = JSON.parse(localStorage.getItem(LAGER) || '{}'); if (d && typeof d === 'object') for (const k in d) if ((k === 'tag' || Object.hasOwn(RACES, k)) && d[k]?.t > 0 && typeof d[k].g === 'string') this.lager[k] = d[k]; } catch { }
    this.u = { uDeck: { value: 0 } }; const mk = map => { const m = new T.MeshStandardMaterial({ color: 0x0b2a3a, roughness: 1, transparent: true, fog: false, ...(map ? { map, alphaTest: .35, side: T.DoubleSide } : {}) }); m.defines = { ...m.defines, OHNE_W: '' }; m.onBeforeCompile = s => { s.uniforms.uDeck = this.u.uDeck; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uDeck;').replace('#include <emissivemap_fragment>', 'float rand=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),1.6); totalEmissiveRadiance+=vec3(.10,.55,.85)*(.35+1.7*rand); diffuseColor.a=uDeck*(.42+.5*rand);'); }; m.customProgramCacheKey = () => 'geist' + !!map; return m; };
    // Erst nur die Tiefe, dann die Farbe: so scheinen Arme und Beine nicht durch den Körper
    const tief = map => { const m = new T.MeshBasicMaterial({ colorWrite: false, fog: false, transparent: true, ...(map ? { map, alphaTest: .35, side: T.DoubleSide } : {}) }); return m; }, op = rider.mesh.material[2].map, f = mk(), t = tief(), r = this.r = rider.doppel([f, f, mk(op)]), z = new T.SkinnedMesh(r.mesh.geometry, [t, t, tief(op)]); z.bind(r.mesh.skeleton, r.mesh.bindMatrix); z.frustumCulled = false; z.renderOrder = 8; r.root.add(z); r.mesh.renderOrder = 9;
    r.root.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = false; if (o !== r.mesh && o !== z) { o.material = f; o.renderOrder = 9; } } }); r.root.visible = false; scene.add(r.root);
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#7fe3ff'; x.strokeStyle = '#0b2a3a'; x.lineWidth = 4; x.lineJoin = 'round'; x.beginPath(); x.moveTo(8, 14); x.lineTo(56, 14); x.lineTo(32, 54); x.closePath(); x.fill(); x.stroke(); this.m = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, fog: false })); this.m.renderOrder = 10; this.m.visible = false; scene.add(this.m); this.q = new T.Quaternion(); this.v = V(); this.roll = 0; this.luft = 0; this.kipp = 0;
  }
  sichern() { try { localStorage.setItem(LAGER, JSON.stringify(this.lager)); } catch { } }
  weg() { this.r.root.visible = this.m.visible = false; this.pos = null; }
  // Rennstart: Gegner ist die Herausforderung, sonst die eigene beste aufgezeichnete Fahrt
  start(id, ab) {
    this.weg(); this.id = id; this.L = linie(this.R[id]); this.k = 0; this.s = 0; this.frei = !ab; this.lauf = ab ? null : []; this.n = 0; this.D = null; this.abstand = null; const d = this.duell?.id === id ? this.duell : null, e = this.lager[id]; this.gegen = d ? { t: d.t, duell: true } : e ? { t: e.t } : null; const g = d ? d.g : e?.g, lfd = this.lfd = (this.lfd || 0) + 1;
    if (g) auspacken(g, this.R[id]).then(D => { if (this.lfd === lfd) this.D = D; }).catch(() => { if (!d && this.lager[id]?.g === g) { delete this.lager[id]; this.sichern(); } });
  }
  // Läuft mit der Rennuhr mit
  mit(t, sk) {
    const p = sk.p; if (t < this.n * TAKT && this.n) return; this.n = Math.floor(t / TAKT) + 1; const [s, q, k] = finde(this.L, p.x, p.z, this.k); this.k = k; this.s = s; this.lauf?.push([s, q, p.y, /ground|grind/.test(sk.mode) ? 1 : 0, t]);
    this.abstand = this.D && s > 15 ? t - zeitBei(this.D, s) : null;
  }
  // Im Ziel: Fahrt festhalten und den Link vorbereiten, damit das Teilen später ohne Wartezeit geht. Verschickt wird immer die beste aufgezeichnete Fahrt
  ziel(id, t, sk) {
    const P = this.R[id], lauf = this.lauf, g = this.gegen, r = { gegen: g, diff: g ? t - g.t : 0 }; this.lauf = null; this.D = null;
    const fest = async () => { const alt = this.lager[id]; if (!lauf?.length || (alt && alt.t <= t)) return; const [s, q] = finde(this.L, sk.p.x, sk.p.z, this.k); lauf.push([s, q, sk.p.y, 1, t]); const lang = id === 'geis'; this.lager[id] = { ...(id === 'tag' ? { d: this.w.tag } : {}), t: Math.round(t * 1000) / 1000, g: await packen(lauf, P, t, lang ? 1000 : 700), k: await packen(lauf, P, t, lang ? 300 : 150) }; this.sichern(); };
    r.teilen = fest().catch(() => { }).then(() => { if (id === OHNE_LINK || id === 'tag') return null; const e = this.lager[id], z = e && e.t <= t + .001 ? e : { t }; return { t: z.t, url: duellLink(id, z.t, z.k) }; }); return r;
  }
  update(dt, race, sk, cam) {
    const D = this.D, W = this.w; if (race.state !== 2 || !D || !this.an || race.t > D.n * D.dt + 1.5) { if (this.pos) this.weg(); return; }
    const a = lage(D, race.t), b = lage(D, race.t + .12), c = lage(D, race.t - .12), da = !!cellAt(a.x, a.z), alt = this.pos, yy = W.yy; let y = a.y; W.yy = a.y + .5; if (da) { const g = Math.max(terrain(a.x, a.z), W.deckAt(a.x, a.z, a.y + .6)); if (a.am && Math.abs(g - y) < 3) y = g; else y = Math.max(y, terrain(a.x, a.z)); } W.yy = yy;
    const dx = b.x - c.x, dz = b.z - c.z, l = Math.hypot(dx, dz), v = l / .24, neu = !alt; if (neu || l > .15) this.yaw = Math.atan2(dx, dz); const r = this.r, wr = w => Math.atan2(Math.sin(w), Math.cos(w)), dreh = neu ? 0 : wr(this.yaw - this.yalt) / Math.max(dt, .004); this.yalt = this.yaw; this.pos = { x: a.x, y, z: a.z };
    const hoch = da && a.am ? Math.atan2(Math.max(terrain(b.x, b.z), W.deckAt(b.x, b.z, y + 1)) - Math.max(terrain(c.x, c.z), W.deckAt(c.x, c.z, y + 1)), Math.max(l, .5)) : 0; this.kipp += (cl(hoch, -.6, .6) - this.kipp) * (1 - Math.exp(-dt * 9)); this.luft += ((a.am ? 0 : 1) - this.luft) * (1 - Math.exp(-dt * 11)); this.leg = (this.leg || 0) + (cl(dreh * v * .035, -.5, .5) - (this.leg || 0)) * (1 - Math.exp(-dt * 6));
    r.root.position.set(a.x, y, a.z); r.root.quaternion.setFromAxisAngle(UP, this.yaw).multiply(this.q.setFromAxisAngle(this.v.set(1, 0, 0), -this.kipp)); const f = cl((v - 9) / 12, 0, 1), h = this.luft, n = race.t, up = V(0, 1, 0).applyQuaternion(r.root.quaternion.clone().invert()).lerp(UP, .15).normalize();
    r.pose({ hx: -.015 - this.leg * .1, hy: .90 - f * .13 - h * .18 + Math.sin(n * 1.7) * .006, hz: -.01, hyaw: -1.12, cyaw: -.72, pitch: .16 + f * .34 + h * .1, bend: .08 + f * .2, roll: 0, lean: -this.leg * .9, head: -.1, nod: -.02 - f * .1, lx: -.004, ly: DECK, lz: .195, lyaw: -1.02, lp: 0, rx: 0, ry: DECK, rz: -.235, ryaw: -1.5, rp: 0, ax: .22 + f * .05 + h * .2, ay: -.36 + h * .5, az: .16, bx: .24 + h * .18, by: -.36 + h * .48, bz: .1 }, dt, 12, up); this.roll += v * dt; for (const w of r.board.wheels) { w.rotation.order = 'ZYX'; w.rotation.y = this.roll / .027; } r.board.body.rotation.set(0, 0, -this.leg * .28);
    // Wer zu nah ist, wird durchsichtiger: der Geist soll nie die Sicht verdecken
    const d1 = Math.hypot(a.x - sk.p.x, y - sk.p.y, a.z - sk.p.z), d2 = Math.hypot(a.x - cam.position.x, y + 1 - cam.position.y, a.z - cam.position.z), k = cl((Math.min(d1, d2) - 1) / 3, 0, 1); this.u.uDeck.value = k; r.root.visible = da && k > .02 && d2 < 600; const m = this.m; m.visible = d2 < 900 && d2 > 7; if (m.visible) { const g = cl(d2 * .022, .32, 9); m.position.set(a.x, y + 2.15 + g * .5, a.z); m.scale.setScalar(g); m.material.opacity = cl((d2 - 7) / 6, 0, .92); }
  }
}
