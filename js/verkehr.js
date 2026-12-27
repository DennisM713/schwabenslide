// B 10 und B 29: Pfeilfelder, fließender Verkehr mit Rampenlastern und Blitzersäulen
import * as T from 'three';
import { G, Y0, terrain, cellAt } from './assets.js';
import { U } from './gfx.js';
import { LACK } from './props.js';
const V = (x, y, z) => new T.Vector3(x, y, z), cl = (v, a, b) => v < a ? a : v > b ? b : v, FELD = 18;
// Maße je Art (längs von, bis, halbe Breite, Höhe): Limousine, Kombi, Laster, Rampenlaster
const MASS = [[-2.2, 2.2, .95, 1.45], [-2.25, 2.25, .95, 1.8], [-6.3, 6.2, 1.3, 3.9], [-7.6, 5.6, 1.3, 2.9]];
// Schnellstraßen: Rennlinie, Höhen ab Punkt k0, Verkehr von s0 bis s1 (Punkte), Abstand der Spuren rechts der Linie, Blitzer mit Streckenpunkt und erlaubtem Tempo, Umfeld
const LINIEN = [{ r: 'geis', k0: 4060, s0: 4066, s1: 7884, spur: [2.5, 4.1], S: [[330, 50], [3420, 70], [4690, 100], [5600, 100], [6480, 100], [7180, 100], [7720, 100], [8420, 50]], da: (x, z) => x > 12500 && z > 7000 },
  ...['b29', 'b29w'].map(r => ({ r, k0: 0, s0: 4, s1: 1e9, spur: [1.9, 3.6], S: r === 'b29' ? [[520, 120]] : [[747, 120]], da: (x, z) => x > 2900 && x < 12200 && z < 300 && z > -2300 }))];
