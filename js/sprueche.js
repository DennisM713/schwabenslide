// Schwäbische Sprüche: Leute am Straßenrand kommentieren Tricks, Stürze und Tempo in Sprechblasen
const zu = L => L[Math.floor(Math.random() * L.length)];
export const SPRUCH = {
  gut: ['Net schlecht!', 'Des war sauber!', 'Respekt!', 'Do guck na!', 'Des kann sich seha lassa!', 'Ha, des gfällt mr!', 'Scho recht so!', 'Net gschimpft isch gnug globt!', 'Du kannsch ebbes!'],
  stark: ['Leck, war des guat!', 'Jessas, hosch des gsea?', 'Heilandzack, isch des schee!', 'I glaub, i spinn!', 'Des isch ja narret!', 'So ebbes han i no nie gsea!', 'Wahnsinn, Kerle!', 'Des muss i meim Karle verzähla!', 'Fürs Fernseha viel z’schad!'],
  grind: ['Des gibt Kratzer!', 'Des Gländer isch frisch gstricha!', 'Sauber grutscht!', 'Wer zahlt mr des Gländer?', 'Wie uff Schmierseif!'],
  spezial: ['Jetzt wird’s abr wild!', 'Wo hosch au des glernt?', 'Mir wird scho vom Gugga schwindlig!'],
  sturz: ['Hot’s weh do?', 'Obacht, der Boda isch hart!', 'Auweh!', 'Nix passiert, weiter gohts!', 'Des wird a blauer Fleck!', 'Uffstanda, Hos abklopfa!', 'Scho wieder glega!', 'Bisch no ganz?', 'Des hot gscheppert!'],
  auto: ['Des Audo war fei gwäscht!', 'Des gibt a Dull!', 'Guck halt, wo du nafährsch!', 'Des war dr Daimler vom Nochbar!'],
  baum: ['Der Baum stoht scho hondert Johr do!', 'Dr Baum war zerscht do!', 'Der Baum isch net ausgwicha!'],
  haus: ['D’Tür isch weiter links!', 'Do wohnt fei ebber!', 'Hosch gläutet?', 'Durch d’Wand goht’s net!'],
  wasser: ['Isch’s Wasser arg kalt?', 'Bada isch erst em Sommer!', 'Jetzt bisch wenigschdens sauber!', 'Hosch dei Badhos drbei?'],
  tempo: ['Mach halblang!', 'Net so schnell!', 'Wo brennt’s denn?', 'Hosch’s aber eilig!', 'Des isch koi Rennstreck!', 'Ha, bressiert’s?', 'Do isch Schrittgschwindigkeit!', 'I hol glei d’Polizei!'],
  knapp: ['Des war knapp!', 'Heidabimbam!', 'Mei Herz!', 'Kerle, Kerle!', 'Fascht wär’s bassiert!'],
  dach: ['Komm do ronter!', 'Uff meim Dach?!', 'Baß uff d’Ziegel uff!', 'Isch des dr Schornsteinfeger?', 'Hosch dei Loiter vergessa?'],
  steht: ['Goht’s heit no weiter?', 'Mach koi Kaffeepaus!', 'Grüß Gott!', 'Hosch dich verlaufa?', 'Kehrwoch hosch fei au!', 'Magsch a Brezel?', 'So, au onderwegs?'],
  regen: ['Bei dem Wetter gohsch naus?', 'Du wirsch ja ganz nass!', 'Hosch koin Schirm drbei?'],
  winter: ['Zieh a Mütz uff!', 'Obacht, ’s isch glatt!', 'Isch des kalt heit!'],
  nacht: ['Schaff dir a Licht na!', 'Leis, d’Kinder schlofet!', 'Om die Zeit no onderwegs?'],
  rad: ['Mit dem Rädle do nuff? Respekt!', 'Hosch a Glock an dem Rad?', 'Ohne Strom? Alle Achtung!'],
  jet: ['Was hosch denn du uffm Buckel?', 'Isch des erlaubt?', 'Des fliegt! Des fliegt wirklich!'],
  zug: ['Hosch au a Fahrkart?', 'Ronter do, sofort!', 'Des isch koi Sitzplatz!'],
};
const KIND = { gut: ['Cool!', 'Nomol!', 'Boah!', 'Zeig mr des!'], stark: ['Mama, guck!', 'Krass!', 'Des will i au kenna!'], sturz: ['Aua!', 'Haha!', 'Nomol!'], tempo: ['Boah, isch des schnell!', 'I au!'] };
// Wie wichtig ein Anlass ist: Wichtiges darf eine frische Blase ablösen
const RANG = { stark: 3, sturz: 3, auto: 3, baum: 3, haus: 3, wasser: 3, spezial: 2, gut: 1, grind: 1, knapp: 2, zug: 2, dach: 2 };
export class Sprueche {
  constructor(leute) { this.l = leute; this.an = true; this.pause = 0; this.rang = 0; this.war = {}; this.steh = 0; this.tt = 4; this.n = 0; }
  text(k, kind) { const L = kind && KIND[k] || SPRUCH[k], W = this.war[k] ||= []; const frei = L.filter(t => !W.includes(t)), t = zu(frei.length ? frei : L); W.push(t); if (W.length > Math.min(6, L.length - 1)) W.shift(); return t; }
  // Wer steht so, dass man die Blase auch sieht? Bei Fahrt vor dem Skater, sonst ringsum
  wer(sk, weit) {
    const p = sk.p, v = sk.v, hs = Math.hypot(v.x, v.z), fx = hs > 1.5 ? v.x / hs : Math.sin(sk.yaw), fz = hs > 1.5 ? v.z / hs : Math.cos(sk.yaw), min = hs * .7; let b = null, m = 1e9; for (const e of this.l.L) { if (e.hund || e.weg || e.zust === 'springt' || Math.abs(e.y - p.y) > 14) continue; const dx = e.x - p.x, dz = e.z - p.z, d = Math.hypot(dx, dz), vor = dx * fx + dz * fz; if (d > weit || (hs > 3 ? vor < min || vor < d * .45 : vor < -4)) continue; const w = d + Math.abs(dx * fz - dz * fx) * .8; if (w < m) { m = w; b = e; } } return b;
  }
  // Gibt zurück, ob jemand etwas gerufen hat
  ruf(k, sk) {
    const r = RANG[k] || 0; if (!this.an || !SPRUCH[k] || (this.pause > 0 && r <= this.rang)) return false; const e = this.wer(sk, 34 + r * 6); if (!e) return false; const kind = e.f === 10 || e.f === 11; this.l.sag(e, this.text(k, kind), 2.6 + r * .3); this.pause = 4.2; this.rang = r; this.n++;
    if (!e.bhf && !e.sitz && (e.zust === 'geht' || e.zust === 'steht')) { const p = sk.p; e.zust = 'jubelt'; e.j = 2.2; e.k = k === 'stark' || k === 'gut' || k === 'spezial' ? Math.random() < .5 ? 'klatschen' : 'jubeln' : 'reden'; e.t = 0; e.yaw = Math.atan2(p.x - e.x, p.z - e.z); } return true;
  }
  ereignis(e, a, sk) {
    if (e === 'bank') { if (a >= 2500) this.ruf('stark', sk); else if (a >= 350 && Math.random() < .55) this.ruf('gut', sk); } else if (e === 'bail') this.ruf(SPRUCH[a] ? a : 'sturz', sk) || this.ruf('sturz', sk); else if (e === 'spezial') this.ruf('spezial', sk); else if (e === 'grind' && Math.random() < .35) this.ruf('grind', sk); else if (e === 'dach' && Math.random() < .5) this.ruf('dach', sk); else if (e === 'knapp') this.ruf('knapp', sk); else if (e === 'zug') this.ruf('zug', sk);
  }
  update(dt, sk, w) {
    this.pause -= dt; if (this.pause < 0) this.rang = 0; const s = sk.speed; this.steh = s < .6 ? this.steh + dt : 0; if ((this.tt -= dt) > 0 || this.pause > 0) return; this.tt = 2.5 + Math.random() * 4;
    if (this.steh > 5) { this.steh = -14; this.ruf(w.nacht > .6 && Math.random() < .4 ? 'nacht' : w.nass > .3 && Math.random() < .6 ? 'regen' : w.winter && Math.random() < .4 ? 'winter' : 'steht', sk); } else if (sk.fz === 'jet' && sk.mode === 'air' && Math.random() < .5) this.ruf('jet', sk); else if (sk.fz === 'rad' && s > 4 && Math.random() < .25) this.ruf('rad', sk); else if (s > 17 && Math.random() < .5) this.ruf('tempo', sk); else if (s > 3 && Math.random() < .12) this.ruf(w.nacht > .6 ? 'nacht' : w.nass > .3 ? 'regen' : w.winter ? 'winter' : 'steht', sk);
  }
}
