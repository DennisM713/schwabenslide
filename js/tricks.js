// Wallride, Spezialtricks, Grind-Arten und die Trickliste
import * as T from 'three';
import { water } from './assets.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), UP = V(0, 1, 0), H = Math.PI / 2, $ = q => document.querySelector(q);
const weich = t => t * t * (3 - 2 * t);
// Grind-Art: [Drehung, Neigung des Bretts, Versatz längs, Seitenneigung]; bei einer Vierteldrehung rutscht das Brett quer
export const GRIFF = { '50-50 Grind': [0, 0, 0, 0], Nosegrind: [0, .28, 0, 0], Boardslide: [H, 0, 0, 0], '5-0 Grind': [0, -.28, 0, 0], Noseslide: [H, .05, -.27, 0], 'Crooked Grind': [.36, .24, 0, .10], Lipslide: [-H, 0, 0, 0], 'Smith Grind': [.24, .16, 0, -.22], Tailslide: [-H, -.05, .27, 0], 'Feeble Grind': [-.24, -.14, 0, .20], Bluntslide: [H, -.62, .30, 0] };
const FOLGE = Object.keys(GRIFF);
// Nächste Grind-Art, die in diesem Grind noch nicht dran war
export function naechster(sk) { const g = sk.gl ||= []; let k = FOLGE.indexOf(sk.gn); for (let i = 0; i < FOLGE.length; i++) { k = (k + 1) % FOLGE.length; if (!g.includes(FOLGE[k])) break; } if (g.length >= FOLGE.length) g.length = 0; return FOLGE[k]; }
export function greif(sk, n) { const s = Math.random() < .5 ? 1 : -1; sk.gn = n; (sk.gl ||= []).push(n); sk.gyaw = GRIFF[n][0] * s; sk.gs2 = s; }
export const quer = sk => Math.abs(Math.sin(sk.gyaw)) > .7;
// Zweiter Druck während eines Flips verdoppelt ihn
export const DOPPEL = { kick: ['Double Kickflip', 2, 0, .54, 380], heel: ['Double Heelflip', -2, 0, .54, 380], shuv: ['360 Shuvit', 0, 1, .48, 320], tre: ['720 Flip', 2, 2, .70, 900], hard: ['Laserflip', -1, -1, .54, 560] };
// Brettdrehung [Rolle, Gier] im Flip, nach dem Verdoppeln ohne Sprung weiter
export function flip(tr) { const { t, d, a0, t0 } = tr, k = weich(Math.min(1, a0 ? (t - t0) / (d[3] - t0) : t / d[3])), P = Math.PI * 2; return a0 ? [a0[0] + (d[1] * P - a0[0]) * k, a0[1] + (d[2] * P - a0[1]) * k] : [d[1] * P * k, d[2] * P * k]; }
export function verdoppeln(tr) { const d = DOPPEL[tr.k]; if (!d || tr.a0 || tr.t / tr.d[3] > .85) return false; tr.a0 = flip(tr); tr.t0 = tr.t; tr.d = d; return true; }
// --- Wallride ---
// Im Sprung schräg an eine Wand: das Brett setzt an und rollt an ihr entlang. Wer weglenkt, prallt wie bisher nur ab
export function wand(sk, h, i) {
  const s = h.s, v = sk.v, hs = Math.hypot(v.x, v.z); if (!s || hs < 6 || sk.sp || sk.flug > 0 || sk.air < .06 || sk.t - (sk.wz || -9) < .45 || v.y < -9) return false;
  const vn = v.x * h.nx + v.z * h.nz; if (vn > -.6 || -vn / hs > .86) return false; const l = Math.hypot(s.x1 - s.x0, s.z1 - s.z0); if (l < 1.6) return false;
  if (Math.min(s.h0, s.h1) < sk.p.y + .9 || s.lo > sk.p.y + .4) return false; const hin = (v.z * h.nx - v.x * h.nz) / hs; if ((sk.sts || 0) * hin < -.35) return false; // lenkt weg
  let dx = (s.x1 - s.x0) / l, dz = (s.z1 - s.z0) / l; if (dx * v.x + dz * v.z < 0) { dx = -dx; dz = -dz; }
  const rest = dx * (s.x1 - s.x0) + dz * (s.z1 - s.z0) > 0 ? (s.x1 - sk.p.x) * dx + (s.z1 - sk.p.z) * dz : (s.x0 - sk.p.x) * dx + (s.z0 - sk.p.z) * dz; if (rest < 1) return false;
  if (sk.trick) { sk.add(sk.trick.d[0], sk.trick.d[4]); sk.trick = null; } if (sk.grab) { if (sk.grab.t > .15) sk.add(sk.grab.d[0], 120); sk.grab = null; } sk.spin = 0; sk.pendOllie = sk.rampJ = false; sk.von = sk.over = null;
  sk.mode = 'wand'; sk.wd = { dx, dz, nx: h.nx, nz: h.nz, t: 0, s: Math.max(8, hs * .96), l: 0 }; v.y = Math.min(5.2, Math.max(2.4, v.y + 1)); sk.jb = 0; const d = Math.atan2(dx, dz) - sk.yaw, w = Math.atan2(Math.sin(d), Math.cos(d)); sk.yaw += w; sk.revVis = (sk.revVis || 0) - w; sk.add('Wallride', 220); sk.ev('wand', h.tag); return true;
}
export function wandeln(sk, dt, i) {
  const W = sk.wd, p = sk.p, v = sk.v, w = sk.w; W.t += dt; const vm = sk.nitro > 0 ? sk.tm[1] : sk.tm[0]; if (W.s < vm) W.s = Math.min(vm, W.s + (sk.nitro > 0 ? 22 : 6) * dt); v.y -= (W.t < .5 ? 5 : 9) * dt; sk.bank += (150 + W.s * 26) * dt; sk.st = 0; sk.fuel(.24 * dt); W.l += W.s * dt; sk.roll += W.s * dt;
  const ab = (raus, hoch = 0) => { sk.mode = 'air'; sk.air = .2; sk.airN = 1; sk.spin = 0; sk.wz = sk.t; sk.cd = .08; v.set(W.dx * W.s + W.nx * raus, v.y + hoch, W.dz * W.s + W.nz * raus); if (W.l > 12) sk.add('Lange Wand', W.l * 14); };
  if (sk.jb > 0) { ab(4.6); v.y = 0; sk.pop(1.12); sk.airN = 1; sk.add('Wandsprung', 260); sk.pendOllie = false; return; }
  p.x += W.dx * W.s * dt; p.z += W.dz * W.s * dt; p.y += v.y * dt; v.x = W.dx * W.s; v.z = W.dz * W.s;
  const q = V(p.x - W.nx * .14, 0, p.z - W.nz * .14), h = w.push(q, .3, p.y + .06), weg = (W.dz * W.nx - W.dx * W.nz) * (sk.sts || 0) < -.6 && W.t > .2;
  if (!h || weg || W.t > 1.7) { ab(h ? 2.2 : .5, h ? 0 : .6); return; } const c = h.nx * W.nx + h.nz * W.nz; if (c < .8) { ab(1.5); return; }
  if (c < .9999) { W.nx = h.nx; W.nz = h.nz; const e = W.dx * -h.nz + W.dz * h.nx, r = e > 0 ? 1 : -1; W.dx = -h.nz * r; W.dz = h.nx * r; } p.x = q.x; p.z = q.z;
  sk.yaw = Math.atan2(W.dx, W.dz); sk.n.lerp(V(W.nx * .93, .37, W.nz * .93).normalize(), 1 - Math.exp(-dt * 16)).normalize(); sk.off.set(-W.nx * .24, .16, -W.nz * .24); sk.lean = 0;
  const y = w.ground(p.x, p.z); if (p.y <= y && v.y < 0) { p.y = y; v.y = 0; sk.mode = 'ground'; sk.wz = sk.t; sk.imp = .4; sk.ev('land', 3, 0); if (water(p.x, p.z)) return; }
}
// --- Spezialtricks: nur mit ganz voller Turboleiste ---
const R = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z, 'YXZ')), P2 = Math.PI * 2;
export const SPEZIAL = [
  ['Maultaschen-Flip', 1.05, 2500, e => R(-P2 * e, 0, 0), () => [0, 0]],
  ['Viertelesdreher', 1.05, 2500, (e, l) => R(-.35 * l, P2 * 2 * e, 0), () => [0, 0]],
  ['Spätzlesschaber', 1.10, 2600, (e, l) => R(.25 * l, -P2 * e, 0), e => [P2 * 4 * e, 0]],
  ['Kehrwochfeger', 1.05, 2600, e => R(0, 0, P2 * e), e => [0, P2 * 2 * e]],
  ['Brezelsalto', 1.15, 3000, e => R(P2 * e, P2 * e, 0), () => [0, 0]],
  ['Kaisersalto', 1.30, 4000, e => R(-P2 * 2 * e, 0, 0), () => [0, 0]]];
