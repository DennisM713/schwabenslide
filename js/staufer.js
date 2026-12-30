// Die drei Kaiserberge: Stuifenkreuz, Funkmasten, Trailsprünge am Stuifen und am Fuchsbau, Startrampen für den Gleitschirm, Einschienenbahn und Seilbahn am Schurrenhof, Skateplatz Wißgoldingen.
// Lage und Höhe stammen aus Oberflächenmodell und OpenStreetMap; Burgen, Kirchen, Brücken und Mauern kommen ohnehin aus den Geodaten. Sprünge und Rampen sind erfunden
import * as T from 'three';
import { C, terrain, inKais } from './assets.js';
import { Batch } from './props.js';
import { bohlen } from './spots.js';
const V = (x, y, z) => new T.Vector3(x, y, z), Yq = a => new T.Quaternion().setFromAxisAngle(V(0, 1, 0), a);
const BETON = [.60, .60, .57], STAHL = [.45, .47, .49], ROT = [.62, .06, .04], WEISS = [.82, .82, .80], HOLZ = [.30, .19, .10], BLAU = [.03, .16, .50], GELB = [.90, .62, .04];
const KREUZ9 = { x: 31203, z: 6730, y: 479.2, a: .35 }, MASTEN = [[30877.5, 9759, 315.4, 31], [30943, 9813, 303.8, 28], [28857, 7415.5, 317.3, 40]];
// Sprünge auf den Trails [x, z, Fahrtrichtung]
const SPRUNG = [[31936.9, 6611.7, .58], [31986.8, 6648.4, .69], [32032.8, 6694.1, .82], [32064.7, 6749.4, 1.38], [32086, 6805, 1.16], [32067.2, 6858.9, 1.65], [31885.3, 6627, 1.64], [31906.6, 6694.5, .98], [31959.3, 6743.7, .59], [32021.8, 6801.1, .82], [32065.6, 6948.6, 1.07], [28323.7, 7829.9, 2.87], [28252, 7849.9, 2.88], [28188.2, 7885.6, 2.34], [28123.4, 7943, 2.5], [27968.7, 8012.5, -3.14], [27891.1, 8030.6, -3], [27803.1, 8051.7, 1.87], [27764.5, 8120.6, 2.55]];
// Startrampen [x, z, Richtung]
const START9 = [[23940, 6748, 1.6], [31214.5, 6746, 1.75]];
const SEIL = [[28078.4, 8384.5, 304.5], [28101.9, 8417.3, 301.2]];
const MONO = [[28102.3, 8431.6], [28105.6, 8435.3], [28116.9, 8428.5], [28121.2, 8426.1], [28126.9, 8422.9], [28132.6, 8425.2], [28146.2, 8420.3], [28144.5, 8412.5], [28137.5, 8408.7], [28132.3, 8407.9], [28122.7, 8413.9], [28108.6, 8421.8]];
export const PLAETZE9 = [
  { k: 'quarter', x: 30641.6, z: 8264, yaw: -2.165, l: 2.8, w: 8, h: 1.5, name: 'Quarter' }, { k: 'quarter', x: 30656.4, z: 8285.9, yaw: .977, l: 2.8, w: 8, h: 1.5, name: 'Quarter' }, { k: 'pyr', x: 30649, z: 8275, yaw: .977, l: 6.6, w: 4.6, h: .75, flat: .3 }, { k: 'box', x: 30653.6, z: 8271.8, yaw: .977, l: 6, w: .8, h: .42, name: 'Ledge' }, { k: 'rail', x0: 30642.8, z0: 8274.5, x1: 30646.8, z1: 8280.4, h: .45, name: 'Flatbar' }];
