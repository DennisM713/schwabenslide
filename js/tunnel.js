// Straßentunnel: Wände, Decke, Licht und Portale; obenauf liegt das Gelände mit seinem Luftbild
import * as T from 'three';
import { G, terrain, regAt } from './assets.js';
const V = (x, y, z) => new T.Vector3(x, y, z), WAND = [.62, .61, .57], DECKE = [.40, .39, .37], PORTAL = [.50, .48, .44], HELL = [5.5, 4.4, 2.6], KACHEL = [.80, .80, .76];
// Abstand eines Punkts zur Achse eines Tunnels
const achse = (P, x, z) => { let m = 1e9; for (let i = 0; i < P.length - 1; i++) { const a = P[i], dx = P[i + 1][0] - a[0], dz = P[i + 1][2] - a[2], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(x - a[0] - dx * t, z - a[2] - dz * t)); } return m; };
export function tunnel(B, d, world) {
  const P = d.P, N = P.length, w = d.hw - 1.3, e = d.hw + 2.7, H = d.H, dir = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(N - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; return [(b[0] - a[0]) / l, (b[2] - a[2]) / l]; });
  const at = (i, u, y) => V(P[i][0] - dir[i][1] * u, y, P[i][2] + dir[i][0] * u), up = V(0, 1, 0), conc = B.get('conc', 0, 0), matt = B.get('matt', 0, 0), licht = B.get('licht', 0, 0), erde = B.get('erde', 0, 0);
  let s = 0, naechst = 2; for (let i = 0; i < N - 1; i++) {
    const a = d.lo[i], b = d.lo[i + 1], l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][2] - P[i][2]);
    for (const q of [-1, 1]) { const n = V(dir[i][1] * q, 0, -dir[i][0] * q), f = (y0, y1, m, c) => { const r = [at(i, w * q, a + y0), at(i + 1, w * q, b + y0), at(i + 1, w * q, b + y1), at(i, w * q, a + y1)]; if (q > 0) r.reverse(); B.quad(m, r, n, c); }; f(-.4, 1, conc, WAND); f(1, 3.1, matt, KACHEL); f(3.1, H, conc, WAND); const A = at(i, w * q, 0), E = at(i + 1, w * q, 0); world.seg(A.x, A.z, E.x, E.z, Math.min(a, b) - 1.5, Math.min(a, b) + H, 'tunnel'); }
    B.quad(conc, [at(i, -w, a + H), at(i + 1, -w, b + H), at(i + 1, w, b + H), at(i, w, a + H)], V(0, -1, 0), DECKE);
    // Leuchtenbänder an der Decke
    for (; naechst < s + l; naechst += 8) { const t = (naechst - s) / l, y = a + (b - a) * t + H - .12; for (const u of [-w * .55, w * .55]) { const m = at(i, u, y).lerp(at(i + 1, u, y), t), k = V(dir[i][0], 0, dir[i][1]).multiplyScalar(1.3), g = V(-dir[i][1], 0, dir[i][0]).multiplyScalar(.13); B.quad(licht, [m.clone().sub(k).sub(g), m.clone().add(k).sub(g), m.clone().add(k).add(g), m.clone().sub(k).add(g)], V(0, -1, 0), HELL); } } s += l;
    // Gelände darüber, an den Seiten leicht unter die Umgebung gezogen
    for (let k = 0; k < 4; k++) { const u0 = -e + k * e / 2, u1 = u0 + e / 2, h = (j, c) => d.top[j][c] + (c === 0 || c === 4 ? -.12 : .05); B.quad(erde, [at(i, u0, h(i, k)), at(i, u1, h(i, k + 1)), at(i + 1, u1, h(i + 1, k + 1)), at(i + 1, u0, h(i + 1, k))], up, [1, 1, 1]); const m = (u0 + u1) / 2, x = at(i, m, (d.top[i][k] + d.top[i][k + 1]) / 2), y = at(i + 1, m, (d.top[i + 1][k] + d.top[i + 1][k + 1]) / 2); world.deck([[x.x, x.y, x.z], [y.x, y.y, y.z]], e / 4 + .06); }
  }
  // Portale: Stirnwand mit Blende
  for (const [i, r, da] of [[0, -1, d.a], [N - 1, 1, d.z]]) { if (!da) continue;
    const y = d.lo[i], n = V(dir[i][0] * r, 0, dir[i][1] * r), o = n.clone().multiplyScalar(.35), top = d.top[i], hoch = Math.max(...top) + .55, st = (u0, u1, y0, y1) => { const q = [at(i, u0, y0).add(o), at(i, u1, y0).add(o), at(i, u1, y1).add(o), at(i, u0, y1).add(o)]; if (r > 0) q.reverse(); B.quad(conc, q, n, PORTAL); }, dk = (u0, u1, z) => B.quad(conc, [at(i, u0, z).add(o), at(i, u1, z).add(o), at(i, u1, z).sub(o), at(i, u0, z).sub(o)], up, PORTAL);
    // Rahmen nur so breit, dass er nicht in die Nachbarröhre ragt
    const nb = G.w.lids.filter(o => o.tun && o !== d && Math.abs(o.P[0][0] - P[i][0]) + Math.abs(o.P[0][2] - P[i][2]) < 400 && achse(o.P, P[i][0], P[i][2]) > 3), E2 = [-1, 1].map(q => { let u = w; while (u < e) { const p = at(i, (u + .3) * q, 0), f = at(i, (u + .3) * q, 0).addScaledVector(n, 9); if (nb.some(o => Math.min(achse(o.P, p.x, p.z), achse(o.P, f.x, f.z)) < o.hw - .7)) break; u += .3; } return Math.min(u, e); });
    st(-E2[0], -w, y - 1, hoch); st(w, E2[1], y - 1, hoch); st(-w, w, y + H, hoch); dk(-e, e, hoch); for (const q of [-1, 1]) { const A = at(i, w * q, 0).add(o), E = at(i, E2[q > 0 ? 1 : 0] * q, 0).add(o); world.seg(A.x, A.z, E.x, E.z, y - 1.5, hoch, 'tunnel'); }
    const u = [at(i, -w, y + H).add(o), at(i, w, y + H).add(o), at(i, w, y + H).sub(o), at(i, -w, y + H).sub(o)]; B.quad(conc, u, V(0, -1, 0), PORTAL); for (const q of [-1, 1]) B.quad(conc, [at(i, w * q, y - .4).add(o), at(i, w * q, y - .4).sub(o), at(i, w * q, y + H).sub(o), at(i, w * q, y + H).add(o)], V(dir[i][1] * q, 0, -dir[i][0] * q), PORTAL);
    const Q = at(i, -e, 0), R = at(i, e, 0); world.seg(Q.x, Q.z, R.x, R.z, y + H, hoch + .5, 'tunnel');
  }
}
// --- Lange Röhren unter bewohntem Gelände (Heslacher, Hochberg-, Schwab- und Wagenburgtunnel) ---
// Oben bleibt alles stehen. Solange die Figur in der Röhre oder kurz davor ist, gilt dort während der Fahrphysik deren Boden (G.roh)
const NAH = 14; // so weit vor dem Portal wird schon umgeschaltet
class Roehre {
  constructor(r) {
    this.n = r.n; this.H = r.H; this.P = r.P; this.hw = r.hw; this.a = r.a; this.z = r.z; const P = r.P, N = P.length; this.s = [0]; for (let i = 1; i < N; i++) this.s.push(this.s[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][2] - P[i - 1][2])); this.len = this.s[N - 1]; this.k = 0;
    this.bx = [1e9, -1e9, 1e9, -1e9]; for (const p of P) { this.bx[0] = Math.min(this.bx[0], p[0]); this.bx[1] = Math.max(this.bx[1], p[0]); this.bx[2] = Math.min(this.bx[2], p[2]); this.bx[3] = Math.max(this.bx[3], p[2]); } this.o = {};
  }
  // Lage zur Achse: s längs (vor dem Anfang negativ), q quer, y Boden, w halbe Breite
  lage(x, z) {
    const P = this.P, o = this.o, B = this.bx, m = 24; if (x < B[0] - m || x > B[1] + m || z < B[2] - m || z > B[3] + m) return null; let b = 1e9, bi = 0, bt = 0; const such = (i0, i1) => { for (let i = i0; i < i1; i++) { const a = P[i], e = P[i + 1], dx = e[0] - a[0], dz = e[2] - a[2], t0 = ((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz), t = Math.max(i ? 0 : -9, Math.min(i < P.length - 2 ? 1 : 9, t0)), d = (x - a[0] - dx * t) ** 2 + (z - a[2] - dz * t) ** 2; if (d < b) { b = d; bi = i; bt = t; } } };
    such(Math.max(0, this.k - 8), Math.min(P.length - 1, this.k + 9)); if (b > 300) { b = 1e9; such(0, P.length - 1); } this.k = bi; const a = P[bi], e = P[bi + 1], l = this.s[bi + 1] - this.s[bi], u = Math.max(0, Math.min(1, bt)); o.dx = (e[0] - a[0]) / l; o.dz = (e[2] - a[2]) / l; o.s = this.s[bi] + bt * l; o.q = -(x - a[0]) * o.dz + (z - a[2]) * o.dx; o.y = a[1] + (e[1] - a[1]) * u; o.w = this.hw[bi] + (this.hw[bi + 1] - this.hw[bi]) * u; return o;
  }
  da(x, z) { const o = this.lage(x, z); return !!o && o.s > -.02 && o.s < this.len + .02 && Math.abs(o.q) < o.w + 1; }
  h(x, z) { return this.lage(x, z).y; }
  drin(p) { const o = this.lage(p.x, p.z); return !!o && o.s > -NAH && o.s < this.len + NAH && Math.abs(o.q) < o.w + 1.5 && p.y < o.y + this.H - .4 && p.y > o.y - 3; }
  weg(x, z) { const o = this.lage(x, z); return o && o.s > 0 && o.s < this.len ? { d: Math.abs(o.q), side: o.q, dx: o.dx, dz: o.dz, hw: o.w - 1.1, art: 'primary' } : null; }
}
export const roehren = {
  L: [], an: null, uA: { value: [] }, uB: { value: [] }, uC: { value: [0, 0, 0, 0] }, uN: { value: 0 },
  // Durchgänge unter Straßen und Gleisen: Liegt der Punkt in der Zufahrt?
  gang(x, z, m = 0) { if (!this.G) { this.G = new Map(); for (const [w, P] of G.w.gang || []) for (let i = 0; i < P.length - 1; i++) { const [a, b] = [P[i], P[i + 1]], q = [w, a[0], a[1], b[0], b[1]]; for (let u = Math.floor((Math.min(a[0], b[0]) - 6) / 32); u <= Math.floor((Math.max(a[0], b[0]) + 6) / 32); u++) for (let v = Math.floor((Math.min(a[1], b[1]) - 6) / 32); v <= Math.floor((Math.max(a[1], b[1]) + 6) / 32); v++) { const k = u * 1e5 + v; if (!this.G.has(k)) this.G.set(k, []); this.G.get(k).push(q); } } }
    const L = this.G.get(Math.floor(x / 32) * 1e5 + Math.floor(z / 32)); if (L) for (const [w, x0, z0, x1, z1] of L) { const dx = x1 - x0, dz = z1 - z0, t = Math.max(0, Math.min(1, ((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - x0 - dx * t, z - z0 - dz * t) < w + m) return true; } return false; },
  lade() { this.L = (G.w.rohr || []).map(r => new Roehre(r)); for (let i = 0; i < 4; i++) { this.uA.value.push(new T.Vector4()); this.uB.value.push(new T.Vector4()); }
    // Stücke von rund 80 m, die mit ihren Kacheln kommen und gehen
    this.T = this.L.flatMap(R => { const n = R.P.length - 1, m = Math.max(1, Math.round(n / 20)), o = []; for (let k = 0; k < m; k++) { const i = Math.round(n * k / m), j = Math.round(n * (k + 1) / m), q = R.P[i + j >> 1]; let cx = Math.floor(q[0] / 256), cz = Math.floor(q[2] / 256); if (!regAt(cx, cz)) { /* ein Stück läuft außerhalb der Karte */ let b = 1e9; for (const p of R.P) { const a = Math.floor(p[0] / 256), e = Math.floor(p[2] / 256), l = Math.hypot(p[0] - q[0], p[2] - q[2]); if (l < b && regAt(a, e)) { b = l; cx = a; cz = e; } } } o.push({ R, i, j, cx, cz }); } return o; }); },
  // Vor der Fahrphysik: Steckt die Figur in einer Röhre?
  waehle(p, flug) { this.an = null; if (!flug) for (const R of this.L) if (R.drin(p)) { this.an = R; break; } G.roh = this.an; },
  // Decke: Sprünge enden darunter
  deckel(sk) { const R = this.an, o = R?.lage(sk.p.x, sk.p.z); if (!o || o.s < 0 || o.s > R.len) return; const m = o.y + R.H - 1.85; if (sk.p.y > m) { sk.p.y = m; if (sk.v.y > 0) sk.v.y = 0; } },
  innen(p) { const R = this.an, o = R?.lage(p.x, p.z); return !!o && o.s > 0 && o.s < R.len && p.y < o.y + R.H; },
  // Öffnungen im Gelände an den Portalen in Sichtweite
  sicht(c) { let n = 0; for (const R of this.L) for (const e of [0, 1]) { if (!(e ? R.z : R.a) || n > 3) continue; const N = R.P.length, i = e ? N - 1 : 0, j = e ? N - 2 : 1, a = R.P[i], b = R.P[j], g = R.P[e ? N - 5 : 4], l = Math.hypot(b[0] - a[0], b[2] - a[2]); if (Math.hypot(a[0] - c.x, a[2] - c.z) > 700) continue; { const dx = (b[0] - a[0]) / l, dz = (b[2] - a[2]) / l, u = (g[0] - a[0]) * dx + (g[2] - a[2]) * dz; this.uC.value[n] = ((g[2] - a[2]) * dx - (g[0] - a[0]) * dz) / (u * u); } this.uA.value[n].set(a[0], a[2], (b[0] - a[0]) / l, (b[2] - a[2]) / l); this.uB.value[n++].set(a[1], (b[1] - a[1]) / l, R.hw[i] + .15, R.H + .25); } this.uN.value = n; },
  // Rund um die Öffnungen dürfen weder Bäume noch Mauern stehen
  mund(x, z, m = .8) { for (const R of this.L) { const o = R.lage(x, z); if (o && Math.abs(o.q) < o.w + m && (R.a && o.s > -7 && o.s < 26 || R.z && o.s > R.len - 26 && o.s < R.len + 7)) return true; } return false; },
  roden(c) { const nah = this.T.some(d => Math.abs(d.cx - c.cx) < 2 && Math.abs(d.cz - c.cz) < 2), t = c.trees; for (let i = t.n - 1; i >= 0; i--) { if (!this.gang(t.t[i * 10], t.t[i * 10 + 2], 1.3) && !(nah && this.mund(t.t[i * 10], t.t[i * 10 + 2], 1.6))) continue; const l = --t.n; if (l !== i) for (const [q, n] of [[t.t, 10], [t.m, 16], [t.c, 3]]) q.copyWithin(i * n, l * n, l * n + n); } },
  bau(B, c, world) { for (const d of this.T) if (d.cx === c.cx && d.cz === c.cz) stueck(B, d, world); },
};
const STREIF = [.70, .70, .67], BORD = [.46, .45, .42], GRUEN = [.03, .95, .26], BODEN = [.21, .21, .205];
function stueck(B, d, world) {
  const { R, i: i0, j: i1 } = d, P = R.P, H = R.H, dir = i => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; return [(b[0] - a[0]) / l, (b[2] - a[2]) / l]; }, D = P.map((_, i) => i >= i0 - 1 && i <= i1 + 1 ? dir(i) : null), at = (i, u, y) => V(P[i][0] - D[i][1] * u, P[i][1] + y, P[i][2] + D[i][0] * u), up = V(0, 1, 0), M = k => B.get(k, 0, 0), conc = M('conc'), matt = M('matt'), licht = M('licht'), asph = M('asph'), mark = M('mark'), tw = 1.0;
  for (let i = i0; i < i1; i++) { const w0 = R.hw[i], w1 = R.hw[i + 1], s0 = R.s[i], s1 = R.s[i + 1], l = s1 - s0, x = D[i], F = (u0, u1, y0, y1, m, n, c) => B.quad(m, [at(i, u0, y0), at(i + 1, u1, y0), at(i + 1, u1 + (y1 - y0 ? 0 : 0), y1), at(i, u0, y1)], n, c), platt = (a0, a1, b0, b1, y, m, n, c) => { const q = [at(i, a0, y), at(i + 1, a1, y), at(i + 1, b1, y), at(i, b0, y)]; B.quad(m, n.y > 0 ? q.reverse() : q, n, c); };
    platt(-w0, -w1, w0, w1, 0, asph, up, BODEN); platt(-w0, -w1, w0, w1, H, conc, V(0, -1, 0), DECKE);
    for (const q of [-1, 1]) { const n = V(x[1] * q, 0, -x[0] * q), wand = (a, b, m, c, v = 0) => { const r = [at(i, (w0 - v) * q, a), at(i + 1, (w1 - v) * q, a), at(i + 1, (w1 - v) * q, b), at(i, (w0 - v) * q, b)]; if (q > 0) r.reverse(); B.quad(m, r, n, c); }; wand(.1, .9, conc, WAND); wand(.9, 3.0, matt, KACHEL); wand(3.0, 3.12, matt, [.10, .22, .42]); wand(3.12, H, conc, WAND);
      // Notgehweg mit Bordstein und Randlinie
      { const a = [(w0 - tw) * q, (w1 - tw) * q, w0 * q, w1 * q]; if (q > 0) platt(...a, .14, conc, up, BORD); else platt(a[2], a[3], a[0], a[1], .14, conc, up, BORD); wand(-.05, .14, conc, BORD, tw); const e = v => (v - tw - .22) * q, f = v => (v - tw - .36) * q; if (q > 0) platt(f(w0), f(w1), e(w0), e(w1), .012, mark, up, STREIF); else platt(e(w0), e(w1), f(w0), f(w1), .012, mark, up, STREIF); }
      const A = at(i, (w0 - tw + .35) * q, 0), E = at(i + 1, (w1 - tw + .35) * q, 0); world.seg(A.x, A.z, E.x, E.z, P[i][1] - 1.5, P[i][1] + H, 'tunnel');
      // Fluchtwegschilder und Notrufnischen
      if (i % 12 === 6) { const m = at(i, (w0 - .03) * q, 1.9), k = V(x[0], 0, x[1]).multiplyScalar(.27), v = V(0, .14, 0), r = [m.clone().sub(k).sub(v), m.clone().add(k).sub(v), m.clone().add(k).add(v), m.clone().sub(k).add(v)]; if (q > 0) r.reverse(); B.quad(licht, r, n, GRUEN); } }
    // Mittellinie: breite Röhre mit getrennten Fahrtrichtungen, sonst Leitlinie
    if (w0 > 6.4) for (const u of [-.16, .16]) platt(u - .07, u - .07, u + .07, u + .07, .012, mark, up, STREIF); else if (i % 3 === 0) platt(-.07, -.07, .07, .07, .012, mark, up, STREIF);
    if (i % 2 === 0) for (const e of [-1, 1]) { const u = w0 * .46 * e; platt(u - .14, u - .14, u + .14, u + .14, H - .1, licht, V(0, -1, 0), HELL); }
    // Strahlventilatoren
    if (i % 24 === 12 && H > 4.6) for (const e of [-1, 1]) { const a = at(i, w0 * .2 * e, H - .55), b = at(i + 1, w0 * .2 * e, H - .55); B.tube('steel', a, a.clone().lerp(b, .7), .38, [.52, .54, .55], 12); } }
  for (const [i, da, r] of [[0, R.a, -1], [P.length - 1, R.z, 1]]) { if (i !== i0 && i !== i1) continue; const w = R.hw[i], n = V(D[i][0] * r, 0, D[i][1] * r), o = n.clone().multiplyScalar(.45);
    if (!da) { // Hier endet die Karte: Tunnel gesperrt
      const q = [at(i, -w, -.2), at(i, w, -.2), at(i, w, H), at(i, -w, H)]; B.quad(conc, q, n, [.20, .20, .20]); const v = at(i, -w, 0), u = at(i, w, 0); world.seg(v.x, v.z, u.x, u.z, P[i][1] - 2, P[i][1] + H, 'tunnel'); const zur = n.clone().multiplyScalar(-1.6); for (const y of [.62, 1.05]) for (let k = 0; k < 16; k++) { const a = -w + 1.1 + (2 * w - 2.2) * k / 16, b = -w + 1.1 + (2 * w - 2.2) * (k + 1) / 16, L = [at(i, a, y).add(zur), at(i, b, y).add(zur), at(i, b, y + .25).add(zur), at(i, a, y + .25).add(zur)]; B.quad(matt, r > 0 ? L.reverse() : L, n.clone().negate(), k % 2 ? [.80, .80, .78] : [.68, .04, .03]); } for (let k = 0; k < 5; k++) { const a = -w + 1.6 + (2 * w - 3.2) * k / 4, m = at(i, a, 1.42).add(zur); B.box('licht', m, V(.16, .16, .16), new T.Quaternion(), [5, .5, .1]); } const a = at(i, -w, 0).add(zur), b = at(i, w, 0).add(zur); world.seg(a.x, a.z, b.x, b.z, P[i][1] - 1, P[i][1] + H, 'tunnel'); continue; }
    // Portal: Stirnwand bis über den Hang, Flügelmauern und Blende
    const gel = u => { const p = at(i, u, 0); return Math.max(terrain(p.x - n.x * 1.2, p.z - n.z * 1.2), terrain(p.x - n.x * 2.6, p.z - n.z * 2.6)) - P[i][1]; }, W = w + 5, oben = Math.max(H + 1.3, ...[-W, -w, 0, w, W].map(gel).map(v => Math.min(v + .5, H + 3.5))), st = (u0, u1, y0, y1, c = PORTAL) => { const q = [at(i, u0, y0).add(o), at(i, u1, y0).add(o), at(i, u1, y1).add(o), at(i, u0, y1).add(o)]; if (r > 0) q.reverse(); B.quad(conc, q, n, c); const h = [at(i, u0, y1).add(o), at(i, u1, y1).add(o), at(i, u1, y1).sub(o), at(i, u0, y1).sub(o)]; B.quad(conc, r > 0 ? h : h.reverse(), up, c); };
    // Flügel stufen sich mit dem Hang ab
    for (const q of [-1, 1]) for (let k = 0; k < 5; k++) { const a = (w + k) * q, b = (w + k + 1) * q, y = Math.max(1, Math.min(oben, Math.max(gel(a), gel(b)) + .6)); st(Math.min(a, b), Math.max(a, b), -1.5, k ? y : Math.max(y, oben)); const A = at(i, a, 0).add(o), E = at(i, b, 0).add(o); world.seg(A.x, A.z, E.x, E.z, P[i][1] - 1.5, P[i][1] + (k ? y : oben), 'tunnel'); const z = at(i, b, 0); B.quad(conc, [at(i, b, -1.5).add(o), at(i, b, -1.5).sub(o), at(i, b, y).sub(o), at(i, b, y).add(o)], V(-D[i][1] * q, 0, D[i][0] * q), PORTAL); }
    st(-w, w, H, oben); { const u = [at(i, -w, H).add(o), at(i, w, H).add(o), at(i, w, H).sub(o), at(i, -w, H).sub(o)]; B.quad(conc, u, V(0, -1, 0), PORTAL); } for (const q of [-1, 1]) B.quad(conc, [at(i, w * q, -.4).add(o), at(i, w * q, -.4).sub(o), at(i, w * q, H).sub(o), at(i, w * q, H).add(o)], V(D[i][1] * q, 0, -D[i][0] * q), PORTAL);
    // Heller Rahmen um die Öffnung und Gesims
    const vor = n.clone().multiplyScalar(.5), leiste = (u0, u1, y0, y1, c) => { const q = [at(i, u0, y0).add(vor), at(i, u1, y0).add(vor), at(i, u1, y1).add(vor), at(i, u0, y1).add(vor)]; if (r > 0) q.reverse(); B.quad(conc, q, n, c); }; leiste(-w - .35, w + .35, H, H + .35, [.66, .64, .59]); for (const q of [-1, 1]) leiste(Math.min(w * q, (w + .35) * q), Math.max(w * q, (w + .35) * q), -.3, H, [.66, .64, .59]); leiste(-w - .9, w + .9, oben - .28, oben, [.58, .56, .51]);
    platt0(B, asph, at(i, -w, .004).add(vor), at(i, w, .004).add(vor), at(i, w, .004).sub(vor), at(i, -w, .004).sub(vor), r > 0); const Q = at(i, -w - 1, 0), S = at(i, w + 1, 0); world.seg(Q.x, Q.z, S.x, S.z, P[i][1] + H, P[i][1] + oben + .3, 'tunnel');
  }
}
const platt0 = (B, m, a, b, c, d, um) => B.quad(m, um ? [a, b, c, d] : [d, c, b, a], V(0, 1, 0), BODEN);
