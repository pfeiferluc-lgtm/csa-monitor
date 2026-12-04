// Einsatz-Dokumentation (Programm und Web-App), läuft nach einsatz.js:
//   #doku          Einsatz beginnen: Stichwort, Ort, Einsatztagebuch mit Uhrzeit, Messwerte (X-am 5000: Ex, O2, CO, CO2), geöffnete
//                  Stoffe (automatisch), Wind; Einsatz beenden → Bericht
//   #bericht/<id>  Bericht zum Drucken bzw. als PDF (heller Grund, Logo mit schwarzer Schrift), Ablage in der Dropbox
//                  (Einsatz/Einsatzberichte/<Datum Stichwort>/bericht.json und bericht.html)
// Der laufende Einsatz liegt im Gerät (localStorage) und übersteht Neustart und Funkloch; abgeschlossene Berichte im Gerätespeicher.
'use strict';
(() => {
  const E = window.GSZEinsatz, B = window.GSZBestaendigkeit, SP = window.GSZSpeicher;
  if (!E || !window.GSZ) return;
  const { esc, meldung, I } = E, K = window.GSZMittelKern;
  const AKTIV = 'gsz-einsatz-aktiv';
  const p2 = n => String(n).padStart(2, '0');
  const uhr = t => { const d = new Date(t); return isNaN(d) ? '' : `${p2(d.getHours())}:${p2(d.getMinutes())}`; };
  const datum = t => { const d = new Date(t); return isNaN(d) ? '' : `${p2(d.getDate())}.${p2(d.getMonth() + 1)}.${d.getFullYear()}`; };
  const dauer = ms => { const s = Math.max(0, Math.floor(ms / 1000)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = s % 60;
    return (h ? h + ':' + p2(m) : String(m)) + ':' + p2(x); };
  const minuten = ms => Math.max(0, Math.round(ms / 60000));
  const neueId = () => new Date().toISOString().replace(/[-:T]/g, '').slice(0, 12) + '-' + Math.random().toString(36).slice(2, 6);
  const zahl = v => { const z = Number(String(v ?? '').replace(',', '.').trim()); return String(v ?? '').trim() !== '' && Number.isFinite(z) ? z : null; };

  // ---------------------------------------------------------------- Zustand
  let ein = null;
  try { ein = JSON.parse(localStorage.getItem(AKTIV) || 'null'); } catch { ein = null; }
  if (ein) { ein.mittel = ein.mittel || []; ein.abschnitte = ein.abschnitte || K.gliederungNeu(); }      // Einsatz aus der Zeit vor 2.19.0
  function sichern() {
    try { if (ein) localStorage.setItem(AKTIV, JSON.stringify(ein)); else localStorage.removeItem(AKTIV); }
    catch { meldung('Der Einsatz konnte nicht gespeichert werden – Gerätespeicher voll oder gesperrt. Einträge zusätzlich auf Papier festhalten.', 0); }
    document.dispatchEvent(new Event('gsz-einsatz'));      // Band, Lagebild, Zeitachse
  }
  const aktiv = () => !!(ein && !ein.ende);
  // die Zeit ist zugleich der Schlüssel zum Korrigieren und Streichen – deshalb je Eintrag eindeutig
  function eintragen(text, art = 'notiz') { if (!ein) return; let zeit = Date.now(); while (ein.tagebuch.some(t => t.zeit === zeit)) zeit++; ein.tagebuch.unshift({ zeit, text: String(text).trim(), art }); sichern(); }
  // Dokumentenecht (2.18.0): Nichts verschwindet. Ein Eintrag oder eine Messung behält ihre erste Fassung; „korr“ sind die Korrekturen mit eigener
  // Uhrzeit, „weg“ die Uhrzeit des Streichens. Gültig ist die letzte Fassung, alle früheren stehen durchgestrichen darüber.
  const fassungen = x => [x, ...(x.korr || [])].map((f, i, a) => ({ f, gestrichen: !!x.weg || i < a.length - 1, korrektur: i > 0 }));
  const gueltig = x => x.weg ? null : fassungen(x).pop().f;
  function korrigieren(x, neu) { x.korr = [...(x.korr || []), { ...neu, zeit: Date.now() }]; sichern(); }
  function streichen(x) { x.weg = Date.now(); sichern(); }

  // ---------------------------------------------------------------- Stile
  const stil = document.createElement('style');
  stil.textContent = `
  .eb-chip { display: inline-flex; align-items: center; gap: .45rem; padding: .35rem .7rem; border-radius: var(--radius-s); background: var(--crit); color: #fff;
    font-weight: 700; font-size: var(--schrift-s); text-decoration: none; box-shadow: var(--schatten); }
  .eb-chip i { width: .55rem; height: .55rem; border-radius: 50%; background: #fff; }
  .eb-start { display: flex; flex-wrap: wrap; gap: .6rem; align-items: center; justify-content: space-between; }
  .eb-start b { font-size: var(--schrift-m); } .eb-start .ez-klein { flex-basis: 100%; }
  .eb-feld { display: flex; flex-direction: column; gap: .25rem; font-size: var(--schrift-xs); color: var(--ink2); font-weight: 600; }
  .eb-feld input, .eb-feld select, .eb-feld textarea { font: inherit; font-size: 16px; font-weight: 400; padding: .55rem .65rem; border-radius: var(--radius-m);
    border: 1px solid var(--rand); background: var(--surface2); color: var(--ink); width: 100%; box-sizing: border-box; }
  :root.gross .eb-feld input, :root.gross .eb-feld select, :root.gross .eb-feld textarea { font-size: 19px; }
  .eb-raster { display: grid; grid-template-columns: repeat(auto-fit, minmax(7.5rem, 1fr)); gap: .55rem; }
  .eb-zeile { display: flex; gap: .5rem; flex-wrap: wrap; align-items: flex-end; }
  .eb-zeile > .eb-feld { flex: 1 1 12rem; }
  .eb-schnell { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .5rem; }
  .eb-schnell button { font: inherit; font-weight: 600; text-align: left; hyphens: auto; -webkit-hyphens: auto; line-height: 1.25; min-height: 60px; padding: .5rem .75rem; border-radius: var(--radius-m);
    border: 1px solid var(--rand); background: var(--surface2); color: var(--ink); cursor: pointer; }
  /* Zeitachse: neueste oben, Linie mit Marke je Eintrag (Kreis, Wind und System als Quadrat, Auffälliges als Raute) */
  .eb-achse { list-style: none; margin: 0; padding: 0; }
  .eb-achse > li { position: relative; display: grid; grid-template-columns: 3.4rem 1.2rem minmax(0, 1fr) auto; column-gap: .5rem; align-items: start; padding: .55rem 0; }
  .eb-achse > li + li { border-top: 1px solid var(--line); }
  .eb-achse > li::before { content: ""; position: absolute; left: calc(3.9rem + .6rem - 1px); top: 0; bottom: -1px; width: 2px; background: var(--line); }
  .eb-achse > li:first-child::before { top: 1rem; } .eb-achse > li:last-child::before { bottom: auto; height: 1rem; }
  .eb-achse .zeit { font-weight: 700; font-variant-numeric: tabular-nums; line-height: 1.4; }
  .eb-achse .marke { position: relative; padding: 0; width: .75rem; height: .75rem; margin: .3rem auto 0; border-radius: 50%; background: var(--rand-stark); box-shadow: 0 0 0 3px var(--surface); }
  .eb-achse .marke.system { border-radius: 2px; background: var(--akzent); }
  .eb-achse .marke.krit { border-radius: 2px; background: var(--crit); transform: rotate(45deg); }
  .eb-achse .inhalt { margin: 0; padding: 0; min-width: 0; line-height: 1.4; overflow-wrap: anywhere; }
  .eb-achse .inhalt > div + div { margin-top: .2rem; }
  .eb-achse .eb-wert { display: block; color: inherit; text-decoration: none; }
  .eb-achse .korr { padding-left: .6rem; border-left: 2px solid var(--akzent); }
  .eb-achse small, .eb-liste small { display: block; color: var(--muted); font-size: var(--schrift-xs); }
  .eb-achse del, .eb-liste del, .eb-papier del { color: var(--muted); text-decoration-thickness: 1.5px; }
  .eb-papier del { color: #555; }
  .eb-achse .aendern { min-width: 44px; min-height: 44px; margin: -.55rem 0; border: 0; background: transparent; color: var(--muted); cursor: pointer; display: grid; place-items: center; border-radius: var(--radius-m); }
  .eb-achse .aendern svg { width: 1.15rem; height: 1.15rem; }
  .eb-korr { grid-column: 1 / -1; display: flex; flex-direction: column; gap: .5rem; margin-top: .4rem; padding: .6rem; background: var(--surface2); border-radius: var(--radius-m); position: relative; }
  .eb-korr .knoepfe { display: grid; grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr)); gap: .5rem; }
  .eb-leer > h2 { align-self: stretch; } .eb-leer { display: flex; flex-direction: column; gap: .6rem; align-items: flex-start; color: var(--muted); }
  .eb-liste { list-style: none; margin: .6rem 0 0; padding: 0; display: flex; flex-direction: column; gap: .35rem; }
  .eb-liste li { display: grid; grid-template-columns: 3.2rem 1fr auto; gap: .5rem; align-items: baseline; font-size: var(--schrift-s); line-height: 1.35;
    padding: .4rem .5rem; border-radius: var(--radius-m); background: var(--surface2); }
  .eb-liste a { color: var(--akzent); }
  .eb-liste li b.zeit { font-variant-numeric: tabular-nums; color: var(--akzent); }
  .eb-liste li button { border: 0; background: transparent; color: var(--muted); cursor: pointer; font-size: var(--schrift-m); }
  .eb-mess { display: flex; gap: .35rem; flex-wrap: wrap; }
  .eb-mess span { border-radius: var(--radius-m); padding: 0 .35rem; background: var(--surface); border: 1px solid var(--line); font-variant-numeric: tabular-nums; }
  .eb-mess span.warn { background: var(--crit-t); border-color: var(--crit); color: var(--crit); font-weight: 700; }
  /* Reiter des laufenden Einsatzes: bündig unter der Kopfleiste, darunter der übliche Abstand */
  :root .ez.mit-leiste.eb-seite { gap: .8rem; } .eb-seite > .ez-leiste { margin-top: -.8rem; }
  /* Bericht: wie Papier (auch im dunklen Modus), beim Drucken nur der Bericht */
  .eb-papier { background: #fff; color: #111; border-radius: var(--radius-l); padding: 1.4rem 1.5rem; box-shadow: var(--schatten); font-size: 14px; line-height: 1.45; }
  #berichtansicht .eb-papier h1, .eb-papier h1 { font-size: var(--schrift-xl); margin: 0; color: #111; text-transform: none; letter-spacing: 0; }
  #berichtansicht .eb-papier h2, .eb-papier h2 { font-size: var(--schrift-m); margin: 1.6rem 0 .45rem; padding: .3rem .6rem; background: #f0f0f0; border-left: 4px solid #c8102e; border-bottom: 0; color: #111; text-transform: none; letter-spacing: 0; }
  .eb-papier table { width: 100%; border-collapse: collapse; font-size: 12.5px; } .eb-papier td, .eb-papier th { border-bottom: 1px solid #ccc; padding: .25rem .35rem; text-align: left; vertical-align: top; }
  .eb-papier .kopf { display: flex; justify-content: space-between; gap: 1rem; align-items: center; border-bottom: 3px solid #c8102e; padding-bottom: .6rem; }
  .eb-papier .kopf img { height: 64px; width: auto; }
  .eb-papier .klein { color: #555; font-size: 11.5px; } .eb-papier .warn { color: #b00020; font-weight: 700; }
  @media print {
    body[data-ansicht="bericht"] > :not(#berichtansicht), #berichtansicht > :not(.eb-papier) { display: none !important; }
    #berichtansicht { padding: 0 !important; background: #fff !important; } .eb-papier { box-shadow: none; padding: 0; border-radius: 0; }
    .eb-papier h2 { break-after: avoid; } .eb-papier tr, .eb-papier .kopf { break-inside: avoid; }
    @page { margin: 14mm; }
  }`;
  document.head.appendChild(stil);

  // ---------------------------------------------------------------- Stoffe des Einsatzes automatisch merken (#stoff/<zvg>)
  // einsatz.js meldet jede angezeigte Stoffseite (Ereignis gsz-stoff)
  document.addEventListener('gsz-stoff', e => {
    const { zvg, stoff: s } = e.detail || {};
    if (!zvg || !s || !aktiv()) return;
    const eintrag = { zvg: String(zvg), name: E.nameSchoen(s.name), un: (s.transport && s.transport.un) || '', kemler: (s.transport && s.transport.kemler) || '', zeit: Date.now() };
    if (ein.stoffe.some(x => x.zvg === eintrag.zvg)) return;
    ein.stoffe.push(eintrag);
    eintragen(`Stoff geöffnet: ${eintrag.name}${eintrag.un ? ' (UN ' + eintrag.un + ')' : ''}`, 'stoff');
    chipZeigen();
  });

  // ---------------------------------------------------------------- Messwerte (X-am 5000: Ex, O2, CO, CO2)
  const KANAL = [
    { id: 'ex', name: 'Ex', einheit: '% UEG', auff: v => v >= 10, text: 'ab 10 % UEG' },
    { id: 'o2', name: 'O₂', einheit: 'Vol.-%', auff: v => v < 19 || v > 23, text: 'unter 19 bzw. über 23 Vol.-%' },
    { id: 'co', name: 'CO', einheit: 'ppm', auff: v => v > 30, text: 'über 30 ppm (AGW)' },
    { id: 'co2', name: 'CO₂', einheit: 'Vol.-%', auff: v => v > 0.5, text: 'über 0,5 Vol.-% (AGW)' },
  ];
  const messText = m => KANAL.filter(k => m.werte[k.id] !== null && m.werte[k.id] !== undefined)
    .map(k => `<span class="${k.auff(m.werte[k.id]) ? 'warn' : ''}" title="${k.auff(m.werte[k.id]) ? 'auffällig: ' + k.text : ''}">${k.name} ${String(m.werte[k.id]).replace('.', ',')} ${k.einheit}</span>`).join('') +
    (m.extra ? `<span>${esc(m.extra)}</span>` : '');

  // ---------------------------------------------------------------- Anzeige „Einsatz läuft“ (Einsatz-Seite, Kopf)
  function chipZeigen() {
    for (const el of document.querySelectorAll('[data-eb-chip]')) {
      el.innerHTML = aktiv() ? `<a class="eb-chip" href="#doku"><i></i>Einsatz seit ${uhr(ein.beginn)}${ein.stichwort ? ' · ' + esc(ein.stichwort) : ''}</a>` : '';
    }
    const k = document.getElementById('eb-start-karte');
    if (k) k.innerHTML = startKarteInhalt();
  }
  // Statuskarte wie in den Einsatzprogrammen: Titel, Stichwort, Zeitzeile (Beginn · Dauer · Einträge), große Knöpfe
  function startKarteInhalt() {
    if (aktiv()) {
      const min = minuten(Date.now() - ein.beginn), h = Math.floor(min / 60);
      return `<div class="eb-status laeuft"><div class="eb-titel">Einsatz läuft</div>${ein.stichwort ? `<div class="eb-stichwort">${esc(ein.stichwort)}${ein.ort ? ' · ' + esc(ein.ort) : ''}</div>` : ''}
        <div class="eb-zeiten"><div><small>Einsatzbeginn</small><b>${uhr(ein.beginn)}</b><span>${datum(ein.beginn)}</span></div>
          <div><small>Dauer</small><b>${h}:${p2(min % 60)}</b><span>Std:Min</span></div>
          <div><small>Einträge</small><b>${ein.tagebuch.length}</b><span>${ein.messungen.length} Messung${ein.messungen.length === 1 ? '' : 'en'} · ${ein.stoffe.length} Stoff${ein.stoffe.length === 1 ? '' : 'e'}</span></div></div>
        <div class="eb-knoepfe"><a class="knopf primaer" href="#doku">${I.blatt}Einsatztagebuch</a><a class="knopf" href="#lagekarte">Lagekarte</a></div></div>`;
    }
    return `<div class="eb-status"><div class="eb-titel">Kein laufender Einsatz</div>
      <div class="ez-klein">Einsatz beginnen: Tagebuch mit Uhrzeit, Messwerte, Stoffe und Wind – am Ende als Bericht (PDF) und in der Dropbox.</div>
      <div class="eb-knoepfe"><a class="knopf primaer" href="#doku">${I.plus}Einsatz beginnen</a></div></div>`;
  }
  // Karte auf der Einsatz-Seite (vor „Lage“), Chip im Kopf
  function einsatzSeiteErgaenzen() {
    const e = document.getElementById('einsatz');
    if (!e) return;
    if (!e.querySelector('#eb-start-karte')) {
      const ziel = e.querySelector('#lg-start') || e.querySelector('#ez-letzte-bereich');
      const k = document.createElement('section');
      k.className = 'kachel ez-karte'; k.id = 'eb-start-karte';
      if (ziel) ziel.before(k); else e.appendChild(k);
    }
    const kopf = e.querySelector('.ez-kopf .ez-titel');
    if (kopf && !kopf.querySelector('[data-eb-chip]')) kopf.insertAdjacentHTML('beforeend', '<div data-eb-chip style="margin-top:.3rem"></div>');
    chipZeigen();
  }
  addEventListener('hashchange', () => { if (/^#?einsatz$/.test(location.hash.replace(/^#/, '')) || location.hash === '#einsatz') setTimeout(einsatzSeiteErgaenzen, 0); });
  setInterval(() => { if (aktiv() && document.getElementById('eb-start-karte') && !document.hidden) chipZeigen(); }, 30000);

  // ---------------------------------------------------------------- Reiter des Einsatzes
  // Einsatzmittel starten immer im Fahrzeugpool GSZ; markiert bleibt der Reiter auf beiden Unterseiten
  const REITER = [['doku', 'Tagebuch'], ['mittel', 'Einsatzmittel', 'pool'], ['abschnitte', 'Abschnitte'], ['trupps', 'Trupps']];
  // direkt nach dem Kopf in die Ansicht hängen
  function reiter(wurzel, hier) {
    wurzel.classList.add('mit-leiste', 'eb-seite');
    wurzel.insertAdjacentHTML('beforeend', `<nav class="ez-leiste" aria-label="Einsatz">${REITER.map(([id, t, ziel]) => `<a href="#${ziel || id}" data-ersetzen="1"${id === hier ? ' class="an" aria-current="page"' : ''}><span>${t}</span></a>`).join('')}</nav>`);
    const an = wurzel.querySelector('.ez-leiste .an'); if (an.scrollIntoView) an.parentNode.scrollLeft = an.offsetLeft - 60;
  }
  const keinEinsatz = () => '<section class="kachel ez-karte eb-leer"><div>Es läuft kein Einsatz.</div><a class="knopf primaer gross" href="#doku">Einsatz beginnen</a></section>';

  // ---------------------------------------------------------------- Ansicht #doku (Tagebuch)
  const dEl = E.ansichtElement('dokuansicht');
  const STIFT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4 20 1-4L16 5l3 3L8 19z"/><path d="m14 7 3 3"/></svg>';
  // Alarmstichworte Gefahrstoff (G1–G4) zur Auswahl statt Freitext; ein älteres freies Stichwort bleibt stehen
  const STICHWORTE = window.GSZMittelKern.STICHWORTE;
  const stichwortWahl = (wert = '') => `<select id="eb-stichwort"><option value="">Stichwort wählen</option>${STICHWORTE.map(([g, l]) => `<optgroup label="${g}">${l.map(s => `<option${s === wert ? ' selected' : ''}>${esc(s)}</option>`).join('')}</optgroup>`).join('')}${
    wert && !STICHWORTE.some(([, l]) => l.includes(wert)) ? `<option selected>${esc(wert)}</option>` : ''}</select>`;
  const SCHNELL = ['Erkundung abgeschlossen', 'Gefahrenbereich festgelegt', 'Absperrung steht', 'Dekon-Platz aufgebaut', 'Messung begonnen', 'Nachalarmierung', 'Lagemeldung an ELW', 'Stoff identifiziert'];
  let offen = null;          // Eintrag, dessen Korrekturfeld gerade offen ist
  const unterZeile = () => { const n = ein.tagebuch.length + ein.messungen.length; return `seit ${uhr(ein.beginn)} · ${n} ${n === 1 ? 'Eintrag' : 'Einträge'}`; };
  function dokuZeigen() {
    dEl.innerHTML = '';
    dEl.classList.toggle('laeuft', aktiv());
    dEl.appendChild(E.kopf({ titel: 'Tagebuch', unter: aktiv() ? unterZeile() : 'Einsatztagebuch und Berichte', eltern: 'start' }));
    reiter(dEl, 'doku');
    if (!aktiv()) {
      dEl.insertAdjacentHTML('beforeend', `<section class="kachel ez-karte"><h2>Einsatz beginnen</h2>
        <div class="eb-zeile"><label class="eb-feld">Alarmstichwort${stichwortWahl()}</label>
          <label class="eb-feld">Einsatzort<input id="eb-ort" placeholder="Straße, Ort" maxlength="160" autocomplete="off" value="${esc(window.GSZAnfahrt && GSZAnfahrt.ortText ? GSZAnfahrt.ortText() : '')}"></label></div>
        <div data-eb-ortvorschlag aria-live="polite"></div>
        <div class="ez-klein">Ab jetzt merkt sich die App jeden geöffneten Stoff mit Uhrzeit. Der Einsatz bleibt auch nach einem Neustart erhalten.</div></section>
        <section class="kachel ez-karte"><h2>Frühere Berichte</h2><div id="eb-alte"><div class="ez-leer">wird geladen …</div></div></section>
        <div class="gsz-fuss"><button type="button" class="knopf primaer" id="eb-beginnen">${I.plus}Einsatz jetzt beginnen</button></div>`);
      dEl.querySelector('#eb-beginnen').addEventListener('click', () => { beginnen(dEl.querySelector('#eb-stichwort').value.trim(), dEl.querySelector('#eb-ort').value.trim()); dokuZeigen(); });
      ortVorschlagen(dEl.querySelector('#eb-ort'), dEl.querySelector('[data-eb-ortvorschlag]'));
      alteZeigen(dEl.querySelector('#eb-alte'));
      return;
    }
    dEl.insertAdjacentHTML('beforeend', `
      <section class="kachel ez-karte" id="eb-eingabe"><h2>Eintrag</h2>
        <form id="eb-tb" class="eb-zeile"><label class="eb-feld">Eigener Eintrag<input id="eb-tb-text" placeholder="Lage, Maßnahme, Rückmeldung" maxlength="400" autocomplete="off" enterkeyhint="send"></label>
          <button class="knopf primaer" type="submit">Eintragen</button></form>
        <h3 class="eb-zwischen">Schnelleintrag</h3>
        <div class="eb-schnell">${SCHNELL.map(t => `<button type="button" data-schnell="${esc(t)}">${esc(t)}</button>`).join('')}</div></section>
      <section class="kachel ez-karte" id="eb-verlauf"><h2>Verlauf</h2><ul class="eb-achse" id="eb-tb-liste"></ul>
        <div class="ez-klein" style="margin-top:.6rem">Das Tagebuch ist dokumentenecht: Gestrichenes bleibt durchgestrichen stehen, die Korrektur steht direkt darunter.</div></section>
      <section class="kachel ez-karte" id="eb-daten"><h2>Einsatz</h2>
        <div class="eb-zeile"><label class="eb-feld">Alarmstichwort${stichwortWahl(ein.stichwort)}</label>
          <label class="eb-feld">Einsatzort<input id="eb-ort" value="${esc(ein.ort)}" maxlength="160" autocomplete="off"></label></div>
        <div class="lg-knoepfe" style="display:flex;gap:.5rem;flex-wrap:wrap;margin-top:.6rem"><button class="knopf" id="eb-wind">${I.wind}Wind festhalten</button></div>
        <div class="ez-klein" id="eb-wind-text" style="margin-top:.4rem">${ein.wind.length ? windZeile(ein.wind[ein.wind.length - 1]) : ''}</div></section>
      <section class="kachel ez-karte" id="eb-mess-karte"><h2>Messwerte</h2><ul class="eb-liste" id="eb-mess-liste"></ul>
        <div class="ez-aktionen" style="margin-top:.6rem"><a class="knopf" href="#messung/neu">${I.plus}Neue Messung</a></div></section>
      <section class="kachel ez-karte" id="eb-stoff-karte"><h2>Stoffe</h2><ul class="eb-liste" id="eb-stoffe"></ul>
        <div class="ez-klein" style="margin-top:.4rem">Jeder während des Einsatzes geöffnete Stoff kommt automatisch hierher.</div></section>
      <section class="kachel ez-karte" id="eb-ende-karte"><h2>Einsatz beenden</h2>
        <p class="ez-klein" style="margin-top:0">Danach entsteht der Bericht (Drucken bzw. PDF) und wird – mit Dropbox-Verbindung – unter Einsatz › Einsatzberichte abgelegt.</p>
        <button class="knopf" id="eb-ende">Einsatz beenden und Bericht erstellen</button></section>
      <div class="gsz-fuss"><button type="button" class="knopf primaer" id="eb-neu">Eintrag schreiben</button><a class="knopf" href="#messung/neu">Neue Messung</a></div>`);
    dEl.querySelector('#eb-neu').addEventListener('click', () => { const f = dEl.querySelector('#eb-tb-text'); f.focus(); f.scrollIntoView({ block: 'center' }); });
    const st = dEl.querySelector('#eb-stichwort'), ort = dEl.querySelector('#eb-ort');
    const feld = (el, name, wort) => el.addEventListener('change', () => { const neu = el.value.trim(), alt = ein[name]; if (neu === alt) return;
      ein[name] = neu; eintragen(`${wort} geändert: „${alt || '–'}“ → „${neu || '–'}“`, 'system'); });
    feld(st, 'stichwort', 'Stichwort'); feld(ort, 'ort', 'Einsatzort');
    dEl.querySelector('#eb-tb').addEventListener('submit', e => { e.preventDefault(); const f = dEl.querySelector('#eb-tb-text'); if (!f.value.trim()) return; eintragen(f.value); f.value = ''; });
    for (const b of dEl.querySelectorAll('[data-schnell]')) b.addEventListener('click', () => { eintragen(b.dataset.schnell); meldung('Eingetragen: ' + b.dataset.schnell, 2000); });
    dEl.querySelector('#eb-wind').addEventListener('click', async () => { await windMerken(true); const t = dEl.querySelector('#eb-wind-text'); if (t && ein) t.innerHTML = ein.wind.length ? windZeile(ein.wind[ein.wind.length - 1]) : 'Wind nicht abrufbar.'; });
    dEl.querySelector('#eb-ende').addEventListener('click', beenden);
    listenZeigen();
  }
  // Einsatzort: beim Tippen Adressen und Orte von Interesse (Firmen, Schulen …) aus der Anfahrt-Suche; Antippen übernimmt Name und Adresse
  // ins Feld und setzt die Einsatzstelle für Anfahrt und Lagekarte
  function ortVorschlagen(feld, box) {
    if (!window.GSZAnfahrt || !GSZAnfahrt.sucheBeleben) return;
    GSZAnfahrt.sucheBeleben(feld, box, t => {
      feld.value = t.name;
      GSZAnfahrt.zielUebernehmen(t);
      box.innerHTML = '<div class="ez-klein" style="margin-top:.45rem">Als Einsatzstelle auf der Karte gesetzt. Liegt sie woanders, in der <a href="#lagekarte">Lagekarte</a> die Stecknadel verschieben.</div>';
    });
  }
  function beginnen(stichwort = '', ort = '') {
    if (aktiv()) return;
    ein = { id: neueId(), beginn: Date.now(), stichwort, ort, tagebuch: [], messungen: [], stoffe: [], wind: [], trupps: [], gams: {}, mittel: [], abschnitte: K.gliederungNeu(), ende: null,
      grundlage: window.GSZLage && GSZLage.grundlage ? GSZLage.grundlage() : 'rlp' };
    eintragen('Einsatz begonnen' + (stichwort ? ': ' + stichwort : ''), 'system');
    windMerken();
    chipZeigen();
  }
  // Tagebuch und Messungen in einer Reihe, neueste zuerst
  const verlauf = b => [...b.tagebuch.map(t => ({ art: t.art, zeit: t.zeit, x: t })), ...b.messungen.map(m => ({ art: 'wert', zeit: m.zeit, x: m }))].sort((p, q) => q.zeit - p.zeit);
  const kritisch = m => KANAL.some(k => m.werte[k.id] !== null && m.werte[k.id] !== undefined && k.auff(m.werte[k.id]));
  // Darstellung einer Meldung mit allen Fassungen; inhalt(f): Inhalt einer Fassung (HTML)
  const fassungenHtml = (x, inhalt) => fassungen(x).map(({ f, gestrichen, korrektur }) =>
    `<div${korrektur ? ' class="korr"' : ''}>${gestrichen ? `<del>${inhalt(f)}</del>` : inhalt(f)}${korrektur ? `<small>Korrektur ${uhr(f.zeit)}</small>` : ''}</div>`).join('') +
    (x.weg ? `<small>gestrichen ${uhr(x.weg)}</small>` : '');
  const messInhalt = m => `<span class="eb-mess">${messText(m)}</span>${m.ort ? `<span class="ez-klein">${esc(m.ort)}</span>` : ''}`;
  const achseHtml = (b, { anzahl = Infinity, aendern = false } = {}) => verlauf(b).slice(0, anzahl).map(({ art, zeit, x }) => {
    const wert = art === 'wert', g = gueltig(x), krit = wert ? !!g && kritisch(g) : false;
    const inhalt = wert ? fassungenHtml(x, messInhalt) : fassungenHtml(x, f => esc(f.text));
    const knopf = aendern && !x.weg && art !== 'system' ? `<button type="button" class="aendern" data-aendern="${art === 'wert' ? 'm' : 't'}:${zeit}" aria-label="Eintrag ${uhr(zeit)} korrigieren oder streichen">${STIFT}</button>` : '<span></span>';
    const form = aendern && offen === x ? `<form class="eb-korr" data-korr="${art === 'wert' ? 'm' : 't'}:${zeit}">${wert ? '' : `<label class="eb-feld">Korrigierte Meldung<input maxlength="400" autocomplete="off" value="${esc(g.text)}"></label>`}
      <div class="knoepfe">${wert ? `<a class="knopf primaer" href="#messung/korr/${zeit}">Werte korrigieren</a>` : '<button class="knopf primaer" type="submit">Korrektur eintragen</button>'}
        <button class="knopf" type="button" data-streichen>Streichen</button><button class="knopf" type="button" data-zu>Abbrechen</button></div></form>` : '';
    return `<li><span class="zeit">${uhr(zeit)}</span><span class="marke${krit ? ' krit' : ['system', 'wind'].includes(art) ? ' system' : ''}" aria-hidden="true"></span>
      <div class="inhalt">${wert && !x.weg && !offen ? `<a class="eb-wert" href="#messung/zeigen/${zeit}">${inhalt}</a>` : inhalt}</div>${knopf}${form}</li>`; }).join('');
  function listenZeigen() {
    const tb = dEl.querySelector('#eb-tb-liste'), ml = dEl.querySelector('#eb-mess-liste'), sl = dEl.querySelector('#eb-stoffe');
    if (!tb || !ein) return;
    dEl.querySelector('.ez-titel > div').textContent = unterZeile();
    tb.innerHTML = achseHtml(ein, { aendern: true });
    ml.innerHTML = ein.messungen.map(m => `<li><b class="zeit">${uhr(m.zeit)}</b><span>${fassungenHtml(m, messInhalt)}</span><span></span></li>`).join('') || '<li><span></span><span class="ez-klein">noch keine</span></li>';
    sl.innerHTML = ein.stoffe.map(s => `<li><b class="zeit">${uhr(s.zeit)}</b><a href="#stoff/${esc(s.zvg)}">${esc(s.name)}${s.un ? ' · UN ' + esc(s.un) : ''}</a><span></span></li>`).join('') || '<li><span></span><span class="ez-klein">noch keine</span></li>';
    const feld = tb.querySelector('.eb-korr input'); if (feld) feld.focus();
  }
  const suchen = schluessel => { const [art, zeit] = schluessel.split(':'); return (art === 'm' ? ein.messungen : ein.tagebuch).find(x => String(x.zeit) === zeit); };
  dEl.addEventListener('click', e => {
    const auf = e.target.closest('[data-aendern]'), form = e.target.closest('[data-korr]');
    if (auf) { const x = suchen(auf.dataset.aendern); offen = offen === x ? null : x; listenZeigen(); }
    else if (form && e.target.closest('[data-zu]')) { offen = null; listenZeigen(); }
    else if (form && e.target.closest('[data-streichen]')) { const x = suchen(form.dataset.korr); offen = null; streichen(x); }
    else if (form && e.target.closest('a')) offen = null;
  });
  dEl.addEventListener('submit', e => {
    const form = e.target.closest('[data-korr]'); if (!form) return;
    e.preventDefault();
    const x = suchen(form.dataset.korr), text = form.querySelector('input').value.trim();
    offen = null;
    if (text && text !== gueltig(x).text) korrigieren(x, { text }); else listenZeigen();
  });
  // Neue Einträge (auch aus anderen Modulen) sofort zeigen; ein offenes Korrekturfeld bleibt stehen
  document.addEventListener('gsz-einsatz', () => { if (GSZ.aktuell.ansicht === 'doku' && aktiv() && !offen) listenZeigen(); });
  const windZeile = w => w ? `Wind ${uhr(w.zeit)}: aus ${esc(w.text)}${w.kmh !== null && w.kmh !== undefined ? `, ${Math.round(w.kmh)} km/h` : ''} (${esc(w.quelle)})` : '';
  async function windMerken(laut = false) {
    if (!ein || !window.GSZLage || !window.GSZGefahrgut) return;
    try {
      let man = null; try { man = JSON.parse(localStorage.getItem('gsz-wind-manuell') || 'null'); } catch { man = null; }
      const w = man && Date.now() - man.zeit < 6 * 3600 * 1000 ? { richtung: man.richtung, kmh: null, quelle: 'vor Ort bestimmt' } : await GSZLage.wind();
      const r = GSZGefahrgut.himmelsrichtung(w.richtung);
      ein.wind.push({ zeit: Date.now(), richtung: w.richtung, kmh: w.kmh ?? null, text: `${GSZGefahrgut.RICHTUNG_LANG[r] || r} (${Math.round(w.richtung)}°)`,
        quelle: w.quelle || (w.station ? 'DWD ' + w.station.name : 'DWD') });
      sichern();
      if (laut) eintragen('Wind festgehalten: aus ' + ein.wind[ein.wind.length - 1].text, 'system');
    } catch (e) { if (laut) meldung('Wind nicht abrufbar: ' + e.message, 5000); }
  }
  async function beenden() {
    if (!aktiv()) return;
    if (!(await endeFragen())) return;
    // erst den Bericht sichern, dann den laufenden Einsatz räumen – schlägt das Speichern fehl, läuft der Einsatz weiter
    const ende = Date.now(), bericht = { ...ein, ende, mittel: ein.mittel.map(m => ({ ...m, personal: m.personal.map(({ hinweis, ...p }) => p) })), tagebuch: [{ zeit: ende, text: 'Einsatz beendet', art: 'system' }, ...ein.tagebuch],
      // Röhrchen, eigene Messungen und Proben dieses Geräts seit Einsatzbeginn – liegen sonst nur im Gerät
      pruef: window.GSZMessenUI ? GSZMessenUI.bericht(ein.beginn) : [],
      proben: window.GSZProbenahme ? GSZProbenahme.proben().filter(p => p.zeit >= ein.beginn).map(({ nr, code, titel, ort, bemerkung, zeit, pin }) => ({ nr, code, titel, ort, bemerkung, zeit, pin })) : [],
      // Messprotokolle und Begleitscheine mit ihren Werten – kommen beim Ablegen als PDF neben den Bericht
      protokolle: window.GSZProtokolle ? GSZProtokolle.fuerBericht(ein.beginn) : [] };
    try { await SP.setze('meta', 'bericht:' + bericht.id, bericht); }
    catch (e) { meldung('Bericht nicht gespeichert (' + e.message + ') – der Einsatz läuft weiter.', 8000); return; }
    ein = null; sichern(); chipZeigen();
    GSZ.zeige('bericht/' + bericht.id);
    ablegen(bericht);
  }
  // Einsatz beenden als eigenes Fenster: was in den Bericht kommt, was noch offen ist; „Weiter im Einsatz“ zuerst
  function endeFragen() {
    const n = (x, einzahl, mehrzahl) => `${x} ${x === 1 ? einzahl : mehrzahl}`;
    const offene = window.GSZFuehrung ? GSZFuehrung.offenes(ein) : [];
    const d = document.createElement('dialog');
    d.className = 'gsz-ebene eb-fenster';
    const nMess = ein.messungen.length + (window.GSZMessenUI ? GSZMessenUI.bericht(ein.beginn).length : 0), nProben = window.GSZProbenahme ? GSZProbenahme.proben().filter(p => p.zeit >= ein.beginn).length : 0;
    d.innerHTML = `<h2>Einsatz beenden?</h2><p>${n(ein.tagebuch.length, 'Eintrag', 'Einträge')}, ${n(nMess, 'Messung', 'Messungen')}${nProben ? ', ' + n(nProben, 'Probe', 'Proben') : ''} und ${n(ein.stoffe.length, 'Stoff', 'Stoffe')} kommen in den Bericht.
      Danach sind keine Einträge mehr möglich.</p>${offene.length ? `<ul class="eb-offen">${offene.map(o => `<li><b>${esc(o.was)}</b> ${esc(o.text)}</li>`).join('')}</ul>` : ''}
      <div class="knoepfe"><button class="knopf primaer" value="weiter" autofocus>Weiter im Einsatz</button><button class="knopf" value="ende" id="eb-ende-ja">Beenden und Bericht erstellen</button></div>`;
    document.body.appendChild(d);
    return new Promise(ok => {
      d.addEventListener('click', e => { const k = e.target.closest('button'); if (k) d.close(k.value); });
      d.addEventListener('close', () => { d.remove(); ok(d.returnValue === 'ende'); });
      d.showModal();
    });
  }
  async function alteZeigen(el) {
    let l = [];
    try { l = (await SP.alle('meta')).filter(x => String(x.schluessel).startsWith('bericht:')).map(x => x.wert).sort((a, b) => b.beginn - a.beginn); } catch { l = []; }
    el.innerHTML = l.length ? `<ul class="eb-liste">${l.slice(0, 30).map(b => `<li><b class="zeit">${uhr(b.beginn)}</b><a href="#bericht/${esc(b.id)}">${datum(b.beginn)} · ${esc(b.stichwort || 'ohne Stichwort')}</a>
      <span class="ez-klein">${b.abgelegt ? 'in der Dropbox' : 'nur auf diesem Gerät'}</span></li>`).join('')}</ul>` : '<div class="ez-leer">Noch keine Berichte auf diesem Gerät. Der erste entsteht, wenn ein Einsatz beendet wird.</div>';
  }
  GSZ.ansicht('doku', { element: dEl, titel: () => 'Tagebuch', anzeigen() { offen = null; dokuZeigen(); } });

  // ---------------------------------------------------------------- Bericht (#bericht/<id>)
  const bEl = E.ansichtElement('berichtansicht');
  const LOGO_HELL = () => { const i = document.querySelector('.kopfleiste .logo-hell'); return i && i.getAttribute('src') ? i.getAttribute('src') : ''; };
  // Kräfte im Bericht: Stärken, Besatzung (Name und Funktion, ohne Tauglichkeit) und Abschnitte
  function kraefteHtml(b) {
    const l = b.mittel || [], a = b.abschnitte || K.gliederungNeu(), st = x => K.staerkeText(K.summe(x));
    const wer = (titel, x) => [x.name || x.leiter ? `${titel}: ${esc(x.name || x.leiter)}` : '', x.rufname ? esc(x.rufname) : '', x.kanal ? 'Kanal ' + esc(x.kanal) : '', x.auftrag ? 'Auftrag: ' + esc(x.auftrag) : ''].filter(Boolean).join(' · ');
    const name = m => esc(m.rufname || m.bezeichnung), fahrzeuge = x => x.length ? `<div class="klein">${x.map(name).join(', ')}</div>` : '';
    const fehlt = m => m.einheit === K.HEIMAT ? K.staerkeVon(m).g - m.personal.length : 0;
    const abschnitte = [['Gefahrstoffe', wer('Abschnittsleiter', a.leiter), K.imAbschnitt(l, a, 'leitung'), l.filter(m => !K.imAbschnitt(l, a, '').includes(m))], ...a.uea.map(u => { const x = K.imAbschnitt(l, a, u.id); return [u.name, wer('Leiter', u), x, x]; })].filter(x => x[1] || x[3].length);
    return (l.length ? `<h2>Einsatzmittel</h2><table><tr><th>Fahrzeug</th><th>Teileinheit</th><th>Stärke</th></tr>${l.map(m => { const s = K.staerkeVon(m);
      return `<tr><td>${name(m)}${m.rufname && m.bezeichnung ? ' · ' + esc(m.bezeichnung) : ''}${m.auftrag ? `<div class="klein">Auftrag: ${esc(m.auftrag)}</div>` : ''}</td><td>${esc(m.einheitName)}</td><td style="white-space:nowrap">${K.staerkeText(s)}</td></tr>`; }).join('')}
      <tr><th colspan="2">Gefahrstoffzug gesamt</th><th style="white-space:nowrap">${K.staerkeText(K.summe(l))}</th></tr></table><p class="klein">Stärke: Zugführer / Gruppenführer / Mannschaft // Gesamt (AGT / CSA)</p>` : '') +
      (l.some(m => m.personal.length || fehlt(m) > 0) ? `<h2>Besatzung</h2><table><tr><th>Fahrzeug</th><th>Funktion</th><th>Name</th></tr>${l.map(m => K.reihe(m.personal).map((p, i) => { const [, f, k] = K.funktion(p.funktion);
        return `<tr><td>${i ? '' : name(m)}</td><td>${esc(f)}${k ? ` (${esc(k)})` : ''}</td><td>${esc(p.name)}, ${esc(p.vorname)}</td></tr>`; }).join('')
        + (fehlt(m) > 0 ? `<tr><td>${m.personal.length ? '' : name(m)}</td><td colspan="2" class="klein">${fehlt(m)} nicht namentlich erfasst</td></tr>` : '')).join('')}</table>` : '') +
      (abschnitte.length ? `<h2>Abschnitte</h2><table>${abschnitte.map(([n, w, f, s]) => `<tr><td>${esc(n)}</td><td>${w}${fahrzeuge(f)}</td><td style="white-space:nowrap">${s.length ? st(s) : ''}</td></tr>`).join('')}</table>` : '');
  }
  function berichtHtml(b) {
    const logo = LOGO_HELL();
    const zeile = (z, t) => `<tr><td style="width:4.2rem;white-space:nowrap">${z}</td><td>${t}</td></tr>`;
    return `<article class="eb-papier">
      <div class="kopf"><div><h1>Einsatzbericht Gefahrstoffzug</h1><div>${esc(b.stichwort || 'ohne Stichwort')}${b.ort ? ' · ' + esc(b.ort) : ''}</div>
        <div class="klein">${datum(b.beginn)}, ${uhr(b.beginn)} bis ${b.ende ? uhr(b.ende) : 'läuft'} Uhr${b.ende ? ` · Dauer ${minuten(b.ende - b.beginn)} min` : ''}</div>
        <div class="klein">Bereiche nach ${b.grundlage === 'fwdv500' ? 'FwDV 500 (freigegeben)' : 'Gefahrstoffkonzept Rheinland-Pfalz'}</div></div>
        ${logo ? `<img src="${logo}" alt="GSZ Rhein-Lahn-Kreis">` : ''}</div>
      ${b.stoffe.length ? `<h2>Stoffe</h2><table>${b.stoffe.map(s => zeile(uhr(s.zeit), `${esc(s.name)}${s.un ? ' · UN ' + esc(s.un) : ''}${s.kemler ? ' · Gefahrnummer ' + esc(s.kemler) : ''}`)).join('')}</table>` : ''}
      ${b.wind.length ? `<h2>Wind</h2><table>${b.wind.map(w => zeile(uhr(w.zeit), `aus ${esc(w.text)}${w.kmh !== null && w.kmh !== undefined ? ', ' + Math.round(w.kmh) + ' km/h' : ''} – ${esc(w.quelle)}`)).join('')}</table>` : ''}
      ${b.messungen.length ? `<h2>Messwerte</h2><table><tr><th>Zeit</th><th>Werte</th><th>Messpunkt</th></tr>${[...b.messungen].reverse().map(m => fassungen(m).map(({ f, gestrichen, korrektur }) => {
        const del = t => gestrichen && t ? `<del>${t}</del>` : t;
        return `<tr><td>${uhr(f.zeit)}</td><td>${korrektur ? 'Korrektur: ' : ''}${del(KANAL.filter(k => f.werte[k.id] !== null && f.werte[k.id] !== undefined)
          .map(k => `<span class="${k.auff(f.werte[k.id]) ? 'warn' : ''}">${k.name} ${String(f.werte[k.id]).replace('.', ',')} ${k.einheit}</span>`).join(' · ') + (f.extra ? ' · ' + esc(f.extra) : ''))}${m.weg ? ` <span class="klein">gestrichen ${uhr(m.weg)}</span>` : ''}</td>
          <td>${del(esc(f.ort || ''))}${f.pin ? `<div class="klein">${f.pin.lat.toFixed(5)}, ${f.pin.lon.toFixed(5)}</div>` : ''}</td></tr>`; }).join('')).join('')}</table>` : ''}
      ${(b.pruef || []).length ? `<h2>Messungen (Prüfröhrchen und weitere Messmittel)</h2><table><tr><th>Zeit</th><th>Messung</th><th>Messpunkt</th></tr>${[...b.pruef].sort((p, q) => p.beginn - q.beginn).map(m => `<tr><td>${uhr(m.beginn)}${m.ende ? '–' + uhr(m.ende) : ''}</td>
        <td><b>${esc(m.titel)}</b>${m.zeilen.map(([t, w, bew]) => `<div>${esc(t)}: ${esc(w)}${bew ? ` <span class="klein">– ${esc(bew)}</span>` : ''}</div>`).join('')}</td>
        <td>${esc(m.ort || '')}${m.pin ? `<div class="klein">${m.pin.lat.toFixed(5)}, ${m.pin.lon.toFixed(5)}</div>` : ''}</td></tr>`).join('')}</table>` : ''}
      ${(b.proben || []).length ? `<h2>Proben</h2><table><tr><th>Zeit</th><th>Probe</th><th>Entnahmestelle</th></tr>${[...b.proben].sort((p, q) => p.zeit - q.zeit).map(p => `<tr><td>${uhr(p.zeit)}</td>
        <td><b>${esc(p.nr)}</b> ${esc(p.code)} ${esc(p.titel)}${p.bemerkung ? `<div class="klein">${esc(p.bemerkung)}</div>` : ''}</td><td>${esc(p.ort || '')}${p.pin ? `<div class="klein">${p.pin.lat.toFixed(5)}, ${p.pin.lon.toFixed(5)}</div>` : ''}</td></tr>`).join('')}</table>` : ''}
      ${(b.protokolle || []).length ? `<h2>Messprotokolle und Probenbegleitscheine</h2><p class="klein">Als PDF im selben Ordner wie dieser Bericht (Einsatz › Einsatzberichte).</p>
        <table>${b.protokolle.map(p => `<tr><td>${esc(p.datei)}.pdf</td><td class="klein">${esc(p.unter)}</td></tr>`).join('')}</table>` : ''}
      ${kraefteHtml(b)}
      <h2>Einsatztagebuch</h2><table>${[...b.tagebuch].reverse().map(t => fassungen(t).map(({ f, gestrichen, korrektur }) =>
        zeile(uhr(f.zeit), `${korrektur ? 'Korrektur: ' : ''}${gestrichen ? `<del>${esc(f.text)}</del>` : esc(f.text)}${t.weg ? ` <span class="klein">gestrichen ${uhr(t.weg)}</span>` : ''}`)).join('')).join('')}</table>
      <p class="klein" style="margin-top:1.2rem">Erstellt mit der App „Gefahrstoffzug TE Miehlen“ · ${datum(Date.now())} ${uhr(Date.now())}</p></article>`;
  }
  async function berichtZeigen(id) {
    bEl.innerHTML = '';
    bEl.appendChild(E.kopf({ titel: 'Einsatzbericht', unter: 'Drucken oder als PDF sichern', eltern: 'doku' }));
    const b = await SP.hole('meta', 'bericht:' + id).catch(() => null);
    if (!b) { bEl.insertAdjacentHTML('beforeend', '<div class="ez-leer">Bericht nicht gefunden.</div>'); return; }
    bEl.insertAdjacentHTML('beforeend', `<div style="display:flex;gap:.5rem;flex-wrap:wrap"><button class="knopf" id="eb-drucken">${I.teilen}Drucken / als PDF</button>
      <button class="knopf" id="eb-ablegen">${b.abgelegt ? 'In der Dropbox – erneut ablegen' : 'In der Dropbox ablegen'}</button>
      ${b.abgelegt ? `<button class="knopf" id="eb-loeschen">${I.muell}Vom Gerät löschen</button>` : ''}</div>` + berichtHtml(b));
    bEl.querySelector('#eb-drucken').addEventListener('click', () => window.print());
    bEl.querySelector('#eb-ablegen').addEventListener('click', () => ablegen(b, true));
    // dokumentenecht: Vom Gerät darf nur weg, was in der Dropbox liegt
    const weg = bEl.querySelector('#eb-loeschen');
    if (weg) weg.addEventListener('click', async () => { if (!confirm('Bericht von diesem Gerät löschen? (Die Ablage in der Dropbox bleibt.)')) return;
      await SP.loesche('meta', 'bericht:' + id).catch(() => {}); GSZ.zeige('doku'); });
  }
  // Bericht als PDF (A4 über GSZMittel.teiler): das HTML per SVG-foreignObject auf Seiten, Umbruch nur zwischen Tabellenzeilen und Abschnitten.
  // Gemessen wird in einem leeren Rahmen mit denselben Stilen wie im Bild – die Stile der App dürfen die Höhen nicht verfälschen.
  const A4 = [794, 1123], RAND = 50, FUSS = 24;
  const papierStil = () => stil.textContent.replace(/@media print[\s\S]*$/, '');
  async function berichtPdf(b, titel) {
    const w = A4[0] - 2 * RAND, h = A4[1] - 2 * RAND - FUSS, wurzel = getComputedStyle(document.documentElement);
    const vars = [...new Set(stil.textContent.match(/--[\w-]+/g))].map(v => `${v}:${wurzel.getPropertyValue(v)}`).join(';');
    const rahmen = document.createElement('iframe');
    // display: die Navigation blendet alles neben der aktiven Ansicht aus – ohne Layout wären alle Höhen 0
    rahmen.style.cssText = `position:fixed;left:-10000px;top:0;width:${w}px;height:200px;border:0;visibility:hidden;display:block !important`;
    document.body.appendChild(rahmen);
    try {
      const d = rahmen.contentDocument;
      d.open(); d.write(`<!doctype html><html><head><style>html,body{margin:0;background:#fff}</style></head><body><div class="pdf"><style>${papierStil()}
        .pdf{${vars};width:${w}px;font-family:system-ui,-apple-system,"Segoe UI",Helvetica,Arial,sans-serif;color:#111} .pdf .eb-papier{box-shadow:none;padding:0;border-radius:0}</style>${berichtHtml(b)}</div></body></html>`); d.close();
      await Promise.all([...d.images].map(i => i.decode().catch(() => {})));
      const wurzelEl = d.body.firstElementChild, art = wurzelEl.querySelector('.eb-papier'), o = wurzelEl.getBoundingClientRect().top;
      const lage = e => { const r = e.getBoundingClientRect(); return [r.top - o, r.bottom - o]; };
      // Blöcke [oben, unten, mit dem nächsten zusammen]: Überschriften und Tabellenköpfe nie allein am Seitenende
      const bl = [];
      for (const k of art.children) {
        if (k.tagName === 'TABLE') for (const z of k.rows) bl.push([...lage(z), z.rowIndex === 0 && !!z.cells[0] && z.cells[0].tagName === 'TH']);
        else bl.push([...lage(k), k.tagName === 'H2']);
      }
      const seiten = [];
      let a = 0;
      for (let i = 0; i < bl.length;) {
        if (bl[i][1] - a <= h) { i++; continue; }
        let s = i; while (s > 0 && bl[s - 1][2] && bl[s - 1][0] > a) s--;
        const neu = bl[s][0] > a ? bl[s][0] : a + h;   // höher als eine Seite: hart schneiden
        seiten.push([a, neu]); a = neu;
      }
      seiten.push([a, Math.max(a + 1, lage(art)[1])]);
      const xml = new XMLSerializer().serializeToString(wurzelEl), fuss = esc(titel);
      return await window.GSZMittel.teiler('', async () => seiten.map(([v, bis], i) => ({ quer: false, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="2480" height="3508" viewBox="0 0 ${A4[0]} ${A4[1]}">
        <rect width="100%" height="100%" fill="#fff"/><foreignObject x="${RAND}" y="${RAND - v}" width="${w}" height="${bis}">${xml}</foreignObject>
        <rect x="0" y="0" width="${A4[0]}" height="${RAND}" fill="#fff"/><rect x="0" y="${RAND + bis - v}" width="${A4[0]}" height="${A4[1]}" fill="#fff"/>
        <g font-family="Helvetica, Arial, sans-serif" font-size="9" fill="#555">${i ? `<text x="${RAND}" y="${RAND - 16}">${fuss} – Fortsetzung</text><line x1="${RAND}" x2="${A4[0] - RAND}" y1="${RAND - 10}" y2="${RAND - 10}" stroke="#c8102e" stroke-width="1"/>` : ''}
        <line x1="${RAND}" x2="${A4[0] - RAND}" y1="${A4[1] - RAND - 6}" y2="${A4[1] - RAND - 6}" stroke="#bbb" stroke-width=".6"/><text x="${RAND}" y="${A4[1] - RAND + 8}">${fuss}</text>
        <text x="${A4[0] - RAND}" y="${A4[1] - RAND + 8}" text-anchor="end">Seite ${i + 1} von ${seiten.length}</text></g></svg>` }))).erzeugen('pdf');
    } finally { rahmen.remove(); }
  }
  async function ablegen(b, laut = false) {
    const a = E.ad();
    if (!a || !a.verbunden() || !a.ablegen) { if (laut) meldung('Nicht mit der Dropbox verbunden – der Bericht bleibt auf diesem Gerät.', 6000); return; }
    const name = `${new Date(b.beginn).toISOString().slice(0, 10)} ${uhr(b.beginn).replace(':', '-')} ${String(b.stichwort || 'Einsatz').replace(/[\/\\:*?"<>|]/g, '-').slice(0, 60)}`.trim();
    const prot = b.protokolle || [], P = window.GSZProtokolle, fehlt = [];
    meldung(`Bericht${prot.length ? ` und ${prot.length} Protokoll${prot.length > 1 ? 'e' : ''}` : ''} werden als PDF abgelegt …`, 5000);
    const dateien = [{ name: 'bericht.json', blob: new Blob([JSON.stringify(b, null, 1)], { type: 'application/json' }) }];
    try { dateien.push({ name: `Einsatzbericht ${name}.pdf`, blob: await berichtPdf(b, `Einsatzbericht ${name}`) }); }
    catch {
      // ohne PDF (z. B. zu wenig Speicher) wenigstens lesbar als HTML
      fehlt.push('PDF des Berichts (statt dessen HTML)');
      dateien.push({ name: 'bericht.html', blob: new Blob([`<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Einsatzbericht ${esc(name)}</title><style>${papierStil()}
      body{font-family:system-ui,-apple-system,sans-serif;margin:0;padding:1rem;background:#eee}.eb-papier{max-width:50rem;margin:auto}</style></head><body>${berichtHtml(b)}</body></html>`], { type: 'text/html' }) });
    }
    let ohneVorlage = 0;
    for (const p of prot) { const f = P ? await P.pdf(p.art, p.werte).catch(() => null) : null; if (f) dateien.push({ name: p.datei + '.pdf', blob: f }); else ohneVorlage++; }
    if (ohneVorlage) fehlt.push(`${ohneVorlage} Protokoll${ohneVorlage > 1 ? 'e' : ''} (Formularvorlagen fehlen im App-Ordner)`);
    try {
      await a.ablegen('Einsatzberichte', name, dateien);
      b.abgelegt = Date.now();
      await SP.setze('meta', 'bericht:' + b.id, b).catch(() => {});
      meldung(`Bericht als PDF in der Dropbox abgelegt: Einsatz › Einsatzberichte › ${name}${fehlt.length ? ' – ohne ' + fehlt.join(', ') : ''}`, 8000);
      if (GSZ.aktuell.ansicht === 'bericht') berichtZeigen(b.id);
    } catch (e) { meldung('Ablage nicht möglich: ' + e.message + ' – der Bericht bleibt auf diesem Gerät.', 8000); }
  }
  GSZ.ansicht('bericht', { element: bEl, titel: () => 'Einsatzbericht', anzeigen(p) { berichtZeigen(decodeURIComponent(p || '')); } });

  // Einsatz-Seite ergänzen, sobald sie aufgebaut ist
  const beobachter = new MutationObserver(() => { const e = document.getElementById('einsatz'); if (e && e.firstChild && !e.querySelector('#eb-start-karte')) einsatzSeiteErgaenzen(); });
  beobachter.observe(document.body, { childList: true, subtree: true });
  window.GSZBericht = { aktiv, get einsatz() { return ein; }, eintragen, sichern, beginnen, beenden, berichtHtml, berichtPdf, KANAL, kritisch, fassungen, gueltig, korrigieren, streichen, achseHtml, windMerken, uhr, reiter, keinEinsatz };
})();