export function spezial(sk, kann) {
  if (sk.sp || sk.meter < 2.999) { if (!sk.sp) sk.ev('spleer'); return false; } if (sk.mode === 'ground') sk.pop(1.3); else if (sk.mode === 'air' && !(sk.flug > 0)) sk.v.y = Math.max(sk.v.y, 6.2); else return false;
  if (sk.trick) { sk.add(sk.trick.d[0], sk.trick.d[4]); sk.trick = null; } if (sk.grab) sk.grab = null; let k = SPEZIAL.findIndex(q => !kann?.has(q[0])); if (k < 0) k = sk.spk = ((sk.spk ?? -1) + 1) % SPEZIAL.length; sk.meter = 1; sk.hold = 0; sk.pendOllie = false; sk.sp = { d: SPEZIAL[k], t: 0 }; sk.ev('spezial', SPEZIAL[k][0]); return true;
}
export function spezialZeit(sk, dt) { const q = sk.sp; if (!q) return; q.t += dt; if (q.t >= q.d[1]) { sk.add(q.d[0], q.d[2]); sk.airN += 2; sk.sp = null; sk.ev('spezialda', q.d[0]); } }
// Ganze Figur um den Körperschwerpunkt drehen
export function drehen(sk, root) { const q = sk.sp; if (!q) return [0, 0]; const t = Math.min(1, q.t / q.d[1]), e = weich(t), l = Math.sin(t * Math.PI), r = V(0, .80, 0), a = r.clone().applyQuaternion(root.quaternion); root.quaternion.multiply(q.d[3](e, l)); root.position.add(a).sub(r.applyQuaternion(root.quaternion)); return q.d[4](e); }
// --- Trickliste ---
const TR = 'Trick', NOCH = 'im Flug noch einmal drücken';
export const LISTE = [
  ['Flips', [['Kickflip', 'Trick im Sprung; am Handy: nach links wischen'], ['Heelflip', 'nach rechts wischen'], ['Pop Shuvit', 'nach unten wischen'], ['360 Flip', 'nach oben wischen'], ['Varial Heelflip', 'mehrmals nacheinander Trick'], ['Double Kickflip', 'Kickflip, ' + NOCH], ['Double Heelflip', 'Heelflip, ' + NOCH], ['360 Shuvit', 'Pop Shuvit, ' + NOCH], ['Laserflip', 'Varial Heelflip, ' + NOCH], ['720 Flip', '360 Flip, ' + NOCH]]],
  ['Grabs und Drehungen', [['Indy', 'nach rechts lenken und Grab'], ['Melon', 'nach links lenken und Grab'], ['Nosegrab', 'Grab, ohne zu lenken'], ['Tailgrab', 'Grab, ohne zu lenken'], ['180', 'im Sprung ganz einlenken'], ['360', 'länger in der Luft lenken'], ['540', 'von einer Rampe'], ['720', 'von ganz oben']]],
  ['Grinds und Slides', [['50-50 Grind', 'auf ein Geländer springen'], ['Nosegrind', 'auf dem Geländer: Trick'], ['5-0 Grind', 'auf dem Geländer: Trick'], ['Smith Grind', 'beim Aufsetzen rechts lenken'], ['Feeble Grind', 'beim Aufsetzen links lenken'], ['Crooked Grind', 'auf dem Geländer: Trick'], ['Boardslide', 'quer aufs Geländer drehen'], ['Lipslide', 'andersherum quer drehen'], ['Noseslide', 'auf dem Geländer: Trick'], ['Tailslide', 'auf dem Geländer: Trick'], ['Bluntslide', 'auf dem Geländer: oft Trick']]],
  ['Wand', [['Wallride', 'schräg gegen eine Hauswand springen'], ['Wandsprung', 'an der Wand: Sprung'], ['Lange Wand', '12 m am Stück an der Wand']]],
  ['Straße und Dach', [['Powerslide', 'Bremse und lenken'], ['Manual', 'am Boden Grab halten (Taste Q)'], ['Big Ollie', 'eine Sekunde Luft'], ['Riesensprung', 'weit von einer Rampe'], ['Autodach', 'auf ein Auto springen'], ['Autosprung', 'über ein Auto springen'], ['Dach zu Dach', 'von Haus zu Haus'], ['Dachsprung', 'vom Dach hinunter'], ['Flusssprung', 'über Rems oder Fils']]],
  ['Spezial', SPEZIAL.map(q => [q[0], 'Leiste ganz voll, dann Spezial'])]];
