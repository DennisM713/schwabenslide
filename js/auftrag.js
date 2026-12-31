// Aufträge: Leute in den Orten bitten um kleine Gefallen auf Zeit. Dazu jeden Tag eine Tagesaufgabe
// Wege und Standplätze stammen aus data/leben.json, gerechnet mit werkzeuge/geodaten/wege.mjs aus dem Straßennetz
import * as T from 'three';
import { G, terrain, cellAt } from './assets.js';
import { Race, STUFE } from './race.js';
// Zeitlimit auf der eingestellten Stufe; über 500 s heißt: keines
export const frist = q => q.lim > 500 ? q.lim : Math.round(q.lim * [1.35, 1, .85][STUFE.n]);
import { PLACES, fmt } from './ui.js';
const $ = q => document.querySelector(q), cl = (v, a, b) => v < a ? a : v > b ? b : v;
// Je Auftrag: Kennung, Ort, Gebiet, Figur, Titel, was gesagt wird, Art, Angaben
export const AUFTRAEGE = /*LISTE*/[
  ['burgb', 'Marktplatz', 'Remstal', 9, 'Brezeln für die Burg', 'Auf der Burgruine wartet eine Wandergruppe aufs Vesper. Bringst du die Brezeln hoch?', 'bring', { nach: 'Burgruine Kappelberg', was: 'Brezeln' }],
  ['koffer', 'Bahnhof', 'Remstal', 0, 'Koffer vergessen', 'Da hat jemand den Koffer im Zug stehen lassen und wartet am Marktplatz darauf. Schnell!', 'bring', { nach: 'Marktplatz', was: 'Koffer' }],
  ['skate', 'Skatepark Benzach', 'Remstal', 11, 'Zeig mal, was du kannst', 'Hol 12.000 Punkte mit Tricks, bevor die Zeit um ist.', 'punkte', { n: 12000, t: 75 }],
  ['schluessel', 'Drei Riesen', 'Remstal', 7, 'Schlüssel vergessen', 'Mein Hausschlüssel muss runter zum Marktplatz. Der Weg ist steil, also Obacht!', 'bring', { nach: 'Marktplatz', was: 'Schlüssel' }],
  ['lese', 'Strümpfelbach', 'Remstal', 8, 'Weinlese', 'Rund um die Kelter stehen noch zwölf volle Eimer. Sammelst du sie ein?', 'sammel', { n: 12, was: 'Eimer', t: 95 }],
  ['trolli', 'Schnait', 'Remstal', 5, 'Vorsicht, Glas!', 'Sechs Flaschen Trollinger für den Marktplatz in Beutelsbach. Nicht stürzen, sonst ist alles hin.', 'bring', { nach: 'Marktplatz', was: 'Trollinger', heil: 1 }],
  ['ende', 'Endersbach', 'Remstal', 6, 'Kehrwoche auf dem Dach', 'Fahr über vier verschiedene Dächer und schau, ob alle Ziegel noch liegen.', 'dach', { n: 4, t: 120 }],
  ['vesper', 'Großheppach', 'Remstal', 3, 'Vesper nach Kleinheppach', 'In Kleinheppach knurrt der Magen. Bring den Korb rüber.', 'bring', { nach: 'Kleinheppach', was: 'Vesperkorb' }],
  ['post', 'Grunbach', 'Remstal', 4, 'Post für Buoch', 'Der Brief muss heute noch hoch nach Buoch. Mit Turbo schaffst du das.', 'bring', { nach: 'Buoch', was: 'Brief' }],
  ['wengert', 'Burgruine Kappelberg', 'Remstal', 8, 'Wengert-Rakete', 'Schaffst du 75 km/h im Weinberg? Ich halte die Stoppuhr.', 'tempo', { n: 75, t: 75 }],
  ['baachg', 'Baach', 'Schurwald', 10, 'Kante um Kante', 'Slide zusammen 60 Meter auf Mauern, Geländern oder Zäunen.', 'grind', { n: 60, t: 120 }],
  ['kuchen', 'Hohengehren', 'Schurwald', 2, 'Kirschkuchen', 'Der Kuchen muss nach Baltmannsweiler, und zwar am Stück. Also bitte nicht stürzen!', 'bring', { nach: 'Baltmannsweiler', was: 'Kirschkuchen', heil: 1 }],
  ['baltt', 'Baltmannsweiler', 'Schurwald', 11, 'Schulhofkönig', 'Wer 9.000 Punkte holt, darf hier mitreden.', 'punkte', { n: 9000, t: 70 }],
  ['pilze', 'Manolzweiler', 'Schurwald', 5, 'Pilze gesucht', 'Mir sind zehn Körbe vom Wagen gefallen. Hilfst du suchen?', 'sammel', { n: 10, was: 'Körbe', t: 100 }],
  ['schorb', 'Schorndorf Marktplatz', 'Schorndorf', 1, 'Zug nach Aalen', 'Meine Fahrkarte liegt noch hier, und der Zug fährt gleich. Zum Bahnhof, bitte!', 'bring', { nach: 'Bahnhof Schorndorf', was: 'Fahrkarte' }],
  ['schorp', 'Skatepark Schorndorf', 'Schorndorf', 11, 'Contest', '15.000 Punkte brauchst du für den ersten Platz.', 'punkte', { n: 15000, t: 80 }],
  ['schord', 'Künkelin-Rathaus', 'Schorndorf', 6, 'Über den Dächern', 'Fünf Dächer in Schorndorf, ohne lange Pause.', 'dach', { n: 5, t: 140 }],
  ['kiste', 'Winterbach Marktplatz', 'Schorndorf', 4, 'Bücherkiste', 'Die Bücher gehören hoch nach Engelberg. Die Steige ist nichts für schwache Waden.', 'bring', { nach: 'Engelberg', was: 'Bücher' }],
  ['schlir', 'Schlichten', 'Schorndorf', 8, 'Milchkanne', 'Frische Milch für Weiler. Wenn du stürzt, gibt es Butter.', 'bring', { nach: 'Weiler an der Rems', was: 'Milch', heil: 1 }],
  ['oberb', 'Oberberken', 'Schorndorf', 7, 'Schneller als der Bus', 'Der Bus schafft hier oben 80. Und du?', 'tempo', { n: 85, t: 70 }],
  ['adelb', 'Adelberg', 'Schorndorf', 0, 'Kerzen fürs Kloster', 'Im Kloster sind die Kerzen ausgegangen. Bringst du welche rüber?', 'bring', { nach: 'Kloster Adelberg', was: 'Kerzen' }],
  ['maul', 'Stuttgart Hauptbahnhof', 'Stuttgart', 9, 'Maultaschen-Express', 'Heiße Maultaschen für das Orchester in der Liederhalle. Kalt schmecken sie keinem.', 'bring', { nach: 'Liederhalle', was: 'Maultaschen' }],
  ['schlop', 'Schlossplatz', 'Stuttgart', 3, 'Straßenkunst', 'Zeig den Leuten was: 14.000 Punkte, dann klatscht der ganze Platz.', 'punkte', { n: 14000, t: 80 }],
  ['eis', 'Karlshöhe', 'Stuttgart', 10, 'Eis schmilzt', 'Zwei Kugeln für den Marienplatz. Es tropft schon!', 'bring', { nach: 'Marienplatz', was: 'Eis' }],
  ['zacke', 'Degerloch', 'Stuttgart', 1, 'Zacke verpasst', 'Meine Tasche muss vor der Zahnradbahn am Marienplatz sein.', 'bring', { nach: 'Marienplatz', was: 'Tasche' }],
  ['feuer', 'Feuersee', 'Stuttgart', 2, 'Blumen für den Markt', 'Zwölf Eimer Blumen stehen noch im Westen verteilt. Sammelst du sie ein?', 'sammel', { n: 12, was: 'Eimer', t: 100 }],
  ['leon', 'Skateplatz Leonhardsviertel', 'Stuttgart', 6, 'Unter der Brücke', 'Slide zusammen 80 Meter, dann gehörst du dazu.', 'grind', { n: 80, t: 120 }],
  ['helfb', 'Geislingen Altstadt', 'Geislingen', 5, 'Fernglas für die Burg', 'Oben auf dem Helfenstein fehlt das Fernglas. Bist du schneller als die Wolken?', 'bring', { nach: 'Burg Helfenstein', was: 'Fernglas' }],
  ['badeh', 'Bahnhof Geislingen', 'Geislingen', 10, 'Badehose vergessen', 'Ohne Badehose kein Sprungturm. Schnell zum 5-Täler-Bad!', 'bring', { nach: '5-Täler-Bad', was: 'Badehose' }],
  ['tuerkm', 'Türkheim', 'Geislingen', 8, 'Eier von der Alb', 'Dreißig Eier für die Altstadt, die Steige runter. Kein Sturz, kein Rührei.', 'bring', { nach: 'Geislingen Altstadt', was: 'Eier', heil: 1 }],
  ['sprudel', 'Bad Überkingen', 'Geislingen', 4, 'Blumen fürs Kurkonzert', 'Zehn Eimer Blumen stehen noch im Ort verteilt. Holst du sie?', 'sammel', { n: 10, was: 'Eimer', t: 100 }],
  ['geisp', 'Skatepark Geislingen', 'Geislingen', 11, 'Fünf Täler, ein Combo', '12.000 Punkte, dann steht dein Name an der Rampe.', 'punkte', { n: 12000, t: 75 }],
  ['altd', 'Martinskirche Altenstadt', 'Geislingen', 7, 'Dachinspektion', 'Fünf Dächer in Altenstadt. Aber leise, es ist Mittagsruhe.', 'dach', { n: 5, t: 140 }],
  ['eybt', 'Schloss Eybach', 'Geislingen', 0, 'Kuchen auf die Alb', 'Der Hefezopf wird in Waldhausen erwartet.', 'bring', { nach: 'Waldhausen', was: 'Hefezopf' }],
  ['kuchalb', 'Donzdorf Schloss', 'Filstal', 9, 'Brezeln für die Kuchalb', 'Auf der Kuchalb ist Vesperzeit und kein Brot mehr da. Los, die Steige hoch!', 'bring', { nach: 'Kuchalb', was: 'Brezeln' }],
  ['donzd', 'Stadthalle Donzdorf', 'Filstal', 6, 'Fünf Dächer in Donzdorf', 'Ich wette, du schaffst keine fünf Dächer am Stück.', 'dach', { n: 5, t: 140 }],
  ['suess', 'Bahnhof Süßen', 'Filstal', 1, 'Anschluss verpasst', 'Mein Bus ist weg, das Geschenk muss trotzdem nach Salach.', 'bring', { nach: 'Salach', was: 'Geschenk' }],
  ['stauf', 'Burg Staufeneck', 'Filstal', 3, 'Suppe aus der Burgküche', 'Ein Topf Suppe für Salach. Verschütten verboten!', 'bring', { nach: 'Salach', was: 'Suppe', heil: 1 }],
  ['messf', 'Gleitschirmrampe Messelberg', 'Filstal', 2, 'Einmal fliegen', 'Spring von der Rampe, zieh den Gleitschirm und flieg 700 Meter weit.', 'gleit', { n: 700, t: 150 }],
  ['ging', 'Kuchen Marktbrunnen', 'Filstal', 4, 'Noten für Gingen', 'Der Chor in Gingen singt gleich ohne Noten. Rette den Abend!', 'bring', { nach: 'Gingen Johanneskirche', was: 'Noten' }],
  ['milch', 'Kuchalb', 'Filstal', 8, 'Käse ins Tal', 'Der Käse muss ins Schloss nach Donzdorf. Er rollt gern, also halt ihn fest.', 'bring', { nach: 'Donzdorf Schloss', was: 'Käse' }],
  ['stoet', 'Stötten', 'Filstal', 7, 'Gegen den Wind', 'Zwischen den Windrädern geht es flott: 70 km/h, bitte.', 'tempo', { n: 70, t: 80 }],
  ['kaisb', 'Hohenstaufen', 'Kaiserberge', 9, 'Vesper für den Kaiserberg', 'Oben an der Ruine sitzt eine Wandergruppe ohne Vesper. Bringst du den Korb hoch?', 'bring', { nach: 'Burgruine Hohenstaufen', was: 'Vesperkorb' }],
  ['ottb', 'Rechberg', 'Kaiserberge', 5, 'Eier für Ottenbach', 'Zwanzig Eier für die Backstube in Ottenbach. Es geht nur bergab, also ganz vorsichtig!', 'bring', { nach: 'Ottenbach', was: 'Eier', heil: 1 }],
  ['wissg', 'Skateplatz Wißgoldingen', 'Kaiserberge', 11, 'Dorfmeisterschaft', '11.000 Punkte, dann gehört dir der Platz.', 'punkte', { n: 11000, t: 75 }],
  ['bahnh', 'Maitis', 'Kaiserberge', 0, 'Der Zug fährt nicht mehr', 'Ich warte hier seit einer Stunde! Bring wenigstens meinen Koffer zum alten Bahnhof in Metlangen.', 'bring', { nach: 'Alter Bahnhof Metlangen', was: 'Koffer' }],
  ['otteb', 'Ottenbach', 'Kaiserberge', 8, 'Äpfel im Ort', 'Zwölf Körbe Äpfel stehen noch an der Straße. Holst du sie?', 'sammel', { n: 12, was: 'Körbe', t: 100 }],
  ['stuifb', 'Stuifen Gipfel', 'Kaiserberge', 7, 'Schneller als der Wind', 'Vom Gipfel runter schaffst du 75 km/h, wetten?', 'tempo', { n: 75, t: 80 }],
  ['waibl', 'Waiblingen Marktplatz', 'Waiblingen', 3, 'Der Schlüssel zum Bürgerzentrum', 'Alle stehen vor verschlossener Tür, und ich hab den Schlüssel in der Tasche. Bringst du ihn schnell rüber?', 'bring', { nach: 'Bürgerzentrum Waiblingen', was: 'Schlüssel' }],
  ['talau', 'Talauesee', 'Waiblingen', 9, 'Enten füttern verboten', 'Jemand hat überall Futtertüten verteilt. Sammelst du zwölf davon ein, bevor die Enten platzen?', 'sammel', { n: 12, was: 'Tüten', t: 110 }],
  ['felln', 'Fellbach Rathaus', 'Waiblingen', 6, 'Neuer Wein für die Halle', 'Der Wein muss zur Schwabenlandhalle. Bitte nicht schütteln!', 'bring', { nach: 'Schwabenlandhalle', was: 'Wein', heil: 1 }],
  ['kappt', 'Kappelberg Fellbach', 'Waiblingen', 7, 'Runter vom Kappelberg', 'Durch die Weinberge nach unten: 75 km/h, wer bietet mehr?', 'tempo', { n: 75, t: 80 }],
  ['cannm', 'Cannstatt Marktplatz', 'Waiblingen', 0, 'Mei Zug fährt glei', 'Mein Rucksack muss an den Bahnhof, und ich hab noch net zahlt!', 'bring', { nach: 'Bahnhof Bad Cannstatt', was: 'Rucksack' }],
  ['wasnp', 'Cannstatter Wasen', 'Waiblingen', 11, 'Platz genug für Tricks', 'So viel Platz hast du sonst nirgends. 12.000 Punkte, los!', 'punkte', { n: 12000, t: 80 }]
]/*ENDE*/;
// Tagesaufgaben: Kennung, Text, Ziel, Zähler
const TAGE = [['punkte', 'Hol heute 25.000 Punkte mit Tricks', 25000], ['auftrag', 'Erledige heute drei Aufträge', 3], ['grind', 'Slide heute zusammen 300 Meter', 300], ['dach', 'Fahr heute über zwölf verschiedene Dächer', 12], ['traube', 'Sammle heute 120 Trauben', 120], ['rennen', 'Fahr heute zwei Rennen ins Ziel', 2], ['gleit', 'Flieg heute 2.000 Meter mit dem Gleitschirm', 2000], ['drift', 'Drifte heute zusammen 20 Sekunden', 20], ['hopser', 'Spring heute dreimal von Dach zu Dach', 3], ['strecke', 'Fahr heute zehn Kilometer', 10000], ['luft', 'Sei heute zusammen 60 Sekunden in der Luft', 60], ['platz', 'Schlag heute in einem Rennen alle Gegner', 1], ['ort', 'Schau heute in fünf verschiedenen Orten vorbei', 5], ['combo', 'Schaff heute eine Combo mit 6.000 Punkten', 1], ['hund', 'Lass heute drei Hunde ein Stück mitlaufen', 3], ['tempo', 'Fahr heute eine Minute lang schneller als 60 km/h', 60]];
const tagNr = () => { const d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
const EINHEIT = { grind: ' m', gleit: ' m', strecke: ' m', drift: ' s', luft: ' s', tempo: ' s' };
export class Auftraege {
  // on: Rückmeldungen ans Spiel ('an', 'gut', 'schlecht', 'fund', 'tag', 'hin')
  constructor(scene, sk, hud, on) {
    this.sk = sk; this.hud = hud; this.on = on; this.a = null; this.L = []; this.nahe = null; this.t = 0; const X = hud.x; X.auf ||= {}; X.serie ||= { d: 0, n: 0, m: 0 }; this.tagNeu();
    const S = this.saeule = new T.Mesh(new T.CylinderGeometry(1.1, 1.1, 26, 28, 1, true).translate(0, 13, 0), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { c: { value: new T.Color(2.2, 1.3, .25) }, t: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){v=uv; gl_Position=projectionMatrix*viewMatrix*(modelMatrix*vec4(position,1.));}', fragmentShader: 'uniform vec3 c; uniform float t; varying vec2 v; void main(){float a=pow(1.-v.y,2.2)*(.55+.2*sin(v.y*30.-t*5.)); gl_FragColor=vec4(c*a*.55,a);}' })); S.visible = false; S.frustumCulled = false; S.renderOrder = 4; scene.add(S);
    // Eimer zum Einsammeln: Blech, Henkel und bunter Inhalt in einem Netz
    const p = [], n = [], c = [], ix = [], dazu = (g, f) => { const k = p.length / 3, A = g.attributes; p.push(...A.position.array); n.push(...A.normal.array); for (let i = 0; i < A.position.count; i++) c.push(...f); for (const i of g.index.array) ix.push(k + i); }; dazu(new T.CylinderGeometry(.3, .22, .42, 18, 1, true).translate(0, .21, 0), [.75, .55, .2]); dazu(new T.TorusGeometry(.3, .02, 6, 24).rotateX(Math.PI / 2).translate(0, .42, 0), [.9, .75, .4]); dazu(new T.TorusGeometry(.29, .014, 6, 18, Math.PI).translate(0, .42, 0), [.5, .5, .5]); for (let i = 0; i < 11; i++) { const a = i * 2.4, r = .21 * Math.sqrt(i / 11); dazu(new T.SphereGeometry(.095, 9, 7).translate(Math.cos(a) * r, .44 + .05 * (i % 3), Math.sin(a) * r), [[.45, .12, .7], [.9, .2, .3], [1, .75, .1]][i % 3]); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, side: T.DoubleSide, emissive: 0x4a2f08 }); m.defines = { ...m.defines, OHNE_W: '' }; this.E = new T.InstancedMesh(g, m, 14); this.E.count = 0; this.E.frustumCulled = false; this.E.castShadow = true; scene.add(this.E); this.M = new T.Matrix4(); this.Q = new T.Quaternion(); this.UP = new T.Vector3(0, 1, 0); this.EV = new T.Vector3(); this.S1 = new T.Vector3(1, 1, 1); this.S0 = new T.Vector3(0, 0, 0);
    $('#aja').addEventListener('click', () => this.ja()); $('#anein').addEventListener('click', () => this.nein()); $('#aweg').addEventListener('click', () => this.ende(null));
  }
  laden(D) {
    this.L = AUFTRAEGE.flatMap(([id, von, geb, f, n, text, art, p]) => { const d = D[id], o = PLACES.find(q => q[0] === von), z = p.nach && PLACES.find(q => q[0] === p.nach); if (!d?.g || !o || (art === 'bring' && !d.r)) return []; const P = []; if (d.r) for (let i = 0; i < d.r.length - 1; i++) { const [a, b] = [d.r[i], d.r[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(l / 5)); for (let j = 0; j < m; j++) P.push([a[0] + (b[0] - a[0]) * j / m, a[1] + (b[1] - a[1]) * j / m]); } if (z) P.push([z[1], z[2]]);
      return [{ id, von, geb, f, n, text, art, p, o, x: d.g[0], z: d.g[1], yaw: Math.atan2(o[1] - d.g[0], o[2] - d.g[1]), ziel: z, P, l: d.l, lim: p.t || d.t, F: d.p, lohn: Math.round((30 + (d.l || 900) / 40) / 5) * 5 }]; }); this.zeichne();
  }
  get fertig() { return Object.keys(this.hud.x.auf).filter(k => AUFTRAEGE.some(q => q[0] === k)).length; }
  meta(q) { const b = this.hud.x.auf[q.id]; return `${q.l ? (q.l < 950 ? q.l + ' m' : (q.l / 1000).toFixed(1).replace('.', ',') + ' km') + ' in ' : ''}${frist(q)} s · ${b ? 'schon geschafft' : `+${q.lohn} Trauben`}`; }
  // --- Karte mit dem Auftrag: anbieten, geschafft, daneben ---
  karte(art, titel, text, meta, ja, nein) { const k = $('#akarte'); if (!art) { if (!k.hidden) { k.hidden = true; document.body.classList.remove('akarte'); } this.k = null; return; } this.k = art; k.className = art; $('#an').textContent = titel; $('#at').textContent = text; $('#ax').textContent = meta; $('#aja span').textContent = ja; $('#anein').textContent = nein; k.hidden = false; document.body.classList.add('akarte'); }
  ja() { if (this.k === 'hirsch') { this.karte(null); this.on('hirsch', this.hirsch); } else if (this.k === 'frage' && this.nahe) this.start(this.nahe); else if (this.k === 'schlecht' && this.letzt) this.on('hin', this.letzt); else this.karte(null); }
  nein() { if (this.k === 'frage') this.weg = this.nahe?.id; this.karte(null); }
  start(q) {
    const s = this.sk; this.karte(null); this.a = { q, lim: frist(q), t: 0, n: 0, k: 0, dach: new Set(), g0: s.stats.grind, F: (q.F || []).map(([x, z]) => ({ x, z, y: null, da: true })), px: s.p.x, pz: s.p.z }; this.weg = null; if (q.P.length) { const L = { P: q.P, k: 0 }, W = s.w; this.a.leit = L; s.leit = (x, z, fx, fz) => Race.prototype.leit.call(L, x, z, fx, fz) || W.wayAt(x, z, fx, fz); } document.body.classList.add('auftrag'); this.on('an', q); this.anzeige();
  }
  // gut: true geschafft, false daneben, null abgebrochen
  ende(gut, grund) {
    const a = this.a; if (!a) return; this.a = null; if (a.leit) this.sk.leit = null; document.body.classList.remove('auftrag'); this.saeule.visible = false; this.E.count = 0; const q = a.q; if (gut === null) return; this.letzt = q; if (gut && q.abschluss) { const r = q.abschluss(q, a.t); this.hud.grapes(r.lohn); this.on('gut', q); this.karte('gut', 'Geschafft!', `${q.n} in ${fmt(a.t)}${r.best ? ', neue Bestzeit' : ''}`, `+${r.lohn} Trauben · ${r.text}`, 'Weiter', ''); this.tk = 7; this.hud.save(); return; } if (gut && q.zug) { const r = this.zm(q, a.t); this.hud.grapes(r.lohn); this.on('gut', q); this.karte('gut', 'Geschafft!', `${q.n} in ${fmt(a.t)}${r.best ? ', neue Bestzeit' : ''}`, `+${r.lohn} Trauben · ${r.n} von ${r.von} Zug-Missionen${r.neu && r.n === r.von ? ' · Neu in der Garderobe: Brett „Lokführer“' : ''}`, 'Weiter', ''); this.tk = 7; this.hud.save(); return; } if (!gut) { this.on('schlecht', q); this.karte('schlecht', grund, q.n, '', 'Nochmal', 'Weiterfahren'); return; }
    const X = this.hud.x, alt = X.auf[q.id], neu = !alt, n0 = this.fertig, wert = Math.round(a.t * 10) / 10; X.auf[q.id] = alt ? Math.min(alt, wert) : wert; const lohn = neu ? q.lohn : 10, n = this.fertig, W = neu && BELOHNUNG[n]; this.hud.grapes(lohn); this.on('gut', q); this.zaehl('auftrag', 1); if (neu) { this.hud.goal('auf1'); if (n >= 10) this.hud.goal('auf10'); if (n >= this.L.length) this.hud.goal('aufalle'); } this.karte('gut', 'Geschafft!', `${q.n} in ${fmt(a.t)}${alt && wert < alt ? ', neue Bestzeit' : ''}`, `+${lohn} Trauben${W ? ` · Neu in der Garderobe: ${W}` : ''} · ${n} von ${this.L.length} Aufträgen`, 'Weiter', ''); this.tk = 7; this.hud.save(); if (n !== n0) this.zeichne();
  }
  ereignis(e, a, b) {
    const q = this.a; if (e === 'bank') { if (q?.q.art === 'punkte' || q?.q.zug?.art === 'punkte') q.n += a; this.zaehl('punkte', a); if (a >= 6000) this.zaehl('combo', 1); } else if (e === 'dach') { if (q?.q.art === 'dach') q.dach.add(a), q.n = q.dach.size; this.menge('dach', a); } else if (e === 'hopser') this.zaehl('hopser', 1); else if (e === 'bail' && q?.q.p.heil) this.ende(false, `${q.q.p.was}: ${{ Trollinger: 'alles Scherben', Eier: 'jetzt gibt es Rührei', Kirschkuchen: 'nur noch Krümel', Milch: 'jetzt ist es Butter', Eier: 'Rührei', Suppe: 'alles verschüttet' }[q.q.p.was] || 'kaputt'}`);
  }
  // --- Tagesaufgabe ---
  tagNeu() { const X = this.hud.x, d = tagNr(); if (X.tag?.d !== d) X.tag = { d, n: 0, ok: 0 }; const k = d * 7 % TAGE.length; this.tag = TAGE[k]; if (X.serie.d < d - 1) X.serie.n = 0; this.tz = ''; }
  menge(k, id) { if (this.tag[0] !== k || this.hud.x.tag.ok) return; const L = this.hud.x.tag.l ||= []; if (L.includes(id)) return; L.push(id); this.zaehl(k, 1); }
  zaehl(k, n) {
    const X = this.hud.x, t = X.tag; if (this.tag[0] !== k || t.ok || !(n > 0)) return; if (tagNr() !== t.d) { this.tagNeu(); return; } t.n += n; if (t.n < this.tag[2]) return;
    t.n = this.tag[2]; t.ok = 1; t.l = undefined; const s = X.serie; s.n = s.d === t.d - 1 ? s.n + 1 : 1; s.d = t.d; const m0 = s.m || 0; s.m = Math.max(m0, s.n); const lohn = 60 + Math.min(6, s.n - 1) * 15, W = s.m > m0 && SERIE[s.m]; this.hud.grapes(lohn); this.hud.goal('tag1'); this.on('tag', `Tagesaufgabe geschafft! +${lohn} Trauben${s.n > 1 ? ` · ${s.n} Tage in Folge` : ''}${W ? ` · Neu in der Garderobe: ${W}` : ''}`); this.hud.save(); this.zeichne();
  }
  get tagText() { const t = this.hud.x.tag, [k, x, z] = this.tag; return [x, t.ok ? 'geschafft' : `${Math.floor(t.n).toLocaleString('de-DE')} / ${z.toLocaleString('de-DE')}${EINHEIT[k] || ''}`]; }
  // --- Menü und Anzeige ---
  zeichne() {
    const s = this.hud.x.serie, [x, y] = this.tagText; $('#tx').textContent = x; $('#ty').textContent = y; $('#tag').classList.toggle('ok', !!this.hud.x.tag.ok); $('#ts').textContent = s.n > 0 ? `${s.n} ${s.n === 1 ? 'Tag' : 'Tage'} in Folge` : ''; $('#ma').textContent = `${this.fertig} von ${this.L.length} geschafft`; for (const b of document.querySelectorAll('[data-auftrag]')) { const h = this.hud.x.auf[b.dataset.auftrag]; b.classList.toggle('hat', !!h); b.lastChild.textContent = h ? fmt(h) : ''; }
  }
  anzeige() {
    const a = this.a; if (!a) return; const q = a.q, r = q.lim > 500 ? a.t : Math.max(0, a.lim - a.t), e = $('#al'), u = q.uhr?.(); e.textContent = u < 0 ? '' : (u ?? r).toFixed(1).replace('.', ','); e.classList.toggle('low', u === undefined ? r < 10 && q.lim <= 500 : u >= 0 && u < 5); const m = q.leiste ? q.leiste(a) : q.art === 'bring' ? `noch ${this.rest > 950 ? (this.rest / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(this.rest / 10) * 10 + ' m'} bis ${q.p.nach}` : q.art === 'sammel' ? `${q.p.was} ${a.n}/${q.p.n}` : q.art === 'dach' ? `Dächer ${a.n}/${q.p.n}` : q.art === 'punkte' ? `${a.n.toLocaleString('de-DE')} / ${q.p.n.toLocaleString('de-DE')} Punkte` : q.art === 'grind' ? `Slide ${Math.floor(a.n)}/${q.p.n} m` : q.art === 'gleit' ? `Flug ${Math.floor(a.n)}/${q.p.n} m` : `${Math.round(this.sk.speed * 3.6)} von ${q.p.n} km/h`; $('#am').textContent = m;
  }
  // Pfeil: bei Lieferungen ein Stück voraus auf dem Weg, beim Sammeln der nächste Eimer
  get richtung() { const a = this.a; if (!a) return null; if (a.q.art === 'bring') { const P = a.q.P, q = P[Math.min(P.length - 1, a.leit.k + 5 + Math.round(this.sk.speed * .4))]; return q; } if (a.q.art === 'sammel') { let b = null, bd = 1e9; for (const f of a.F) if (f.da) { const d = Math.hypot(f.x - this.sk.p.x, f.z - this.sk.p.z); if (d < bd) { bd = d; b = f; } } return b && [b.x, b.z]; } return null; }
  update(dt, yaw, frei) {
    const s = this.sk, p = s.p, fz = s.mode === 'flieger'; this.t += dt; this.saeule.material.uniforms.t.value = this.t; const hs = Math.hypot(s.v.x, s.v.z);
    if (!fz && s.mode !== 'bail') { if (this.tag[0] === 'strecke') this.zaehl('strecke', hs * dt); if (s.mode === 'schirm') this.zaehl('gleit', hs * dt); else if (s.mode === 'air') this.zaehl('luft', dt); if (s.mode === 'grind') this.zaehl('grind', (s.gs || 0) * dt); if (s.drift && s.mode === 'ground') this.zaehl('drift', dt); if (hs > 16.67) this.zaehl('tempo', dt); }
    if ((this.tt = (this.tt || 0) - dt) <= 0) { this.tt = .5; if (this.tag[0] === 'ort') { const o = PLACES.find(q => Math.hypot(q[1] - p.x, q[2] - p.z) < 60); if (o) this.menge('ort', o[0]); } const [x, y] = this.tagText, z = x + y; if (z !== this.tz) { this.tz = z; $('#tagz').textContent = y === 'geschafft' ? 'Heute geschafft' : `Heute: ${x} (${y})`; } }
    if (this.k === 'gut' && (this.tk -= dt) <= 0) this.karte(null);
    const a = this.a, S = this.saeule; if (!a) {
      let b = null, bd = 80; if (frei) for (const q of this.L) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; b = q; } } if (b) { S.visible = bd > 7; S.position.set(b.x, terrain(b.x, b.z), b.z); S.scale.set(.6, .55, .6); } else S.visible = false;
      const da = b && bd < (this.hud.x.auf[b.id] ? 4 : 8.5) && hs < 9 && !fz && s.mode === 'ground' ? b : null; if (this.weg && (!b || bd > 25)) this.weg = null; if (da && this.k !== 'hirsch' && da.id !== this.weg && (this.k !== 'frage' || this.nahe !== da)) { if (this.k !== 'schlecht' || this.letzt !== da) { this.nahe = da; this.karte('frage', da.n, da.text, this.meta(da), 'Annehmen', 'Später'); } } else if (this.k === 'frage' && (!b || bd > 12 || !frei || fz)) this.karte(null); return;
    }
    const q = a.q; if (!frei || fz || (cellAt(p.x, p.z) && Math.hypot(p.x - a.px, p.z - a.pz) > 90)) { this.ende(null); return; } a.px = p.x; a.pz = p.z; a.t += dt; let ziel = null;
    if (q.art === 'bring') { const P = q.P, L = a.leit; let bd = 1e9, bk = L.k; for (let j = Math.max(0, L.k - 6); j < Math.min(P.length, L.k + 60); j++) { const d = Math.hypot(P[j][0] - p.x, P[j][1] - p.z) + Math.abs(j - L.k) * .15; if (d < bd) { bd = d; bk = j; } } L.k = bk; const e = P[P.length - 1], d = Math.hypot(e[0] - p.x, e[1] - p.z); this.rest = Math.max(d, (P.length - 1 - bk) * 5); ziel = e; if (d < 9 && s.mode !== 'bail') { this.ende(true); return; } }
    else if (q.art === 'sammel') { let i = 0; for (const f of a.F) { if (!f.da) { this.M.compose(this.EV.set(f.x, -500, f.z), this.Q.identity(), this.S0); this.E.setMatrixAt(i++, this.M); continue; } const y = cellAt(f.x, f.z) ? Math.max(terrain(f.x, f.z), s.w.deckAt(f.x, f.z, 1e9)) : -500; if (Math.hypot(f.x - p.x, f.z - p.z) < 2.6 && Math.abs(p.y - y) < 3.5) { f.da = false; a.n++; this.on('fund', f); } this.M.compose(this.EV.set(f.x, y + .25 + Math.sin(this.t * 3 + i) * .1, f.z), this.Q.setFromAxisAngle(this.UP, this.t * 1.6 + i), this.S1); this.E.setMatrixAt(i++, this.M); } this.E.count = i; this.E.instanceMatrix.needsUpdate = true; ziel = this.richtung; }
    else if (q.art === 'grind') a.n = s.stats.grind - a.g0; else if (q.art === 'tempo') a.n = s.mode === 'ground' || s.mode === 'air' ? s.speed * 3.6 : 0; else if (q.art === 'gleit' && s.mode === 'schirm') a.n += hs * dt;
    S.visible = !!ziel; if (ziel) { S.position.set(ziel[0], cellAt(ziel[0], ziel[1]) ? terrain(ziel[0], ziel[1]) : p.y - 6, ziel[1]); S.scale.setScalar(q.art === 'bring' ? 1.8 : .7); }
    const r = this.richtung, ar = $('#ap'); ar.hidden = !r || this.hud.hinweis === false; if (r) ar.style.transform = `rotate(${-(Math.atan2(r[0] - p.x, r[1] - p.z) - yaw)}rad)`;
    if (q.art !== 'bring' && a.n >= q.p.n && !(q.zug?.art === 'balken' && s.mode === 'bail')) { this.ende(true); return; } if (a.t >= a.lim && !(q.art === 'punkte' && s.combo.length && a.t < a.lim + 6)) { this.ende(false, q.grund || 'Zeit um'); return; } if ((a.z = (a.z || 0) - dt) <= 0) { a.z = .1; this.anzeige(); }
  }
}
// Was es für die Zahl der Aufträge und für Tage in Folge gibt; die Bedingungen stehen in kleider.js
const BELOHNUNG = { 3: 'Brett „Brezel“', 7: 'Rollen „Himmelblau“', 12: 'Bäckermütze', 18: 'Jacke „Bäckerweiß“', 25: 'Brett „Kehrwoche“', 32: 'Leuchtspur „Konfetti“', [AUFTRAEGE.length]: 'Brett „Ehrenbürger“' }, SERIE = { 2: 'Hose „Mitternacht“', 4: 'Schuhe „Gold“', 7: 'Mütze „Sternekoch“' };