export class Kaiserberge {
  constructor(scene, mats, sp, ziel) {
    this.scene = scene; this.mats = mats; this.ziel = ziel; this.fertig = new Set(); this.da = new Set(); this.alt = V(0, -1e4, 0);
    for (const [x, z, a] of SPRUNG) sp.streifen(x - Math.cos(a) * 2, z - Math.sin(a) * 2, Math.cos(a), Math.sin(a), 9, 1.6);
    for (const [x, z, a] of START9) sp.streifen(x - Math.cos(a) * 12, z - Math.sin(a) * 12, Math.cos(a), Math.sin(a), 24, 4);
    sp.streifen(KREUZ9.x - 3, KREUZ9.z, 1, 0, 6, 3); { const [a, b] = SEIL, l = Math.hypot(b[0] - a[0], b[1] - a[1]); sp.streifen(a[0], a[1], (b[0] - a[0]) / l, (b[1] - a[1]) / l, l, 2); } sp.streifen(28100, 8421, 1, 0, 48, 15);
    this.fern = this.weit(); this.fern.visible = false; scene.add(this.fern);
  }
  // --- Von weitem sichtbar ---
  weit() {
    const g = new T.Group(), B = new Batch();
    { const { x, y, z, a } = KREUZ9, q = Yq(-a), P = (u, h) => V(x + Math.cos(a) * u, y + h, z + Math.sin(a) * u); B.box('wood', P(0, 4.4), V(.42, 9.4, .36), q, HOLZ); B.box('wood', P(0, 6.7), V(4.2, .4, .34), q, HOLZ); }
    // Funkmasten: schlanke Rohre, oben Bühne und Antennen
    for (const [x, z, y, H] of MASTEN) { for (let i = 0; i < 5; i++) B.tube('steel', V(x, y - .5 + H * .9 * i / 5, z), V(x, y + H * .9 * (i + 1) / 5, z), .46 - i * .06, BETON, 14); B.tube('steel', V(x, y + H * .9, z), V(x, y + H, z), .06, STAHL, 6); for (const h of [H * .74, H * .86]) { B.geo('steel', new T.CylinderGeometry(1.25, 1.25, .1, 24), new T.Matrix4().setPosition(x, y + h, z), STAHL); for (let j = 0; j < 3; j++) { const a = j * 2.094 + .4, X = x + Math.cos(a) * 1.15, Z = z + Math.sin(a) * 1.15; B.box('conc', V(X, y + h + 1.15, Z), V(.18, 2, .32), Yq(-a), WEISS); } } }
    B.build(g, this.mats); return g;
  }
  // --- Je Kachel: Kollision und alles, was man nur von nahem sieht ---
  bau(world, c) {
    if (!inKais(c.x + 1, c.z + 1)) return; const hier = (x, z) => Math.floor(x / C) === c.cx && Math.floor(z / C) === c.cz, k = c.cx + ',' + c.cz, neu = !this.fertig.has(k), B = new Batch(); let n = 0; world.begin(c);
    if (hier(KREUZ9.x, KREUZ9.z)) { const { x, z, a } = KREUZ9, y = terrain(x, z); B.box('stone', V(x, y + .1, z), V(2.6, .9, 2.2), Yq(-a), [.62, .57, .47]); world.boxSegs(x, z, a, 2.6, 2.2, y - 1, y + .5, 'burg'); world.pole(x, z, .35, y + 9, 'holz'); for (const s of [-1, 1]) { const P = u => V(x + Math.cos(a) * u - Math.sin(a) * s * 1.08, y + .57, z + Math.sin(a) * u + Math.cos(a) * s * 1.08); world.rail([P(-1.25), P(1.25)], 'Kreuzsockel'); } n++; }
    for (const [x, z, y, H] of MASTEN) if (hier(x, z)) { world.pole(x, z, .55, y + H * .9, 'mast'); n++; }
    for (const [x, z, a] of SPRUNG) if (hier(x, z)) { this.sprung(B, world, x, z, a); n++; }
    for (const [x, z, a] of START9) if (hier(x, z)) { const P = u => V(x + Math.cos(a) * u, 0, z + Math.sin(a) * u), Q = [P(-6), P(0), P(6)], y = terrain(Q[1].x, Q[1].z); Q[0].y = terrain(Q[0].x, Q[0].z) + .05; Q[1].y = Math.max(y + .3, Q[0].y - .4); Q[2].y = Q[1].y - .35; bohlen(B, world, Q, 2.2, { rand: ROT }); n++; }
    if (hier(SEIL[0][0], SEIL[0][1])) { this.seil(B, world); n++; }
    if (hier(28122, 8420)) { this.mono(B, world); n++; }
    world.end(); if (n && neu) { this.fertig.add(k); B.build(this.scene, this.mats); }
  }
  // Holzkicker quer über den Trail, Kante 0,7 m über dem Boden
  sprung(B, world, x, z, a) { const c = Math.cos(a), s = Math.sin(a), P = [[-1.7, .02], [0, .28], [1.5, .74]].map(([u, h]) => V(x + c * u, terrain(x + c * u, z + s * u) + h, z + s * u)); P[1].y = Math.max(P[1].y, (P[0].y + P[2].y) / 2 - .16); bohlen(B, world, P, .95, { waende: true, rand: GELB }); }
  // Kinderseilbahn: oben über den Steg aufs Seil, dann quer durch den Park rutschen
  seil(B, world) {
    const [a, b] = SEIL.map(([x, z, y]) => V(x, y, z)), d = b.clone().sub(a).setY(0).normalize(), s = V(-d.z, 0, d.x), Q = [];
    for (const [p, h] of [[a, 2.7], [b, 1.7]]) { for (const k of [-1, 1]) B.tube('wood', p.clone().addScaledVector(s, k * 1.5).setY(p.y - .4), p.clone().setY(p.y + h + .15), .11, HOLZ, 8); }
    for (let i = 0; i <= 12; i++) { const t = i / 12; Q.push(V(a.x + (b.x - a.x) * t, a.y + 2.7 + (b.y + 1.7 - a.y - 2.7) * t - 3.2 * t * (1 - t) * .5, a.z + (b.z - a.z) * t)); if (i) B.tube('steel', Q[i - 1], Q[i], .03, [.10, .10, .10], 6); } world.rail(Q, 'Seilbahn').auto = true;
    const P = [a.clone().addScaledVector(d, -11), a.clone().addScaledVector(d, -.6)]; P[0].y = terrain(P[0].x, P[0].z) + .04; P[1].y = a.y + 2.72; bohlen(B, world, P, 1, { waende: true });
  }
  // Einschienenbahn als Rundkurs, niedrig genug zum Aufspringen
  mono(B, world) {
    const G = MONO.map(([x, z]) => V(x, 0, z)), R = new T.CatmullRomCurve3(G, true, 'centripetal').getSpacedPoints(48); for (const p of R) p.y = terrain(p.x, p.z) + .62; for (let k = 0; k < 6; k++) for (let i = 0; i < 48; i++) R[i].y = Math.max(terrain(R[i].x, R[i].z) + .5, R[i].y * .5 + (R[(i + 47) % 48].y + R[(i + 1) % 48].y) * .25); R[48].copy(R[0]);
    for (let i = 0; i < 48; i++) { B.tube('steel', R[i], R[i + 1], .075, BLAU, 8); if (i % 3 === 0) B.tube('steel', R[i].clone().setY(terrain(R[i].x, R[i].z) - .3), R[i], .05, STAHL, 6); } world.rail(R, 'Schlumpfbahn').auto = true;
  }
  update(p, dt, sk, ruht) {
    this.fern.visible = p.x > 19000 && p.x < 36500 && p.z > 0 && p.z < 16500; if (ruht) return;
    // Alle drei Berge am Stück, Trail von oben bis unten, Flug nach Ottenbach: ein Sprung über das Menü zählt nicht
    if (Math.hypot(p.x - this.alt.x, p.z - this.alt.z) > 60) { this.da.clear(); this.trail = this.flug = false; } this.alt.copy(p); if (p.x < 20000 || p.x > 35000 || p.z > 14000) return;
    const nah = (x, z, r) => (p.x - x) ** 2 + (p.z - z) ** 2 < r * r, boden = sk.mode === 'ground';
    if (boden) for (const [n, x, z, r] of [['s', 23995, 6730, 70], ['r', 28800, 5230, 90], ['r', 29410, 5100, 90], ['u', 31500, 6570, 60]]) if (nah(x, z, r)) { this.da.add(n); if (this.da.size === 3) this.ziel('kaiser'); }
    if (sk.mode !== 'schirm' && sk.mode !== 'flieger' && nah(31891, 6592, 14)) this.trail = true; else if (this.trail && boden && nah(32077, 6955, 24)) { this.trail = false; this.ziel('trail'); } else if (sk.mode === 'schirm' || sk.mode === 'flieger') this.trail = false;
    if (sk.mode === 'schirm' && nah(23990, 6780, 170)) this.flug = true; else if (sk.mode === 'flieger') this.flug = false; else if (this.flug && boden && p.x > 25500 && p.x < 27300 && p.z > 6700 && p.z < 8500) { this.flug = false; this.ziel('hflug'); }
  }
}
