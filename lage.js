// Lage im Einsatz: Wind (Deutscher Wetterdienst über Bright Sky), Standort, Bereiche nach dem
// Gefahrstoffkonzept RLP (Grundlage) bzw. der FwDV 500 (nur nach Freigabe, zentral umschaltbar mit Freigabe-PIN), ergänzt um
// Anhaltswerte des ERG 2024, Karte mit Ausbreitungsolive (Keule in Zugrichtung, Zeit wählbar) bzw. Skizze; dazu die Warntafel
// (eintippen oder fotografieren). Läuft im Browser; Wissen und Daten aus gefahrgut.js.
// Lagekarte (#lagekarte): Karte vollflächig, „Lage“ als Fenster in drei Höhen; Stoffseite, Teil „lage“: dieselben Teile als Panels.
// window.GSZLage = { wind, standortHolen, startHtml, beleben, kurzHtml, stoffTeilHtml, messenHtml, standLage, warntafelOeffnen, skizzeSvg, … }
'use strict';
(() => {
  const GG = window.GSZGefahrgut;
  if (!GG) return;
  const MIEHLEN = { lat: 50.2263, lon: 7.8317, name: 'Miehlen', standard: true };
  const WIND_GUELTIG_MS = 20 * 60 * 1000, MANUELL_GUELTIG_MS = 6 * 60 * 60 * 1000;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const p2 = n => String(n).padStart(2, '0');
  const uhrzeit = d => { d = new Date(d); return isNaN(d) ? '' : `${p2(d.getHours())}:${p2(d.getMinutes())}`; };
  const LS = {
    get(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } },
    set(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* privat */ } },
  };
  const zahlText = (z, st = 1) => String(Math.round(z * 10 ** st) / 10 ** st).replace('.', ',');
  const meter = m => m >= 1000 ? zahlText(m / 1000, 1) + ' km' : Math.round(m) + ' m';

  // ---------------------------------------------------------------- Regelwerk für die Bereiche (zentral für alle Geräte)
  // Einsatz/_App/Regelwerk/regelwerk.json = { grundlage: 'rlp' | 'fwdv500', pin: { salz, hash }, geaendert, von }. Ohne Datei gilt
  // das Gefahrstoffkonzept RLP. Auf die FwDV 500 umschalten geht nur mit der Freigabe-PIN (legt Lucas beim ersten Mal fest);
  // zurück zum Gefahrstoffkonzept jederzeit.
  const REGEL_PFAD = '_App/Regelwerk/regelwerk.json';
  let regelwerk = LS.get('gsz-regelwerk') || { grundlage: 'rlp' };
  const grundlage = () => regelwerk && regelwerk.grundlage === 'fwdv500' ? 'fwdv500' : 'rlp';
  const einsatz = () => window.GSZEinsatz || null;
  const melde = (t, ms) => { const E = einsatz(); if (E && E.meldung) E.meldung(t, ms); };
  let gespeichertAm = 0;
  async function regelwerkLaden() {
    // eben selbst umgestellt: die Liste der Dropbox kennt die neue Datei evtl. noch nicht – der eigene Stand gilt
    if (Date.now() - gespeichertAm < 3 * 60 * 1000) return regelwerk;
    const E = einsatz(), a = E && E.ad && E.ad();
    if (!a || !a.verbunden || !a.verbunden() || !a.datei) return regelwerk;
    const da = (E.dateien || []).some(d => !d.ordner && String(d.pfad).normalize('NFC') === REGEL_PFAD);
    if (!da) { if ((E.dateien || []).length && !regelwerk.geaendert) { regelwerk = { grundlage: 'rlp' }; LS.set('gsz-regelwerk', regelwerk); } return regelwerk; }
    try {
      const j = JSON.parse(await (await a.datei(REGEL_PFAD)).text());
      // es gilt der neuere Stand (Dropbox oder dieses Gerät)
      if (j && typeof j === 'object' && (!regelwerk.geaendert || !j.geaendert || String(j.geaendert) >= String(regelwerk.geaendert))) { regelwerk = j; LS.set('gsz-regelwerk', j); }
    } catch { /* gemerkter Stand */ }
    return regelwerk;
  }
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  const pinHash = async (salz, pin) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salz + ':' + pin)));
  async function regelwerkSpeichern(neu) {
    const E = einsatz(), a = E && E.ad && E.ad();
    if (!a || !a.ablegen || !a.verbunden()) throw new Error('Dafür braucht die App die Verbindung zum Dropbox-App-Ordner.');
    if (navigator.onLine === false) throw new Error('Ohne Netz nicht möglich.');
    await a.ablegen('_App', 'Regelwerk', [{ name: 'regelwerk.json', blob: new Blob([JSON.stringify(neu, null, 1)], { type: 'application/json' }) }]);
    regelwerk = neu; LS.set('gsz-regelwerk', neu); gespeichertAm = Date.now();
  }
  async function umschalten(ziel) {
    if (ziel === grundlage()) return false;
    const neu = { ...regelwerk, grundlage: ziel, geaendert: new Date().toISOString(), von: /iPhone|iPad/.test(navigator.userAgent) ? 'iPhone/iPad' : 'Gerät' };
    if (ziel === 'fwdv500') {
      if (!regelwerk.pin) {
        if (!confirm('Grundlage ist das Gefahrstoffkonzept RLP. Die FwDV 500 gilt nur nach Freigabe durch Lucas Pfeifer.\n\nJetzt die Freigabe-PIN festlegen? Sie gilt danach für alle Geräte.')) return false;
        const p1 = prompt('Neue Freigabe-PIN (mindestens 4 Ziffern):', '');
        if (!p1 || !/^\d{4,12}$/.test(p1)) { melde('Keine gültige PIN – es bleibt beim Gefahrstoffkonzept RLP.', 5000); return false; }
        if (prompt('Freigabe-PIN wiederholen:', '') !== p1) { melde('Die PINs stimmen nicht überein.', 5000); return false; }
        const salz = hex(crypto.getRandomValues(new Uint8Array(16)));
        neu.pin = { salz, hash: await pinHash(salz, p1) };
      } else {
        const pin = prompt('FwDV 500 freigeben – Freigabe-PIN:', '');
        if (!pin) return false;
        if (await pinHash(regelwerk.pin.salz, pin) !== regelwerk.pin.hash) { melde('Falsche PIN – es bleibt beim Gefahrstoffkonzept RLP.', 6000); return false; }
      }
    }
    try { await regelwerkSpeichern(neu); } catch (e) { melde('Nicht umgestellt: ' + e.message, 7000); return false; }
    melde(`Grundlage für alle Geräte: ${GG.GRUNDLAGEN[ziel].lang}.`, 6000);
    return true;
  }
  // Schieberegler RLP ⟷ FwDV 500
  const reglerHtml = () => { const g = grundlage();
    return `<div class="lg-regel" role="radiogroup" aria-label="Grundlage für die Bereiche" data-stand="${g}">
      <button type="button" role="radio" aria-checked="${g === 'rlp'}" data-regel="rlp">Gefahrstoffkonzept RLP</button>
      <button type="button" role="radio" aria-checked="${g === 'fwdv500'}" data-regel="fwdv500">FwDV 500${g === 'fwdv500' ? '' : ' <small>Freigabe</small>'}</button></div>`; };

  // ---------------------------------------------------------------- Stile
  const stil = document.createElement('style');
  stil.textContent = `
  .lg-wind { display: grid; grid-template-columns: auto 1fr; gap: .2rem .9rem; align-items: center; }
  .lg-rose { width: 4.6rem; height: 4.6rem; grid-row: span 4; align-self: start; color: var(--ink); }
  .lg-wind b.gross { font-size: var(--schrift-l); } .lg-wind .zug { font-weight: 700; color: var(--akzent); }
  .lg-wind small, .lg-klein { font-size: var(--schrift-xs); color: var(--muted); line-height: 1.35; }
  .lg-wind small.lg-standort { color: var(--ink2); }
  .lg-wind small.lg-standort svg { width: 1em; height: 1em; vertical-align: -.15em; margin-right: .3rem; color: var(--akzent); }
  .lg-wind small.lg-standort-warn, .lg-wind small.lg-standort-warn svg { color: var(--muted); }
  .lg-wind.kompakt > * { grid-column: 2; } .lg-wind.kompakt > .lg-wind-pfeil { grid-column: 1; grid-row: 1 / span 2; width: 2.4rem; height: 2.4rem; color: var(--akzent); }
  .lg-platz { min-height: 6.5rem; display: grid; place-items: center; text-align: center; padding: .6rem; box-sizing: border-box; border-radius: var(--radius-m); background: var(--surface2); color: var(--muted); font-size: var(--schrift-s); }
  .lg-karte > .lg-platz { height: 100%; border-radius: 0; }
  /* Stoffseite ab 1100 px: „Messen“ steht nicht mehr neben „Wind“ – Wind über die volle Breite, innen in Spalten */
  @media screen and (min-width: 1100px) {
    :root body :is(#stoffansicht, #sdbansicht) > .ez-stoff-inhalt:not(.uebersicht):has(> section [data-lg-wind]) > section:has([data-lg-wind]) { grid-column: 1 / -1; }
    [data-lg-wind="gross"] { columns: 26rem; column-gap: 1.6rem; } [data-lg-wind="gross"] > * { break-inside: avoid; }
  }
  /* Standort zum Unfallort */
  .lg-stand { font-size: var(--schrift-s); line-height: 1.3; min-height: 1.3em; color: var(--ink2); } .lg-stand b { color: var(--ink); } .lg-stand > span { display: block; }
  .lg-stand.karte { margin: 0 0 .5rem; min-height: 2.6em; display: flex; flex-direction: column; justify-content: center; }
  .lg-stand .gefahr b { color: var(--crit); } .lg-stand .grau { color: var(--muted); } .lg-stand svg { width: 1em; height: 1em; vertical-align: -.15em; margin-right: .3rem; }
  /* Linienmuster wie auf der Karte (statt Farbfeldern): durchgezogen, gestrichelt, gepunktet, schraffiert */
  .lg-legende i, .lg-stand i, :root body [data-lg-bereiche] .lg-abstand > span:first-of-type::before { content: ""; display: inline-block; box-sizing: border-box; width: 1.5rem; height: 0; border: 0; border-radius: 0; background: none; box-shadow: none;
    border-top: 3px solid var(--c); vertical-align: .22em; margin-right: .4rem; }
  .lg-legende i.strich, .lg-stand i.strich, :root body [data-lg-bereiche] .lg-abstand.strich > span:first-of-type::before { border-top-style: dashed; }
  .lg-legende i.gepunktet { border-top-style: dotted; }
  .lg-legende i.schraff { height: .8rem; border: 2px solid var(--c); background: repeating-linear-gradient(45deg, var(--c) 0 2px, transparent 2px 5px); vertical-align: -.08rem; }
  .lg-legende i.punkt { width: .8rem; height: .8rem; border: 0; border-radius: 50%; background: var(--c); vertical-align: -.08rem; }
  :root body .lg-abstand > span:first-of-type::before { content: none; }
  :root body .lg-abstand b:has(> b), :root body .lg-abstand b b { line-height: 1.4; }
  /* Karte (Google Maps bzw. OpenStreetMap) */
  /* eigene Ebene: die Ebenen der Karte (bis z-index 1000) dürfen nicht über Reiterleiste und Kopf liegen */
  .lg-karte-rahmen { position: relative; z-index: 0; isolation: isolate; margin: .2rem 0 .5rem; }
  /* Hüllen im Panel „Absperren“ der Stoffseite (Karte mit Bedienung · Abstände und Texte): ohne eigene Box, erst
     app/breit.js stellt sie ab 1360 px nebeneinander */
  .lg-abs-karte, .lg-abs-text { display: contents; }
  .lg-karte { height: min(62vh, 26rem); border-radius: var(--radius-l); overflow: hidden; background: #dfe3e8; border: 1px solid var(--rand); }
  .lg-karte-rahmen.gross .lg-karte { height: calc(100vh - 9rem); }
  /* Vollbild: Karte über den ganzen Bildschirm, Zeit- und Winkelwahl unten auf der Karte, Schließen oben links */
  .lg-karte-rahmen.voll { position: fixed; inset: 0; z-index: 3000; margin: 0; background: var(--page); }
  .lg-karte-rahmen.voll .lg-karte { height: 100%; border-radius: 0; border: 0; }
  body.lg-voll { overflow: hidden; } body.lg-voll .ez-leiste { display: none; }
  .lg-voll-auf, .lg-voll-zu { position: absolute; z-index: 600; font: inherit; font-size: var(--schrift-s); font-weight: 700; border: 0; border-radius: var(--radius-m); cursor: pointer;
    display: inline-flex; align-items: center; gap: .35rem; padding: .5rem .7rem; min-height: 2.4rem; background: rgba(10, 12, 15, .82); color: #fff; box-shadow: 0 2px 8px rgba(0, 0, 0, .35); }
  .lg-voll-auf svg, .lg-voll-zu svg { width: 1.05rem; height: 1.05rem; }
  .lg-voll-auf { right: .5rem; bottom: 1.9rem; }
  .lg-voll-zu { display: none; right: calc(.6rem + var(--sicher-rechts)); top: calc(.6rem + var(--sicher-oben)); }
  .lg-karte-rahmen.voll .lg-voll-zu { display: inline-flex; } .lg-karte-rahmen.voll .lg-voll-auf { display: none; }
  .lg-karte-rahmen.voll .lg-karte-wind { top: calc(3.6rem + var(--sicher-oben)); right: calc(.6rem + var(--sicher-rechts)); }
  .lg-karte-rahmen.voll .leaflet-top.leaflet-left { top: var(--sicher-oben); left: var(--sicher-links); }
  .lg-karte-rahmen.voll .lg-ausb { position: absolute; z-index: 600; margin: 0; left: calc(.5rem + var(--sicher-links)); right: calc(.5rem + var(--sicher-rechts));
    bottom: calc(1.9rem + var(--sicher-unten)); padding: .55rem .65rem; border-radius: var(--radius-l); background: color-mix(in srgb, var(--surface) 94%, transparent);
    box-shadow: 0 4px 18px rgba(0, 0, 0, .35); max-height: 45vh; overflow: auto; }
  .lg-karte-rahmen.voll .lg-ausb [data-lg-ausb-info] { display: none; }
  #lg-start > h2 { flex-wrap: wrap; row-gap: .45rem; }
  .ez-bereich > h2 .lg-kopf-knoepfe { margin-left: auto; display: inline-flex; flex-wrap: wrap; justify-content: flex-end; gap: .4rem; max-width: 100%; }
  .ez-bereich > h2 .lg-zum-messen { text-transform: none; letter-spacing: 0; font-size: var(--schrift-s); color: var(--ink); }
  .ez-bereich > h2 .lg-zur-anfahrt, :root .ez .knopf.lg-zur-anfahrt { background: var(--akzent-voll); border-color: var(--akzent-voll); color: #fff; }
  .ez-bereich > h2 .lg-zur-anfahrt svg { width: 1em; height: 1em; }
  .ez-bereich > h2 .lg-zur-karte { margin-left: auto; text-transform: none; letter-spacing: 0; font-size: var(--schrift-s); color: var(--ink); }
  .lg-karte-wind { position: absolute; top: .5rem; right: .5rem; z-index: 500; pointer-events: none; background: rgba(10, 12, 15, .78); color: #fff; border-radius: var(--radius-l);
    padding: .3rem .55rem; font-size: var(--schrift-xs); font-weight: 700; display: flex; align-items: center; gap: .35rem; max-width: 70%; }
  .lg-karte-wind svg { width: 1.1rem; height: 1.1rem; color: #ffd27a; flex: none; }
  .lg-karte-knoepfe { display: flex; gap: .4rem; flex-wrap: wrap; margin-bottom: .45rem; }
  .lg-karte-knoepfe .knopf { font-size: var(--schrift-xs); }
  .lg-karte-knoepfe .knopf svg { width: 1.1em; height: 1.1em; flex: none; }
  .lg-karte-knoepfe .knopf[aria-pressed="true"] { background: var(--akzent-voll); border-color: var(--akzent-voll); color: #fff; }
  :root.hell [data-lg-k="nacht"] { display: none; }
  .lg-legende { display: flex; flex-wrap: wrap; gap: .3rem .8rem; font-size: var(--schrift-xs); color: var(--ink2); margin: .2rem 0 .5rem; }
  /* Schilder auf der Karte (OpenStreetMap: gk-schild, Google Maps: gk-gschild) */
  .gk-schild-anker { overflow: visible; background: none; border: 0; }
  .gk-schild { position: absolute; left: 0; top: 0; transform: translate(-50%, -50%); white-space: nowrap; pointer-events: none;
    font: 700 11px/1.3 system-ui, -apple-system, sans-serif; color: #111; background: rgba(255, 255, 255, .93); border: 2px solid var(--c, #555);
    border-radius: 4px; padding: 1px 7px; box-shadow: 0 1px 3px rgba(0, 0, 0, .35); }
  .gk-gschild { background: rgba(255, 255, 255, .93); border: 2px solid #555; border-radius: 4px; padding: 1px 7px; box-shadow: 0 1px 3px rgba(0, 0, 0, .35); white-space: nowrap; }
  .gk-schild.f-gefahr, .gk-gschild.f-gefahr { --c: #e5484d; border-color: #e5484d; } .gk-schild.f-absperr, .gk-gschild.f-absperr { --c: #26a95b; border-color: #26a95b; }
  .gk-schild.f-erg, .gk-gschild.f-erg { --c: #f0794a; border-color: #f0794a; } .gk-schild.f-zone, .gk-gschild.f-zone { --c: #f2b01e; border-color: #f2b01e; }
  .gk-schild.f-still, .gk-gschild.f-still { --c: #8e4ec6; border-color: #8e4ec6; }
  .gk-schild.f-olive, .gk-gschild.f-olive { background: #8e4ec6; border-color: #fff; color: #fff; font-size: 12px; padding: 2px 9px; }
  .gk-schild.f-anfahrt, .gk-gschild.f-anfahrt { background: #1f9d55; border-color: #fff; color: #fff; font-size: 12px; padding: 2px 9px; }
  /* Ausbreitung: Zeit und Öffnungswinkel */
  .lg-ausb { display: flex; flex-direction: column; gap: .4rem; margin: .1rem 0 .55rem; }
  .lg-ausb-zeile { display: flex; flex-wrap: wrap; align-items: center; gap: .3rem .5rem; }
  .lg-ausb-titel { font-size: var(--schrift-xs); font-weight: 700; color: var(--ink2); min-width: 7.2rem; }
  .lg-seg { display: flex; flex-wrap: wrap; gap: .3rem; }
  .lg-seg button { font: inherit; font-size: var(--schrift-xs); font-weight: 700; padding: .42rem .6rem; min-height: 2.2rem; border-radius: var(--radius-m); border: 1px solid var(--rand);
    background: var(--surface2); color: var(--ink); cursor: pointer; }
  .lg-seg button[aria-checked="true"] { background: #8e4ec6; border-color: #8e4ec6; color: #fff; }

  .gk-schild.f-ring { border-width: 1px; font-weight: 600; padding: 0 4px; }
  .lg-stufe { display: flex; align-items: center; gap: .6rem; } .lg-stufe b { flex: 1; text-align: center; font-size: var(--schrift-l); font-variant-numeric: tabular-nums; }
  .lg-stufe button { flex: none; width: 4.5rem; min-height: 56px; display: grid; place-items: center; border: 1px solid var(--rand-stark); border-radius: var(--radius-m); background: var(--surface2); color: var(--ink); cursor: pointer; touch-action: manipulation; }
  .lg-stufe button:disabled { opacity: .4; } .lg-stufe svg { width: 1.6rem; height: 1.6rem; }
  /* Lagekarte: Karte füllt den Raum zwischen Kopf und Navigation, „Lage“ liegt als Fenster darüber (drei Höhen), ab 1100 px
     fest links. #lagekarteansicht > …: die Seitenregeln (62rem, Raster aus breit.js) gelten hier nicht. */
  body[data-ansicht="lagekarte"] { overflow: hidden; overscroll-behavior: none; }
  #lagekarteansicht > .lk-buehne { position: fixed; z-index: 1; top: var(--kopf-hoehe, 3.5rem); left: 0; right: 0; bottom: var(--nav-h, 0px); width: auto; max-width: none; margin: 0; padding: 0; background: var(--page); }
  .lk-buehne > .lg-karte-rahmen { position: absolute; inset: 0; margin: 0; }
  .lk-buehne .lg-karte { height: 100%; border: 0; border-radius: 0; }
  .lk-buehne .leaflet-bottom { margin-bottom: var(--lk-unten, 88px); } .lk-buehne .leaflet-left { margin-left: var(--sicher-links, 0px); } .lk-buehne .leaflet-right { margin-right: var(--sicher-rechts, 0px); }
  .lk-blatt { position: absolute; z-index: 5; left: 0; right: 0; bottom: 0; max-height: calc(100% - .5rem); box-sizing: border-box; display: flex; flex-direction: column; background: var(--surface);
    border-top: 1px solid var(--rand-stark); border-radius: var(--radius-l) var(--radius-l) 0 0; box-shadow: var(--schatten-ebene); padding: 0 var(--sicher-rechts, 0px) 0 var(--sicher-links, 0px); }
  .lk-blatt[data-hoehe="halb"] { height: 50%; } .lk-blatt[data-hoehe="voll"] { height: 100%; }
  .lk-blatt[data-hoehe="klein"]:not(.zieht) > .lk-inhalt { display: none; }
  .lk-griff { position: relative; flex: none; min-height: 88px; box-sizing: border-box; display: flex; align-items: center; gap: .45rem; padding: 1rem .6rem .5rem .9rem; touch-action: none; -webkit-user-select: none; user-select: none; cursor: grab; }
  .lk-griff::before { content: ""; position: absolute; top: 6px; left: 50%; width: 2.6rem; height: 4px; margin-left: -1.3rem; border-radius: 2px; background: var(--rand-stark); }
  .lk-kurz { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: .15rem; }
  .lk-wind { display: flex; align-items: center; gap: .4rem; font-weight: 700; line-height: 1.2; } .lk-wind svg { flex: none; width: 1.5rem; height: 1.5rem; color: var(--akzent); }
  .lk-knopf { flex: none; width: 3.6rem; min-height: 48px; padding: .1rem 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: .05rem; border: 1px solid var(--rand); border-radius: var(--radius-m);
    background: var(--surface2); color: var(--ink); font: inherit; font-size: var(--schrift-xs); font-weight: 600; cursor: pointer; }
  .lk-knopf svg { width: 1.2rem; height: 1.2rem; } .lk-knopf:disabled { opacity: .4; }
  .lk-inhalt { flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; padding: 0 .9rem 1rem; border-top: 1px solid var(--line); }
  /* Einsatzstelle suchen bzw. angetippten Punkt bestätigen: oben über der Karte, rechts neben dem Zoom */
  .lk-suche { position: absolute; z-index: 1001; top: .6rem; left: 3.5rem; right: calc(.6rem + var(--sicher-rechts, 0px)); max-width: 30rem; display: flex; flex-direction: column; gap: .4rem; }
  .lk-suche input { width: 100%; box-sizing: border-box; min-height: 44px; font: inherit; font-size: 17px; padding: .55rem .75rem; border-radius: var(--radius-m); border: 1px solid var(--rand-stark);
    background: var(--surface); color: var(--ink); box-shadow: var(--schatten-ebene); }
  .lk-treffer:not(:empty), .lk-vorschlag { max-height: 45vh; overflow-y: auto; box-sizing: border-box; padding: .5rem; background: var(--surface); border: 1px solid var(--rand-stark); border-radius: var(--radius-l); box-shadow: var(--schatten-ebene); }
  .lk-treffer .af-treffer { margin: 0; }
  .lk-vorschlag { display: flex; flex-wrap: wrap; align-items: center; gap: .45rem; } .lk-vorschlag[hidden] { display: none; }
  .lk-v-text { flex: 1 1 100%; min-width: 0; display: flex; flex-direction: column; gap: .1rem; } .lk-v-text small { color: var(--muted); overflow-wrap: anywhere; }
  .lk-vorschlag .knopf { flex: 1 1 0; min-height: 44px; }
  .lk-teil { padding: .8rem 0; border-bottom: 1px solid var(--line); } .lk-teil:last-child { border-bottom: 0; }
  #lagekarteansicht .lk-teil > h2 { margin: 0 0 .5rem; font-size: var(--schrift-m); font-weight: 650; text-transform: none; letter-spacing: 0; color: var(--ink); }
  /* auch iPhone quer: unten wäre neben dem Fenster kaum noch Karte zu sehen */
  @media screen and (min-width: 1100px), screen and (min-width: 560px) and (max-height: 500px) {
    #lagekarteansicht > .lk-buehne { left: var(--nav-b, 0px); display: grid; grid-template-columns: min(400px, 45%) minmax(0, 1fr); grid-template-rows: minmax(0, 1fr); }
    .lk-buehne > .lg-karte-rahmen { position: relative; inset: auto; }
    /* ohne Leiste unten (ab 1100 px) den Home-Balken selbst freihalten */
    .lk-buehne { --lk-rest: max(0px, calc(var(--sicher-unten, 0px) - var(--nav-h, 0px))); }
    .lk-buehne .leaflet-bottom { margin-bottom: var(--lk-rest); } .lk-buehne .leaflet-left { margin-left: 0; }
    .lk-blatt, .lk-blatt[data-hoehe] { position: relative; height: auto; max-height: none; min-height: 0; padding-right: 0; padding-bottom: var(--lk-rest); border: 0; border-right: 1px solid var(--line); border-radius: 0; box-shadow: none; }
    .lk-blatt[data-hoehe]:not(.zieht) > .lk-inhalt { display: block; }
    .lk-griff { min-height: 0; padding: .8rem .9rem; touch-action: auto; cursor: auto; } .lk-griff::before, .lk-knopf { display: none; }
  }
  .gk-unfall span { display: block; width: 30px; height: 30px; border-radius: 50%; background: #e5484d; border: 3px solid #fff; box-shadow: 0 1px 5px rgba(0, 0, 0, .55); box-sizing: border-box; }
  .gk-unfall span::after { content: ""; position: absolute; left: 50%; top: 50%; width: 8px; height: 8px; margin: -4px 0 0 -4px; border-radius: 50%; background: #fff; }
  .lg-knoepfe { display: flex; gap: .45rem; flex-wrap: wrap; margin-top: .55rem; }
  .lg-knoepfe .knopf { font-size: var(--schrift-s); }
  .lg-vorh { display: flex; gap: .35rem; overflow-x: auto; margin-top: .5rem; scrollbar-width: none; }
  .lg-vorh::-webkit-scrollbar { display: none; }
  .lg-vorh span { flex: none; display: flex; flex-direction: column; align-items: center; gap: .1rem; font-size: var(--schrift-xs); color: var(--ink2);
    background: var(--surface2); border-radius: var(--radius-m); padding: .3rem .45rem; min-width: 3.1rem; }
  .lg-vorh svg { width: 1.2rem; height: 1.2rem; color: var(--akzent); }
  .lg-kompass { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: .35rem; margin-top: .5rem; }
  .lg-kompass button { font: inherit; font-weight: 700; padding: .55rem 0; border-radius: var(--radius-m); border: 1px solid var(--rand); background: var(--surface2); color: var(--ink); cursor: pointer; }
  .lg-kompass button.an { background: var(--akzent); color: #fff; border-color: var(--akzent); }
  .lg-abstaende { display: grid; grid-template-columns: repeat(auto-fit, minmax(9.5rem, 1fr)); gap: .55rem; }
  .lg-abstand { background: var(--surface2); border-radius: var(--radius-l); padding: .6rem .7rem; }
  .lg-abstand b { display: block; font-size: var(--schrift-xl); line-height: 1.1; }
  .lg-abstand span { font-size: var(--schrift-xs); color: var(--ink2); line-height: 1.3; display: block; margin-top: .15rem; }
  .lg-skizze { width: 100%; max-width: 22rem; display: block; margin: .3rem auto 0; color: var(--ink); }
  .lg-skizze text { font: 600 11px system-ui, -apple-system, sans-serif; fill: currentColor; }
  .lg-abstand b.jetzt, .ez-tabelle th.jetzt, .ez-tabelle td.jetzt { color: var(--akzent); } .lg-abstand b:not(.jetzt) + b.jetzt, .lg-abstand b.jetzt { text-decoration: underline; text-underline-offset: 3px; }
  .ez-tabelle td.jetzt, .lg-t3 span.jetzt { font-weight: 800; color: var(--akzent); text-decoration: underline; text-underline-offset: 3px; }
  .lg-t3 { width: 100%; } .lg-t3 td { -webkit-hyphens: auto; hyphens: auto; } .lg-t3 td.km { white-space: nowrap; font-variant-numeric: tabular-nums; } .lg-t3 th small { font-weight: 500; }
  .lg-regel { position: relative; display: grid; grid-template-columns: 1fr 1fr; background: var(--surface2); border: 1px solid var(--rand); border-radius: var(--radius-l); padding: .2rem; margin: .1rem 0 .7rem; }
  .lg-regel::before { content: ""; position: absolute; top: .2rem; bottom: .2rem; left: .2rem; width: calc(50% - .2rem); border-radius: var(--radius-m); background: var(--akzent); transition: transform .25s ease; }
  .lg-regel[data-stand="fwdv500"]::before { transform: translateX(100%); background: var(--ser); }
  .lg-regel button { position: relative; z-index: 1; font: inherit; font-size: var(--schrift-s); font-weight: 700; border: 0; background: transparent; color: var(--ink2); padding: .5rem .4rem; border-radius: var(--radius-m); cursor: pointer; }
  .lg-regel button[aria-checked="true"] { color: #fff; } .lg-regel small { font-weight: 500; opacity: .8; }
  @media (prefers-reduced-motion: reduce) { .lg-regel::before { transition: none; } }
  .lg-ergaenzend { margin: .75rem 0 .35rem; font-size: var(--schrift-xs); font-weight: 700; color: var(--ink2); text-transform: uppercase; letter-spacing: .05em; }
  .lg-quelle { font-size: var(--schrift-xs); color: var(--muted); margin-top: .5rem; line-height: 1.35; }
  .lg-fwdv li { margin-bottom: .3rem; }
  /* Warntafel zum Eintippen */
  #lg-warntafel { container-type: inline-size; }
  .lg-tafel-wahl { display: grid; grid-template-columns: minmax(0, 1fr); gap: .8rem; align-items: start; }
  .lg-tafel { width: 100%; max-width: 22rem; margin: 0 auto; box-sizing: border-box; background: #ec7c26; border: .3rem solid #121212; border-radius: var(--radius-s); display: grid; grid-template-rows: 1fr 1fr; }
  .lg-tafel input { width: 100%; min-height: 4.6rem; box-sizing: border-box; background: transparent; border: 0; border-radius: 0; text-align: center; font: 800 3.3rem/1.15 "Arial Narrow", Arial, sans-serif;
    color: #121212; padding: .25rem 0; letter-spacing: .04em; outline: none; cursor: pointer; }
  .lg-tafel input::placeholder { color: rgba(0, 0, 0, .35); }
  .lg-tafel input:first-child { border-bottom: .3rem solid #121212; }
  .lg-tafel input.aktiv { box-shadow: inset 0 0 0 4px var(--akzent-voll); }
  #lg-warntafel .gsz-ziffern button:disabled { opacity: .35; }
  .lg-tafel-info { min-width: 0; display: flex; flex-direction: column; gap: .45rem; font-size: var(--schrift-s); line-height: 1.4; }
  #lg-warntafel #lg-suchen { min-height: 56px; }
  /* 27rem: darunter wären die Tasten neben der Tafel schmaler als 60 px */
  @container (min-width: 27rem) { .lg-tafel-wahl { grid-template-columns: repeat(2, minmax(0, 1fr)); } .lg-tafel { max-width: none; } .lg-tafel-wahl > .gsz-ziffern { grid-column: 2; grid-row: 1 / span 2; } .lg-tafel-info { grid-column: 1; } }
  /* iPad hochkant: die Warntafel braucht beide Säulen der Einsatz-Seite */
  @media (min-width: 744px) and (max-width: 1099.98px) { :root body #einsatz:has(#lg-warntafel) > .ez-links { grid-column: 1 / -1; } }
  .lg-tafel-info .gn b { font-size: var(--schrift-m); }
  .lg-tafel-info ul { margin: 0; padding-left: 1.05rem; }
  .lg-warn-x { color: var(--crit); font-weight: 700; }
  .lg-foto { position: relative; overflow: hidden; }
  .lg-foto input { position: absolute; inset: 0; opacity: 0; width: 100%; height: 100%; cursor: pointer; font-size: 16px; }
  `;
  document.head.appendChild(stil);

  // ---------------------------------------------------------------- Symbole
  const SVGA = (inhalt, vb = '0 0 24 24') => `<svg viewBox="${vb}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inhalt}</svg>`;
  const ICON = {
    wind: SVGA('<path d="M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h8"/>'),
    ort: SVGA('<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>'),
    neu: SVGA('<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>'),
    kamera: SVGA('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'),
    tafel: SVGA('<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M3 12h18"/>'),
    pfeil: SVGA('<path d="M12 21V4M5 11l7-7 7 7"/>'),
    karte: SVGA('<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/>'),
    voll: SVGA('<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>'),
    zu: SVGA('<path d="M6 6l12 12M18 6 6 18"/>'),
    anfahrt: SVGA('<path d="M3 11 21 3l-8 18-2-8z"/>'),
    kreis: SVGA('<circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="9" stroke-dasharray="3.5 3"/>'),
    ringe: SVGA('<circle cx="12" cy="12" r="2.5"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="9.5"/>'),
    mond: SVGA('<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>'),
    auf: SVGA('<path d="m6 15 6-6 6 6"/>'), ab: SVGA('<path d="m6 9 6 6 6-6"/>'),
    plus: SVGA('<path d="M12 5v14M5 12h14"/>'), minus: SVGA('<path d="M5 12h14"/>'),
  };
  // Pfeil in Zugrichtung (0° = nach Norden/oben)
  const zugPfeil = grad => `<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(${Math.round(grad)} 12 12)"><path d="M12 20V5M6.5 10.5 12 5l5.5 5.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`;
  // Windrose: Pfeil zeigt, wohin der Wind zieht; Spitze außen mit „N“
  function rose(von) {
    const zug = GG.ausbreitungsrichtung(von);
    return `<svg class="lg-rose" viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="44" fill="none" stroke="currentColor" stroke-opacity=".25" stroke-width="2"/>
      ${['N', 'O', 'S', 'W'].map((t, i) => { const a = i * Math.PI / 2; return `<text x="${50 + Math.sin(a) * 36}" y="${50 - Math.cos(a) * 36 + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="currentColor" opacity="${t === 'N' ? 1 : .55}">${t}</text>`; }).join('')}
      <g transform="rotate(${Math.round(zug)} 50 50)"><path d="M50 78 V24 M38 36 L50 22 L62 36" fill="none" stroke="var(--akzent)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`;
  }

  // ---------------------------------------------------------------- Standort
  // Standort: GPS des Geräts (Grundlage für Wind und Karte); hat das Gerät den Standort verweigert, nur auf Knopfdruck neu fragen.
  // Ohne GPS: zuletzt bekannter Standort, sonst Miehlen.
  async function standortHolen({ gps = false } = {}) {
    const gemerkt = LS.get('gsz-ort');
    if (navigator.geolocation && (gps || LS.get('gsz-gps') !== false)) {
      try {
        const pos = await new Promise((ok, fehler) => navigator.geolocation.getCurrentPosition(ok, fehler, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60 * 1000 }));
        const ort = { lat: Math.round(pos.coords.latitude * 1e5) / 1e5, lon: Math.round(pos.coords.longitude * 1e5) / 1e5, genau: Math.round(pos.coords.accuracy || 0),
          gps: true, zeit: Date.now(), name: '' };
        if (gemerkt && gemerkt.gps && gemerkt.name && Math.abs(gemerkt.lat - ort.lat) < 3e-4 && Math.abs(gemerkt.lon - ort.lon) < 3e-4) ort.name = gemerkt.name;
        LS.set('gsz-ort', ort); LS.set('gsz-gps', true);
        return ort;
      } catch (e) {
        if (e && e.code === 1) LS.set('gsz-gps', false);
        if (gps) throw new Error(e && e.code === 1 ? 'Standort nicht erlaubt (Einstellungen › Datenschutz › Ortungsdienste › Safari bzw. die App).' : 'Standort nicht ermittelbar.');
      }
    }
    return gemerkt || MIEHLEN;
  }
  // Ortsname zum Standort (OpenStreetMap/Nominatim, frei; gemerkt je ca. 10 m)
  async function ortName(ort) {
    if (!ort || ort.standard) return 'Miehlen (Standard)';
    const k = ort.lat.toFixed(4) + ',' + ort.lon.toFixed(4), cache = LS.get('gsz-ortnamen') || {};
    if (cache[k]) return cache[k];
    const j = await json(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${ort.lat}&lon=${ort.lon}&zoom=18&addressdetails=1&accept-language=de`);
    const a = (j && j.address) || {};
    const name = [[a.road, a.house_number].filter(Boolean).join(' '), a.village || a.town || a.city || a.hamlet || a.municipality || ''].filter(Boolean).join(', ') || (j && j.display_name) || '';
    if (name) { cache[k] = name; const n = Object.keys(cache); if (n.length > 60) delete cache[n[0]]; LS.set('gsz-ortnamen', cache); }
    return name;
  }
  const ortText = o => !o || o.standard ? 'Miehlen (Standard – Standort nicht verfügbar)' : `${o.name || 'wird ermittelt …'}${o.gps ? ` (GPS${o.genau ? ' ±' + o.genau + ' m' : ''})` : ''}`;

  // ---------------------------------------------------------------- Wind: DWD (Bright Sky – frei, ohne Schlüssel)
  async function json(url) {
    let r;
    try { r = await fetch(url, { headers: { Accept: 'application/json' } }); }
    catch (e) {
      // Programm (Electron): notfalls über den Hauptprozess
      if (window.csa && window.csa.wetter) { const x = await window.csa.wetter(url); if (!x.ok) throw new Error('Wetterdienst antwortet mit ' + x.status); return JSON.parse(x.text); }
      throw e;
    }
    if (!r.ok) throw new Error('Wetterdienst antwortet mit ' + r.status);
    return r.json();
  }
  const stationVon = (d, feld) => {
    const id = (d.weather && d.weather.fallback_source_ids && d.weather.fallback_source_ids[feld]) || (d.weather && d.weather.source_id);
    return (d.sources || []).find(s => s.id === id) || (d.sources || [])[0] || null;
  };
  async function dwdAbrufen(ort) {
    const q = `lat=${ort.lat}&lon=${ort.lon}&tz=Europe/Berlin`;
    const jetzt = new Date(), bis = new Date(jetzt.getTime() + 7 * 3600 * 1000);
    const [akt, vorh] = await Promise.all([
      json(`https://api.brightsky.dev/current_weather?${q}`),
      json(`https://api.brightsky.dev/weather?${q}&date=${encodeURIComponent(jetzt.toISOString())}&last_date=${encodeURIComponent(bis.toISOString())}`).catch(() => null),
    ]);
    const w = akt.weather || {};
    const richtung = w.wind_direction_10 ?? w.wind_direction_30 ?? w.wind_direction_60;
    const kmh = w.wind_speed_10 ?? w.wind_speed_30 ?? w.wind_speed_60;
    if (richtung === null || richtung === undefined) throw new Error('Keine Windmessung in der Nähe.');
    const st = stationVon(akt, 'wind_direction_10');
    // nächste DWD-Station zum Standort überhaupt (Bright Sky: source_id); misst sie keinen Wind, kommt der Wind von der nächsten Station mit Windmessung
    const naechste = (akt.sources || []).find(s => s.id === w.source_id) || null;
    return {
      richtung, kmh: kmh ?? null, boeen: w.wind_gust_speed_10 ?? w.wind_gust_speed_30 ?? null, temperatur: w.temperature ?? null,
      zeit: w.timestamp || jetzt.toISOString(), abgerufen: Date.now(), ort,
      station: st ? { name: st.station_name, km: Math.round((st.distance || 0) / 100) / 10 } : null,
      naechste: naechste && st && naechste.id !== st.id ? { name: naechste.station_name, km: Math.round((naechste.distance || 0) / 100) / 10 } : null,
      vorhersage: vorh && Array.isArray(vorh.weather) ? vorh.weather.filter(x => x.wind_direction !== null && new Date(x.timestamp) > jetzt).slice(0, 6)
        .map(x => ({ zeit: x.timestamp, richtung: x.wind_direction, kmh: x.wind_speed })) : [],
    };
  }
  // Windy als zweite Quelle war in 2.3.0 und 2.4.0 eingebaut und ist auf Lucas’ Wunsch wieder entfernt (2.4.1) – Reste auf dem
  // Gerät (gewählte Quelle, Schlüssel, ein gemerkter Windy-Wert) werden einmal gelöscht bzw. nicht mehr benutzt
  LS.set('gsz-wind-quelle', null); LS.set('gsz-wetter', null);
  async function windAbrufen(ort) { return { ...(await dwdAbrufen(ort)), art: 'dwd' }; }
  // Wind für einen beliebigen Ort (z. B. den Einsatzort bei der Anfahrt): gemerkt je Ort (≤ 20 min, ca. 2 km), ohne Netz der letzte Wert dort
  async function windAn(ort, { frisch = false } = {}) {
    const alt = LS.get('gsz-wind-ziel'), gleich = alt && alt.ort && Math.abs(alt.ort.lat - ort.lat) < 0.02 && Math.abs(alt.ort.lon - ort.lon) < 0.02;
    if (!frisch && gleich && Date.now() - alt.abgerufen < WIND_GUELTIG_MS) return alt;
    try { const w = await windAbrufen({ lat: ort.lat, lon: ort.lon, name: ort.name || '' }); LS.set('gsz-wind-ziel', w); return w; }
    catch (e) { if (gleich) return { ...alt, alt: true, fehler: e.message }; throw e; }
  }
  // Wind: gemerkter Wert (≤ 20 min, gleicher Ort), sonst neu; manuell bestimmter Wind (≤ 6 h) hat Vorrang
  async function wind({ frisch = false, gps = false } = {}) {
    const gemerkt = LS.get('gsz-wind'), alt = gemerkt && gemerkt.art !== 'windy' ? gemerkt : null;
    const ort = await standortHolen({ gps });
    const gleicherOrt = alt && alt.ort && Math.abs(alt.ort.lat - ort.lat) < 0.02 && Math.abs(alt.ort.lon - ort.lon) < 0.02;
    if (!frisch && !gps && alt && gleicherOrt && Date.now() - alt.abgerufen < WIND_GUELTIG_MS) return alt;
    try { const w = await windAbrufen(ort); LS.set('gsz-wind', w); return w; }
    catch (e) { if (alt) return { ...alt, alt: true, fehler: e.message }; throw e; }
  }
  function manuell() { const m = LS.get('gsz-wind-manuell'); return m && Date.now() - m.zeit < MANUELL_GUELTIG_MS ? m : null; }
  const windRichtung = w => { const m = manuell(); return m ? m.richtung : w ? w.richtung : null; };

  // gross: mit Windrose (nur unter „Absperren“), sonst eine Zeile mit Pfeil
  function windHtml(w, fehler, gross = false) {
    const m = manuell();
    const von = m ? m.richtung : w ? w.richtung : null;
    if (von === null) return `<div class="lg-platz">${fehler ? 'Wind nicht abrufbar (' + esc(fehler) + '). Neu abrufen oder den Wind vor Ort eingeben.' : 'Wind wird abgerufen …'}</div>`;
    const r = GG.himmelsrichtung(von), zug = GG.himmelsrichtung(GG.ausbreitungsrichtung(von));
    const kmh = !m && w && w.kmh !== null ? w.kmh : null;
    const staerke = kmh !== null ? `${Math.round(kmh)} km/h${w.boeen ? `, Böen ${Math.round(w.boeen)}` : ''} · ${GG.beaufort(kmh)} Bft` : '';
    const quelle = m ? `vor Ort bestimmt um ${uhrzeit(m.zeit)}${w && w.kmh !== null && w.kmh !== undefined ? ` · Windgeschwindigkeit DWD ${Math.round(w.kmh)} km/h` : ''}` :
      `DWD-Station ${w.station ? esc(w.station.name) + (w.station.km ? ` (${zahlText(w.station.km)} km)` : '') : ''} – nächste Station mit Windmessung, Messung ${uhrzeit(w.zeit)}${w.alt ? ' · <b>Stand ohne Netz</b>' : ''}` +
      (w.naechste ? `<br>Die nähere DWD-Station ${esc(w.naechste.name)} (${zahlText(w.naechste.km)} km) misst keinen Wind.` : '');
    const stand = LS.get('gsz-ort') || (w && w.ort);
    // Standort: echte Position (GPS) mit Alter; ohne Ortung deutlich kennzeichnen – dann gilt der Wind nicht für den Einsatzort
    const veraltet = stand && !stand.standard && stand.zeit && Date.now() - stand.zeit > 15 * 60 * 1000;
    const anderswo = !m && w && w.ort && stand && !stand.standard && (Math.abs(w.ort.lat - stand.lat) > 0.02 || Math.abs(w.ort.lon - stand.lon) > 0.02);
    const standHtml = !stand || stand.standard
      ? `<small class="lg-standort lg-standort-warn">${ICON.ort}<b>Standort nicht verfügbar</b> – Wind gilt für Miehlen. Ortung erlauben und „Standort neu bestimmen“ tippen.</small>`
      : `<small class="lg-standort">${ICON.ort}Standort: ${esc(ortText(stand))}${veraltet ? ` · <b>Stand ${uhrzeit(new Date(stand.zeit).toISOString())} – nicht aktuell</b>` : ''}${anderswo ? ' · Wind noch für den vorigen Standort' : ''}</small>`;
    const vorh = !m && w && w.vorhersage && w.vorhersage.length ? `<div class="lg-vorh" aria-label="Vorhersage">${w.vorhersage.map(v =>
      `<span>${uhrzeit(v.zeit)}${zugPfeil(GG.ausbreitungsrichtung(v.richtung))}<b>${GG.himmelsrichtung(v.richtung)}</b>${v.kmh !== null ? Math.round(v.kmh) + ' km/h' : ''}</span>`).join('')}</div>` : '';
    const aus = `Wind aus ${esc(GG.RICHTUNG_LANG[r] || r)} (${Math.round(von)}°)`, nach = esc(GG.RICHTUNG_LANG[zug] || zug);
    return `<div class="lg-wind${gross ? '' : ' kompakt'}">${gross ? rose(von) + `
      <b class="gross">${aus}</b>
      <span>Ausbreitung nach <span class="zug">${nach}</span>${staerke ? ' · ' + staerke : ''}</span>` : zugPfeil(GG.ausbreitungsrichtung(von)).replace('<svg', '<svg class="lg-wind-pfeil"') + `
      <b class="gross">Ausbreitung nach ${nach}</b>
      <span>${aus}${staerke ? ' · ' + staerke : ''}</span>`}
      <small>${quelle}</small>${standHtml}</div>${vorh}
      <div class="lg-klein" style="margin-top:.45rem">Anfahrt und Aufstellung möglichst mit dem Wind im Rücken – also aus Richtung <b>${esc(GG.RICHTUNG_LANG[r] || r)}</b>.</div>`;
  }
  const kompassHtml = () => { const m = manuell(), r = m ? GG.himmelsrichtung(m.richtung) : '';
    return `<div class="lg-klein" style="margin-top:.6rem">Wind vor Ort bestimmt? Der Wind kommt aus …</div><div class="lg-kompass">${[['N', 0], ['NO', 45], ['O', 90], ['SO', 135], ['S', 180], ['SW', 225], ['W', 270], ['NW', 315]]
      .map(([t, g]) => `<button type="button" data-wind="${g}" class="${t === r ? 'an' : ''}">${t}</button>`).join('')}</div>`; };

  // Karte „Wind“ mit Knöpfen; nachher: Rückruf nach jedem Neuzeichnen (z. B. Skizze aktualisieren)
  function windKarteBeleben(el, nachher) {
    const ziel = el.querySelector('[data-lg-wind]');
    if (!ziel) return;
    let w = LS.get('gsz-wind'), fehler = '';
    if (w && w.art === 'windy') w = null;                // Wert aus der Zeit mit Windy (2.3.0/2.4.0) nicht mehr zeigen
    const zeichnen = () => {
      ziel.innerHTML = windHtml(w, fehler, ziel.dataset.lgWind === 'gross') + `
        <div class="lg-knoepfe">
        <button type="button" class="knopf" data-lg="neu">${ICON.neu}Neu abrufen</button>
        <button type="button" class="knopf" data-lg="gps">${ICON.ort}Standort neu bestimmen</button>
        ${manuell() ? '<button type="button" class="knopf" data-lg="dwd">DWD-Wert verwenden</button>' : '<button type="button" class="knopf" data-lg="manuell">Wind vor Ort eingeben</button>'}</div>
        <div data-lg-kompass hidden>${kompassHtml()}</div>`;
      ziel.querySelector('[data-lg="neu"]').addEventListener('click', () => laden({ frisch: true }));
      ziel.querySelector('[data-lg="gps"]').addEventListener('click', () => laden({ gps: true }));
      const dwd = ziel.querySelector('[data-lg="dwd"]'); if (dwd) dwd.addEventListener('click', () => { LS.set('gsz-wind-manuell', null); zeichnen(); });
      const man = ziel.querySelector('[data-lg="manuell"]'); if (man) man.addEventListener('click', () => { ziel.querySelector('[data-lg-kompass]').hidden = false; man.remove(); });
      for (const b of ziel.querySelectorAll('[data-wind]')) b.addEventListener('click', () => { LS.set('gsz-wind-manuell', { richtung: Number(b.dataset.wind), zeit: Date.now() }); zeichnen(); });
      if (nachher) nachher(windRichtung(w), w);
    };
    async function laden(opt = {}) {
      fehler = '';
      if (!w) zeichnen();
      try { w = await wind(opt); } catch (e) { fehler = e.message; }
      if (ziel.isConnected) zeichnen();
      const o = LS.get('gsz-ort');
      if (o && o.gps && !o.name) {
        try { const n = await ortName(o); const neu = LS.get('gsz-ort'); if (neu && neu.lat === o.lat && neu.lon === o.lon) { neu.name = n; LS.set('gsz-ort', neu); } if (ziel.isConnected) zeichnen(); }
        catch { /* ohne Ortsnamen */ }
      }
    }
    zeichnen();
    laden();
  }

  // ---------------------------------------------------------------- Absperrung
  // Skizze (nicht maßstäblich): Kreis = Erstabsperrung, Fläche in Zugrichtung = Schutzabstand (ERG) bzw. Gefahr in Windrichtung
  function skizzeSvg({ absperren_m, absperr_m, schutz_km, zone_m, zugGrad }) {
    const zug = zugGrad === null || zugGrad === undefined ? null : Math.round(zugGrad);
    const zone = zug === null ? '' : `<g transform="rotate(${zug} 150 150)">
        <path d="M150 150 L118 50 Q150 34 182 50 Z" fill="var(--warn)" fill-opacity=".28" stroke="var(--warn)" stroke-width="2"/>
        <path d="M150 128 V58 M141 70 L150 56 L159 70" fill="none" stroke="var(--warn)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      </g>`;
    const zl = zug === null ? null : { x: 150 + Math.sin(zug * Math.PI / 180) * 118, y: 150 - Math.cos(zug * Math.PI / 180) * 118 };
    const anf = zug === null ? null : { x: 150 - Math.sin(zug * Math.PI / 180) * 112, y: 150 + Math.cos(zug * Math.PI / 180) * 112 };
    return `<svg class="lg-skizze" viewBox="0 0 300 300" role="img" aria-label="Skizze der Absperrung (nicht maßstäblich)">
      <circle cx="150" cy="150" r="140" fill="none" stroke="currentColor" stroke-opacity=".12" stroke-dasharray="4 5"/>
      ${zone}
      ${absperr_m ? '<circle cx="150" cy="150" r="78" fill="var(--good)" fill-opacity=".08" stroke="var(--good)" stroke-width="2" stroke-dasharray="6 5"/>' : ''}
      <circle cx="150" cy="150" r="46" fill="var(--crit)" fill-opacity=".2" stroke="var(--crit)" stroke-width="2.5"/>
      <circle cx="150" cy="150" r="6" fill="var(--crit)"/>
      <text x="150" y="${150 + 62}" text-anchor="middle">${absperren_m ? 'Gefahrenbereich ' + meter(absperren_m) : 'Gefahrenstelle'}</text>
      ${absperr_m ? `<text x="150" y="${150 + 94}" text-anchor="middle" style="opacity:.8">Absperrbereich ${meter(absperr_m)}</text>` : ''}
      ${zl ? `<text x="${zl.x > 200 ? 294 : zl.x < 100 ? 6 : zl.x}" y="${Math.min(288, Math.max(14, zl.y))}" text-anchor="${zl.x > 200 ? 'end' : zl.x < 100 ? 'start' : 'middle'}">${schutz_km ? 'ERG: Schutz ' + zahlText(schutz_km) + ' km' : zone_m ? 'ERG: Räumung ' + meter(zone_m) : 'Ausbreitung'}</text>` : ''}
      ${anf ? `<g transform="translate(${anf.x} ${anf.y})"><circle r="13" fill="var(--good)" fill-opacity=".25" stroke="var(--good)" stroke-width="2"/><text y="4" text-anchor="middle" style="font-size:10px">FW</text></g>` : ''}
      <g transform="translate(26 30)"><path d="M0 14 V-12 M-7 -4 L0 -13 L7 -4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><text x="0" y="28" text-anchor="middle">N</text></g>
      <text x="292" y="294" text-anchor="end" style="font-size:9px;opacity:.6">nicht maßstäblich</text></svg>`;
  }

  // Abstände für eine UN-Nummer (Inhalt der Karte bzw. des Reiters „Lage“)
  const km = (wert, plus) => wert === null || wert === undefined ? '–' : (plus ? '> ' : '') + zahlText(wert) + ' km';
  function jetztNacht() { const o = LS.get('gsz-ort') || MIEHLEN; try { return GG.istNacht(o.lat, o.lon); } catch { const h = new Date().getHours(); return h < 7 || h >= 18; } }
  function abstaendeHtml(un, { voll = false } = {}) {
    const a = un ? GG.absperrung(un) : null;
    const nacht = jetztNacht(), w = LS.get('gsz-wind'), wk = GG.windklasse(w && !manuell() ? w.kmh : null);
    const tn = (x, k) => x ? `<b class="${nacht ? '' : 'jetzt'}">Tag ${km(x.tag_km, x.tag_plus)}</b> · <b class="${nacht ? 'jetzt' : ''}">Nacht ${km(x.nacht_km, x.nacht_plus)}</b>` : '';
    const kacheln = [];
    const lfNr = a ? [...new Set(a.leitfaeden.map(l => l.nr + (l.polymer ? 'P' : '')))].join('/') : '';
    if (a && a.absperren_m) kacheln.push(`<div class="lg-abstand" style="--c:var(--crit)"><b>${meter(a.absperren_m)}</b><span>ERG: sofort in alle Richtungen absperren${a.absperren_fest_m ? ` (Feststoffe ${meter(a.absperren_fest_m)})` : ''} · Leitfaden ${esc(lfNr)}</span></div>`);
    if (a && a.schutz && a.schutz.klein) kacheln.push(`<div class="lg-abstand" style="--c:var(--warn)"><span>Kleiner Austritt (bis ca. 200 l): absperren ${meter(a.schutz.klein.absperren_m)}, Schutz in Windrichtung</span><b style="font-size:var(--schrift-m)">${tn(a.schutz.klein)}</b></div>`);
    if (a && a.schutz && a.schutz.gross) kacheln.push(`<div class="lg-abstand" style="--c:var(--ser)"><span>Großer Austritt: absperren ${meter(a.schutz.gross.absperren_m)}, Schutz in Windrichtung</span><b style="font-size:var(--schrift-m)">${tn(a.schutz.gross)}</b></div>`);
    if (a && !a.schutz && a.gross_m) kacheln.push(`<div class="lg-abstand" style="--c:var(--ser)"><b>${meter(a.gross_m)}</b><span>großer Austritt: Räumung ${a.grossRichtung ? 'in Windrichtung ' : ''}erwägen</span></div>`);
    if (a && a.brand_m) kacheln.push(`<div class="lg-abstand" style="--c:var(--ser)"><b>${meter(a.brand_m)}</b><span>${esc(a.brandText || 'Brand eines Tanks: in alle Richtungen absperren')}</span></div>`);
    if (a && !a.schutz && a.schutzWasser && a.schutzWasser.klein) kacheln.push(`<div class="lg-abstand" style="--c:var(--akzent)"><span>Austritt in ein Gewässer (giftige Gase): absperren ${meter(a.schutzWasser.klein.absperren_m)}, Schutz</span><b style="font-size:var(--schrift-m)">${tn(a.schutzWasser.klein)}</b></div>`);
    // Tabelle 3: große Austritte der sechs häufigen giftigen Gase je Behälter und Wind
    let t3 = '';
    if (voll && a && a.tabelle3) {
      const wert = (x, i) => `<span class="${i === wk ? 'jetzt' : ''}">${km(x.km, x.plus).replace(' km', '')}</span>`;
      t3 = `<details class="ez-mehr" style="margin-top:.55rem" open><summary>Großer Austritt nach Behälter und Wind (ERG Tabelle 3)</summary><div class="inhalt">
        <table class="ez-tabelle lg-t3"><thead><tr><th>Behälter</th><th>absperren</th><th>Schutz ${nacht ? 'nachts' : 'tags'} in km<br><small>Wind schwach · mäßig · stark</small></th></tr></thead>
        <tbody>${a.tabelle3.behaelter.map(b => `<tr><td>${esc(b.art)}</td><td>${meter(b.absperren_m)}</td><td class="km">${(nacht ? b.nacht : b.tag).map(wert).join(' · ')}</td></tr>`).join('')}</tbody></table>
        <div class="lg-klein">${nacht ? 'Nachtwerte – jetzt ist Nacht' : 'Tagwerte – jetzt ist Tag'} (Sonnenstand). Wind: schwach unter 10 km/h, mäßig 10–20, stark über 20${wk !== null ? '; der aktuelle Wind ist hervorgehoben' : ''}.</div></div></details>`;
    }
    const gl = GG.GRUNDLAGEN[grundlage()], rg = GG.regeln(grundlage());
    const bereiche = `<div class="lg-abstaende" data-lg-bereiche><div class="lg-abstand" style="--c:var(--crit)"><b>${gl.gefahrenbereich_m} m</b><span>Gefahrenbereich – ${esc(gl.gefahrText)}</span></div>
      <div class="lg-abstand strich" style="--c:var(--good)"><b>${gl.absperrbereich_m ? gl.absperrbereich_m + ' m' : 'nach Lage'}</b><span>Absperrbereich – ${esc(gl.absperrText)}</span></div></div>`;
    const fwHtml = voll && rg.length ? `<div style="margin-top:.7rem"><b style="font-size:var(--schrift-s)">${esc(gl.lang)}</b><ul class="lg-fwdv lg-klein" style="margin:.3rem 0 0;padding-left:1.05rem">${rg.map(f => `<li><b>${esc(f.titel)}:</b> ${esc(f.text)} <i>(${esc(f.quelle)})</i></li>`).join('')}</ul></div>` : '';
    const lf = a ? a.leitfaeden : [];
    const lfHtml = voll && lf.length ? `<div class="lg-klein" style="margin-top:.5rem">${[...new Map(lf.map(l => [l.nr + l.name, l])).values()].map(l => `ERG-Leitfaden <b>${esc(l.nr)}${l.polymer ? 'P' : ''}</b>${l.titel ? ' – ' + esc(l.titel) : ''}${l.name ? ` (${esc(l.name)})` : ''}`).join('<br>')}</div>` : '';
    const hinweise = a && a.hinweise.length ? `<div class="ez-warn" style="margin-top:.5rem">${a.hinweise.map(esc).join('<br>')}</div>` : '';
    const ohne = !a || (!a.absperren_m && !lf.length) ? `<div class="lg-klein">${un ? `Für UN ${esc(un)} liegen keine ERG-Anhaltswerte vor.` : 'Keine UN-Nummer bekannt – Bereiche nach Lage und Erkundung.'}</div>` : '';
    const schutz_km = a && a.schutz && a.schutz.klein ? (nacht ? a.schutz.klein.nacht_km : a.schutz.klein.tag_km) : null;
    return { html: (voll ? reglerHtml() : '') + bereiche + `<div class="lg-ergaenzend">Ergänzend${un ? ' für UN ' + esc(un) : ''}: Anhaltswerte nach ERG 2024</div>` +
      (kacheln.length ? `<div class="lg-abstaende">${kacheln.join('')}</div>` : '') + ohne + hinweise + t3 + lfHtml + fwHtml +
      `<div class="lg-quelle">Grundlage: ${esc(gl.lang)}${grundlage() === 'fwdv500' ? ' (freigegeben)' : ''}. Die ERG-Werte (Emergency Response Guidebook 2024, Tag/Nacht nach Sonnenstand) helfen beim Anpassen nach der Erkundung. Lage, Messwerte und Weisung der Einsatzleitung gehen vor.</div>`,
      gefahr_m: gl.gefahrenbereich_m, absperr_m: gl.absperrbereich_m, erg_m: a && a.absperren_m, schutz_km, zone_m: !schutz_km && a && a.gross_m ? a.gross_m : null };
  }

  // ---------------------------------------------------------------- Ausbreitung (Olive): Zeit und Öffnungswinkel, je Gerät gemerkt
  // gsz-ausbreitung = { min: 5 | 10 | 15 | 30 | 60 | 'austritt' | 0 (aus), winkel: 90 | 60 | 45 }; gsz-austritt = { zeit } (12 h gültig)
  const AUSTRITT_GUELTIG_MS = 12 * 3600 * 1000;
  const ausbStand = () => { const x = LS.get('gsz-ausbreitung') || {};
    const min = x.min === 'austritt' || x.min === 0 || GG.AUSBREITUNG.minuten.includes(x.min) ? x.min : 10;
    return { min, winkel: GG.AUSBREITUNG.winkel.includes(x.winkel) ? x.winkel : 90 }; };
  const austritt = () => { const a = LS.get('gsz-austritt'); return a && Date.now() - a.zeit < AUSTRITT_GUELTIG_MS ? a.zeit : null; };
  function austrittFragen() {
    const jetzt = new Date(), vor = austritt() ? new Date(austritt()) : jetzt;
    const t = prompt('Seit wann tritt der Stoff aus? Uhrzeit (z. B. 14:05):', `${p2(vor.getHours())}:${p2(vor.getMinutes())}`);
    if (t === null) return false;
    const m = /^\s*(\d{1,2})[:.](\d{2})\s*$/.exec(t);
    if (!m || +m[1] > 23 || +m[2] > 59) { melde('Bitte als Uhrzeit eingeben, z. B. 14:05.', 5000); return false; }
    const d = new Date(jetzt); d.setHours(+m[1], +m[2], 0, 0);
    if (d - jetzt > 5 * 60e3) d.setDate(d.getDate() - 1);            // „23:50“ kurz nach Mitternacht = gestern
    LS.set('gsz-austritt', { zeit: d.getTime() });
    return true;
  }
  // Olive bzw. Windstille-Kreis für die Karte und der Text darunter: { olive, still, info }
  function ausbreitungPlanen(w, von) {
    const st = ausbStand(), m = manuell();
    if (!st.min) return { olive: null, still: null, info: 'Ausbreitung ausgeblendet.' };
    if (von === null || von === undefined) return { olive: null, still: null, info: 'Die Ausbreitung erscheint, sobald der Wind bekannt ist.' };
    const kmh = w && w.kmh !== null && w.kmh !== undefined && isFinite(w.kmh) ? Number(w.kmh) : null;
    if (kmh === null) return { olive: null, still: null, info: 'Ohne Windgeschwindigkeit keine Ausbreitung – Wind neu abrufen.' };
    let min = st.min, seit = null;
    if (st.min === 'austritt') { seit = austritt(); min = seit ? Math.max(1, Math.ceil((Date.now() - seit) / 60e3)) : 10; }
    const a = GG.ausbreitung(kmh, min);
    const wText = `${Math.round(kmh)} km/h${m ? ', Richtung vor Ort bestimmt' : ''} · DWD`;
    const grund = 'Stufenmodell der vfdb-Richtlinie 10/05, Stufe 2';
    if (a.still) return { olive: null, still: { m: GG.AUSBREITUNG.still_m, text: 'Windstille: Kreis 500 m um die Austrittsstelle (500 bis 1000 m)', kurz: 'Windstille: 500 m (bis 1 km)' },
      info: `<b>Windstille</b> (${esc(wText)}): Kreis von 500 bis 1000 m um die Austrittsstelle statt einer Keule (${grund}).` };
    const zeit = seit ? `seit Austritt ${uhrzeit(seit)} (${min} min)` : `nach ${min} min`;
    const dreht = !m && w.vorhersage ? GG.windDreht(w.vorhersage, von, min) : null;
    return {
      olive: { laenge_m: a.laenge_m, winkel: st.winkel, text: `Ausbreitung ${zeit}: Wolkenfront bis ca. ${meter(a.laenge_m)}`, kurz: `${seit ? 'jetzt' : min + ' min'}: ${meter(a.laenge_m)}` },
      still: null,
      info: `<b>Wolkenfront ${esc(zeit)}: bis ca. ${meter(a.laenge_m)}</b> in Zugrichtung (Wind ${esc(wText)}). ` +
        `Keule ${st.winkel}°${st.winkel === 90 ? ', solange Stoff und Menge unbekannt' : ' nach MET'} (${grund}). Annahme: der Wind bleibt gleich; Bebauung und Gelände lenken ab, Messungen gehen vor.` +
        (a.schwach ? ' <b>Sehr leichter Wind:</b> Richtung unsicher – im Zweifel Kreis von 500 bis 1000 m.' : '') +
        (dreht ? ` <b>Achtung:</b> laut Vorhersage dreht der Wind bis ${uhrzeit(dreht.zeit)} auf ${esc(GG.RICHTUNG_LANG[GG.himmelsrichtung(dreht.richtung)] || '')} (${Math.round(dreht.richtung)}°).` : '') +
        (seit ? ' <a href="#" data-lg-austritt>Austrittszeit ändern</a>' : ''),
    };
  }
  const ausbText = min => min === 'austritt' ? 'seit Austritt' : min ? min + ' min' : 'aus';
  // stufen: zusätzlich große ±-Knöpfe, die durch die Minuten schalten (Lagekarte)
  const ausbHtml = (stufen = false) => { const st = ausbStand();
    return `<div class="lg-ausb" data-lg-ausb>
      ${stufen ? `<div class="lg-stufe" role="group" aria-label="Zeit der Ausbreitung"><button type="button" data-lg-stufe="-1" aria-label="kürzere Zeit">${ICON.minus}</button><b data-lg-stufe-wert aria-live="polite">${ausbText(st.min)}</b><button type="button" data-lg-stufe="1" aria-label="längere Zeit">${ICON.plus}</button></div>` : ''}
      <div class="lg-ausb-zeile"><span class="lg-ausb-titel">Ausbreitung nach</span><div class="lg-seg" role="radiogroup" aria-label="Ausbreitung nach">
        ${[...GG.AUSBREITUNG.minuten, 'austritt', 0].map(x => `<button type="button" role="radio" aria-checked="${st.min === x}" data-lg-min="${x}">${ausbText(x)}</button>`).join('')}</div></div>
      <div class="lg-ausb-zeile"><span class="lg-ausb-titel">Öffnungswinkel</span><div class="lg-seg" role="radiogroup" aria-label="Öffnungswinkel der Keule">
        ${GG.AUSBREITUNG.winkel.map(g => `<button type="button" role="radio" aria-checked="${st.winkel === g}" data-lg-winkel="${g}">${g}°</button>`).join('')}</div></div>
      <div class="lg-klein" data-lg-ausb-info></div></div>`; };

  // Übersicht eines Stoffs: zwei Zeilen (Bereiche, Wind), alles Weitere unter „Absperren“; beleben() lädt den Wind nach
  const klZeile = (symbol, haupt, zusatz) => `<span class="kl-symbol" aria-hidden="true">${symbol}</span><span class="kl-text"><b>${esc(haupt)}</b><small>${esc(zusatz)}</small></span>`;
  function klWind(w) {
    const von = windRichtung(w), m = manuell(), lang = g => GG.RICHTUNG_LANG[GG.himmelsrichtung(g)];
    if (von === null || von === undefined) return klZeile(ICON.wind, 'Wind nicht bekannt', 'Wind abrufen');
    const zug = GG.ausbreitungsrichtung(von), kmh = !m && w.kmh !== null && w.kmh !== undefined ? Math.round(w.kmh) + ' km/h' : '';
    return klZeile(zugPfeil(zug), 'Ausbreitung nach ' + lang(zug), ['Wind aus ' + lang(von), m ? 'vor Ort bestimmt' : kmh, uhrzeit(m ? m.zeit : w.zeit), !m && w.alt ? 'Stand ohne Netz' : ''].filter(Boolean).join(', '));
  }
  function kurzHtml(stoff, basis) {
    const ab = abstaendeHtml(stoff && stoff.transport && stoff.transport.un), ziel = esc(basis) + '/lage';
    return `<a class="kl-zeile" href="${ziel}">${klZeile(ICON.kreis, 'Gefahrenbereich ' + meter(ab.gefahr_m),
      `Absperrbereich ${ab.absperr_m ? meter(ab.absperr_m) : 'nach Lage'} (${grundlage() === 'fwdv500' ? 'FwDV 500' : 'RLP'})${ab.erg_m ? ` · ERG: sofort ${meter(ab.erg_m)} absperren` : ''}`)}</a>
      <a class="kl-zeile" href="${ziel}" data-kl-wind>${klWind(LS.get('gsz-wind'))}</a>`;
  }
  const kartenFeld = ab => `<div class="lg-karte" data-lg-karte data-abs="${ab.gefahr_m || ''}" data-absperr="${ab.absperr_m || ''}" data-erg="${ab.erg_m || ''}" data-schutz="${ab.schutz_km || ''}" data-zone="${ab.zone_m || ''}"><div class="lg-platz">Karte wird geladen …</div></div>`;
  const legendeHtml = ab => `<div class="lg-legende"><span><i class="schraff" style="--c:#8e4ec6"></i>Ausbreitung (Keule)</span><span><i style="--c:#e5484d"></i>Gefahrenbereich</span>${ab.absperr_m ? '<span><i class="strich" style="--c:#26a95b"></i>Absperrbereich</span>' : ''}${ab.erg_m && ab.erg_m > (ab.gefahr_m || 0) ? '<span><i class="gepunktet" style="--c:#f0794a"></i>ERG: sofort absperren</span>' : ''}${ab.schutz_km || ab.zone_m ? '<span><i style="--c:#f2b01e"></i>ERG: Zone in Windrichtung</span>' : ''}<span><i class="punkt" style="--c:#4c8df0"></i>mein Standort</span></div>`;
  const kartenKnoepfe = (weitere = '') => `<div class="lg-karte-knoepfe"><button type="button" class="knopf" data-lg-k="mitte">Unfallort = Kartenmitte</button><button type="button" class="knopf" data-lg-k="ich">Unfallort = mein Standort</button>
          <button type="button" class="knopf" data-lg-k="ganz">Alles zeigen</button>${weitere}
          <button type="button" class="knopf" data-lg-k="ringe" aria-pressed="${LS.get('gsz-karte-ringe') === true}">${ICON.ringe}Ringe 50/100/250 m</button><button type="button" class="knopf" data-lg-k="nacht" aria-pressed="${LS.get('gsz-karte-nacht') !== false}">${ICON.mond}Nachtkarte</button></div>`;
  const skizzeFeld = ab => `<div class="lg-klein" data-lg-k-info></div>
        <div data-lg-skizze hidden data-abs="${ab.gefahr_m || ''}" data-absperr="${ab.absperr_m || ''}" data-schutz="${ab.schutz_km || ''}" data-zone="${ab.zone_m || ''}"></div>`;
  // Lagekarte ohne Stoff: Karte vollflächig, darüber das Fenster „Lage“
  function lagekarteHtml() {
    const ab = abstaendeHtml(null);
    return `<div class="lk-buehne"><section class="lk-blatt" data-lk-blatt data-hoehe="klein" aria-label="Lage">
        <div class="lk-griff" data-lk-griff><div class="lk-kurz"><div class="lk-wind" data-lk-wind>Wind wird abgerufen …</div><div class="lg-stand" data-lg-stand></div></div>
          <button type="button" class="lk-knopf" data-lk="groesser" aria-label="Fenster größer">${ICON.auf}größer</button><button type="button" class="lk-knopf" data-lk="kleiner" aria-label="Fenster kleiner" disabled>${ICON.ab}kleiner</button></div>
        <div class="lk-inhalt"><div class="lk-teil"><h2>Wind</h2><div data-lg-wind></div></div>
          <div class="lk-teil"><h2>Ausbreitung</h2>${ausbHtml(true)}</div>
          <div class="lk-teil"><h2>Karte</h2>${kartenKnoepfe()}${legendeHtml(ab)}${skizzeFeld(ab)}</div>
          <div class="lk-teil"><h2>Bereiche</h2>${ab.html}<div class="lg-knoepfe"><a class="knopf" href="#einsatz">Stoff suchen</a></div></div></div></section>
      <div class="lg-karte-rahmen" data-lg-karte-rahmen>${kartenFeld(ab)}
        <div class="lk-suche" data-lk-suche><input type="search" data-lk-ort placeholder="Einsatzstelle: Adresse, Firma, Schule …" autocomplete="off" enterkeyhint="search"
          aria-label="Einsatzstelle suchen: Adresse, Firma oder Einrichtung – oder auf die Karte tippen"><div class="lk-treffer" data-lk-treffer aria-live="polite"></div>
          <div class="lk-vorschlag" data-lk-vorschlag hidden></div></div></div></div>`;
  }
  // Reiter „Lage“ eines Stoffs
  function stoffTeilHtml(stoff) {
    if (!stoff) return lagekarteHtml();
    const un = stoff.transport && stoff.transport.un;
    const ab = abstaendeHtml(un, { voll: true });
    return `<section class="kachel ez-karte"><h2>Wind</h2><div data-lg-wind="gross"></div></section>
      <section class="kachel ez-karte"><h2>Absperren${un ? ' · UN ' + esc(un) : ''}</h2><div class="lg-abs-karte">
        <div class="lg-stand karte" data-lg-stand></div>
        <div class="lg-karte-rahmen" data-lg-karte-rahmen>${kartenFeld(ab)}
          <div class="lg-karte-wind" data-lg-karte-wind hidden></div>
          <button type="button" class="lg-voll-auf" data-lg-k="voll" aria-label="Karte im Vollbild">${ICON.voll}Vollbild</button>
          <button type="button" class="lg-voll-zu" data-lg-k="voll" aria-label="Vollbild beenden">${ICON.zu}Schließen</button></div>
        ${ausbHtml()}
        ${legendeHtml(ab)}
        ${kartenKnoepfe(`<button type="button" class="knopf" data-lg-k="gross">Karte groß</button>
          <button type="button" class="knopf" data-lg-k="voll">${ICON.voll}Vollbild</button>`)}
        ${skizzeFeld(ab)}</div><div class="lg-abs-text">${ab.html}</div></section>`;
  }
  // Messen mit Prüfröhrchen: Stoff der ETW-Liste (Dräger-Messstrategie) → Röhrchen und ETW, Sprung in den Messmodus
  function messenHtml(stoff) {
    const U = window.GSZMessenUI;
    const ms = stoff && U ? [...(stoff.cas || []), ...((stoff.bestandteile || []).map(b => b.cas))].filter(Boolean).map(c => U.stoffVon(c)).find(Boolean) : null;
    if (!ms) return '';
    const zt = x => String(x).replace('.', ',');
    return `<section class="kachel ez-karte" id="lg-messen"><h2>Messen mit Prüfröhrchen</h2>
      <div class="lg-klein" style="margin-bottom:.5rem">${esc(ms.roehrchen.map(r => r.name + (r.huebe ? ' · ' + r.huebe + ' Hübe' : '')).join(' / '))} · ETW-4 ${ms.etw4 !== null ? zt(ms.etw4) + ' ppm' : '–'} · ETW-1 ${ms.etw1 !== null ? zt(ms.etw1) + ' ppm' : '–'}</div>
      <a class="knopf" href="#messen/bekannt/${encodeURIComponent(ms.cas.split(' ')[0])}">Mit Röhrchen messen</a></section>`;
  }
  // ---------------------------------------------------------------- Karte: Google-Schlüssel (zentral) und Steuerung
  // Einsatz/_App/Karte/karte.json = { google: '<Schlüssel der Maps JavaScript API>' } – gilt für alle Geräte; ohne Schlüssel OpenStreetMap
  const KARTE_PFAD = '_App/Karte/karte.json';
  const googleSchluessel = () => { const k = LS.get('gsz-karte'); return k && k.google ? String(k.google) : ''; };
  async function karteEinstLaden() {
    const E = einsatz(), a = E && E.ad && E.ad();
    if (!a || !a.verbunden || !a.verbunden() || !a.datei) return;
    if (!(E.dateien || []).some(d => !d.ordner && String(d.pfad).normalize('NFC') === KARTE_PFAD)) { if ((E.dateien || []).length && !(LS.get('gsz-karte') || {}).lokal) LS.set('gsz-karte', null); return; }
    try { const j = JSON.parse(await (await a.datei(KARTE_PFAD)).text()), l = LS.get('gsz-karte') || {};
      if (j && typeof j === 'object' && (!l.geaendert || !j.geaendert || String(j.geaendert) >= String(l.geaendert))) LS.set('gsz-karte', j); } catch { /* gemerkter Stand */ }
  }
  async function googleEinrichten() {
    const alt = googleSchluessel();
    const k = prompt(alt ? 'Google-Maps-Schlüssel ändern (leer = entfernen, dann OpenStreetMap):' :
      'Schlüssel der Google Maps JavaScript API eingeben (Google Cloud › APIs › Anmeldedaten). Er gilt für alle Geräte:', alt);
    if (k === null) return false;
    const E = einsatz(), a = E && E.ad && E.ad();
    if (!a || !a.ablegen || !a.verbunden()) { melde('Dafür braucht die App die Verbindung zum Dropbox-App-Ordner.', 6000); return false; }
    const neu = { google: k.trim(), geaendert: new Date().toISOString(), lokal: true };
    try { await a.ablegen('_App', 'Karte', [{ name: 'karte.json', blob: new Blob([JSON.stringify({ google: neu.google, geaendert: neu.geaendert }, null, 1)], { type: 'application/json' }) }]); }
    catch (e) { melde('Nicht gespeichert: ' + e.message, 7000); return false; }
    LS.set('gsz-karte', neu);
    melde(neu.google ? 'Google Maps eingerichtet – gilt für alle Geräte.' : 'Google-Schlüssel entfernt – Karte von OpenStreetMap.', 6000);
    return true;
  }
  // Wind auf der Karte (oben rechts)
  function windAufKarte(el, von, w) {
    const griff = el.querySelector('[data-lk-wind]');
    if (griff) { const zug = von === null || von === undefined ? null : GG.ausbreitungsrichtung(von);
      griff.innerHTML = zug === null ? 'Wind nicht bekannt' : `${zugPfeil(zug)}<span>Ausbreitung nach ${esc(GG.RICHTUNG_LANG[GG.himmelsrichtung(zug)])}</span>`; }
    const z = el.querySelector('[data-lg-karte-wind]');
    if (!z) return;
    if (von === null || von === undefined) { z.hidden = true; return; }
    const r = GG.himmelsrichtung(von), zug = GG.himmelsrichtung(GG.ausbreitungsrichtung(von));
    const v = w && w.kmh !== null && w.kmh !== undefined && isFinite(w.kmh) ? ` · ${Math.round(w.kmh)} km/h (DWD)` : '';
    z.innerHTML = `${zugPfeil(GG.ausbreitungsrichtung(von))}<span>Wind aus ${esc(GG.RICHTUNG_LANG[r] || r)} · Ausbreitung nach ${esc(GG.RICHTUNG_LANG[zug] || zug)}${v}</span>`;
    z.hidden = false;
  }
  // Wo steht man zum Unfallort? null = keine Aussage (Werte fehlen oder die Ungenauigkeit reicht über die nächste Grenze)
  function standLage(entfernung_m, genau_m, gefahr_m, absperr_m) {
    if (![entfernung_m, genau_m, gefahr_m].every(x => Number.isFinite(x) && x >= 0)) return null;
    const absperr = Number.isFinite(absperr_m) && absperr_m > gefahr_m ? absperr_m : null;
    if ([gefahr_m, absperr].some(x => x !== null && genau_m > Math.abs(entfernung_m - x))) return null;
    return entfernung_m <= gefahr_m ? 'gefahr' : absperr !== null && entfernung_m <= absperr ? 'absperr' : 'aussen';
  }
  function standHtml(pos, gefahr_m, absperr_m) {
    const u = GSZKarte.unfallort(), grau = t => `<span class="grau">${ICON.ort}${t}</span>`;
    // ohne festgelegten Unfallort (Standard bzw. automatisch der eigene Standort) wäre „außerhalb“ eine falsche Sicherheit
    if (!u || u.art === 'standard' || u.art === 'auto') return grau('Unfallort noch nicht festgelegt');
    if (!pos || !(pos.genau > 0) || Date.now() - pos.zeit > 60000) return grau('Standort nicht verfügbar');
    const e = GG.abstandM(u, pos), s = standLage(e, pos.genau, gefahr_m, absperr_m);
    if (!s) return grau(`Standort zu ungenau (±${Math.round(pos.genau)} m)`);
    return `<span class="${s}">Du stehst <b>${{ gefahr: 'im Gefahrenbereich', absperr: 'im Absperrbereich', aussen: 'außerhalb' }[s]}</b>${s === 'aussen' && !absperr_m ? ' des Gefahrenbereichs' : ''}</span>
      <span>${meter(e)} zum Unfallort · GPS ±${Math.round(pos.genau)} m</span>`;
  }
  // läuft nur, solange die Zeile zu sehen ist
  let wache = null;
  function standVerfolgen(el, k, gefahr_m, absperr_m) {
    if (wache) wache.aus();
    const z = el.querySelector('[data-lg-stand]'), geo = navigator.geolocation;
    if (!z) return;
    let id = null, pos = null;
    const zeigen = () => { z.innerHTML = standHtml(pos, gefahr_m, absperr_m); };
    const neu = p => { pos = { lat: p.coords.latitude, lon: p.coords.longitude, genau: p.coords.accuracy, zeit: Date.now() }; zeigen(); k.standort({ ...pos, gps: true }); };
    const an = () => { if (id === null && geo && LS.get('gsz-gps') !== false) id = geo.watchPosition(neu, () => { pos = null; zeigen(); }, { enableHighAccuracy: true, maximumAge: 5000 }); };
    const takt = setInterval(() => {
      if (!z.getClientRects().length) { aus(); return; }
      // im Stand meldet watchPosition nichts Neues – die Position sonst nachfragen
      if (id !== null && pos && Date.now() - pos.zeit > 25000) geo.getCurrentPosition(neu, () => {}, { enableHighAccuracy: true, maximumAge: 0, timeout: 10000 });
      zeigen();
    }, 5000);
    const aus = () => { clearInterval(takt); if (id !== null) geo.clearWatch(id); if (wache === diese) wache = null; };
    const diese = wache = { an, aus, zeigen };
    an(); zeigen();
  }
  // Karte im Reiter „Wind/Absperren“ starten: Unfallort = gemerkter Unfallort, sonst mein Standort (GPS)
  async function karteStarten(el, kEl, zugJetzt, ausbJetzt) {
    if (!window.GSZKarte) return null;
    const blatt = el.querySelector('[data-lk-blatt]'), info = el.querySelector('[data-lg-k-info]'), sk = el.querySelector('[data-lg-skizze]'), rahmen = el.querySelector('[data-lg-karte-rahmen]');
    const d = kEl.dataset, zahl = x => Number(x) || null, suche = el.querySelector('[data-lk-suche]');
    let tippen = null;
    await karteEinstLaden().catch(() => {});
    const st = await standortHolen().catch(() => MIEHLEN);
    const u = GSZKarte.unfallort() || GSZKarte.unfallortSetzen(st, st.gps ? 'auto' : 'standard');
    const nacht = jetztNacht(), schutz = zahl(d.schutz), zoneM = schutz ? schutz * 1000 : zahl(d.zone);
    let k;
    const infoZeigen = async () => {
      const o = GSZKarte.unfallort() || u;
      const art = o.art === 'hand' ? 'von Hand gesetzt' : o.art === 'gps' || o.art === 'auto' ? 'mein Standort' : o.art === 'anfahrt' ? 'Einsatzstelle' : 'Standard';
      const zeile = name => `<b>Unfallort:</b> ${esc(name || `${o.lat.toFixed(5)}, ${o.lon.toFixed(5)}`)} <i>(${art})</i> · Karte: ${k && k.art === 'google' ? 'Google Maps' : 'OpenStreetMap'}` +
        `${k && k.fehler ? ' <span>(Google: ' + esc(k.fehler) + ')</span>' : ''} · <a href="#" data-lg-google>${googleSchluessel() ? 'Google-Schlüssel ändern' : 'Google Maps einrichten'}</a>`;
      info.innerHTML = zeile('');
      if (wache) wache.zeigen();
      const g = () => { const a = info.querySelector('[data-lg-google]'); if (a) a.addEventListener('click', async e => { e.preventDefault(); if (await googleEinrichten()) neuAufbauen(); }); };
      g();
      try { const n = await ortName(o); if (n && info.isConnected) { info.innerHTML = zeile(n); g(); } } catch { /* Koordinaten bleiben */ }
    };
    try {
      k = await GSZKarte.zeigen(kEl, { unfallort: u, standort: st.standard ? null : st, gefahr_m: zahl(d.abs), absperr_m: zahl(d.absperr), ergAbs_m: zahl(d.erg),
        zone: zoneM ? { m: zoneM, text: schutz ? `ERG: Schutzabstand ${zahlText(schutz)} km in Windrichtung (${nacht ? 'Nacht' : 'Tag'})` : `ERG: Räumung in Windrichtung erwägen (${meter(zoneM)})`,
          kurz: schutz ? `ERG-Schutz ${zahlText(schutz)} km (${nacht ? 'Nacht' : 'Tag'})` : `ERG-Räumung ${meter(zoneM)}` } : null,
        zugGrad: zugJetzt(), ...(ausbJetzt ? (({ olive, still }) => ({ olive, still }))(ausbJetzt()) : {}), google: googleSchluessel(), beiVerschieben: () => infoZeigen(), messpunkte: true, ringe: LS.get('gsz-karte-ringe') === true,
        ...(suche ? { beiTippen: ort => { if (tippen) tippen(ort); } } : {}),
        // Lagekarte: das Fenster „Lage“ verdeckt den unteren Teil der Karte
        ...(blatt ? { polster: () => { const r = blatt.getBoundingClientRect(), m = kEl.getBoundingClientRect(); return { unten: r.right > m.left + 1 ? Math.min(r.height, m.height / 2) + 30 : 30, oben: suche ? suche.offsetHeight + 30 : 24 }; } } : {}) });
    } catch (e) {
      if (rahmen) rahmen.hidden = true;
      if (blatt) blatt.dataset.hoehe = 'voll';
      if (sk) sk.hidden = false;
      for (const b of el.querySelectorAll('[data-lg-k]')) b.hidden = true;
      info.textContent = 'Karte nicht verfügbar (' + e.message + ') – stattdessen die Skizze.';
      return null;
    }
    infoZeigen();
    standVerfolgen(el, k, zahl(d.abs), zahl(d.absperr));
    if (suche) tippen = stelleBeleben(suche, k, infoZeigen);
    if (k.art === 'google') { const n = el.querySelector('[data-lg-k="nacht"]'); if (n) n.hidden = true; }
    for (const b of el.querySelectorAll('[data-lg-k]')) b.addEventListener('click', async () => {
      const w = b.dataset.lgK;
      if (w === 'mitte') { const m = k.mitte(); GSZKarte.unfallortSetzen(m, 'hand'); k.setzen({ unfallort: m }); infoZeigen(); }
      if (w === 'ich') {
        try { const s2 = await standortHolen({ gps: true }); GSZKarte.unfallortSetzen(s2, 'gps'); k.setzen({ unfallort: s2, standort: s2 }); k.zentrieren(); infoZeigen(); }
        catch (e) { melde(e.message, 7000); }
      }
      if (w === 'ganz') k.zentrieren();
      if (w === 'ringe') { const an = LS.get('gsz-karte-ringe') !== true; LS.set('gsz-karte-ringe', an || null); b.setAttribute('aria-pressed', String(an)); k.setzen({ ringe: an }); }
      if (w === 'nacht') b.setAttribute('aria-pressed', String(GSZKarte.nachtSetzen(!GSZKarte.nachtSetzen())));
      if (w === 'gross') { rahmen.classList.toggle('gross'); b.textContent = rahmen.classList.contains('gross') ? 'Karte klein' : 'Karte groß';
        setTimeout(() => { k.groesse(); k.zentrieren(); }, 60); }
      if (w === 'voll') vollbild(el, k, !rahmen.classList.contains('voll'));
    });
    return k;
  }
  // Lagekarte: Einsatzstelle suchen (Adresse, Firma, Einrichtung) oder auf die Karte tippen – erst eine Stecknadel, gilt nach „Bestätigen“
  // wie in der Anfahrt (auch ohne Einsatz, zum Nachschauen); sie wird Einsatzstelle der Anfahrt und Unfallort der Lagekarte
  function stelleBeleben(suche, k, nachher) {
    const feld = suche.querySelector('[data-lk-ort]'), box = suche.querySelector('[data-lk-vorschlag]');
    let v = null, nr = 0;
    const zeigen = () => {
      box.hidden = !v;
      box.innerHTML = v ? `<div class="lk-v-text"><b>Einsatzstelle hier?</b><small>${esc(v.name || 'Ort wird ermittelt …')}</small>
        <small>${v.lat.toFixed(5)}, ${v.lon.toFixed(5)} · zum Verschieben auf die Karte tippen</small></div>
        <button type="button" class="knopf primaer" data-lk-v="ja">Bestätigen</button><button type="button" class="knopf" data-lk-v="nein">Verwerfen</button>` : '';
    };
    const vorschlagen = (ort, zentrieren) => {
      const mein = ++nr;
      v = { lat: ort.lat, lon: ort.lon, name: ort.name || '', quelle: ort.quelle || 'karte' };
      k.setzen({ vorschlag: v }); zeigen();
      if (zentrieren) k.zeigeBereich([0, 90, 180, 270].map(g => GSZKarte.ziel(ort.lat, ort.lon, g, 180)));
      if (!v.name) ortName(v).then(n => { if (n && mein === nr) { v.name = n; zeigen(); } }).catch(() => {});
    };
    box.addEventListener('click', e => {
      const b = e.target.closest('[data-lk-v]'), o = v;
      if (!b) return;
      v = null; nr++; k.setzen({ vorschlag: null }); zeigen();
      if (b.dataset.lkV !== 'ja') return;
      if (window.GSZAnfahrt && GSZAnfahrt.zielUebernehmen) GSZAnfahrt.zielUebernehmen(o); else GSZKarte.unfallortSetzen(o, 'anfahrt');
      k.setzen({ unfallort: { lat: o.lat, lon: o.lon } }); k.zentrieren(); nachher();
      feld.value = '';
      const B = window.GSZBericht;
      if (B && B.aktiv && B.aktiv()) B.eintragen(`Einsatzstelle (Lagekarte): ${o.name || o.lat.toFixed(5) + ', ' + o.lon.toFixed(5)}`, 'system');
    });
    if (window.GSZAnfahrt && GSZAnfahrt.sucheBeleben) GSZAnfahrt.sucheBeleben(feld, suche.querySelector('[data-lk-treffer]'), t => { feld.blur(); vorschlagen(t, true); });
    return ort => { suche.querySelector('[data-lk-treffer]').innerHTML = ''; vorschlagen(ort, false); };
  }
  // Vollbild an/aus: Karte über den ganzen Bildschirm; die Zeit- und Winkelwahl wandert auf die Karte (und zurück)
  function vollbild(el, k, an) {
    const rahmen = el.querySelector('[data-lg-karte-rahmen]'), ausb = el.querySelector('[data-lg-ausb]');
    if (!rahmen) return;
    rahmen.classList.toggle('voll', an);
    document.body.classList.toggle('lg-voll', an);
    if (ausb) { if (an) rahmen.appendChild(ausb); else rahmen.after(ausb); }
    vollbild.aktiv = an ? () => vollbild(el, k, false) : null;
    setTimeout(() => { if (k) { k.groesse(); k.zentrieren(); } }, 60);
  }
  addEventListener('keydown', e => { if (e.key === 'Escape' && vollbild.aktiv) vollbild.aktiv(); });
  addEventListener('hashchange', () => { if (vollbild.aktiv) { document.body.classList.remove('lg-voll'); vollbild.aktiv = null; } });

  // Fenster „Lage“ auf der Lagekarte: klein, halb, voll – per Knopf oder durch Ziehen am Griff
  function blattBeleben(b) {
    const STUFEN = ['klein', 'halb', 'voll'], buehne = b.parentElement, griff = b.querySelector('[data-lk-griff]'), stufe = () => STUFEN.indexOf(b.dataset.hoehe);
    const setzen = i => { b.dataset.hoehe = STUFEN[i]; for (const k of b.querySelectorAll('[data-lk]')) k.disabled = i === (k.dataset.lk === 'groesser' ? 2 : 0); };
    for (const k of b.querySelectorAll('[data-lk]')) k.addEventListener('click', () => setzen(Math.min(2, Math.max(0, stufe() + (k.dataset.lk === 'groesser' ? 1 : -1)))));
    let zug = null;
    griff.addEventListener('pointerdown', e => { if (e.target.closest('button') || getComputedStyle(b).position === 'relative') return; e.preventDefault(); zug = { y: e.clientY, h: b.offsetHeight }; griff.setPointerCapture(e.pointerId); });
    griff.addEventListener('pointermove', e => {
      if (!zug || (!b.classList.contains('zieht') && Math.abs(e.clientY - zug.y) < 6)) return;
      b.classList.add('zieht'); b.style.height = Math.max(88, zug.h + zug.y - e.clientY) + 'px';
    });
    for (const art of ['pointerup', 'pointercancel']) griff.addEventListener(art, () => {
      const gezogen = zug && b.classList.contains('zieht'), h = b.offsetHeight, g = buehne.clientHeight;
      zug = null; b.classList.remove('zieht'); b.style.height = '';
      if (gezogen) setzen([88, g / 2, g].map((x, i) => [Math.abs(x - h), i]).sort((x, y) => x[0] - y[0])[0][1]);
    });
    // Maßstab und Quellenangabe der Karte bleiben über dem Fenster sichtbar
    if (window.ResizeObserver) new ResizeObserver(() => buehne.style.setProperty('--lk-unten', Math.min(b.offsetHeight, buehne.clientHeight / 2) + 'px')).observe(b);
  }
  // Ereignisse einer Seite anbinden (Wind laden, Skizze bzw. Karte nach Windrichtung zeichnen)
  function beleben(el) {
    const sk = el.querySelector('[data-lg-skizze]'), kEl = el.querySelector('[data-lg-karte]'), ausbInfo = el.querySelector('[data-lg-ausb-info]');
    const blatt = el.querySelector('[data-lk-blatt]'), klW = el.querySelector('[data-kl-wind]');
    if (blatt) blattBeleben(blatt);
    if (klW) wind().then(w => { if (klW.isConnected) klW.innerHTML = klWind(w); }).catch(() => { /* ohne Netz: gemerkter Stand */ });
    let zug = null, vonJetzt = null, wJetzt = null, karte = null, eingepasst = false;
    // Olive bzw. Windstille-Kreis zeichnen und erklären; beim ersten Mal (und nach Zeit- bzw. Winkelwahl) die Karte darauf einpassen
    const ausbZeigen = (einpassen = false) => {
      const a = ausbreitungPlanen(wJetzt, vonJetzt);
      if (ausbInfo) {
        ausbInfo.innerHTML = a.info;
        const au = ausbInfo.querySelector('[data-lg-austritt]');
        if (au) au.addEventListener('click', e => { e.preventDefault(); if (austrittFragen()) ausbZeigen(true); });
      }
      if (karte) {
        karte.setzen({ zugGrad: zug, olive: a.olive, still: a.still });
        if (einpassen || (!eingepasst && (a.olive || a.still))) { karte.zentrieren(); eingepasst = true; }
      }
    };
    if (kEl) karteStarten(el, kEl, () => zug, () => ausbreitungPlanen(wJetzt, vonJetzt)).then(k => {
      karte = k; if (!k) return;
      ausbZeigen();
    });
    for (const b of el.querySelectorAll('[data-lg-min]')) b.addEventListener('click', () => {
      const v = b.dataset.lgMin === 'austritt' ? 'austritt' : Number(b.dataset.lgMin);
      if (v === 'austritt' && !austritt() && !austrittFragen()) return;
      LS.set('gsz-ausbreitung', { ...ausbStand(), min: v });
      for (const x of el.querySelectorAll('[data-lg-min]')) x.setAttribute('aria-checked', String(x === b));
      for (const x of el.querySelectorAll('[data-lg-stufe-wert]')) x.textContent = ausbText(v);
      ausbZeigen(true);
    });
    // ±: zur nächsten Zeit; von „seit Austritt“ oder „aus“ zur Vorgabe 10 min
    for (const b of el.querySelectorAll('[data-lg-stufe]')) b.addEventListener('click', () => {
      const M = GG.AUSBREITUNG.minuten, i = M.indexOf(ausbStand().min), ziel = i < 0 ? 10 : M[Math.min(M.length - 1, Math.max(0, i + Number(b.dataset.lgStufe)))];
      el.querySelector(`[data-lg-min="${ziel}"]`).click();
    });
    for (const b of el.querySelectorAll('[data-lg-winkel]')) b.addEventListener('click', () => {
      LS.set('gsz-ausbreitung', { ...ausbStand(), winkel: Number(b.dataset.lgWinkel) });
      for (const x of el.querySelectorAll('[data-lg-winkel]')) x.setAttribute('aria-checked', String(x === b));
      ausbZeigen(true);
    });
    // „seit Austritt“: Wolkenfront jede halbe Minute nachführen, solange die Seite offen ist
    if (ausbInfo) { const takt = setInterval(() => { if (!ausbInfo.isConnected) { clearInterval(takt); return; } if (ausbStand().min === 'austritt' && austritt()) ausbZeigen(); }, 30000); }
    windKarteBeleben(el, (von, w) => {
      vonJetzt = von === null || von === undefined ? null : von; wJetzt = w || null;
      zug = vonJetzt === null ? null : GG.ausbreitungsrichtung(vonJetzt);
      windAufKarte(el, von, w);
      if (wache) wache.an();
      ausbZeigen();
      if (sk) sk.innerHTML = skizzeSvg({ absperren_m: Number(sk.dataset.abs) || null, absperr_m: Number(sk.dataset.absperr) || null, schutz_km: Number(sk.dataset.schutz) || null, zone_m: Number(sk.dataset.zone) || null,
        zugGrad: von === null || von === undefined ? null : GG.ausbreitungsrichtung(von) });
    });
    if (sk && !sk.innerHTML) sk.innerHTML = skizzeSvg({ absperren_m: Number(sk.dataset.abs) || null, absperr_m: Number(sk.dataset.absperr) || null, schutz_km: Number(sk.dataset.schutz) || null, zone_m: Number(sk.dataset.zone) || null, zugGrad: null });
    // Regler: zentral umschalten (FwDV 500 nur mit Freigabe-PIN), danach die Seite neu aufbauen; Regelwerk aus der Dropbox nachladen
    for (const b of el.querySelectorAll('.lg-regel [data-regel]')) b.addEventListener('click', async () => { if (await umschalten(b.dataset.regel)) neuAufbauen(); });
    const vorher = grundlage();
    regelwerkLaden().then(() => { if (grundlage() !== vorher && el.isConnected) neuAufbauen(); });
  }

  function neuAufbauen() { if (window.GSZ && GSZ.aktuell) { const { ansicht, param } = GSZ.aktuell; if (ansicht === 'stoff' || ansicht === 'sdb') GSZ.zeige(ansicht + '/' + param, true); } }

  // ---------------------------------------------------------------- Einsatz-Start: Wind und Warntafel
  function startHtml() {
    return `<section class="ez-bereich" id="lg-start"><h2>Lage <small>Wind vom DWD</small><span class="lg-kopf-knoepfe"><a class="knopf lg-zum-messen lg-zur-anfahrt" href="#anfahrt">${ICON.anfahrt}Anfahrt</a><a class="knopf lg-zum-messen" href="#messen">Messen</a><a class="knopf lg-zum-messen" href="#probe">Probenahme</a><a class="knopf lg-zur-karte" href="#lagekarte">${ICON.karte}Lagekarte</a></span></h2>
      <div class="kachel ez-karte"><div data-lg-wind></div></div></section>`;
  }

  // ---------------------------------------------------------------- Warntafel: eintippen oder fotografieren
  // ziel: Element, in das die Tafel kommt; suchen(text): Stoffsuche der Einsatz-Seite
  function warntafelOeffnen(ziel, { suchen, kemler = '', un = '' } = {}) {
    // auf Touch-Geräten tippt man auf den Ziffernblock, die Bildschirmtastatur bleibt zu
    const modus = art => matchMedia('(pointer: coarse)').matches && window.GSZMesswerte ? 'none' : art;
    ziel.innerHTML = `<div class="kachel ez-karte" id="lg-warntafel"><h2>Warntafel</h2>
      <div class="lg-tafel-wahl"><div class="lg-tafel" role="group" aria-label="Warntafel">
          <input id="lg-kemler" inputmode="${modus('text')}" autocomplete="off" autocapitalize="characters" maxlength="4" placeholder="33" aria-label="Nummer zur Kennzeichnung der Gefahr (oben)" value="${esc(kemler)}">
          <input id="lg-un" inputmode="${modus('numeric')}" autocomplete="off" maxlength="4" placeholder="1203" aria-label="UN-Nummer (unten)" value="${esc(un)}"></div>
        ${window.GSZMesswerte ? GSZMesswerte.ziffernHtml(false) : ''}
        <div class="lg-tafel-info" id="lg-tafel-info" aria-live="polite"></div></div>
      <div class="lg-knoepfe"><label class="knopf lg-foto">${ICON.kamera}Warntafel fotografieren<input type="file" id="lg-foto" accept="image/*" capture="environment" aria-label="Warntafel fotografieren"></label>
        <button type="button" class="knopf primaer" id="lg-suchen">Stoff zur UN-Nummer suchen</button></div>
      <div class="lg-klein" id="lg-foto-stand" style="margin-top:.4rem"></div>
      <div class="lg-quelle">Gefahrnummern nach ADR 2025 (5.3.2.3) · Benennungen nach ADR Tabelle A aus Wikipedia „Liste der UN-Nummern“ (CC BY-SA 4.0) · Gefahrenbereich nach Gefahrstoffkonzept RLP, ergänzend ERG 2024 – ohne Netz verfügbar.</div></div>`;
    const kF = ziel.querySelector('#lg-kemler'), uF = ziel.querySelector('#lg-un'), info = ziel.querySelector('#lg-tafel-info'), stand = ziel.querySelector('#lg-foto-stand');
    const zeigen = () => {
      const g = GG.gefahrnummer(kF.value), u = (uF.value.match(/\d{4}/) || [''])[0];
      const namen = u ? GG.unEintraege(u) : [];
      const passt = g && u ? GG.tafelPasst(g.code, u) : null;
      const a = u ? GG.absperrung(u) : null;
      info.innerHTML = (g ? `<div class="gn"><b>${esc(g.code)}</b> – ${g.text ? esc(g.text) : esc(g.teile.map(t => t.text + (t.verstaerkt ? ' (verstärkt)' : '')).filter(Boolean).join(', '))}
          ${g.x ? `<div class="lg-warn-x">X: ${esc(g.xText)}</div>` : ''}</div>` : kF.value.trim() ? '<div class="lg-klein">Gefahrnummer oben: 2–3 Ziffern, ggf. mit X davor.</div>' : '') +
        (u ? namen.length ? `<div><b>UN ${esc(u)}</b><ul>${namen.slice(0, 5).map(n => `<li>${esc(n.name)}${n.klasse ? ` <span class="lg-klein">Klasse ${esc(n.klasse)}${n.gefahrnummer ? ', Gefahrnr. ' + esc(n.gefahrnummer) : ''}</span>` : ''}</li>`).join('')}${namen.length > 5 ? `<li class="lg-klein">… und ${namen.length - 5} weitere</li>` : ''}</ul></div>`
          : `<div><b>UN ${esc(u)}</b> <span class="lg-klein">– keine Benennung gespeichert, bitte suchen.</span></div>` : '') +
        (passt === false ? '<div class="ez-warn">Diese Gefahrnummer gehört laut ADR zu keinem Eintrag dieser UN-Nummer – Ablesung prüfen.</div>' : '') +
        (u ? `<div>Gefahrenbereich zunächst <b>${GG.GRUNDLAGEN[grundlage()].gefahrenbereich_m} m</b> <span class="lg-klein">(${esc(GG.GRUNDLAGEN[grundlage()].name)})</span></div>` : '') +
        (a && a.absperren_m ? `<div class="lg-klein">Ergänzend nach ERG 2024: sofort ${meter(a.absperren_m)} rundum${a.schutz && a.schutz.klein ? `; Schutzabstand in Windrichtung ${jetztNacht() ? km(a.schutz.klein.nacht_km, a.schutz.klein.nacht_plus) + ' (Nacht)' : km(a.schutz.klein.tag_km, a.schutz.klein.tag_plus) + ' (Tag)'}` : ''}</div>` : '');
    };
    // Ziffernblock: schreibt ins aktive Feld; die „Alles löschen“-Taste wird zur X-Taste der Gefahrnummer
    const block = ziel.querySelector('.gsz-ziffern'), xT = block && block.querySelector('[data-ziffer="leer"]');
    let aktiv = kF;
    const aktivieren = f => { aktiv = f; kF.classList.toggle('aktiv', f === kF); uF.classList.toggle('aktiv', f === uF); if (xT) xT.disabled = f !== kF; };
    for (const f of [kF, uF]) f.addEventListener('focus', () => aktivieren(f));
    if (block) {
      xT.dataset.ziffer = 'X'; xT.textContent = 'X'; xT.setAttribute('aria-label', 'X (reagiert mit Wasser)');
      block.addEventListener('click', e => {
        const z = (e.target.closest('[data-ziffer]') || { dataset: {} }).dataset.ziffer, v = aktiv.value;
        if (!z) return;
        aktiv.focus({ preventScroll: true });
        aktiv.value = z === 'weg' ? v.slice(0, -1) : z === 'X' ? 'X' + v.replace(/X/g, '') : (v + z).slice(0, 4);
        aktiv.dispatchEvent(new Event('input', { bubbles: true }));
        if (aktiv === uF && uF.value.length === 4) info.scrollIntoView({ block: 'nearest' });
      });
    }
    aktivieren(kF);
    kF.addEventListener('input', () => { kF.value = kF.value.toUpperCase().replace(/[^0-9X]/g, ''); zeigen(); });
    uF.addEventListener('input', () => { uF.value = uF.value.replace(/\D/g, ''); zeigen(); if (uF.value.length === 4) uF.blur(); });
    ziel.querySelector('#lg-suchen').addEventListener('click', () => { const u = (uF.value.match(/\d{4}/) || [''])[0]; if (u && suchen) suchen(u); else uF.focus(); });
    const foto = ziel.querySelector('#lg-foto');
    foto.addEventListener('change', async () => {
      const datei = foto.files && foto.files[0]; foto.value = '';
      if (!datei) return;
      if (!window.GSZOcr || !GSZOcr.warntafel) { stand.textContent = 'Texterkennung nicht verfügbar – bitte eintippen.'; return; }
      stand.textContent = 'Warntafel wird gelesen …';
      try {
        const r = await GSZOcr.warntafel(datei, (t, anteil) => { stand.textContent = t + (anteil ? ` ${Math.round(anteil * 100)} %` : ''); });
        if (r.kemler) kF.value = r.kemler;
        if (r.un) uF.value = r.un;
        zeigen();
        stand.textContent = r.un || r.kemler ? `Gelesen: ${r.kemler || '?'} / ${r.un || '?'} – bitte mit der Tafel vergleichen.` : 'Keine Nummern erkannt – bitte näher heran, gerade und ohne Spiegelung fotografieren oder eintippen.';
      } catch (e) { stand.textContent = 'Nicht lesbar: ' + e.message; }
    });
    zeigen();
    return { kF, uF };
  }

  window.GSZLage = { wind, windAn, jetztNacht, standortHolen, ortName, startHtml, beleben, kurzHtml, stoffTeilHtml, messenHtml, standLage, warntafelOeffnen, skizzeSvg, windHtml, abstaendeHtml,
    grundlage, regelwerkLaden, umschalten, googleSchluessel, ausbreitungPlanen, rose, manuell, zugPfeil };
})();