const ALLE = LISTE.flatMap(g => g[1].map(q => q[0])), ZIEL = [[10, 100], [20, 250], [30, 500], [40, 800], [ALLE.length, 1500]];
const name = n => { n = n.replace(/^(FS|BS) /, ''); if (/^\d+$/.test(n)) { const v = +n; return v >= 720 ? '720' : n; } return n; };
export class Trickbuch {
  constructor(hud) { this.h = hud; const X = hud.x; if (!Array.isArray(X.tricks)) X.tricks = []; X.tricks = X.tricks.filter(q => ALLE.includes(q)); this.da = new Set(X.tricks); this.neu = []; hud.tb = this; this.zeichne(); }
  get n() { return this.da.size; }
  // Gezählt wird erst, wenn der Trick sicher gelandet und die Combo gutgeschrieben ist
  ereignis(e, a, b) {
    if (e !== 'bank') return; const H_ = this.h, neu = [...new Set(b.map(name))].filter(q => ALLE.includes(q) && !this.da.has(q)); if (b.some(q => /^Wallride/.test(q))) H_.goal('wallr'); if (b.some(q => SPEZIAL.some(s => s[0] === q))) H_.goal('spez'); if (!neu.length) return; const v = this.n;
    for (const q of neu) { this.da.add(q); H_.x.tricks.push(q); } H_.grapes(neu.length * 10); H_.pop(neu.length > 1 ? `${neu.length} neue Tricks: +${neu.length * 10} Trauben` : `Neuer Trick: ${neu[0]} +10`, 'gold'); for (const [z, g] of ZIEL) if (v < z && this.n >= z) { H_.grapes(g); H_.toast(z === ALLE.length ? `Alle ${z} Tricks geschafft! +${g} Trauben` : `${z} verschiedene Tricks! +${g} Trauben`, 4200); this.h.snd.event('goal'); } if (this.n >= 20) H_.goal('trick20'); H_.save(); this.alt = true;
  }
  zeichne() {
    const el = $('#trickl'); if (!el) return; $('#mt').textContent = `${this.n}/${ALLE.length}`; const z = ZIEL.find(q => q[0] > this.n); $('#tz').textContent = z ? `Noch ${z[0] - this.n} bis zur Belohnung von ${z[1]} Trauben.` : 'Alle Tricks geschafft.';
    el.replaceChildren(...LISTE.map(([t, L]) => { const d = document.createElement('div'), h = document.createElement('h2'), u = document.createElement('ul'); h.textContent = `${t} (${L.filter(q => this.da.has(q[0])).length}/${L.length})`; for (const [n, w] of L) { const l = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span'); b.textContent = n; s.textContent = this.da.has(n) ? 'geschafft' : w; if (this.da.has(n)) l.className = 'hat'; l.append(b, s); u.append(l); } d.append(h, u); return d; }));
  }
}
