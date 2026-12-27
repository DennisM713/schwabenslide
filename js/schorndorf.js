// Wahrzeichen zwischen Winterbach und Oberberken, frei nachgebaut an ihrer wirklichen Stelle: Fernmeldeturm Schorndorf, Funkturm Oberberken, Ostlandkreuz, Marktbrunnen, Kiesschiff.
// Lage, Höhe und Umriss stammen aus Gebäudemodell und Oberflächenmodell; Häuser, Kirchen und Türme kommen ohnehin aus den Geodaten
import * as T from 'three';
import { C, terrain, inScho } from './assets.js';
import { Batch } from './props.js';
import { bohlen } from './spots.js';
const V = (x, y, z) => new T.Vector3(x, y, z), Yq = a => new T.Quaternion().setFromAxisAngle(V(0, 1, 0), a), M4 = (x, y, z, ry = 0) => new T.Matrix4().compose(V(x, y, z), Yq(ry), V(1, 1, 1));
const BETON = [.60, .60, .57], GRAU = [.46, .47, .47], STAHL = [.45, .47, .49], ROT = [.62, .06, .04], WEISS = [.82, .82, .80], HOLZ = [.30, .19, .10], DUNKEL = [.12, .075, .045], SAND = [.70, .63, .50];
export const FMT = { x: 8922, z: -264.2, y: 5.9 }, FUNK = { x: 12095.5, z: 2455.7, y: 267 }, KREUZ = { x: 7822.6, z: -571.6, a: 2.08 }, BRUNNEN = [{ x: 10054.7, z: -84, r: 3 }, { x: 9980.1, z: -105.3, r: 1.7 }], SCHIFF = { x: 7277.4, z: -66.9, a: 1.31 };
// Skateparks: Lage der Plätze aus OpenStreetMap, die Elemente darauf sind erfunden
export const PLAETZE = [
  // Schorndorf an der Rems
  { k: 'quarter', x: 10964.4, z: -1194.4, yaw: 3.11, l: 3, w: 6, h: 1.6, name: 'Quarter' }, { k: 'quarter', x: 10990.4, z: -1194.6, yaw: -.03, l: 3, w: 9, h: 1.7, name: 'Quarter' }, { k: 'pyr', x: 10977.4, z: -1193.6, yaw: -.03, l: 7.6, w: 5.2, h: .85, flat: .3 }, { k: 'box', x: 10976.4, z: -1200.6, yaw: -.03, l: 6, w: .8, h: .45, name: 'Ledge' }, { k: 'rail', x0: 10980.4, z0: -1204.4, x1: 10986.6, z1: -1204.6, h: .45, name: 'Flatbar' }, { k: 'box', x: 10978, z: -1209.4, yaw: -.03, l: 5, w: 2.2, h: .24, name: 'Manualpad' },
  // Winterbach beim Bahnhof
  { k: 'quarter', x: 7033.8, z: 648.4, yaw: 2.877, l: 2.8, w: 8, h: 1.4, name: 'Quarter' }, { k: 'quarter', x: 7062.8, z: 640.6, yaw: -.265, l: 2.8, w: 6, h: 1.4, name: 'Quarter' }, { k: 'pyr', x: 7048.4, z: 645.4, yaw: -.265, l: 6.8, w: 4.6, h: .75, flat: .3 }, { k: 'rail', x0: 7044.6, z0: 641.4, x1: 7050.4, z1: 639.8, h: .42, name: 'Flatbar' },
  // Remshalden, Funpark
  { k: 'quarter', x: 3141.2, z: -724.6, yaw: 1.983, l: 2.6, w: 9, h: 1.4, name: 'Quarter' }, { k: 'quarter', x: 3148.6, z: -741.4, yaw: -1.159, l: 2.6, w: 9, h: 1.4, name: 'Quarter' }, { k: 'pyr', x: 3143.4, z: -732.2, yaw: -1.159, l: 6, w: 4.4, h: .7, flat: .3 }, { k: 'box', x: 3150, z: -731, yaw: -1.159, l: 5, w: .7, h: .42, name: 'Ledge' }];
