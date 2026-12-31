// Startmenü: Listen in vier Gruppen, drei Vorschläge für heute
const $ = q => document.querySelector(q), GR = { spiel: 'Spielen', weg: 'Unterwegs', ich: 'Skater', ein: 'Einstellungen' };
let da = 'spiel';
// Gruppe zeigen; ein aufgeklappter Eintrag aus einer anderen Gruppe klappt zu
export function gruppe(g) { da = g; for (const b of $('#gruppen').children) b.setAttribute('aria-pressed', b.dataset.g === g); for (const f of document.querySelectorAll('.fach')) { f.classList.toggle('fremd', f.dataset.gr !== g); if (f.dataset.gr !== g && f.open) f.open = false; } }
// Eintrag aufschlagen, egal in welcher Gruppe er steckt
export function aufschlagen(id) { const f = $('#' + id); if (!f) return; if (f.dataset.gr !== da) gruppe(f.dataset.gr); f.open = true; f.scrollIntoView({ block: 'start' }); }
export function gruppen() {
  for (const g in GR) { const b = document.createElement('button'); b.type = 'button'; b.dataset.g = g; b.textContent = GR[g]; b.addEventListener('click', () => gruppe(g)); $('#gruppen').append(b); } gruppe(da);
  for (const f of document.querySelectorAll('.fach')) f.addEventListener('toggle', () => { if (f.open && f.dataset.gr !== da) gruppe(f.dataset.gr); });
}
// Drei Vorschläge: einer für den Tag, ein Rennen in der Nähe, etwas Neues. Alles, was erledigt oder gesperrt ist, fällt weg.
// d: { hud, kar, tagk, sk, medaille(id), wege(id) → Startpunkt, nr }; jeder Vorschlag drückt einen Knopf, den es im Menü schon gibt
export function vorschlaege(d) {
  const { hud, kar, sk } = d, X = hud.x, L = [], frei = b => b && !b.classList.contains('sperr') && !b.disabled, name = b => b.querySelector('b')?.textContent || b.textContent, nr = d.nr;
  const h = kar.an && d.hirsch(); if (h) L.push({ t: `Gegen ${h.name}`, s: h.finale ? 'Das Finale der Karriere' : 'Platzhirsch schlagen, Gebiet öffnen', f: h.los });
  if (L.length < 1 && !d.tagk.stand.b) L.push({ t: 'Kurs des Tages', s: $('#tagtitel').textContent.replace(/^[^:]*: /, ''), f: () => $('#tagja').click() });
  const p = sk.p, R = [...document.querySelectorAll('[data-race]')].filter(b => frei(b) && b.dataset.race !== 'geis' && d.medaille(b.dataset.race) < 3).map(b => { const [x, z] = d.wege(b.dataset.race); return [Math.hypot(x - p.x, z - p.z), b]; }).sort((a, b) => a[0] - b[0]).slice(0, 5); const rennen = i => { const b = R[i]?.[1]; if (b) L.push({ t: name(b), s: 'Rennen, ' + (d.medaille(b.dataset.race) ? 'hol dir Gold' : 'noch ohne Medaille'), f: () => b.click() }); };
  if (R.length) rennen(nr % R.length);
  // Etwas Neues: jeden Tag eine andere Art
  const N = [], fest = $('#feste button'), wahl = (q, m) => { const A = [...document.querySelectorAll(q)].filter(b => frei(b) && m(b)); return A.length ? A[nr * 7 % A.length] : null; }; if (frei(fest)) N.push({ t: name(fest), s: 'Heute ist hier ein Fest', f: () => fest.click() });
  { const b = wahl('[data-duell]', b => !X.duell?.[b.dataset.duell]); if (b) N.push({ t: name(b), s: 'Trick-Duell', f: () => b.click() }); } { const b = wahl('[data-jagd]', b => !X.jagd?.[b.dataset.jagd]); if (b) N.push({ t: name(b), s: 'Verfolgungsjagd', f: () => b.click() }); }
  { const b = wahl('[data-zm]', b => !X.zm?.[b.dataset.zm]); if (b) N.push({ t: name(b), s: 'Zug-Mission', f: () => b.click() }); } { const b = wahl('[data-platz]', b => !hud.orte.has(b.dataset.platz)); if (b) N.push({ t: b.dataset.platz, s: 'Da warst du noch nicht', f: () => b.click() }); } { const b = wahl('[data-auftrag]', b => !X.auf?.[b.dataset.auftrag]); if (b) N.push({ t: name(b), s: 'Auftrag', f: () => b.click() }); } if (!X.fan?.all) N.push({ t: 'Ab ins All', s: 'Über die Wolken hinauf', f: () => $('#inwolken').click() }); { const b = wahl('[data-kurs]', b => !X.fz?.[b.dataset.kurs]); if (b) N.push({ t: name(b), s: 'Strecke mit dem Fahrzeug', f: () => b.click() }); }
  for (let i = 0; L.length < 3 && i < N.length; i++) L.push(N[(nr + i) % N.length]); for (let i = 1; L.length < 3 && i < R.length; i++) rennen((nr + i) % R.length); return L;
}
export function heuteZeigen(L, los) {
  const e = $('#heute'); e.hidden = !L.length; $('#heutel').replaceChildren(...L.slice(0, 3).map(q => { const b = document.createElement('button'), n = document.createElement('b'), s = document.createElement('span'); b.type = 'button'; n.textContent = q.t; s.textContent = q.s; b.append(n, s); b.addEventListener('click', () => los(q)); return b; }));
}