function kasten(o, x0, x1, y0, y1, z0, z1, c) { const g = new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); dazu(o, g, c); }
function dazu(o, g, c) { const k = o.p.length / 3, a = g.attributes; o.p.push(...a.position.array); o.n.push(...a.normal.array); for (let i = 0; i < a.position.count; i++) o.c.push(...c); for (const v of g.index.array) o.i.push(k + v); }
function laster(rampe) {
  const o = { p: [], n: [], c: [], i: [] }, x = rampe ? -.6 : 0, weiss = [.78, .76, .70], rot = [.36, .03, .07], dunkel = [.03, .035, .04], orange = [1.6, .52, .05], rad = X => { for (const z of [-1.02, 1.02]) dazu(o, new T.CylinderGeometry(.5, .5, .34, 14).rotateX(Math.PI / 2).translate(X, .5, z), dunkel); };
  kasten(o, 3.7 + x, 6.1 + x, .75, 3.15, -1.2, 1.2, rot); kasten(o, 6.05 + x, 6.2 + x, 1.75, 2.85, -1.05, 1.05, dunkel); kasten(o, 4.9 + x, 5.8 + x, 1.8, 2.75, -1.23, 1.23, dunkel); kasten(o, 3.4 + x, 6.0 + x, .45, .8, -.9, .9, dunkel); rad(5.2 + x);
  if (!rampe) { kasten(o, -6.2, 3.3, 1.15, 3.9, -1.25, 1.25, weiss); kasten(o, -6.23, 3.33, 1.15, 1.5, -1.27, 1.27, rot); kasten(o, -6.0, 3.6, .8, 1.15, -.5, .5, dunkel); for (const X of [-5, -3.8, -2.6, 2.6]) rad(X); for (const s of [-1, 1]) { kasten(o, -6.27, -6.2, 1.2, 1.45, s * 1.05 - .15, s * 1.05 + .15, [3, .1, .08]); // Traube als Firmenzeichen
      for (const [a, b] of [[0, 3.1], [.42, 3.1], [-.42, 3.1], [.21, 2.75], [-.21, 2.75], [0, 2.4]]) dazu(o, new T.CylinderGeometry(.2, .2, .03, 12).rotateX(Math.PI / 2).translate(-1.4 + a, b, s * 1.262), [.16, .05, .34]); } return o; }
  // Rampe: schräge Fläche mit Streifen, Seitenwangen und Lichtleiste
  const N = 8, L = 9, y = t => .22 + 2.5 * t, X = t => -7.6 + L * t; for (let i = 0; i < N; i++) { const a = i / N, b = (i + 1) / N, k = o.p.length / 3, n = V(-2.5, L, 0).normalize(); o.p.push(X(a), y(a), -1.25, X(b), y(b), -1.25, X(b), y(b), 1.25, X(a), y(a), 1.25); for (let j = 0; j < 4; j++) { o.n.push(n.x, n.y, 0); o.c.push(...(i & 1 ? weiss : orange)); } o.i.push(k, k + 2, k + 1, k, k + 3, k + 2); }
  for (const s of [-1, 1]) { const k = o.p.length / 3; o.p.push(X(0), .1, s * 1.26, X(1), .8, s * 1.26, X(1), y(1), s * 1.26, X(0), y(0), s * 1.26); for (let j = 0; j < 4; j++) { o.n.push(0, 0, s); o.c.push(...rot); } o.i.push(...(s > 0 ? [k, k + 1, k + 2, k, k + 2, k + 3] : [k, k + 2, k + 1, k, k + 3, k + 2])); } kasten(o, 1.35, 1.55, .5, 2.72, -1.25, 1.25, rot); kasten(o, 1.4, 3.1, .8, 1.1, -.5, .5, dunkel); for (const q of [-3.4, -2.2, .4]) rad(q); return o;
}
const netz = o => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(o.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(o.c, 3)); g.setIndex(o.i); return g; };
export class Verkehr {
  constructor(scene, cars, wenig) {
    this.scene = scene; this.t = 0; this.k = -1; this.such = 0; this.prev = V(0, 0, 0); this.wind = 0;
    // Autos teilen sich Form und Lack mit den geparkten
    const mk = (g, m, n, sh) => { const q = new T.InstancedMesh(g, m, n); q.count = 0; q.frustumCulled = false; q.castShadow = sh; q.receiveShadow = true; q.instanceMatrix.setUsage(T.DynamicDrawUsage); q.visible = false; scene.add(q); return q; };
    const N = wenig ? 9 : 14; this.M = [0, 1].map(k => { const L = cars.M[k].m.map((q, i) => { const m = q.material.clone(); m.defines = { ...m.defines, OHNE_S: '' }; if (i > 3) (this.lampen ||= []).push([m, i === 4 ? 9 : 5, m.emissive.setRGB(...(i === 4 ? [1, .92, .75] : [1, .04, .03]))]); return mk(q.geometry, m, N, i === 0); }); L[0].instanceColor = new T.InstancedBufferAttribute(new Float32Array(3 * N), 3); return L; }); const lm = new T.MeshStandardMaterial({ vertexColors: true, roughness: .45, metalness: .1, side: T.DoubleSide }); for (const r of [0, 1]) this.M.push([mk(netz(laster(r)), lm, 6, true)]);
    // Reihenfolge: jeder achte ein Rampenlaster, dazwischen normale Laster
    this.L = Array.from({ length: N }, (_, i) => { const a = i % 7 === 2 ? 3 : i % 4 === 1 ? 2 : i & 1; return { a, s: -1, v0: a > 1 ? 21 + i % 3 : 25 + i * 7 % 6, v: 24, off: 2.5, weg: 0, col: LACK[i * 5 % LACK.length], y: 0, u: null, hit: 0 }; });
    this.licht = Array.from({ length: 16 }, () => new T.Matrix4()); this.ende = []; this.vorn = []; this.nL = 0; for (const [m] of this.lampen) m.emissiveIntensity = 0;
    this.B = LINIEN.map((l, n) => { const R = G.w.routes[l.r]; if (!R) return null; const b = { ...l, n, R, H: (l.r === 'geis' ? G.w.hoch : G.w.hoch29?.[l.r]) || [], T: (l.r === 'geis' ? G.w.turbo : G.w.turbo29?.[l.r]) || [], S0: l.s0 * 5, S1: Math.min(l.s1, R.length - 4) * 5 }; this.nimm(b); this.enge(); this.felder(scene); return b; }).filter(b => b);
    this.S = this.B.flatMap(b => b.S.filter(q => q[0] < b.R.length - 1).map(([k, lim]) => ({ b, k: k + b.n * 1e5, i: k, lim, g: null, t: -99 }))); this.nimm(this.B[0]);
  }
  // Andere Straße übernehmen; was dort fuhr, verschwindet
  nimm(b) { if (this.b === b) return; if (this.b?.fm) this.b.fm.visible = false; this.b = b; this.R = b.R; this.H = b.H; this.E = b.E; this.F = b.F; this.k = -1; for (const c of this.L) c.s = -1; }
  // Abstand zu einer Straße, grob über die ganze Länge
  fern(b, p) { let m = 1e9; const e = Math.min(b.S1 / 5, b.R.length - 1); for (let k = b.S0 / 5; k < e; k += 4) m = Math.min(m, Math.hypot(b.R[k][0] - p.x, b.R[k][1] - p.z)); return m; }
  // Brücken und Tunnel über der Fahrbahn: davor keine hohen Sprünge vom Rampenlaster
  enge() {
    const M = new Map(), R = this.R, b0 = this.b, E = this.E = b0.E = new Uint8Array(R.length); for (let k = b0.S0 / 5; k < b0.S1 / 5; k++) { const q = Math.floor(R[k][0] / 16) * 1e5 + Math.floor(R[k][1] / 16); (M.get(q) || M.set(q, []).get(q)).push(k); }
    for (const [L, tun] of [[G.w.decks, 0], [G.w.lids, 1]]) for (const d of L) { const P = d.P; if (!P || !b0.da(P[0][0], P[0][2])) continue; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 4)); for (let j = 0; j <= n; j++) { const t = j / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t; for (const k of M.get(Math.floor(x / 16) * 1e5 + Math.floor(z / 16)) || []) if (Math.hypot(R[k][0] - x, R[k][1] - z) < 9 && (tun || y > this.at(k * 5)[4] + 3)) E[k] = 1; } } }
  }
  engVor(s, m) { for (let k = Math.max(0, Math.floor(s / 5) - 2), e = k + m / 5 + 2; k < e; k++) if (this.E[k]) return true; return false; }
  // Lage auf der Strecke bei s Metern: x, z, Richtung, Höhe
  at(s) { const R = this.R, i = cl(Math.floor(s / 5), 1, R.length - 3), t = s / 5 - i, a = R[i], b = R[i + 1], p = R[i - 1], n = R[i + 2]; let dx = (b[0] - p[0]) * (1 - t) + (n[0] - a[0]) * t, dz = (b[1] - p[1]) * (1 - t) + (n[1] - a[1]) * t; const l = Math.hypot(dx, dz) || 1, H = this.H, K0 = this.b.k0, h0 = H[i - K0], h1 = H[i + 1 - K0]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, dx / l, dz / l, (h0 ?? h1 ?? 0) * (1 - t) + (h1 ?? h0 ?? 0) * t - Y0]; }
  // --- Pfeilfelder: breite Felder über die Fahrbahn, dazu leuchtende Tafeln am Rand ---
  felder(scene) {
    this.F = this.b.F = this.b.T.map(([x, z, yaw, w, k]) => ({ x, z, k, w, d: [Math.cos(yaw), Math.sin(yaw)], off: 0 })); const p = [], uv = [], a = [], ix = [];
    for (const f of this.F) { const h = u => (this.at(f.k * 5 + u)[4]), P = (u, v, y) => { p.push(f.x + f.d[0] * u - f.d[1] * v, h(u) + y, f.z + f.d[1] * u + f.d[0] * v); }, N = 9; let k = p.length / 3; for (let i = 0; i <= N; i++) for (const s of [-1, 1]) { P((i / N - .5) * FELD, s * f.w, .05); uv.push(s * .5 + .5, i / N); a.push(0); } for (let i = 0; i < N; i++) { const q = k + i * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
      for (const s of [-1, 1]) for (const u of [-7, 0, 7]) { k = p.length / 3; for (const [c, y] of [[-.55, .3], [.55, .3], [-.55, 2.5], [.55, 2.5]]) { P(u, s * (f.w + .9) + c, y); uv.push(c > 0 ? 1 : 0, y > 1 ? 1 : 0); a.push(1); } ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('a', new T.Float32BufferAttribute(a, 1)); g.setIndex(ix);
    const m = this.b.fm = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { t: U.time }, vertexShader: 'attribute float a; varying vec2 v; varying float k; void main(){v=uv; k=a; gl_Position=projectionMatrix*viewMatrix*(modelMatrix*vec4(position,1.));}',
      fragmentShader: `uniform float t; varying vec2 v; varying float k; void main(){ float a=abs(v.x-.5)*2.; bool up=k>.5; float s=fract(up?v.y*2.+a*.6-t*2.4:v.y*3.+a*.9-t*2.6); float c=smoothstep(0.,.05,s)*smoothstep(.56,.48,s), b=smoothstep(.93,.96,a), lauf=.55+.45*sin((v.y*2.-t*2.6)*6.283);
        vec3 col=mix(vec3(.01,.05,.12),mix(vec3(.05,.9,2.6),vec3(.9,2.6,3.2),lauf),max(c*(1.-b),b)); float al=(up?.10:.42)+.55*max(c,b); al*=smoothstep(1.,.985,a)*smoothstep(0.,.03,v.y)*smoothstep(1.,.97,v.y); gl_FragColor=vec4(col,al); }` })); m.renderOrder = 2; m.frustumCulled = false; m.visible = false; scene.add(m);
  }
  // Nächster Streckenpunkt: erst grob über die ganze Straße, dann nur noch nebenan
  finde(p, dt) { const { S0, S1 } = this.b; let R = this.R; if (this.k < 0) { if ((this.such -= dt) > 0) return; this.such = .5; let b = -1, bd = 90; for (let k = S0 / 5; k < S1 / 5; k += 8) { const d = Math.hypot(R[k][0] - p.x, R[k][1] - p.z); if (d < bd) { bd = d; b = k; } } if (b < 0) return; this.k = b; this.neu = true; }
    let b = this.k, bd = 1e9; for (let k = Math.max(S0 / 5, this.k - 14); k <= Math.min(S1 / 5, this.k + 14); k++) { const d = Math.hypot(R[k][0] - p.x, R[k][1] - p.z); if (d < bd) { bd = d; b = k; } } this.k = bd < 95 ? b : -1; }
  nacht(n) { for (const [m, k] of this.lampen) m.emissiveIntensity = k * n; }
  setze(c, s) { const { S0, S1, spur } = this.b; if (s < S0 + 30 || s > S1 - 30 || (c.a === 3 && this.engVor(s, 420)) || this.L.some(q => q !== c && q.s > 0 && Math.abs(q.s - s) < 34)) { c.s = -1; return; } const [x, z] = this.at(s); c.s = cellAt(x, z) ? s : -1; c.v = c.v0; c.u = null; c.weg = 0; c.off = spur[0]; c.hit = 0; c.hupe = 0; }
  // on(art, wert): schub, knapp, wind, laster, dach, blitz, hupe
  update(dt, sk, on) {
    this.nL = 0; this.t += dt; const p = sk.p; if ((this.wahl = (this.wahl || 0) - dt) <= 0) { this.wahl = .6; const L = this.B.filter(b => b.da(p.x, p.z)); if (L.length && !L.includes(this.b)) this.nimm(L[0]); if (L.length > 1) { const a = L.map(b => this.fern(b, p) - (b === this.b ? 5 : 0)); this.nimm(L[a.indexOf(Math.min(...a))]); } }
    const { S1, spur } = this.b, da = this.b.da(p.x, p.z); this.b.fm.visible = da; if (da) this.finde(p, dt); else this.k = -1; this.blitzer(sk, on); this.prev.copy(p); if (this.k < 0) { if (this.an) { this.an = false; for (const L of this.M) for (const m of L) m.visible = false; for (const c of this.L) c.s = -1; } return; }
    const [rx, rz, dx, dz] = this.at(this.k * 5), ps = this.k * 5 + (p.x - rx) * dx + (p.z - rz) * dz, quer = -(p.x - rx) * dz + (p.z - rz) * dx, vl = sk.v.x * dx + sk.v.z * dz, vor = vl < -2 ? -1 : 1, act = sk.mode !== 'bail' && sk.mode !== 'flieger'; this.an = true;
    if (act && p.y < this.at(ps)[4] + 1.6) for (const f of this.F) { if (Math.abs(f.k - this.k) > 8 || this.t < f.off) continue; const u = (p.x - f.x) * f.d[0] + (p.z - f.z) * f.d[1], v = -(p.x - f.x) * f.d[1] + (p.z - f.z) * f.d[0]; if (Math.abs(u) < FELD / 2 && Math.abs(v) < f.w + .5) { f.off = this.t + 3; on('schub'); } }
    // Fahrzeuge vor dem Spieler einsetzen, hinter ihm verschwinden lassen
    const L = this.L, nZ = [0, 0, 0, 0], mat = new T.Matrix4(), X = V(), Y = V(), Z = V(); let wind = false; if (this.neu) { this.neu = false; L.forEach((c, i) => this.setze(c, ps + vor * (70 + i * 40))); }
    for (const c of L) {
      if (c.s < 0) { if (Math.random() < dt * 3) this.setze(c, ps + (Math.abs(vl) < 14 && Math.random() < .3 ? -vor * 95 : vor * (430 + Math.random() * 110))); continue; } const rel = (c.s - ps) * vor; if (rel < -110 || rel > 600 || c.s > S1 - 15) { c.s = -1; continue; }
      // Abstand halten: zum Vordermann und zu langsamen Skatern
      let ziel = c.v0; for (const q of L) if (q !== c && q.s > c.s && q.s - c.s < 26 + (q.a > 1 ? 6 : 0)) ziel = Math.min(ziel, q.v * .96); const g = ps - c.s; if (g > 0 && g < 14 + c.v * 1.1 && Math.abs(quer - c.off) < 2 && vl < c.v) { ziel = Math.max(0, Math.min(ziel, vl)) * (g < 11 ? 0 : 1); if (!c.hupe && g < 26) { c.hupe = 1; on('hupe'); } } c.v += cl(ziel - c.v, -16 * dt, 4 * dt); c.s += c.v * dt; c.weg = Math.max(0, c.weg - dt); c.off += ((c.weg > 0 ? spur[1] : spur[0]) - c.off) * (1 - Math.exp(-dt * 3)); c.hit = Math.max(0, c.hit - dt);
      const [x0, z0, ax, az, y] = this.at(c.s), y1 = this.at(c.s + 2)[4], y2 = this.at(c.s - 2)[4], x = x0 - az * c.off, z = z0 + ax * c.off, [m0, m1, mw, mh] = MASS[c.a], ex = p.x - x, ez = p.z - z, u = ex * ax + ez * az, v = -ex * az + ez * ax, h = p.y - y, vr = sk.v.x * ax + sk.v.z * az - c.v;
      if (act && Math.abs(u) < 40) {
        if (u > m0 - .35 && u < m1 + .35 && Math.abs(v) < mw + .35) { // berührt: Rampe, Dach oder Blech
          if (c.a === 3 && vr > 1 && u < m0 + 5 && h < 2) { if (c.hit <= 0) { c.hit = 2; this.abflug(sk, on, this.engVor(ps, 210)); } }
          else if (h > mh - .5) { if (sk.v.y < 0 && h < mh + .12) { p.y = y + mh; sk.mode = 'air'; sk.v.y = 6.5; sk.cd = .1; sk.add('Autodach', 200); on('dach'); } }
          else if (c.hit <= 0) { const seite = Math.sign(v) || 1, pen = mw + .35 - Math.abs(v); c.hit = .5; c.weg = 1.6; if (pen < .5) { p.x -= az * seite * pen; p.z += ax * seite * pen; sk.v.multiplyScalar(.93); on('blech', 5); } else { const k = vr > 0 ? m0 - .4 - u : m1 + .4 - u, f = Math.max(4, c.v * .85); p.x += ax * k; p.z += az * k; sk.v.set(ax * f - az * seite * 3, 0, az * f + ax * seite * 3); sk.pfeil = sk.nitro = 0; sk.lose(); on('blech', 14); } c.knapp = this.t + 1.5; }
        } else if (c.u !== null && c.u < 0 !== u < 0 && Math.abs(v) < mw + 1.35 && vr * vor > 9 && h < 2.5 && this.t > (c.knapp || 0)) { c.knapp = this.t + 3; on('knapp', Math.abs(v) - mw); }
        if (u < m0 - .4 && u > m0 - 17 && Math.abs(v) < 1.35 && vl > 12 && h < 1.5) wind = true;
      } c.u = u;
      X.set(ax, (y1 - y2) / 4, az).normalize(); Z.set(-az, 0, ax); Y.crossVectors(Z, X); mat.makeBasis(X, Y, Z).setPosition(x, y + .02, z); if (this.nL < 16) { this.ende[this.nL] = [-2.1, -2.1, -6.3, -7.6][c.a]; this.vorn[this.nL] = [2.1, 2.1, 6.25, 5.6][c.a]; this.licht[this.nL++].copy(mat); } const i = nZ[c.a]++; for (const m of this.M[c.a]) m.setMatrixAt(i, mat); if (c.a < 2) this.M[c.a][0].instanceColor.array.set(c.col, i * 3);
    }
    this.M.forEach((A, a) => { for (const m of A) { m.count = nZ[a]; m.visible = nZ[a] > 0; m.instanceMatrix.needsUpdate = true; } if (a < 2) A[0].instanceColor.needsUpdate = true; });
    if (wind) { const o = this.wind; this.wind += dt; sk.fuel(.4 * dt); if (o < .5 && this.wind >= .5) on('wind'); } else this.wind = Math.max(0, this.wind - dt * 2); if (this.flug) { if (sk.mode === 'ground' || sk.mode === 'grind') { on('weit', Math.hypot(p.x - this.flug.x, p.z - this.flug.z)); this.flug = null; } else if (sk.mode === 'bail') this.flug = null; }
  }
  abflug(sk, on, flach) { const s = Math.hypot(sk.v.x, sk.v.z); sk.v.y = flach ? 4.5 : 11.5; sk.mode = 'air'; sk.air = 0; sk.spin = 0; sk.push = -1; sk.man = sk.drift = 0; sk.cd = .25; sk.coy = sk.jb = 0; sk.hold = .4; sk.airN = 0; sk.flug = 0; sk.rampJ = true; sk.pendOllie = false; sk.wasRamp = null; if (s < 40) { sk.v.x *= 40 / Math.max(s, 8); sk.v.z *= 40 / Math.max(s, 8); } this.flug = { x: sk.p.x, z: sk.p.z }; on('laster'); }
  // --- Blitzer: Säule am rechten Rand; misst, wenn man an ihr vorbeikommt ---
  blitzer(sk, on) {
    const p = sk.p, q = this.prev; for (const b of this.S) { const [x, z] = b.b.R[b.i]; if (Math.abs(p.x - x) > 900 || Math.abs(p.z - z) > 900) { if (b.g) b.g.visible = false; continue; } if (!b.g) { if (!cellAt(x, z)) continue; this.saeule(b); } b.g.visible = true;
      const d0 = (q.x - x) * b.dx + (q.z - z) * b.dz, d1 = (p.x - x) * b.dx + (p.z - z) * b.dz, v = -(p.x - x) * b.dz + (p.z - z) * b.dx, kmh = sk.speed * 3.6; b.l.material.color.setRGB(...(this.t - b.t < .25 ? [30, 30, 34] : [.5, .02, .02])); if (d0 < 0 !== d1 < 0 && Math.abs(d1 - d0) < 12 && Math.abs(v) < 15 && kmh > b.lim + 5 && sk.mode !== 'bail' && this.t - b.t > 6) { b.t = this.t; on('blitz', { k: b.k, kmh: Math.round(kmh), lim: b.lim }); } }
  }
  saeule(b) {
    const R = b.b.R, [x, z] = R[b.i], [ax, az] = R[b.i - 1], [bx, bz] = R[b.i + 1], l = Math.hypot(bx - ax, bz - az); b.dx = (bx - ax) / l; b.dz = (bz - az) / l; const o = b.lim === 100 ? 7.1 : b.lim === 70 ? 4.6 : b.lim === 120 ? 6.4 : 5.2, X = x - b.dz * o, Z = z + b.dx * o, g = b.g = new T.Group(), M = (c, r, m = 0) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m }), add = (r, h, y, m) => { const q = new T.Mesh(new T.CylinderGeometry(r, r, h, 20), m); q.position.y = y; q.castShadow = true; g.add(q); return q; };
    const grau = M(0x3c4044, .5, .4), glas = M(0x07090b, .06, .5); add(.3, 3.3, 1.35, grau); for (const y of [1.5, 2.0, 2.5]) add(.312, .3, y, glas); add(.34, .12, 3.05, grau); b.l = new T.Mesh(new T.SphereGeometry(.09, 10, 8), new T.MeshBasicMaterial({ color: 0xff0000, toneMapped: false })); b.l.position.y = 3.18; g.add(b.l); g.position.set(X, Math.max(terrain(X, Z), b.lim === 100 ? (b.b.H[b.i - b.b.k0] ?? 0) - Y0 - 1.2 : -1e3), Z); this.scene.add(g);
  }
}
