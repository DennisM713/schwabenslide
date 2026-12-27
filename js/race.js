// Rennen gegen die Uhr mit Checkpoints
import { terrain } from './assets.js';
const cl = (v, a, b) => v < a ? a : v > b ? b : v;
export const RACES = { geis: ['Fahrt nach Geislingen', 'Bahnhof Beutelsbach – Sternplatz, 44 km'], dorf: ['Dorfsprint', 'Bahnhof – Marktplatz'], berg: ['Bergsprint', 'Marktplatz – Drei Riesen'], abfahrt: ['Abfahrt', 'Drei Riesen – Marktplatz'], rems: ['Remstal-Express', 'Skatepark – Marktplatz'], weiss: ['Weißer Weg', 'Beutelsbach – Grunbach'], kopf: ['Gipfelsturm', 'Großheppach – Kleinheppacher Kopf'], burg: ['Burgabfahrt', 'Landgut Burg – Strümpfelbach'], blau: ['Blauer Weg', 'Saffrichhof – Beutelsbach'], ort: ['Dreidörferlauf', 'Endersbach – Großheppach'], kehren: ['Serpentinen', 'Baltmannsweiler – Baach'], tal: ['Talfahrt', 'Baach – Schnait'], wald: ['Waldabfahrt', 'Hohengehren – Baach'], kessel: ['Kesselabfahrt', 'Fernsehturm – Schlossplatz'], koenig: ['Königstraße', 'Hauptbahnhof – Marktplatz'], runde: ['Stadtrunde', 'Marienplatz – Marktplatz'],
  tuerk: ['Türkheimer Steige', 'Türkheim – Altstadt'], steige: ['Geislinger Steige', 'Mühltal – Stadtkirche'], weiler: ['Weiler Steige', 'Weiler – Bahnhof Geislingen'], altst: ['Fünftälerlauf', 'Altenstadt – Stadtkirche'], boehr: ['Böhringer Steige', 'Oberböhringen – Altenstadt'], eyb: ['Eybacher Tal', 'Waldhausen – Schloss Eybach'], taeles: ['Tälesbahn', 'Hausen – Bad Überkingen'] };
