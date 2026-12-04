// Einsatzmittel und Abschnitte: Stärkemeldung „Zugführer/Gruppenführer/Mannschaft // Gesamt (AGT/CSA)“, AGT und CSA aus der Besatzung, Vorlagen, Gliederung.
// Ohne DOM – auch für tests/einsatzmittel-test.js.
(function (wurzel, fabrik) {
  if (typeof module === 'object' && module.exports) module.exports = fabrik(); else wurzel.GSZMittelKern = fabrik();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const FORMAT = 'gsz-einsatzmittel-1', HEIMAT = 'miehlen';
  // Funktionen nach FwDV 3 (Zugtrupp, Gruppe, Staffel, selbstständiger Trupp), dazu die Trupps aus dem Gefahrstoffkonzept RLP.
  // Stärkemeldung wie FwDV 3 (Zug 1/3/18/22): Zugführer vorn, Unterführer in der Mitte, alle anderen Mannschaft.
  // Den Abschnittsleiter (FwDV 100) gibt es nur in der Abschnittsleitung ohne Fahrzeug; er zählt wie der Zugführer vorn.
  const FUNKTIONEN = [['al', 'Abschnittsleiter', 'EAL', 'fwdv100'], ['zf', 'Zugführer', 'ZF', 'fwdv3'], ['gf', 'Gruppenführer', 'GF', 'fwdv3'], ['staf', 'Staffelführer', 'StFü', 'fwdv3'],
    ['tf', 'Truppführer (selbstständiger Trupp)', 'TF', 'fwdv3'], ['fuass', 'Führungsassistent', 'FüAss', 'fwdv3'], ['me', 'Melder', 'Me', 'fwdv3'],
    ['ma', 'Maschinist', 'Ma', 'fwdv3'], ['fa', 'Fahrer', 'Fa', 'fwdv3'], ['atf', 'Angriffstruppführer', 'ATF', 'fwdv3'], ['atm', 'Angriffstruppmann', 'ATM', 'fwdv3'],
    ['wtf', 'Wassertruppführer', 'WTF', 'fwdv3'], ['wtm', 'Wassertruppmann', 'WTM', 'fwdv3'], ['sctf', 'Schlauchtruppführer', 'STF', 'fwdv3'], ['sctm', 'Schlauchtruppmann', 'STM', 'fwdv3'],
    ['tm', 'Truppmann (selbstständiger Trupp)', 'TM', 'fwdv3'],
    ['fuetr', 'Führungstrupp', 'Fü-Tr', 'rlp'], ['gtr', 'Gerätetrupp', 'G-Tr', 'rlp'], ['metr', 'Messtrupp', 'Me-Tr', 'rlp'], ['atr', 'Angriffstrupp', 'A-Tr', 'rlp'],
    ['sitr', 'Sicherheitstrupp', 'Si-Tr', 'rlp'], ['str', 'Schwarztrupp', 'S-Tr', 'rlp'], ['wtr', 'Weißtrupp', 'W-Tr', 'rlp'], ['mann', 'Mannschaft', '', '']];
  const FUEHRER = ['al', 'zf'], UNTERFUEHRER = ['gf', 'staf', 'tf', 'fuass'];
  // Alarmstichworte Gefahrstoff (G1–G4), Liste vom Nutzer
  const STICHWORTE = [['G1', ['G1 Grundstufe', 'G1.01 Ölspur', 'G1.02 aus. Betriebsstoffe PKW<50L', 'G1.03 sonstige Kleinmengen <10L', 'G1.04 AEP GSG 1']],
    ['G2', ['G2 Grundstufe', 'G2.01 aus. Betriebsstoffe PKW>50L', 'G2.02 AEP GSG 2', 'G2.03 Gasgeruch']], ['G3', ['G3 Grundstufe', 'G3.01 AEP GSG 3', 'G3.02 Gefahrstoffaustritt', 'G3.03 Gasausströmung']],
    ['G4', ['G4 Grundstufe', 'G4.01 AEP GSG 4']]];
  // shortcut: Teilbereiche fest West/Mitte/Ost; kommt einer dazu, hier und in GEBIET_VORGABE ergänzen
  const TEILBEREICHE = ['West', 'Mitte', 'Ost'];
  const GEBIET_VORGABE = { Lahnstein: ['West', '071410075'], 'St. Goarshausen': ['West', '071415009'], Miehlen: ['Mitte', '071415007'], 'Bad Ems': ['Mitte', '071415010'],
    'Hahnstätten': ['Ost', '071415011'], 'Birlenbach-Fachingen': ['Ost', '071415003'] };
  const funktion = id => FUNKTIONEN.find(f => f[0] === id) || FUNKTIONEN[FUNKTIONEN.length - 1];
  const rang = id => FUNKTIONEN.indexOf(funktion(id));

  const zahl = (x, hoechst = 99) => Math.min(hoechst, Math.max(0, Math.round(Number(x)) || 0));
  const text = (x, n) => String(x === null || x === undefined ? '' : x).replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, n);
  const istId = x => /^[a-z0-9-]{1,40}$/.test(String(x));
  const istBild = x => /^[a-z0-9-]{1,60}\.(png|jpg)$/.test(String(x));

  // Stärke eines Einsatzmittels: es zählt die eingetragene Zahl. Namentlich Eingeteilte füllen sie auf und zählen erst darüber hinaus;
  // eine Führungskraft ohne eingetragenen Führungsposten nimmt einen Platz der Mannschaft ein.
  function staerkeVon(m) {
    const p = m.personal || [], s = m.staerke || {}, wie = l => p.filter(x => l.includes(x.funktion)).length, nf = wie(FUEHRER), nu = wie(UNTERFUEHRER);
    const f = Math.max(zahl(s.f), nf), u = Math.max(zahl(s.u), nu), mann = Math.max(zahl(s.f) + zahl(s.u) + zahl(s.m) - f - u, p.length - nf - nu);
    return { f, u, m: mann, g: f + u + mann, agt: Math.max(zahl(m.agt), p.filter(x => x.agt).length), csa: Math.max(zahl(m.csa), p.filter(x => x.csa).length) };
  }
  // Besatzung nach Funktion geordnet (für Listen und Bericht; auf dem Fahrzeug bleibt die Reihenfolge beim Ändern der Funktion stehen)
  const reihe = l => [...l].sort((a, b) => rang(a.funktion) - rang(b.funktion) || a.name.localeCompare(b.name, 'de'));
  const summe = liste => liste.map(staerkeVon).reduce((a, b) => { for (const k of Object.keys(a)) a[k] += b[k]; return a; }, { f: 0, u: 0, m: 0, g: 0, agt: 0, csa: 0 });
  const staerkeText = s => `${s.f}/${s.u}/${s.m} // ${s.g} (${s.agt}/${s.csa})`;

  // Lehrgänge: aus dem Ausbildungsstand der Personaltabelle, dazu die Abweichungen aus der Personalverwaltung der App
  // (ab = { Namensschlüssel: { Lehrgang: true|false } }). Was dort gesetzt ist, gilt statt der Excel-Datei.
  const kursNorm = s => String(s || '').normalize('NFC').toLowerCase().replace(/[\s\u00ad-]/g, '');
  const ROLLEN = [['GF', 'Gruppenführer'], ['ZF', 'Zugführer'], ['VF', 'Verbandsführer'], ['ABC2', 'ABC2']];
  const lehrgaengeVon = (p, kurse, ab) => { const a = (ab || {})[p.schluessel] || {}; return kurse.filter(k => k in a ? a[k] : (p.lehrgaenge || []).includes(k)); };
  // Wer fährt mit: aktive Mitglieder der Teileinheit (Übungsanwesenheit), nach Namen. Führungslehrgänge und ABC2 folgen dem Ausbildungsstand samt Abweichungen.
  const personen = (anwesenheit, heute, ab) => { const kurse = (anwesenheit && anwesenheit.lehrgaenge) || [];
    return ((anwesenheit && anwesenheit.personen) || [])
      .filter(p => !p.fremd && !(p.bis && p.bis < heute) && !(p.seit && p.seit > heute))
      .map(p => { const a = (ab || {})[p.schluessel] || {}, l = lehrgaengeVon(p, kurse, ab), q = new Set(p.quali || []);
        // wer (noch) nicht in der Lehrgangsplanung steht, behält die Kreuze aus „Personal aktiv“, solange in der App nichts gesetzt ist
        for (const [kurz, kurs] of ROLLEN) { const k = kurse.find(x => kursNorm(x) === kursNorm(kurs)); if (k && (p.lehrgaenge || k in a)) { if (l.includes(k)) q.add(kurz); else q.delete(kurz); } }
        return { schluessel: p.schluessel, name: p.name, vorname: p.vorname, quali: [...q], lehrgaenge: l, agt: q.has('AGT'), csa: !!p.csa, hinweis: hinweis(p, heute) }; })
      .sort((a, b) => a.name.localeCompare(b.name, 'de') || a.vorname.localeCompare(b.vorname, 'de')); };
  // Abschnittsleiter: ABC2 und Zug- oder Verbandsführer ('ja'); Zug- oder Verbandsführer ohne ABC2 nur als Ausnahme ('ausnahme'); sonst ''.
  // Gruppenführer: Gruppen-, Zug- oder Verbandsführer. Ohne Personaldaten (p fehlt) gibt es keine Einschränkung.
  const hatQ = (p, l) => l.some(q => (p.quali || []).includes(q));
  const eignungAL = p => !hatQ(p, ['ZF', 'VF']) ? '' : hatQ(p, ['ABC2']) ? 'ja' : 'ausnahme';
  const eignungGF = p => hatQ(p, ['GF', 'ZF', 'VF']);
  const erlaubt = (id, p) => !p || (id === 'al' ? !!eignungAL(p) : id === 'gf' ? eignungGF(p) : true);
  // Nicht tauglich heißt hier: CSA-Träger ohne gültige Belastungsübung. Zählt mit, bekommt aber diesen Hinweis.
  function hinweis(p, heute) {
    if (!p.csa) return '';
    if (!p.csaLetzte) return 'CSA-Übung nicht erfasst';
    return p.csaFaellig && p.csaFaellig < heute ? `CSA-Übung überfällig seit ${p.csaFaellig.split('-').reverse().join('.')}` : '';
  }
  // Vorschlag für die Funktion beim Zuteilen: freie Führungsposten zuerst, nur mit passendem Lehrgang
  function funktionVorschlag(m, p) {
    const q = p.quali || [], s = m.staerke || {}, hat = f => (m.personal || []).filter(x => f.includes(x.funktion)).length;
    if ((q.includes('ZF') || q.includes('VF')) && zahl(s.f) > hat(FUEHRER)) return 'zf';
    if (eignungGF(p) && zahl(s.u) > hat(UNTERFUEHRER)) return 'gf';
    return 'mann';
  }
  // Eine Person sitzt immer nur auf einem Fahrzeug; mittelId = null nimmt sie ganz heraus
  function zuteilen(mittel, person, mittelId, funktionId) {
    for (const m of mittel) m.personal = (m.personal || []).filter(x => x.schluessel !== person.schluessel);
    const ziel = mittel.find(m => m.id === mittelId);
    if (!ziel) return null;
    const neu = { schluessel: person.schluessel, name: person.name, vorname: person.vorname, funktion: funktionId || funktionVorschlag(ziel, person), agt: !!person.agt, csa: !!person.csa, hinweis: person.hinweis || '' };
    ziel.personal.push(neu);
    ziel.personal = reihe(ziel.personal);
    return neu;
  }

  // Bildausschnitt im Rahmen 2:1: z = Größe (1 = ganzes Bild), x/y = Mitte des Bildes in Prozent des Rahmens neben der Rahmenmitte
  const RAHMEN = 2, ZMIN = .5, ZMAX = 5, GANZ = { z: 1, x: 0, y: 0 };
  const grenze = (n, a, b) => Math.min(b, Math.max(a, Number(n) || 0));
  const schnitt = s => {
    if (!s || typeof s !== 'object') return null;
    const r = n => Math.round(n * 100) / 100, n = { z: r(grenze(Number(s.z) || 1, ZMIN, ZMAX)), x: r(grenze(s.x, -300, 300)), y: r(grenze(s.y, -300, 300)) };
    return n.z === 1 && !n.x && !n.y ? null : n;
  };
  // Zoomen um einen Punkt: was unter dem Finger liegt, bleibt dort
  const schnittZoom = (s, z, px = 0, py = 0) => { const n = grenze(z, ZMIN, ZMAX), f = n / s.z; return { z: n, x: px - (px - s.x) * f, y: py - (py - s.y) * f }; };
  // Das Bild (Seitenverhältnis v) lässt sich nie ganz aus dem Rahmen schieben
  const schnittHalten = (s, v) => { const z = grenze(s.z, ZMIN, ZMAX), x = Math.max(50, 50 * z * Math.min(1, v / RAHMEN)), y = Math.max(50, 50 * z * Math.min(1, RAHMEN / v)); return { z, x: grenze(s.x, -x, x), y: grenze(s.y, -y, y) }; };
  const schnittFuellen = v => ({ z: grenze(Math.max(v / RAHMEN, RAHMEN / v), ZMIN, ZMAX), x: 0, y: 0 });

  // Stammdaten (Dropbox, Gerätespeicher): alles, was von außen kommt, wird hier auf Form und Länge geprüft
  function pruefen(j) {
    const q = j && typeof j === 'object' ? j : {};
    const einheiten = [], gesehen = new Set();
    for (const e of [{ id: HEIMAT, name: 'Miehlen' }, ...(Array.isArray(q.einheiten) ? q.einheiten : [])]) {
      if (!e || !istId(e.id) || !text(e.name, 40)) continue;
      const alt = einheiten.find(x => x.id === e.id);
      const geb = { ...(e.tb === '' || TEILBEREICHE.includes(e.tb) ? { tb: e.tb } : {}), ...(e.vg === '' || /^\d{9}$/.test(e.vg) ? { vg: e.vg } : {}) };
      if (alt) Object.assign(alt, { name: text(e.name, 40) }, geb); else if (einheiten.length < 30) einheiten.push({ id: e.id, name: text(e.name, 40), ...geb });
    }
    const fahrzeuge = [];
    for (const f of Array.isArray(q.fahrzeuge) ? q.fahrzeuge : []) {
      if (!f || !istId(f.id) || gesehen.has(f.id) || fahrzeuge.length >= 200 || !(text(f.rufname, 60) || text(f.bezeichnung, 60))) continue;
      gesehen.add(f.id);
      const s = f.staerke || {};
      fahrzeuge.push({ id: f.id, einheit: einheiten.some(e => e.id === f.einheit) ? f.einheit : HEIMAT, rufname: text(f.rufname, 60), bezeichnung: text(f.bezeichnung, 60),
        bild: istBild(f.bild) ? f.bild : '', staerke: { f: zahl(s.f), u: zahl(s.u), m: zahl(s.m) }, agt: zahl(f.agt), csa: zahl(f.csa), ...(istBild(f.bild) && schnitt(f.schnitt) ? { schnitt: schnitt(f.schnitt) } : {}) });
    }
    // Personalverwaltung: Abweichungen vom Ausbildungsstand der Excel-Datei, { Namensschlüssel: { Lehrgang: true|false } }
    const lehrgaenge = {};
    for (const [k, a] of Object.entries(q.lehrgaenge && typeof q.lehrgaenge === 'object' ? q.lehrgaenge : {}).slice(0, 500)) {
      if (!/^[^|]{1,80}\|[^|]{0,80}$/.test(k) || !a || typeof a !== 'object') continue;
      const w = Object.entries(a).filter(([kurs, v]) => typeof v === 'boolean' && text(kurs, 60) === kurs && kurs).slice(0, 60);
      if (w.length) lehrgaenge[k] = Object.fromEntries(w);
    }
    // AAO: { grund: { Stichwort: [Fahrzeug-Ids] | null }, abw: { 'tb:West' | 'vg:071415007': { Stichwort: { plus, minus } | null } } }; unbekannte Fahrzeuge fallen weg
    const ids = l => [...new Set((Array.isArray(l) ? l : []).filter(id => gesehen.has(id)))], stw = s => /^G\d/.test(s) && text(s, 80) === s;
    const qa = q.aao && typeof q.aao === 'object' ? q.aao : {}, aao = { grund: {}, abw: {} }, obj = x => x && typeof x === 'object' ? x : {};
    for (const [s, l] of Object.entries(obj(qa.grund)).slice(0, 100)) if (stw(s)) aao.grund[s] = l === null ? null : ids(l);
    for (const [g, je] of Object.entries(obj(qa.abw)).slice(0, 60)) {
      if (!/^(vg:\d{9}|tb:[^:]{1,40})$/.test(g)) continue;
      aao.abw[g] = {};
      for (const [s, d] of Object.entries(obj(je)).slice(0, 100)) if (stw(s)) aao.abw[g][s] = d && typeof d === 'object' ? { plus: ids(d.plus), minus: ids(d.minus) } : null;
    }
    return { format: FORMAT, geaendert: /^\d{4}-\d\d-\d\dT/.test(q.geaendert) ? String(q.geaendert).slice(0, 30) : '', einheiten, fahrzeuge, lehrgaenge, aao };
  }
  // Zwei Geräte haben unabhängig geändert: nichts verlieren, bei gleichem Fahrzeug oder gleichem Lehrgang einer Person gilt der eigene Stand
  const verbinden = (eigen, fern) => { const l = { ...fern.lehrgaenge }; for (const [k, a] of Object.entries(eigen.lehrgaenge || {})) l[k] = { ...l[k], ...a };
    const abw = { ...fern.aao.abw }; for (const [g, je] of Object.entries(eigen.aao.abw)) abw[g] = { ...abw[g], ...je };
    return pruefen({ geaendert: eigen.geaendert, einheiten: [...fern.einheiten, ...eigen.einheiten], fahrzeuge: [...eigen.fahrzeuge, ...fern.fahrzeuge], lehrgaenge: l,
      aao: { grund: { ...fern.aao.grund, ...eigen.aao.grund }, abw } }); };

  // ---------------------------------------------------------------- AAO (Alarm- und Ausrückeordnung)
  // Grund-AAO: je Alarmstichwort eine Fahrzeugliste für den ganzen Kreis. Abweichungen (+/−) je Teilbereich ('tb:West') und je VG
  // ('vg:071415007'), die VG gilt nach ihrem Teilbereich. Ein Unterstichwort ohne eigenen Eintrag (null) folgt der Grundstufe seiner Gruppe.
  // Gebiet einer Teileinheit: Teilbereich und VG (Schlüssel aus gebiete.js); ohne Eintrag gilt die Vorgabe nach dem Namen (Nutzer, 04.12.2026).
  const gruppeVon = s => { const g = /^G\d/.exec(s); return g ? g[0] + ' Grundstufe' : s; };
  const nimm = (o, s) => (o && (o[s] != null ? o[s] : o[gruppeVon(s)])) || null;
  const gebietVon = e => { const v = GEBIET_VORGABE[e.name] || ['', '']; return { tb: e.tb ?? v[0], vg: e.vg ?? v[1] }; };
  // Einsatzort-VG → zuständige Teileinheit(en) und Teilbereich
  const zustaendig = (stamm, vg) => { const e = vg ? stamm.einheiten.filter(x => gebietVon(x).vg === vg) : []; return { vg: vg || '', einheiten: e.map(x => x.id), tb: e.length ? gebietVon(e[0]).tb : '' }; };
  const kette = (stamm, gebiet) => !gebiet ? [] : gebiet.startsWith('tb:') ? [gebiet] : [...(zustaendig(stamm, gebiet.slice(3)).tb ? ['tb:' + zustaendig(stamm, gebiet.slice(3)).tb] : []), gebiet];
  const wirkt = (stamm, s, gs) => { const l = new Set(nimm(stamm.aao.grund, s) || []);
    for (const g of gs) { const d = nimm(stamm.aao.abw[g], s); if (d) { d.plus.forEach(x => l.add(x)); d.minus.forEach(x => l.delete(x)); } }
    return stamm.fahrzeuge.filter(f => l.has(f.id)).map(f => f.id); };
  // Alarmierte Fahrzeuge für Stichwort und Gebiet ('' ganzer Kreis, 'tb:…', 'vg:…')
  const wirksam = (stamm, s, gebiet) => wirkt(stamm, s, kette(stamm, gebiet));
  const alarmiert = (stamm, s, vg) => ({ ...zustaendig(stamm, vg), fahrzeuge: s ? wirksam(stamm, s, vg ? 'vg:' + vg : '') : [] });
  // Editor: gewünschte Liste für Stichwort und Gebiet → neue AAO. Gleich der übergeordneten Ebene → null (folgt ihr wieder);
  // weicht dort die Gruppe ab, bleibt für das Unterstichwort ein leerer Eintrag stehen.
  function aaoSetzen(stamm, gebiet, s, liste) {
    const a = stamm.aao, d = stamm.fahrzeuge.filter(f => liste.includes(f.id)).map(f => f.id), gr = gruppeVon(s), gleich = (x, y) => x.length === y.length && x.every(i => y.includes(i));
    if (!gebiet) return { ...a, grund: { ...a.grund, [s]: s !== gr && gleich(d, nimm(a.grund, gr) || []) ? null : d } };
    const oben = wirkt(stamm, s, kette(stamm, gebiet).slice(0, -1)), plus = d.filter(x => !oben.includes(x)), minus = oben.filter(x => !d.includes(x)), je = { ...a.abw[gebiet] };
    je[s] = plus.length || minus.length || (s !== gr && je[gr]) ? { plus, minus } : null;
    return { ...a, abw: { ...a.abw, [gebiet]: je } };
  }
  // Weicht das Gebiet beim Stichwort selbst ab? (für die Markierung im Editor)
  const weichtAb = (stamm, gebiet, s) => !!(gebiet ? stamm.aao.abw[gebiet] && stamm.aao.abw[gebiet][s] : stamm.aao.grund[s]);
  // Vorlage → Einsatzmittel im laufenden Einsatz (Kopie: spätere Änderungen an der Vorlage ändern den Einsatz nicht).
  // Die Stärke der Vorlage ist die Maximalbesatzung (0 = keine Obergrenze); im Einsatz startet die Stärke bei null und wird eingetragen.
  const fuerEinsatz = (f, stamm, jetzt) => ({ id: f.id, einheit: f.einheit, einheitName: ((stamm.einheiten.find(e => e.id === f.einheit)) || {}).name || '', rufname: f.rufname, bezeichnung: f.bezeichnung, bild: f.bild, schnitt: f.schnitt,
    staerke: { f: 0, u: 0, m: 0 }, agt: 0, csa: 0, max: ['f', 'u', 'm'].reduce((a, x) => a + zahl((f.staerke || {})[x]), 0), personal: [], auftrag: '', abschnitt: '', seit: jetzt });
  // Abschnittsleitung ohne Fahrzeug (Abschnittsleiter, Führungsassistent …): zählt wie ein Einsatzmittel und steht fest in der Abschnittsleitung
  const LEITUNG = 'abschnittsleitung';
  const leitungNeu = jetzt => ({ id: LEITUNG, einheit: LEITUNG, einheitName: 'Abschnittsleitung', rufname: 'Abschnittsleitung', bezeichnung: 'ohne Fahrzeug', bild: '',
    staerke: { f: 0, u: 0, m: 0 }, agt: 0, csa: 0, max: 0, personal: [], auftrag: '', abschnitt: 'leitung', seit: jetzt });
  // Stärke je Teileinheit, in der Reihenfolge der Stammdaten, die Abschnittsleitung zuerst; nur Einheiten mit Fahrzeugen im Einsatz
  const jeEinheit = (mittel, stamm) => {
    const ids = [LEITUNG, ...stamm.einheiten.map(e => e.id), ...mittel.map(m => m.einheit)].filter((id, i, a) => a.indexOf(id) === i);
    return ids.map(id => { const liste = mittel.filter(m => m.einheit === id); return { id, name: (liste[0] && liste[0].einheitName) || (stamm.einheiten.find(e => e.id === id) || {}).name || id, mittel: liste, staerke: summe(liste) }; }).filter(e => e.mittel.length);
  };

  // Abschnittsbildung: Kopf ist der Abschnittsleiter Gefahrstoffe, die Unterabschnitte legt die Führung im Einsatz selbst an und benennt sie
  const leererAbschnitt = (id, name) => ({ id, name, leiter: '', rufname: '', kanal: '', auftrag: '' });
  const gliederungNeu = () => ({ leiter: { name: '', rufname: '', kanal: '' }, uea: [] });
  // abschnitt '' oder unbekannt = Pool, 'leitung' = Abschnittsleitung
  const imAbschnitt = (mittel, gliederung, id) => mittel.filter(m => id ? m.abschnitt === id : m.abschnitt !== 'leitung' && !gliederung.uea.some(a => a.id === m.abschnitt));

  // Spalten des Organigramms: bis „hoechst“ Abschnitte nebeneinander, sonst möglichst gleich volle Reihen
  const spalten = (n, hoechst) => n <= hoechst ? Math.max(1, n) : Math.ceil(n / Math.ceil(n / hoechst));

  // Zeichenhelfer der Blätter (SVG). mass(Text, Größe, fett) misst die Textbreite.
  function zeichner(mass = (t, px) => String(t).length * px * .56) {
    const xml = t => String(t).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), r = n => Math.round(n * 10) / 10;
    const kurz = (t, px, b, fett) => { let s = String(t || ''); if (mass(s, px, fett) <= b) return s; while (s && mass(s + '…', px, fett) > b) s = s.slice(0, -1); return s.trimEnd() + '…'; };
    const text = (x, y, t, px, mehr = '', fett = false) => t ? `<text x="${r(x)}" y="${r(y)}" font-size="${px}"${fett ? ' font-weight="700"' : ''}${mehr}>${t}</text>` : '';
    const ENDE = ' text-anchor="end"', MITTE = ' text-anchor="middle"', GRAU = ' fill="#444"';
    // Stärke, rechts an x: Zahl oben, Abkürzung darunter, beides innerhalb der hohen Klammer
    const spalteB = (n, q, px) => Math.max(mass(String(n), px * .75, true), mass(q, px * .58, true)) + 2, klammerB = (s, px) => 3 * px * .52 + spalteB(s.agt, 'AGT', px) + spalteB(s.csa, 'CSA', px);
    const st = (x, y, s, px, fett = true) => {
      const a = spalteB(s.agt, 'AGT', px), c = spalteB(s.csa, 'CSA', px), z = px * .52, hoch = (mx, t) => text(mx, y, t, r(px * 1.5), MITTE + GRAU), unter = (mx, n, q) => text(mx, y - px * .38, String(n), r(px * .75), MITTE, fett) + text(mx, y + px * .14, q, r(px * .58), MITTE, fett);
      return text(x - klammerB(s, px) - px * .3, y, `${s.f}/${s.u}/${s.m} // <tspan text-decoration="underline">${s.g}</tspan>`, px, ENDE, fett) + hoch(x - 2.5 * z - a - c, '(') + unter(x - 2 * z - c - a / 2, s.agt, 'AGT') + hoch(x - 1.5 * z - c, '/') + unter(x - z - c / 2, s.csa, 'CSA') + hoch(x - z / 2, ')');
    };
    return { mass, xml, r, kurz, text, ENDE, MITTE, GRAU, klammerB, st };
  }
  // Übersichtsplan (Organigramm) als SVG, A4 quer, vier Einheiten je Millimeter.
  // shortcut: immer eine Seite – sehr viele Fahrzeuge werden kleiner gedruckt, mehrere Seiten erst bei Bedarf
  const PLAN_B = 1188, PLAN_H = 840;
  function plan({ titel, unter, stand, gliederung: g, mittel, stamm, mass: messen }) {
    const { mass, xml, r, kurz, text, ENDE, MITTE, GRAU, klammerB, st } = zeichner(messen);
    const B = 288, KOPF = 72, Z = 30, GX = 18, GY = 44;
    const hoehe = k => KOPF + (k.auftrag ? 18 : 0) + Math.max(1, k.mittel.length) * Z + 8;
    // Kasten: gelbes Führungszeichen mit Nummer, rechts oben die Stärke, darunter die Fahrzeuge
    const kasten = (k, x, y, h) => {
      const b = B - 62, s = summe(k.mittel), ky = y + KOPF + (k.auftrag ? 18 : 0), strich = (x1, y1, x2, y2) => `<path d="M${r(x1)} ${r(y1)}L${r(x2)} ${r(y2)}" stroke="#555"/>`;
      return `<rect x="${r(x)}" y="${r(y)}" width="${B}" height="${r(h)}" fill="${k.pool ? '#f0f0f0' : '#fff'}" stroke="#333" stroke-width="1.5"${k.pool ? ' stroke-dasharray="6 4"' : ''}/>${k.pool ? '' : `<rect x="${r(x)}" y="${r(y)}" width="${B}" height="5" fill="#222"/>`}
<circle cx="${r(x + 29)}" cy="${r(y + 40)}" r="22" fill="${k.pool ? '#d9d9d9' : '#ffe600'}" stroke="#000" stroke-width="1.5"/>${text(x + 29, y + (k.nr ? 38 : 45), k.zeichen, k.nr ? 12 : 14, MITTE, true)}${text(x + 29, y + 53, k.nr || '', 13, MITTE, true)}
${st(x + B - 8, y + 23, s, 14)}${text(x + 58, y + 40, xml(kurz(k.name, 14, b, true)), 14, '', true)}${text(x + 58, y + 55, xml(kurz(k.leiter, 12, b)), 12)}${text(x + 58, y + 69, xml(kurz([k.rufname, k.kanal].filter(Boolean).join(' · '), 12, b)), 12, GRAU)}
${k.auftrag ? text(x + 8, y + 85, xml(kurz('Auftrag: ' + k.auftrag, 12, B - 16)), 12) : ''}${strich(x, ky + 4, x + B, ky + 4)}${strich(x + B - 128, ky + 4, x + B - 128, y + h)}${k.mittel.map((m, i) => {
        const my = ky + 4 + i * Z, n = m.rufname || m.bezeichnung, bez = m.rufname ? m.bezeichnung : '';
        return text(x + 8, my + (bez ? 14 : 19), xml(kurz(n, 12, B - 144, true)), 12, '', true) + text(x + 8, my + 26, xml(kurz(bez, 11, B - 144)), 11, GRAU) + st(x + B - 8, my + 19, staerkeVon(m), 12, false); }).join('')}`;
    };
    const kopf = { zeichen: 'EA', name: 'Abschnitt Gefahrstoffe', leiter: g.leiter.name, rufname: g.leiter.rufname, kanal: g.leiter.kanal, mittel: imAbschnitt(mittel, g, 'leitung') };
    const uea = g.uea.map((a, i) => ({ ...a, zeichen: 'UEA', nr: String(i + 1), mittel: imAbschnitt(mittel, g, a.id) }));
    const frei = imAbschnitt(mittel, g, ''), pool = frei.length ? { pool: true, zeichen: 'Pool', name: 'Nicht zugeordnet', mittel: frei } : null;
    const sp = spalten(uea.length, 4), reihen = Math.ceil(uea.length / sp), rand = reihen > 1 ? 20 : 0;
    const breite = Math.max(uea.length ? rand + sp * B + (sp - 1) * GX : B, pool ? 3 * B + 2 * 48 : B), mx = breite / 2;
    const x0 = (breite - (sp * B + (sp - 1) * GX)) / 2 + rand / 2, hk = hoehe(kopf), hp = pool ? hoehe(pool) : 0;
    let y = Math.max(hk, hp), linien = pool ? `M${mx + B / 2} ${Math.min(hk, hp) / 2}H${mx + B / 2 + 48}` : '', teile = kasten(kopf, mx - B / 2, 0, hk) + (pool ? kasten(pool, mx + B / 2 + 48, 0, hp) : ''), vorher = hk;
    for (let i = 0; i < reihen; i++) {
      const reihe = uea.slice(i * sp, (i + 1) * sp), h = Math.max(...reihe.map(hoehe)), bus = y + GY / 2, mitte = j => x0 + j * (B + GX) + B / 2, links = x0 - 16;
      y += GY;
      linien += i ? `M${links} ${r(vorher)}V${r(bus)}H${mitte(reihe.length - 1)}` : `M${mx} ${vorher}V${r(bus)}M${reihen > 1 ? links : Math.min(mitte(0), mx)} ${r(bus)}H${Math.max(mitte(reihe.length - 1), mx)}`;
      reihe.forEach((k, j) => { linien += `M${mitte(j)} ${r(bus)}V${r(y)}`; teile += kasten(k, mitte(j) - B / 2, y, h); });
      vorher = bus; y += h;
    }
    const m = Math.min((PLAN_B - 48) / breite, 660 / y, 1.3), gesamt = jeEinheit(mittel, stamm);
    let fx = 32;
    const fuss = gesamt.map(e => { const n = kurz(e.name, 13, 160), s = e.staerke, b = mass(n + ` ${s.f}/${s.u}/${s.m} // ${s.g}`, 13, true) + klammerB(s, 13) + 10, x = fx; fx += b + 18; return fx > 820 ? '' : text(x, PLAN_H - 24, xml(n), 13) + st(x + b, PLAN_H - 24, s, 13); }).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${PLAN_B} ${PLAN_H}" width="${PLAN_B}" height="${PLAN_H}" font-family="Helvetica, Arial, sans-serif"><rect width="100%" height="100%" fill="#fff"/>
${text(32, 40, 'Einsatzübersicht', 14, GRAU)}${text(32, 70, xml(kurz(titel, 26, 700, true)), 26, '', true)}${text(32, 92, xml(kurz(unter, 14, 700)), 14)}
${text(PLAN_B - 32, 40, 'Gefahrstoffzug gesamt', 14, ENDE + GRAU)}${st(PLAN_B - 32, 71, summe(mittel), 24)}${text(PLAN_B - 32, 92, xml(stand), 14, ENDE)}<path d="M32 104H${PLAN_B - 32}" stroke="#333" stroke-width="1.5"/>
<g transform="translate(${r((PLAN_B - breite * m) / 2)} 122) scale(${Math.round(m * 1000) / 1000})"><path d="${linien}" fill="none" stroke="#555" stroke-width="2.5"/>${teile}</g>
${fuss}${text(PLAN_B - 32, PLAN_H - 24, 'Zugführer/Gruppenführer/Mannschaft // Gesamt', 12, ENDE + GRAU)}</svg>`;
  }
  // Besatzungsliste als SVG, A4 hoch: je Fahrzeug (nach Teileinheit) die Stärke, darunter Funktion und Name – ohne Tauglichkeit
  // shortcut: immer eine Seite – lange Listen werden kleiner gedruckt, mehrere Seiten erst bei Bedarf
  const LISTE_B = 840, LISTE_H = 1188;
  function besatzung({ titel, unter, stand, mittel, stamm, mass: messen }) {
    const { xml, r, kurz, text, ENDE, GRAU, st } = zeichner(messen);
    const B = LISTE_B - 64, Z = 26, KOPF = 36;
    let y = 22, teile = text(10, 14, 'Funktion', 11, GRAU) + text(330, 14, 'Name, Vorname', 11, GRAU);
    for (const m of jeEinheit(mittel, stamm).flatMap(e => e.mittel)) {
      const l = reihe(m.personal || []), fehlt = staerkeVon(m).g - l.length, rest = !l.length ? 'Besatzung nicht namentlich erfasst' : fehlt > 0 ? `${fehlt} nicht namentlich erfasst` : '';
      const bez = [m.rufname ? m.bezeichnung : '', m.einheitName].filter(Boolean).join(' · ');
      teile += `<rect x="0" y="${r(y)}" width="${B}" height="${KOPF}" fill="#e8e8e8"/>${text(10, y + 24, xml(kurz(m.rufname || m.bezeichnung, 16, 300, true)), 16, '', true)}${text(330, y + 23, xml(kurz(bez, 12, 220)), 12, GRAU)}${st(B - 10, y + 23, staerkeVon(m), 14)}`;
      y += KOPF;
      teile += l.map((p, i) => { const [, fn, kz] = funktion(p.funktion), zy = y + i * Z;
        return text(10, zy + 18, xml(kz), 13, '', true) + text(62, zy + 18, xml(kurz(fn, 13, 260)), 13) + text(330, zy + 18, xml(kurz(`${p.name}, ${p.vorname}`, 13, B - 340)), 13) + `<path d="M0 ${r(zy + Z)}H${B}" stroke="#ccc"/>`; }).join('')
        + (rest ? text(10, y + l.length * Z + 18, rest, 12, GRAU) : '');
      y += (l.length + (rest ? 1 : 0)) * Z + 16;
    }
    if (!mittel.length) teile += text(10, y + 18, 'Noch keine Fahrzeuge im Einsatz.', 13, GRAU);
    const faktor = Math.min(1, (LISTE_H - 122 - 56) / y);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${LISTE_B} ${LISTE_H}" width="${LISTE_B}" height="${LISTE_H}" font-family="Helvetica, Arial, sans-serif"><rect width="100%" height="100%" fill="#fff"/>
${text(32, 40, 'Besatzungsliste', 14, GRAU)}${text(32, 70, xml(kurz(titel, 26, 470, true)), 26, '', true)}${text(32, 92, xml(kurz(unter, 14, 470)), 14)}
${text(LISTE_B - 32, 40, 'Gefahrstoffzug gesamt', 14, ENDE + GRAU)}${st(LISTE_B - 32, 71, summe(mittel), 24)}${text(LISTE_B - 32, 92, xml(stand), 14, ENDE)}<path d="M32 104H${LISTE_B - 32}" stroke="#333" stroke-width="1.5"/>
<g transform="translate(32 122) scale(${Math.round(faktor * 1000) / 1000})">${teile}</g>
${text(32, LISTE_H - 24, 'Stärke: Zugführer/Gruppenführer/Mannschaft // Gesamt', 12, GRAU)}</svg>`;
  }
  // PDF: je Seite ein JPEG [jpeg, Breite, Höhe], A4 quer oder hoch wie das Bild, ganz vom JPEG bedeckt
  // shortcut: der Text im PDF ist Bild (nicht durchsuchbar); Schrift einbetten erst bei Bedarf
  function pdf(seiten) {
    const teile = [], stellen = []; let n = 0;
    const raus = x => { const d = typeof x === 'string' ? Uint8Array.from(x, c => c.charCodeAt(0)) : x; teile.push(d); n += d.length; };
    const objekt = (...x) => { stellen.push(n); raus(`${stellen.length} 0 obj\n`); x.forEach(raus); raus('\nendobj\n'); };
    raus('%PDF-1.4\n');
    objekt('<</Type/Catalog/Pages 2 0 R>>');
    objekt(`<</Type/Pages/Kids[${seiten.map((_, i) => `${3 + 3 * i} 0 R`).join(' ')}]/Count ${seiten.length}>>`);
    seiten.forEach(([jpeg, b, h], i) => {
      const [pb, ph] = b > h ? [842, 595] : [595, 842], inhalt = `q ${pb} 0 0 ${ph} 0 0 cm /B Do Q`, o = 3 + 3 * i;
      objekt(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${pb} ${ph}]/Resources<</XObject<</B ${o + 1} 0 R>>>>/Contents ${o + 2} 0 R>>`);
      objekt(`<</Type/XObject/Subtype/Image/Width ${b}/Height ${h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpeg.length}>>\nstream\n`, jpeg, '\nendstream');
      objekt(`<</Length ${inhalt.length}>>\nstream\n${inhalt}\nendstream`);
    });
    const x = n;
    raus(`xref\n0 ${stellen.length + 1}\n0000000000 65535 f \n${stellen.map(s => String(s).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${stellen.length + 1}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF\n`);
    const aus = new Uint8Array(n); let p = 0;
    for (const t of teile) { aus.set(t, p); p += t.length; }
    return aus;
  }

  return { FORMAT, HEIMAT, LEITUNG, FUNKTIONEN, RAHMEN, ZMIN, ZMAX, GANZ, schnitt, schnittZoom, schnittHalten, schnittFuellen, funktion, rang, zahl, text, istBild, staerkeVon, reihe, summe, staerkeText, personen, lehrgaengeVon, eignungAL, eignungGF, erlaubt, hinweis, funktionVorschlag, zuteilen, pruefen, verbinden, fuerEinsatz, jeEinheit,
    STICHWORTE, TEILBEREICHE, gruppeVon, gebietVon, zustaendig, wirksam, alarmiert, aaoSetzen, weichtAb,
    leitungNeu, leererAbschnitt, gliederungNeu, imAbschnitt, spalten, plan, besatzung, pdf };
});