// Erdhügel auf dem Dirtpark daneben: zwei Reihen [x, z, Richtung, Länge, Breite, Höhe]
const ERDE = [.30, .20, .12], DIRT = [[11002.5, -1207, 1.62, 5.4, 4.2, .8], [11002.1, -1217, 1.62, 5.4, 4.2, .95], [11001.7, -1227, 1.62, 5.6, 4.4, 1.1], [10984.5, -1229.6, .92, 5.4, 4.2, .8], [10990.9, -1238, .92, 5.6, 4.2, 1], [10997.4, -1246.6, .92, 5.8, 4.4, 1.15], [11019.4, -1262, .68, 5.6, 4.4, .95], [11029, -1269.8, .68, 5.8, 4.4, 1.1], [11039, -1278, .68, 6, 4.4, 1.2]];
for (const [x, z, yaw, l, w, h] of DIRT) PLAETZE.push({ k: 'dach', x, z, yaw, l, w, h, col: ERDE, name: 'Erdhügel' });
const lathe = (P, n = 40) => new T.LatheGeometry(P.map(([r, y]) => new T.Vector2(r, y)), n);
export class Schorndorf {
  constructor(scene, mats, sp) { this.scene = scene; this.mats = mats; this.fertig = new Set(); for (const q of [KREUZ, SCHIFF, ...BRUNNEN]) sp.streifen(q.x - 7, q.z, 1, 0, 14, 7); this.fern = this.weit(); this.fern.visible = false; scene.add(this.fern); }
  // --- Von weitem sichtbar ---
  weit() {
    const g = new T.Group(), B = new Batch();
    // Fernmeldeturm: Betonschaft, zwei runde Bühnen, darüber der Antennenmast; Spitze 90 m über Grund
    { const { x, y, z } = FMT; B.geo('conc', lathe([[2.35, -2], [2.2, 6], [1.85, 34], [1.62, 58], [1.55, 73], [0, 73.2]]), M4(x, y, z), BETON);
      for (const [h, r] of [[59.6, 5], [66.6, 5.05]]) { B.geo('conc', lathe([[1.6, h - 1.7], [2.9, h - .75], [r, h - .5], [r, h], [1.5, h]], 48), M4(x, y, z), BETON); for (const [q, t] of [[.55, .035], [1.1, .05]]) B.geo('steel', new T.TorusGeometry(r - .1, t, 6, 48).rotateX(Math.PI / 2), M4(x, y + h + q, z), STAHL); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832, X = x + Math.cos(a) * (r - .1), Z = z + Math.sin(a) * (r - .1); B.tube('steel', V(X, y + h, Z), V(X, y + h + 1.1, Z), .035, STAHL, 5); } }
      for (const [w, h, r] of [[.4, 61.4, .9], [1.7, 61.8, 1.25], [3.6, 61.2, .75], [2.6, 68.3, 1.1], [5.1, 68.1, .8], [4.5, 61.5, 1]]) { const d = V(Math.cos(w), 0, Math.sin(w)), p = V(x, y + h, z).addScaledVector(d, 4.3); B.geo('conc', new T.CylinderGeometry(r, r, .55, 24).applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d)), new T.Matrix4().setPosition(p), WEISS); B.tube('steel', V(p.x, y + h - r - 1.2, p.z), V(p.x, y + h, p.z), .07, STAHL, 6); }
      for (let i = 0; i < 6; i++) { const a = 73 + i * 2.9; B.geo('steel', new T.CylinderGeometry(.62 - i * .07, .66 - i * .07, 2.9, 14), M4(x, y + a + 1.45, z), i & 1 ? WEISS : ROT); } }
    // Funkturm Oberberken: Stahlgitter auf quadratischem Fuß, 73 m
    { const { x, y, z } = FUNK, W = h => h < 56 ? 3.4 - 2.45 * h / 56 : .95, a = .92, P = (p, q, h) => { const w = W(h), u = p * w, v = q * w; return V(x + Math.cos(a) * u - Math.sin(a) * v, y + h, z + Math.sin(a) * u + Math.cos(a) * v); }, K = [[1, 1], [1, -1], [-1, -1], [-1, 1]]; for (let h = 0, n = 0; h < 66; n++) { const s = Math.max(2.2, W(h) * 1.7), e = Math.min(66, h + s); for (let j = 0; j < 4; j++) { const [p, q] = K[j], [r, t] = K[(j + 1) % 4], c = n % 4 < 2 ? ROT : WEISS; B.tube('steel', P(p, q, h), P(p, q, e), .11, c, 5); B.tube('steel', P(p, q, h), P(r, t, e), .05, c, 4); B.tube('steel', P(r, t, h), P(p, q, e), .05, c, 4); B.tube('steel', P(p, q, e), P(r, t, e), .05, c, 4); } h = e; }
      for (const h of [50, 58, 64]) { B.geo('steel', new T.CylinderGeometry(2.5, 2.5, .12, 28), M4(x, y + h, z), GRAU); B.geo('steel', new T.TorusGeometry(2.45, .04, 6, 32).rotateX(Math.PI / 2), M4(x, y + h + 1.05, z), STAHL); for (let i = 0; i < 6; i++) { const w = i * 1.047 + h; B.box(i & 1 ? 'conc' : 'steel', V(x + Math.cos(w) * 2.6, y + h + 1.5, z + Math.sin(w) * 2.6), V(.22, 2.2, .34), Yq(-w), WEISS); } } B.tube('steel', V(x, y + 66, z), V(x, y + 73, z), .12, WEISS, 8); }
    // Ostlandkreuz über Winterbach: 12 m hoch
    { const { x, z, a } = KREUZ, y = this.yk = 104.1, q = Yq(-a), P = (u, h) => V(x + Math.cos(a) * u, y + h, z + Math.sin(a) * u); B.box('wood', P(0, 6.1), V(.62, 12.4, .5), q, DUNKEL); B.box('wood', P(0, 9.1), V(5, .6, .46), q, DUNKEL); for (const s of [-1, 1]) B.box('steel', P(s * .36, 1.3), V(.08, 2.4, .62), q, STAHL); }
    B.build(g, this.mats); return g;
  }
  // --- Je Kachel: Kollision und alles, was man nur von nahem sieht ---
  bau(world, c) {
    if (!inScho(c.x + 1, c.z + 1)) return; const hier = q => Math.floor(q.x / C) === c.cx && Math.floor(q.z / C) === c.cz, k = c.cx + ',' + c.cz, neu = !this.fertig.has(k), B = new Batch(); let n = 0; world.begin(c);
    if (hier(FMT)) { world.pole(FMT.x, FMT.z, 2.4, FMT.y + 66, 'burg'); n++; }
    if (hier(FUNK)) { for (const [p, q] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) { const u = p * 3.4, v = q * 3.4, x = FUNK.x + Math.cos(.92) * u - Math.sin(.92) * v, z = FUNK.z + Math.sin(.92) * u + Math.cos(.92) * v; B.box('conc', V(x, terrain(x, z) + .2, z), V(1, 1.4, 1), Yq(-.92), GRAU); world.pole(x, z, .5, FUNK.y + 30, 'mast'); } n++; }
    if (hier(KREUZ)) { const { x, z, a } = KREUZ, y = this.yk; B.box('stone', V(x, y + .15, z), V(3.4, 1.3, 2.6), Yq(-a), SAND); world.obj({ k: 'pyr', x, z, yaw: a, l: 7, w: 6.2, h: .5, flat: .55, y: y - .05 }); world.boxSegs(x, z, a, 3.4, 2.6, y - 1, y + .78, 'burg'); world.pole(x, z, .5, y + 12, 'holz'); for (const s of [-1, 1]) { const P = u => V(x + Math.cos(a) * u - Math.sin(a) * s * 1.28, y + .84, z + Math.sin(a) * u + Math.cos(a) * s * 1.28); world.rail([P(-1.65), P(1.65)], 'Kreuzsockel'); } n++; }
    for (const q of BRUNNEN) if (hier(q)) { this.brunnen(B, world, q); n++; }
    if (hier(SCHIFF)) { this.schiff(B, world); n++; }
    world.end(); if (n && neu) { this.fertig.add(k); B.build(this.scene, this.mats); }
  }
  // Achteckiger Trog mit Brunnensäule, der Rand lässt sich grinden
  brunnen(B, world, { x, z, r }) {
    const y = terrain(x, z), N = 8, h = .78, M = M4(x, y, z, .39), P = []; B.geo('stone', new T.CylinderGeometry(r + .5, r + .55, .5, N), M4(x, y - .12, z, .39), SAND);
    { const s = new T.Shape(), o = new T.Path(); for (let i = 0; i <= N; i++) { const a = i / N * 6.2832; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); o[i ? 'lineTo' : 'moveTo'](Math.cos(a) * (r - .28), Math.sin(a) * (r - .28)); } s.holes.push(o); B.geo('stone', new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2), M4(x, y, z), SAND); }
    B.geo('steel', new T.CylinderGeometry(r - .28, r - .28, .04, N), M4(x, y + h - .16, z, .39), [.05, .11, .13]); B.geo('stone', lathe([[.5, 0], [.46, .9], [.3, 1.05], [.24, 2.3], [.42, 2.5], [.44, 2.66], [.2, 2.75], [.26, 3.05], [.12, 3.4], [0, 3.5]], 20), M4(x, y, z), SAND);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, d = V(Math.cos(a), 0, Math.sin(a)); B.tube('steel', V(x, y + 1.7, z).addScaledVector(d, .24), V(x, y + 1.62, z).addScaledVector(d, .85), .028, DUNKEL, 6); }
    for (let i = 0; i <= N; i++) { const a = i / N * 6.2832; P.push(V(x + Math.cos(a) * (r - .06), y + h + .05, z - Math.sin(a) * (r - .06))); } world.rail(P, 'Brunnenrand'); for (let i = 0; i < N; i++) world.seg(P[i].x, P[i].z, P[i + 1].x, P[i + 1].z, y - .5, y + h, 'burg'); world.pole(x, z, .5, y + 3, 'burg');
  }
  // Kiesschiff an der Rems: hölzerner Kahn, über die Bohlen am Heck kommt man an Deck
  schiff(B, world) {
    const { x, z, a } = SCHIFF, y = terrain(x, z) - .1, L = 5.7, ca = Math.cos(a), sa = Math.sin(a), P = (u, v, h) => V(x + ca * u - sa * v, y + h, z + sa * u + ca * v), W = u => { const t = u / L; return t > .1 ? 1.75 * Math.sqrt(Math.max(.015, 1 - ((t - .1) / .9) ** 2)) : 1.75 - .35 * ((t - .1) / 1.1) ** 2; }, H = u => 1.3 + .55 * Math.max(0, u / L) ** 2.2, N = 14, I = Yq(-a);
    for (let i = 0; i < N; i++) { const u0 = -L + 2 * L * i / N, u1 = -L + 2 * L * (i + 1) / N; for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { const f = j => .72 + .28 * j / 5, g = (u, j) => P(u, s * W(u) * f(j), H(u) * j / 5), q = [g(u0, k), g(u1, k), g(u1, k + 1), g(u0, k + 1)], n = V(-sa * s, .25, ca * s).normalize(), c = k % 2 ? HOLZ : [.25, .155, .08]; if (s > 0) q.reverse(); B.quad(B.get('wood', x, z), q, n, c); B.quad(B.get('wood', x, z), [...q].reverse(), n.clone().negate(), c); } const m = (u0 + u1) / 2; B.box('wood', P(m, 0, .82), V(u1 - u0 - .02, .06, W(m) * 1.84), I, i % 2 ? [.40, .27, .15] : [.36, .24, .13]); }
    B.quad(B.get('wood', x, z), [P(-L, -W(-L), H(-L)), P(-L, W(-L), H(-L)), P(-L, W(-L) * .72, 0), P(-L, -W(-L) * .72, 0)], V(-ca, 0, -sa), HOLZ); const R = [[], []]; for (let i = 0; i <= N; i++) { const u = -L + 2 * L * i / N; for (const s of [0, 1]) R[s].push(P(u, (s ? 1 : -1) * W(u), H(u) + .03)); } for (const r of R) { for (let i = 0; i < N; i++) B.tube('wood', r[i], r[i + 1], .07, DUNKEL, 6); world.rail(r, 'Schiffsreling'); }
    world.deck([[P(-L, 0, 0).x, y + .85, P(-L, 0, 0).z], [P(L * .8, 0, 0).x, y + .85, P(L * .8, 0, 0).z]], 1.55, 'holz'); for (const r of R) for (let i = 0; i < N; i++) if (i > 0) world.seg(r[i].x, r[i].z, r[i + 1].x, r[i + 1].z, y - 1, y + .8, 'holz');
    B.tube('wood', P(.9, 0, .8), P(.9, 0, 5.6), .09, HOLZ, 8); B.tube('wood', P(.9, -1.5, 4.5), P(.9, 1.5, 4.5), .05, HOLZ, 6); world.pole(P(.9, 0, 0).x, P(.9, 0, 0).z, .14, y + 5, 'holz'); { const f = [P(.9, .05, 5.5), P(.9, .05, 4.8), P(.9, 1.35, 5.15)]; for (const n of [1, -1]) B.quad(B.get('matt', x, z), n > 0 ? [f[0], f[1], f[2], f[2]] : [f[2], f[2], f[1], f[0]], V(ca * n, 0, sa * n), ROT); }
    const e = P(-L, 0, .86), g = P(-L - 4.6, 0, 0); g.y = terrain(g.x, g.z) + .02; bohlen(B, world, [g, e, P(-L + .7, 0, .88)], 1.3, { stuetzen: false });
  }
  update(p) { this.fern.visible = p.x > 2500 && p.x < 21000 && p.z > -9000 && p.z < 10500; }
}
