// Zug-Missionen: von Zug zu Zug springen, Balken überspringen, Pakete auf dem Güterzug, Punkte auf Zeit, Rennen gegen die Bahn
import * as T from 'three';
import { cellAt, terrain } from './assets.js';
import { STUFE } from './race.js';
const V = (x, y, z) => new T.Vector3(x, y, z), $ = q => document.querySelector(q), cl = (v, a, b) => v < a ? a : v > b ? b : v, km = m => m > 950 ? (m / 1000).toFixed(1).replace('.', ',') + ' km' : Math.max(0, Math.round(m / 10) * 10) + ' m';
const SBAHN = ['sE', 'sM', 'sM', '-sE', 'sE', 'sM', 'sM', '-sE'], GUT = ['lok', 'gC', 'gC', 'gR', 'gF', 'gF', '-gR', 'gC', 'gC'];
// art: paket, balken, sprung, punkte, grind, rennen; l = Linie, z = Zugart, s = Start, e = Ziel in Metern
export const MISSIONEN = [
  { id: 'paket1', art: 'paket', l: 'remsO', z: 'g', s: 1700, W: GUT, zahl: 8, lim: 100, geb: 'Remstal', n: 'Pakete auf dem Güterzug', t: 'Acht Pakete liegen auf den Wagen verteilt. Über die Rampen kommst du auf die Container.' },
  { id: 'balken1', art: 'balken', l: 'remsW', z: 's', s: 5500, e: 8350, zahl: 1, geb: 'Remstal', n: 'Oben bleiben', t: 'Mit der S-Bahn von Winterbach nach Geradstetten. Spring über jeden Balken. Triffst du zu viele, bist du raus.' },
  { id: 'sb1', art: 'rennen', l: 'remsO', z: 's', s: 2330, e: 4910, o: ['Bahnhof', -308, -560, -.78], nach: 'Bahnhof Grunbach', zug: 'S-Bahn', geb: 'Remstal', n: 'Schneller als die S-Bahn', t: 'Von Beutelsbach nach Grunbach auf der Straße. Sei vor der S-Bahn am Bahnhof!' },
  { id: 'sprung1', art: 'sprung', l: 'remsO', z: 'g', s: 3000, W: GUT, zahl: 2, lim: 170, geb: 'Remstal', n: 'Umsteigen ohne Bahnhof', t: 'Spring vom Güterzug auf die S-Bahn, die auf dem Nachbargleis entgegenkommt. Und dann gleich noch einmal!' },
  { id: 'punkte1', art: 'punkte', l: 'remsO', z: 'g', s: 6600, W: GUT, zahl: 25000, lim: 110, geb: 'Schorndorf', n: 'Fahrender Skatepark', t: 'Hol 25.000 Punkte auf dem Güterzug, bevor er in Schorndorf ist. Runterfallen kostet einen Versuch.' },
  { id: 'sb2', art: 'rennen', l: 'remsO', z: 's', s: 9617, e: 13130, o: ['Bahnhof Winterbach', 6658.8, 652.8, .84], nach: 'Bahnhof Schorndorf', zug: 'S-Bahn', geb: 'Schorndorf', n: 'Wer ist zuerst in Schorndorf?', t: 'Die S-Bahn fährt in Winterbach los, du auch. Ziel ist der Bahnhof Schorndorf.' },
  { id: 'grind1', art: 'grind', l: 'u15O', z: 'u', s: 60, zahl: 60, lim: 140, geb: 'Stuttgart', n: 'Funken über dem Kessel', t: 'Slide auf der Dachkante der Stadtbahn, zusammen 60 Meter.' },
  { id: 'u15', art: 'rennen', soll: 60, l: 'u15O', z: 'u', s: 230, e: 1319, o: ['Olgaeck', -15010, 3480, 1.6], nach: 'Heidehofstraße', zug: 'Stadtbahn', geb: 'Stuttgart', n: 'Bergauf gegen die Stadtbahn', t: 'Vom Olgaeck hoch zur Heidehofstraße. Der Stadtbahn macht die Steigung nichts aus, dir schon.' },
  { id: 're3', art: 'rennen', soll: 305, l: 'filsO', z: 're', s: 2558, e: 5780, o: ['Bahnhof Süßen', 27250.2, 13305.2, 2.28], nach: 'Bahnhof Gingen', zug: 'Regionalzug', geb: 'Filstal', n: 'Gegen den Regionalzug', t: 'Von Süßen nach Gingen. Der Regionalzug nimmt die Gerade, du die Straße.' },
  { id: 'paket2', art: 'paket', l: 'filsW', z: 'g', s: 700, W: GUT, zahl: 10, lim: 90, geb: 'Filstal', n: 'Eilpost die Steige hinab', t: 'Zehn Pakete, und der Güterzug rollt schon die Geislinger Steige hinunter.' },
  { id: 'balken2', art: 'balken', l: 'filsO', z: 'ic', s: 2900, e: 6600, zahl: 1, geb: 'Filstal', n: 'Balken bei 100 km/h', t: 'Auf dem Fernzug an Gingen vorbei. Die Balken kommen schnell, spring früh genug.' },
];
const netz = L => { const p = [], n = [], c = [], ix = []; for (const [g, f] of L) { const k = p.length / 3, A = g.attributes; p.push(...A.position.array); n.push(...A.normal.array); for (let i = 0; i < A.position.count; i++) c.push(...f); for (const i of g.index.array) ix.push(k + i); } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(p, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); q.setAttribute('color', new T.Float32BufferAttribute(c, 3)); q.setIndex(ix); return q; };
const kiste = (w, h, t, x, y, z) => new T.BoxGeometry(w, h, t).translate(x, y, z);
export class Zugmissionen {
  // d: { scene, zug, sk, hud, auftrag, warp, on(e, a) }
  constructor(d) {
    Object.assign(this, d); this.a = null; const X = this.hud.x; if (!X.zm || typeof X.zm !== 'object') X.zm = {}; const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, emissive: 0x332208 }); m.defines = { ...m.defines, OHNE_W: '' };
    const mk = (g, n) => { const q = new T.InstancedMesh(g, m, n); q.count = 0; q.visible = false; q.frustumCulled = false; q.castShadow = true; this.scene.add(q); return q; }, B = [.55, .34, .16], R = [.95, .74, .10], ROT = [.85, .03, .03], W = [.95, .95, .92];
    this.PK = mk(netz([[kiste(.62, .46, .62, 0, .23, 0), B], [kiste(.64, .48, .12, 0, .24, 0), R], [kiste(.12, .48, .64, 0, .24, 0), R], [new T.TorusGeometry(.1, .03, 6, 14).rotateY(.7).translate(.09, .54, 0), R], [new T.TorusGeometry(.1, .03, 6, 14).rotateY(-.7).translate(-.09, .54, 0), R]]), 12);
    // Balken quer über dem Gleis, Unterkante auf Dachhöhe: x längs, z quer
    const L = [[kiste(.14, 6.2, .14, 0, -2.6, 2.0), [.2, .2, .22]], [kiste(.14, 6.2, .14, 0, -2.6, -2.0), [.2, .2, .22]]]; for (let i = 0; i < 9; i++) L.push([kiste(.16, .26, .43, 0, .3, -1.72 + i * .43), i % 2 ? W : ROT]); for (const s of [-1, 1]) L.push([kiste(.3, .3, .3, 0, .62, s * 2.0), R]); this.BK = mk(netz(L), 10); this.M = new T.Matrix4(); this.X = V(); this.Y = V(); this.Z = V();
  }
  hat(id) { return this.hud.x.zm[id]; }
  get fertig() { return MISSIONEN.filter(q => this.hat(q.id)).length; }
  ort(q) { return q.o ? [q.o[1], q.o[2]] : this.zug.anfang(q.l, q.s); }
  // Hinfahren, Zug hinstellen, Uhr starten
  los(q) {
    const z = this.zug, [x, y] = this.ort(q); this.auftrag.ende(null); this.warp(x, y, q.n, () => { this.raus(); this.stell(q); });
  }
  stell(q) {
    const z = this.zug, sk = this.sk, L = z.L[q.l], g = L.k && z.L[z.gegen(q.l)], zahl = q.art === 'punkte' ? Math.round(q.zahl * [.6, 1, 1.4][STUFE.n] / 500) * 500 : q.zahl, a = this.a = { q, zahl, leben: (q.art === 'balken' ? [5, 3, 2] : [7, 5, 3])[STUFE.n], t: 0, ab: 0, tref: 0, k: 0, P: [], B: [], war: null, zu: 0, da: new Set() }; let Z, o = { id: q.id, n: q.n, text: zahl ? q.t.replace('25.000', zahl.toLocaleString('de-DE')) : q.t, art: 'zug', p: { n: zahl || 1e9 }, P: [], lim: q.lim || 600, lohn: 60, zug: q, grund: 'Zeit um', o: q.o || [q.n, ...z.anfang(q.l, q.s), 0], leiste: b => this.leiste(b) };
    if (q.art === 'rennen') {
      const w = z.wege[q.id], P = []; for (let i = 0; i < w.r.length - 1; i++) { const [b, c] = [w.r[i], w.r[i + 1]], l = Math.hypot(c[0] - b[0], c[1] - b[1]), m = Math.max(1, Math.round(l / 5)); for (let j = 0; j < m; j++) P.push([b[0] + (c[0] - b[0]) * j / m, b[1] + (c[1] - b[1]) * j / m]); } P.push(w.r.at(-1)); o.P = P; o.art = 'bring'; o.p = { nach: q.nach }; o.lim = 900;
      sk.place(q.o[1], q.o[2], Math.atan2(P[3][0] - q.o[1], P[3][1] - q.o[2])); z.leeren(); Z = z.stellen(q.l, q.z, q.s); const zeit0 = q.soll || w.l / 16.2 + (w.t - 10 - w.l / 12) * .6 + 9, zeit = zeit0 * [1.25, 1, .93][STUFE.n]; Z.A = { ...Z.A, v: (q.e - q.s) / (zeit - 9), a: .7 }; Z.v = 0; Z.t = 4; Z.fest = true; Z.nur = q.e; a.soll = zeit; L.T = 1e9;
    } else { Z = z.weiter(q.l, q.z, sk, q.s, q.W); Z.frei = true; Z.halt = null; L.T = 1e9; }
    a.Z = Z; if (g) { g.an = true; g.z = []; g.T = 1e9; }
    if (q.art === 'paket') { const w = Z.W.filter(w => w.t.k[0] === 'g'), n = q.zahl; for (let i = 0; i < n; i++) { const W = w[Math.floor((i + .5) * w.length / n)], t = W.t, u = t.k === 'gF' ? [0, 7.1, -7.1][i % 3] : t.k === 'gR' ? [-5.4, 8.9][i % 2] : [-6.2, 5.5, 0][i % 3], v = t.k === 'gF' ? i % 3 ? 0 : .3 : t.k === 'gR' && u < 0 ? .45 : (i % 2 ? .45 : -.45); a.P.push({ w: W, u, v, h: z.hoehe(W, u, v), da: true }); } }
    if (q.art === 'balken') { const v = Z.A.v; /* erst gemütlich, dann immer dichter */ for (let s = q.s + v * 7; s < q.e - 60; s += v * (5.4 - 2.5 * (s - q.s) / (q.e - q.s)) * (.85 + Math.random() * .4)) a.B.push(s); a.zahl = a.B.length; }
    if (q.art === 'sprung') a.zu = 2; z.zaun = q.art !== 'sprung' && q.art !== 'rennen' && STUFE.n < 2; a.score = sk.score; this.auftrag.start(o); this.o = o; if (q.art === 'paket') this.auftrag.a.n = 0;
  }
  raus() { const a = this.a; if (!a) return; this.a = null; this.zug.zaun = false; this.PK.count = this.BK.count = 0; this.PK.visible = this.BK.visible = false; for (const k in this.zug.L || {}) { const L = this.zug.L[k]; if (L.T > 1e8 && L.t[0] < 1e8) L.T = 8 + Math.random() * 12; for (const Z of L.z) { if (Z.frei) { Z.frei = false; this.zug.naechster(Z); } Z.fest = false; Z.nur = 0; if (Z.A.v < 21 && Z.k !== 'g' && Z.k !== 'u') Z.A = { ...Z.A, v: 21, a: 1 }; } } }
  geschafft(o, t) { const X = this.hud.x.zm, alt = X[o.id], neu = !alt, w = Math.round(t * 10) / 10; X[o.id] = alt ? Math.min(alt, w) : w; this.hud.goal('zm1'); if (this.fertig === MISSIONEN.length) this.hud.goal('zmalle'); this.zeichne(); return { neu, best: !neu && w < alt, lohn: neu ? o.lohn : 10, n: this.fertig, von: MISSIONEN.length }; }
  leiste(b) {
    const a = this.a, q = a?.q; if (!a) return ''; const Z = a.Z; return q.art === 'paket' ? `Pakete ${b.n}/${q.zahl}` : q.art === 'balken' ? `noch ${a.B.length} Balken · ${['kein', 'ein', 'zwei', 'drei', 'vier', 'fünf'][Math.max(0, a.leben - a.tref)]} Versuch${a.leben - a.tref > 1 ? 'e' : ''}` : q.art === 'sprung' ? `Umgestiegen ${b.n}/${q.zahl}${a.naht > 0 && a.naht < 8 ? ' · Gleich!' : ''}` : q.art === 'punkte' ? `${b.n.toLocaleString('de-DE')} / ${a.zahl.toLocaleString('de-DE')} Punkte` : q.art === 'grind' ? `Slide ${Math.floor(b.n)}/${q.zahl} m` : `Du noch ${km(this.auftrag.rest || 0)} · ${q.zug} noch ${km(q.e - Z.s + Z.len / 2)}`;
  }
  // Nach jedem Bild: Fortschritt der laufenden Mission
  update(dt) {
    const a = this.a; if (!a) return; const A = this.auftrag, b = A.a, z = this.zug, sk = this.sk; if (!b || b.q !== this.o) { this.raus(); return; } const q = a.q, auf = z.auf, p = sk.p; a.t += dt;
    if (q.art === 'rennen') { const Z = a.Z; if (Z.s >= q.e + Z.len / 2 - .6 || a.t > a.soll + 25) { A.ende(false, `${q.zug === 'Regionalzug' ? 'Der' : 'Die'} ${q.zug} war schneller`); this.raus(); } return; }
    // Wer unten ist, kann kurz wieder aufspringen; sonst geht es mit einem Versuch weniger auf dem Zug weiter
    if (auf) a.wz = auf.w; if (auf || sk.mode === 'air' && a.ab < 1) a.ab = 0; else if ((a.ab += dt) > (q.art === 'sprung' ? 1.2 : 1.8)) { a.ab = 0; a.tref++; if (a.tref < a.leben && z.zuruecksetzen(sk, a.wz?.Z, a.wz)) { a.gn = 2.4; this.on('treffer', a.leben - a.tref, true); } else { A.ende(false, 'Zu oft vom Zug gefallen'); this.raus(); } return; }
    if (q.art === 'grind') b.n = sk.stats.grind - b.g0;
    else if (q.art === 'paket') { let i = 0; for (const k of a.P) { if (!k.da) continue; const w = k.w, x = w.x + w.dx * k.u - w.dz * k.v, y = w.y + w.sl * k.u + k.h, Z = w.z + w.dz * k.u + w.dx * k.v; if (Math.hypot(x - p.x, Z - p.z) < 1.55 && Math.abs(p.y - y) < 1.9) { k.da = false; b.n++; this.on('fund', { x, y, z: Z }); continue; } this.M.makeRotationY(a.t * 1.5 + k.u).setPosition(x, y + .14 + Math.sin(a.t * 3 + k.u) * .07, Z); this.PK.setMatrixAt(i++, this.M); } this.PK.count = i; this.PK.visible = i > 0; this.PK.instanceMatrix.needsUpdate = true; }
    else if (q.art === 'balken') this.balken(a, b, dt);
    else if (q.art === 'sprung') this.sprung(a, b, dt);
  }
  // Strecke in Metern, an der sich die Figur auf ihrem Zug gerade befindet
  stelle(w) { return w.Z.s - w.o + ((this.sk.p.x - w.x) * w.dx + (this.sk.p.z - w.z) * w.dz) * w.r; }
  balken(a, b, dt) {
    const z = this.zug, sk = this.sk, w = z.auf?.w, L = a.Z.L, h = a.Z.W[0].t.h + .22; if (w) { const s = this.stelle(w); a.gn = Math.max(0, (a.gn || 0) - dt); while (a.B.length && a.B[0] < s) { const B = a.B.shift(), o = z.at(L, B, [0, 0, 0]), hoch = sk.p.y - (o[1] + h); if (sk.mode === 'bail' || a.gn > 0) continue; if (hoch < .3) { a.tref++; a.gn = 2.4; this.on('treffer', a.leben - a.tref); if (a.tref >= a.leben) { this.auftrag.ende(false, 'Zu oft am Balken hängen geblieben'); this.raus(); return; } sk.bail('balken'); } else { sk.add('Balken', 250); this.on('drueber'); } } }
    if (!a.B.length && a.Z.s > a.q.e - 40) { b.n = 1; } let i = 0; for (const s of a.B) { if (i >= 10 || s - a.Z.s > 700) break; const o = z.at(L, s, [0, 0, 0]), e = z.at(L, s + 1, [0, 0, 0]); if (!cellAt(o[0], o[2])) continue; const l = Math.hypot(e[0] - o[0], e[2] - o[2]) || 1; this.X.set((e[0] - o[0]) / l, 0, (e[2] - o[2]) / l); this.Z.set(-this.X.z, 0, this.X.x); this.Y.set(0, 1, 0); this.M.makeBasis(this.X, this.Y, this.Z).setPosition(o[0], o[1] + h, o[2]); this.BK.setMatrixAt(i++, this.M); } this.BK.count = i; this.BK.visible = i > 0; this.BK.instanceMatrix.needsUpdate = true;
  }
  // Auf dem Nachbargleis kommt immer wieder eine S-Bahn entgegen
  sprung(a, b, dt) {
    const z = this.zug, auf = z.auf; if (!auf) return; if (a.war !== auf.Z) { if (a.war && !a.da.has(auf.Z.id)) { a.da.add(auf.Z.id); b.n++; this.on('fund', this.sk.p); a.zu = 5; a.gast = null; auf.Z.frei = true; auf.Z.halt = null; } a.war = auf.Z; a.da.add(auf.Z.id); }
    const g = z.gegen(auf.Z.L.k), G = z.L[g]; if (!G) return; G.an = true; const [s] = z.nah(G, this.sk.p), Y = a.gast; if (Y && G.z.includes(Y)) { a.naht = (s - Y.s) / (Y.v + auf.Z.v); if (s < Y.s - Y.len - 60) { a.gast = null; a.zu = 5; } } else if ((a.zu -= dt) <= 0) { G.z = G.z.filter(k => k.s - k.len > s); /* was schon vorbei ist, fährt weiter */ const Z = z.neu(G, Math.max(0, s - 480), 's', SBAHN); Z.frei = true; Z.halt = null; a.gast = Z; }
  }
  zeichne() { for (const b of document.querySelectorAll('[data-zm]')) { const h = this.hat(b.dataset.zm); b.classList.toggle('hat', !!h); b.lastChild.textContent = h ? `${h.toFixed(1).replace('.', ',')} s` : ''; } $('#zmz').textContent = `${this.fertig} von ${MISSIONEN.length} geschafft`; }
}