// Zielzeiten in Sekunden: Gold, Silber
export const PAR = { geis: [1290, 1490], dorf: [36, 46], berg: [138, 175], abfahrt: [112, 145], rems: [66, 85], weiss: [222, 285], kopf: [203, 262], burg: [123, 159], blau: [241, 312], ort: [160, 207], kehren: [195, 255], tal: [160, 208], wald: [165, 214], kessel: [260, 340], koenig: [52, 68], runde: [165, 214], tuerk: [292, 385], steige: [151, 198], weiler: [178, 235], altst: [108, 143], boehr: [262, 345], eyb: [194, 255], taeles: [172, 226] };
// Lange Strecke: Etappen mit Kilometer; Torabstand in m und Zeitvorgabe in m/s bis zum jeweiligen Kilometer
export const ETAPPEN = { geis: [['Schnait', 2.93], ['Schurwald', 9.3], ['Diegelsberg', 17.75], ['Uhingen', 22.5], ['Göppingen', 28.6], ['Süßen', 35.6], ['Kuchen', 41.5]] };
const TAKT = { geis: [[1.05, 130, 11], [6.2, 200, 16], [20, 280, 17], [39.4, 600, 36], [43.95, 300, 19], [99, 180, 14]] };
export class Race {
  constructor(routes, world, items, sk, on) { this.R = routes; this.w = world; this.it = items; this.sk = sk; this.on = on; this.id = null; this.state = 0; }
  gates(P, id) {
    const E = ETAPPEN[id]; if (E) { // Tore bis zu jeder Etappe gleichmäßig verteilen
      const out = [], ks = [...E.map(e => Math.round(e[1] * 200)), P.length - 1]; let v = 0; ks.forEach((z, e) => { while (v < z) { const [, a] = TAKT[id].find(t => v / 200 < t[0] - .01), n = Math.max(1, Math.round((z - v) * 5 / a)), k = v = n === 1 ? z : v + Math.round((z - v) / n), A = P[Math.max(0, k - 1)], B = P[Math.min(P.length - 1, k + 1)]; out.push({ x: P[k][0], z: P[k][1], k, yaw: Math.atan2(B[0] - A[0], B[1] - A[1]), dx: B[0] - A[0], dz: B[1] - A[1], r: 3.4, e: k === z && e < E.length ? e : -1 }); } }); return out; }
    const out = []; let n = Math.max(3, Math.round(P.length * 5 / 95)); for (let i = 1; i <= n; i++) { const k = Math.min(P.length - 1, Math.round(i / n * (P.length - 1))), a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)], [x, z] = P[k]; out.push({ x, z, k, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]), dx: b[0] - a[0], dz: b[1] - a[1], r: 3.4 }); } return out; }
  // ab: gespeicherter Zwischenstand { e: Etappe, t: Zeit, s: Zwischenzeiten }
  start(id, ab) { const P = this.P = this.R[id], E = ETAPPEN[id], k0 = ab && E ? Math.round(E[ab.e][1] * 200) : 0; this.id = id; this.G = this.gates(P, id); this.i = k0 ? this.G.findIndex(g => g.k > k0) : 0; this.k = k0; this.t = ab ? ab.t : 0; this.split = ab ? [...ab.s] : []; this.left = E ? 30 : 18; this.state = 1; this.cd = 2.4; this.c = 4; this.sk.place(P[k0][0], P[k0][1], Math.atan2(P[k0 + 2][0] - P[k0][0], P[k0 + 2][1] - P[k0][1])); if (E) { this.plan(P); const s = this.sk; s.eil = true; s.leit = (x, z, fx, fz) => this.leit(x, z, fx, fz); s.rueck = () => this.rueck(); this.yk = terrain(P[k0][0], P[k0][1]); this.offT = 0; } this.sk.meter = Math.max(1, this.sk.meter); this.score0 = this.sk.score; this.show(); }
  show() { const g = this.G, n = g.length; for (const q of [g[this.i], g[this.i + 1]]) if (q && !q.w) { q.w = this.w.wayAt(q.x, q.z, 0, 0); if (q.w) q.r = Math.max(2.8, Math.min(5, q.w.hw + .9)); } this.it.setArch(0, g[this.i], this.i === n - 1 ? 'ZIEL' : 'CHECKPOINT'); this.it.setArch(1, g[this.i + 1], this.i + 1 === n - 1 ? 'ZIEL' : 'CHECKPOINT'); }
  // Fahrhilfe folgt auf der langen Strecke der Rennlinie, nicht der nächsten Abzweigung
  leit(x, z, fx, fz) { const P = this.P; let b = null, bd = 13; for (let j = Math.max(0, this.k - 4); j < Math.min(P.length - 1, this.k + 26); j++) { const [ax, az] = P[j], l = Math.hypot(P[j + 1][0] - ax, P[j + 1][1] - az) || 1, dx = (P[j + 1][0] - ax) / l, dz = (P[j + 1][1] - az) / l, t = cl((x - ax) * dx + (z - az) * dz, 0, l), ex = x - ax - dx * t, ez = z - az - dz * t, d = Math.hypot(ex, ez); if (d < bd && dx * fx + dz * fz > -.4) { bd = d; b = { d, side: -ex * dz + ez * dx, dx, dz, hw: 4, ein: 1 }; } } return b; }
  // Kurven der Strecke: Abbiegehinweise und das Tempo, mit dem man sie schafft (rückwärts gerechneter Bremsweg)
  plan(P) {
    if (this.lim) return; const n = P.length, h = (a, b) => Math.atan2(P[b][0] - P[a][0], P[b][1] - P[a][1]), W = new Float32Array(n), L = this.lim = new Float32Array(n).fill(99); this.kurven = [];
    for (let i = 3; i < n - 4; i++) { const d = h(i + 1, i + 4) - h(i - 3, i); W[i] = Math.atan2(Math.sin(d), Math.cos(d)); L[i] = 5 + 10.5 / Math.max(.1, Math.abs(W[i])); }
    for (let i = n - 2; i >= 0; i--) L[i] = Math.min(L[i], Math.sqrt(L[i + 1] ** 2 + 110));
    for (let i = 3; i < n - 4; i++) if (Math.abs(W[i]) > .85) { let m = i; while (i < n - 4 && Math.abs(W[i]) > .85 && W[i] * W[m] > 0) { if (Math.abs(W[i]) > Math.abs(W[m])) m = i; i++; } this.kurven.push([m, W[m]]); }
  }
  get abbiegen() { if (!ETAPPEN[this.id]) return null; const q = this.kurven.find(q => q[0] >= this.k), d = q ? (q[0] - this.k) * 5 : 1e9; return d < Math.max(70, this.sk.speed * 6) ? { d, l: q[1] > 0 } : null; }
  // Punkt auf der Strecke ein Stück voraus, dorthin zeigt der Pfeil
  get voraus() { if (!ETAPPEN[this.id]) return null; const q = this.P[Math.min(this.P.length - 1, this.k + 3 + Math.round(this.sk.speed * .28))]; return { x: q[0], z: q[1] }; }
  rueck() { const P = this.P, k = Math.min(this.k, P.length - 3); return { x: P[k][0], z: P[k][1], yaw: Math.atan2(P[k + 2][0] - P[k][0], P[k + 2][1] - P[k][1]), y: this.yk }; }
  // Nächste Etappe und Entfernungen in km
  get etappe() { const E = ETAPPEN[this.id]; if (!E) return null; const km = this.k / 200, e = E.findIndex(q => q[1] > km + .001); return { n: e < 0 ? 'Ziel' : E[e][0], d: (e < 0 ? this.P.length / 200 : E[e][1]) - km, z: this.P.length / 200 - km }; }
  stop() { const s = this.sk; s.eil = false; s.leit = s.rueck = null; s.limit = 0; this.state = 0; this.id = null; this.it.setArch(0); this.it.setArch(1); }
  get gate() { return this.state ? this.G[this.i] : null; }
  get frozen() { return this.state === 1; }
  update(dt) {
    if (!this.state) return; if (this.state === 1) { this.cd -= dt; const c = Math.ceil(this.cd / .6); if (c !== this.c) { this.c = c; this.on('count', c > 3 ? 3 : c); } if (this.cd <= 0) { this.state = 2; this.on('count', 0); } return; }
    this.t += dt; this.left -= dt; const p = this.sk.p, g = this.G[this.i], d = Math.hypot(p.x - g.x, p.z - g.z), P = this.P; // Fortschritt entlang der Strecke zählt, auch wenn man am Tor vorbeispringt
    const E = ETAPPEN[this.id], k0 = this.k, tief = E && p.y < this.yk - 4; if (!tief) for (let j = Math.min(P.length - 1, this.k + (E ? 24 : 8)); j > this.k; j--) if (Math.hypot(P[j][0] - p.x, P[j][1] - p.z) < (E ? 14 : 9)) { this.k = j; break; } if (E) this.wacht(dt, k0, tief); if (d < g.r + 1.2 || this.k > g.k || (E && this.k === g.k)) { this.k = Math.max(this.k, g.k); this.i++; if (g.e >= 0) { this.split[g.e] = this.t; this.on('etappe', { id: this.id, e: g.e, n: E[g.e][0], t: this.t, s: [...this.split] }); } if (this.i >= this.G.length) { this.finish(); return; } const l = (this.G[this.i].k - g.k) * 5, b = l / (E ? TAKT[this.id].find(t => g.k / 200 < t[0] - .01)[2] : { berg: 8.2, kopf: 8.2 }[this.id] || 9); this.left += b; if (E) this.left = Math.min(this.left, 50); this.on('gate', b); this.show(); } else if (this.left <= 0) { const n = this.i, m = this.G.length; const id = this.id, km = this.k / 200; this.stop(); this.on('timeup', { id, n, m, km }); }
  }
  // Höhe der Fahrbahn mitführen und zurücksetzen, wer unter eine Brücke oder weit ab von der Strecke gerät
  wacht(dt, k0, tief) {
    const P = this.P, s = this.sk, p = s.p; for (let j = k0 + 1; j <= this.k; j++) this.yk = Math.max(terrain(P[j][0], P[j][1]), this.w.deckAt(P[j][0], P[j][1], this.yk + .3)); s.limit = this.lim[this.k];
    let m = 1e9; for (let j = Math.max(0, this.k - 6); j < Math.min(P.length, this.k + 26); j++) m = Math.min(m, Math.hypot(P[j][0] - p.x, P[j][1] - p.z)); this.offT = s.mode !== 'bail' && (tief || m > 60) ? this.offT + dt : 0; if (this.offT > (tief ? 1.6 : 4)) { this.offT = 0; s.reset(); this.on('zurueck'); }
  }
  finish() { const id = this.id, t = this.t, [a, b] = PAR[id], medal = t <= a ? 'Gold' : t <= b ? 'Silber' : 'Bronze', bonus = Math.round(this.left * 60) + (medal === 'Gold' ? 3000 : medal === 'Silber' ? 1500 : 500); this.sk.cash(); this.sk.score += bonus; const s = this.sk.score - this.score0, split = this.split; this.stop(); this.on('finish', { id, t, medal, bonus, score: s, split }); }
}
