// Zwanzig Goldene Flaschen: manche liegen einfach gut versteckt, andere zeigen sich nur nachts, im Nebel, bei Schnee oder in der Luft
import * as T from 'three';
import { terrain, cellAt } from './assets.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const nacht = w => w.nacht > .6, lage = (...L) => w => L.includes(w.lage);
// Name, Hinweis, x, z, dazu: y = Höhe über dem Boden, wo = eigenes Level, bei = Bedingung, r = Fangradius
export const FLASCHEN = [
  { k: 'ruine', n: 'Burgruine Kappelberg', h: 'Nur bei Nacht leuchtet etwas in den alten Mauern.', x: 371, z: -159, bei: nacht },
  { k: 'eis', n: 'Eiswein', h: 'Kleinheppacher Kopf, aber nur, wenn es schneit.', x: -795, z: -3157, bei: lage('schnee') },
  { k: 'rems', n: 'Remsnebel', h: 'Erst im Nebel zeigt sie sich am Ufer der Rems bei Großheppach.', x: -390, z: -1240, bei: lage('nebel') },
  { k: 'eiche', n: 'Königseiche', h: 'Bei Regen oder Gewitter im Wald neben der Königseiche.', x: 2918, z: 5785, bei: lage('regen', 'gewitter') },
  { k: 'riesen', n: 'Drei Riesen', h: 'Bei den Drei Riesen, wenn abends die Sonne tief steht.', x: 1024, z: 572, bei: w => w.h > 18.6 && w.h < 21.6 },
  { k: 'ballon', n: 'Ballonfahrt', h: 'Unter einem Heißluftballon über Beutelsbach. Ohne Gleitschirm und Aufwind kommt da niemand hin.', x: -120, z: 330, luft: 86, r: 5.5 },
  { k: 'tunnel', n: 'Mini-Tunnel', h: 'Im Tunnel zum Schwabenpark, hoch oben an der Wand.', wo: 'mini' },
  { k: 'keller', n: 'Burgkeller', h: 'Im Fasskeller unter der Ruine, ganz hinten in der Ecke.', wo: 'keller' },
  { k: 'force', n: 'Achterbahn', h: 'Schwabenpark: am höchsten Punkt der Force One.', x: 19000 + 281, z: -11000 + 1, bahn: 'Force One', r: 2.4 },
  { k: 'burg', n: 'Burg Schwabenstein', h: 'Schwabenpark: im Hof hinter den Burgmauern.', x: 19406.5, z: -11086 },
  { k: 'park', n: 'Skatepark Benzach', h: 'Ein paar Büsche hinter dem Skatepark.', x: -1189, z: -232 },
  { k: 'karl', n: 'Karlstein', h: 'Im Wald beim Karlstein, abseits des Weges.', x: -979, z: 1690 },
  { k: 'strumpf', n: 'Strümpfelbach', h: 'Hinter den Häusern von Strümpfelbach, auf der Wiese am Hang.', x: -1933, z: 2304 },
  { k: 'gundel', n: 'Gundelsbach', h: 'Oberhalb von Gundelsbach auf der Wiese.', x: 772, z: -2569 },
  { k: 'buoch', n: 'Buoch', h: 'Am Rand von Buoch, wo der Blick ins Tal geht.', x: 2280, z: -3199 },
  { k: 'saff', n: 'Saffrichhof', h: 'Gleich hinter dem Saffrichhof.', x: 2347, z: 933 },
  { k: 'mammut', n: 'Mammutbäume', h: 'Zwischen den Bäumen, einen Steinwurf von den Mammutbäumen.', x: 3188, z: 7020 },
  { k: 'kehren', n: 'Baacher Serpentinen', h: 'Im Wald neben den Kehren über Baach.', x: 3071, z: 5682 },
  { k: 'diegel', n: 'Diegelsberg', h: 'In Diegelsberg, hinter einem Haus nahe der Hauptstraße.', x: 11914, z: 8810 },
  { k: 'geis', n: 'Geislingen', h: 'Ganz am Ende der langen Strecke, in der Nähe vom Sternplatz.', x: 32345, z: 19672 },
];
// Weinflasche als Drehkörper, Ursprung in der Mitte
export function flasche() {
  const g = new T.Group(), P = [[0, -.42], [.13, -.42], [.145, -.40], [.145, .06], [.135, .13], [.075, .22], [.052, .27], [.052, .40], [.062, .405], [.062, .435], [0, .435]].map(p => new T.Vector2(...p)), G = new T.Mesh(new T.LatheGeometry(P, 26), new T.MeshStandardMaterial({ color: 0xffb21c, metalness: .85, roughness: .16, emissive: 0x9a5200, emissiveIntensity: .75 })); g.add(G);
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#f3ead2'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#5c0d1f'; x.fillRect(0, 10, 256, 6); x.fillRect(0, 112, 256, 6); x.font = '700 46px "Barlow Condensed",Arial'; x.textAlign = 'center'; for (const u of [64, 192]) { x.fillText('GOLD', u, 62); x.fillText('LESE', u, 102); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; g.add(new T.Mesh(new T.CylinderGeometry(.148, .148, .22, 26, 1, true).translate(0, -.16, 0), new T.MeshStandardMaterial({ map: t, roughness: .7 })));
  const s = document.createElement('canvas'); s.width = s.height = 128; const y = s.getContext('2d'), r = y.createRadialGradient(64, 64, 2, 64, 64, 62); r.addColorStop(0, 'rgba(255,220,130,.85)'); r.addColorStop(.35, 'rgba(255,180,60,.28)'); r.addColorStop(1, 'rgba(255,150,30,0)'); y.fillStyle = r; y.fillRect(0, 0, 128, 128); g.licht = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(s), blending: T.AdditiveBlending, depthWrite: false, transparent: true })); g.licht.scale.setScalar(2.6); g.add(g.licht); return g;
}
export function ballon() {
  const g = new T.Group(), P = []; for (let i = 0; i <= 22; i++) { const a = i / 22 * 2.62; P.push(new T.Vector2(Math.sin(a) * 8.4 * (a > 1.9 ? 1 - (a - 1.9) * .12 : 1), 9 + Math.cos(a) * 9)); } const G = new T.LatheGeometry(P, 48), n = G.attributes.position.count, C = new Float32Array(n * 3), F = [[.62, .03, .06], [.88, .80, .62], [.80, .42, .03], [.88, .80, .62]]; for (let i = 0; i < n; i++) { const p = G.attributes.position, a = Math.atan2(p.getX(i), p.getZ(i)) + 7; C.set(F[Math.floor(a / Math.PI * 8) % 4], i * 3); } G.setAttribute('color', new T.BufferAttribute(C, 3));
  g.huelle = new T.MeshStandardMaterial({ vertexColors: true, roughness: .7, side: T.DoubleSide }); g.huelle.onBeforeCompile = s => { s.uniforms.uGl = g.gl; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGl;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vColor.rgb * uGl;'); }; g.gl = { value: .12 }; const H = new T.Mesh(G, g.huelle); H.castShadow = true; g.add(H); const K = new T.MeshStandardMaterial({ color: 0x7a4a20, roughness: .9 }), b = new T.Mesh(new T.BoxGeometry(2, 1.3, 2), K); b.position.y = -3.4; b.castShadow = true; g.add(b); const l = []; for (const a of [-1, 1]) for (const c of [-1, 1]) l.push(a, -2.8, c, a * 3, 2.0, c * 3); const L = new T.BufferGeometry(); L.setAttribute('position', new T.Float32BufferAttribute(l, 3)); g.add(new T.LineSegments(L, new T.LineBasicMaterial({ color: 0x2a2018 }))); return g;
}
export class Geheim {
  constructor(scene, hud, tief) {
    this.scene = scene; this.hud = hud; this.tief = tief; hud.x.fl ||= []; this.t = 0; this.L = FLASCHEN.map(q => { const g = flasche(); g.visible = false; return { ...q, g, p: null, da: false, s: 0 }; }); this.b = ballon(); this.b.visible = false; scene.add(this.b);
  }
  get zahl() { return this.hud.x.fl.length; }
  // Lage bestimmen, sobald der Ort geladen ist
  ort(q, sk) {
    if (q.wo) { const o = this.tief[q.wo]; if (!o.scene || (q.wo === 'keller' && !o.fertig)) return; o.scene.add(q.g); q.p = V(...o.flasche()); } else { if (!cellAt(q.x, q.z)) { q.p = null; return; } if (q.bahn) { let b = null; for (const a of sk.w.r.values()) for (const { R } of a) if (R.type === q.bahn) for (const p of R.pts) if (!b || p.y > b.y) b = p; if (!b) return; q.p = b.clone(); q.p.y += 1.5; } else q.p = V(q.x, terrain(q.x, q.z) + (q.luft || 1.0), q.z); if (!q.g.parent) this.scene.add(q.g); }
  }
  // Karte: Fragezeichen in der Nähe
  nah(p, wo) { return this.L.filter(q => q.da && q.p && q.wo === wo && Math.hypot(p.x - q.p.x, p.z - q.p.z) < 110).map(q => [q.p.x, q.p.z]); }
  update(dt, sk, wet, wo, on) {
    this.t += dt; const t = this.t, p = sk.p, hat = this.hud.x.fl; if ((this.pr = (this.pr || 0) - dt) < 0) { this.pr = .4; for (const q of this.L) { const weg = hat.includes(q.k), hier = q.wo === wo && (q.wo || Math.hypot(p.x - q.x, p.z - q.z) < 330); if (hier && !weg) this.ort(q, sk); q.da = hier && !weg && !!q.p && (!q.bei || q.bei(wet)); } this.b.visible = !wo && Math.hypot(p.x + 120, p.z - 330) < 2600; if (this.b.visible) { this.by = cellAt(-120, 330) ? terrain(-120, 330) : this.by ?? 8; this.b.gl.value = .10 + 1.1 * wet.nacht; } }
    if (this.b.visible) { const a = t * .05, x = -120 + Math.cos(a) * 14, z = 330 + Math.sin(a) * 14, y = this.by + 91 + Math.sin(t * .3) * 1.2; this.b.position.set(x, y, z); this.b.rotation.y = a * .7; const q = this.L[5]; if (q.p) q.p.set(x, y - 5.2, z); }
    let nah = null, nd = 1e9; for (const q of this.L) { q.s += ((q.da ? 1 : 0) - q.s) * (1 - Math.exp(-dt * 3)); q.g.visible = q.s > .02; if (!q.g.visible || !q.p) continue; q.g.position.copy(q.p); q.g.position.y += Math.sin(t * 2 + q.p.x) * .09; q.g.rotation.set(.22, t * 1.6, 0); q.g.scale.setScalar(q.s * (q.luft ? 2.2 : 1.25)); q.g.licht.material.opacity = .55 + .3 * Math.sin(t * 4); if (!q.da) continue; const d = Math.hypot(p.x - q.p.x, p.y + .8 - q.p.y, p.z - q.p.z); if (d < nd) { nd = d; nah = q; } if (d < (q.r || 1.7) && sk.mode !== 'bail') { hat.push(q.k); q.da = false; q.s = 0; q.g.visible = false; on('flasche', q, hat.length, this.L.length); } }
    if (nah && nd < 45) { if ((this.fu = (this.fu || 0) - dt) < 0) { this.fu = .35 + nd / 45 * 1.3; on('funkel', nah, nd); } if (!nah.sag) { nah.sag = true; on('hinweis', nah); } }
  }
}
