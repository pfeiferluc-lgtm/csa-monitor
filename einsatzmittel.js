// Einsatzmittel und Abschnitte (ab 2.19.0), läuft nach einsatzbericht.js und fuehrung.js:
//   #fahrzeuge   Fahrzeuge voranlegen (Einstellungen): Bild, Funkrufname, Bezeichnung, Maximalbesatzung mit AGT und CSA, je Teileinheit
//   #personal    Personalverwaltung (Einstellungen): Lehrgänge je Person als Matrix, vorbelegt aus dem Ausbildungsstand der Personaltabelle
//   #aao         AAO (Einstellungen): Grund-AAO je Alarmstichwort, Abweichungen je Teilbereich und VG; im Pool als Seitenleiste
//   #pool        Fahrzeugpool GSZ im laufenden Einsatz: alle hinterlegten Fahrzeuge, antippen weist zu (eigene Seite, damit beim Zuweisen nichts verrutscht)
//   #mittel      Fahrzeuge im Einsatz: Stärke eintragen (startet bei null, höchstens die Maximalbesatzung), bei der TE Miehlen Personal auf die Fahrzeuge ziehen
//   #abschnitte  Abschnittsbildung als Organigramm: Abschnittsleiter Gefahrstoffe, frei benannte Unterabschnitte, Fahrzeuge hineinziehen
//   #uebersichtsplan  Organigramm auf einem Blatt A4 quer: ansehen, teilen (AirDrop), als PDF oder PNG sichern
//   #besatzung        Besatzungsliste (Fahrzeug, Funktion, Name) auf einem Blatt A4 hoch, ebenso
// Vorlagen liegen in der Dropbox unter Einsatz/_App/Einsatzmittel (fahrzeuge.json und Bilder) und auf dem Gerät; der laufende Einsatz
// hält eigene Kopien (GSZBericht.einsatz.mittel und .abschnitte). Alles, was sich ziehen lässt, geht auch über Tippen.
(function () {
  'use strict';
  const E = window.GSZEinsatz, GSZ = window.GSZ, B = window.GSZBericht, K = window.GSZMittelKern, SP = window.GSZSpeicher, { esc, meldung, I } = E;
  const SVG = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const Z = { fahrzeug: SVG('<path d="M2.500 16.500V7.500h11v9M13.500 10h4l4 3.500v3h-2M2.500 16.500h2M9 16.500h6"/><circle cx="6.800" cy="17" r="2"/><circle cx="17.200" cy="17" r="2"/>'),
    stift: SVG('<path d="m4 20 1-4L16 5l3 3L8 19z"/><path d="m14 7 3 3"/>'), x: SVG('<path d="M6 6l12 12M18 6 6 18"/>'), minus: SVG('<path d="M5 12h14"/>'), pfeil: SVG('<path d="M12 19V5M6 11l6-6 6 6"/>'), plan: SVG('<path d="M9 3.500h6v5H9zM3 15.500h6v5H3zM15 15.500h6v5h-6zM12 8.500V12M6 15.500V12h12v3.500"/>'), ganz: SVG('<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>'),
    aao: SVG('<path d="M6 18v-6a6 6 0 0 1 12 0v6M4 18h16M12 3v1.5M4.500 6l1 1M19.500 6l-1 1"/><path d="M10 15v-3a2 2 0 0 1 2-2"/>') };
  const stil = document.createElement('style');
  stil.textContent = `
  .em-seite { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; align-items: start; }
  .em-haupt { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; min-width: 0; }
  .em-seite .ez-karte { margin: 0; min-width: 0; }
  @media (min-width: 744px) {
    .em-seite.mit-rand { grid-template-columns: minmax(0, 1fr) minmax(15rem, 20rem); }
    .em-rand { position: sticky; top: calc(var(--kopf-hoehe, 0px) + 50px + var(--unter-h, 0px) + .75rem); max-height: calc(100vh - var(--kopf-hoehe, 0px) - 50px - var(--unter-h, 0px) - var(--nav-h, 0px) - 2rem); max-height: calc(100dvh - var(--kopf-hoehe, 0px) - 50px - var(--unter-h, 0px) - var(--nav-h, 0px) - 2rem); overflow-y: auto; overscroll-behavior: contain; }
  }
  /* Panelkopf mit Wert rechts */
  .em-kopf { display: flex; align-items: center; gap: .6rem; flex-wrap: wrap; } .em-kopf > .name { flex: 1 1 auto; min-width: 0; overflow-wrap: anywhere; } .em-kopf .knopf { margin: -.6rem -.4rem -.6rem 0; padding: 0; width: 44px; justify-content: center; background: transparent !important; border: 0 !important; }
  .em-st { font-variant-numeric: tabular-nums; } .em-st > span { white-space: nowrap; } .em-st .t { font-family: var(--zahl); display: inline-flex; align-items: center; vertical-align: middle; font-size: 1.35em; line-height: 1.4; font-weight: 400; color: var(--ink2); }
  /* Zahl oben, Abkürzung darunter: zusammen nie höher als die Klammer */
  .em-st .t i { position: relative; top: .11em; display: grid; justify-items: center; align-content: center; gap: .1em; padding: 0 .12em; font-size: .56em; font-style: normal; font-weight: 600; line-height: .78; } .em-st .t i::after { content: attr(data-q); font-size: max(.62em, 9px); line-height: .78; } .em-st b { font-weight: 700; text-decoration: underline; text-underline-offset: .15em; text-decoration-thickness: 1.5px; }
  .em-q { display: inline-block; font-size: var(--schrift-s); color: var(--ink2); white-space: nowrap; font-variant-numeric: tabular-nums; } .em-q + .em-q { margin-left: .6rem; } .em-marken .em-q + .em-q { margin-left: .4rem; }
  .em-werte { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 9.5rem), 1fr)); gap: .5rem; margin: 0; } .em-werte > div { padding: .7rem .8rem; border-radius: var(--radius-m); background: var(--surface2); min-width: 0; }
  .em-werte dd { margin-top: .2rem !important; } .em-werte dt { font-size: var(--schrift-s); color: var(--muted); overflow-wrap: anywhere; } .em-werte dd { margin: 0; } .em-werte .em-st, .em-kachel .em-auf .em-st { font-family: var(--zahl); font-size: var(--schrift-2xl); font-weight: 700; line-height: 1.4; }
  .em-werte .gesamt { grid-column: 1 / -1; } .em-werte .gesamt .em-st { font-size: var(--schrift-3xl); }
  /* Kachel eines Einsatzfahrzeugs: Rufname oben, Bild, Bezeichnung, Stärke groß */
  .em-raster { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 10rem), 1fr)); gap: .6rem; } .em-raster.heimat { grid-template-columns: repeat(auto-fill, minmax(min(100%, 19rem), 1fr)); }
  /* Jede Kachel gleich, egal wie lang Name und Auftrag sind: fester Namensblock (je 2 Zeilen, Rest mit …), feste Zeilen darunter */
  .em-namen, .em-namen > span, .em-auf .ort, .em-auf .auf { display: block; min-width: 0; overflow: hidden; } .em-namen > span { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 1; }
  .em-kachel .em-namen { height: calc(2.5em + 2.6 * var(--schrift-s)); } .em-kachel .em-namen > span { -webkit-line-clamp: 2; } .em-neu .em-namen .bez { min-height: 1.3em; }
  .em-kachel .em-auf .ort, .em-auf .auf { white-space: nowrap; text-overflow: ellipsis; font-size: var(--schrift-s); line-height: 1.35rem; min-height: 1.35rem; color: var(--ink2); }
  @media (max-width: 743.98px) { .em-raster:not(.heimat) .em-st > span, .em-werte > :not(.gesamt) .em-st > span { display: block; } .em-raster:not(.heimat) .em-st > .t, .em-werte > :not(.gesamt) .em-st > .t { display: flex; margin-block: .1em 0; } }
  @media (min-width: 744px) { .em-raster { grid-template-columns: repeat(auto-fill, minmax(min(100%, 14rem), 1fr)); } .em-werte { grid-template-columns: repeat(auto-fill, minmax(min(100%, 14rem), 1fr)); } .em-werte dt { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } }
  @media (min-width: 1100px) { .em-haupt:not(.spalten) > section > .em-raster { grid-template-columns: repeat(auto-fill, minmax(19rem, 1fr)); } .em-werte .gesamt { grid-column: span 2; }
    .em-zwei { display: grid; grid-template-columns: repeat(2, minmax(0, 48rem)); column-gap: 1.5rem; align-items: start; } .em-zwei > :last-child { margin-top: 0 !important; }
    .em-haupt.spalten { grid-template-columns: repeat(2, minmax(0, 48rem)); justify-content: center; align-items: start; } }
  .em-kachel { display: flex; flex-direction: column; min-width: 0; border-radius: var(--radius-m); background: var(--surface2); box-shadow: inset 0 0 0 1px var(--line); }
  .em-auf { display: grid; grid-template-columns: minmax(0, 1fr); gap: .1rem; width: 100%; min-width: 0; padding: .7rem .8rem; border: 0; border-radius: var(--radius-m); background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; box-sizing: border-box; hyphens: auto; -webkit-hyphens: auto; overflow-wrap: anywhere; -webkit-touch-callout: none; -webkit-user-select: none; user-select: none; }
  .em-auf:hover { background: var(--surface3); } .em-auf .ruf { font-weight: 700; line-height: 1.25; } .em-auf .bez, .em-auf .ort { font-size: var(--schrift-s); color: var(--ink2); line-height: 1.3; }
  .em-bild { position: relative; display: grid; place-items: center; overflow: hidden; width: 100%; max-width: 15rem; aspect-ratio: 2; margin: .35rem auto; border-radius: var(--radius-s); color: var(--muted); } .em-bild img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; -webkit-user-drag: none; pointer-events: none; } .em-bild svg { width: 3.5rem; height: 3.5rem; }
  .em-nr { display: inline-grid; place-items: center; min-width: 1.5rem; height: 1.5rem; padding: 0 .25rem; box-sizing: border-box; border-radius: .75rem; box-shadow: inset 0 0 0 1.5px var(--rand-stark); font-size: var(--schrift-s); font-weight: 700; color: var(--ink); line-height: 1; }
  .em-auf .ort .em-nr { min-width: 1.35rem; height: 1.35rem; margin-right: .35rem; }
  /* Besatzung und Personal */
  .em-crew { list-style: none; margin: 0; padding: 0 .4rem 0 .2rem; } .em-crew > li { display: grid; grid-template-columns: 44px minmax(0, 1fr) auto 44px; gap: .1rem; align-items: center; min-height: 56px; padding: .25rem 0; border-top: 1px solid var(--line); }
  .em-crew .name, .em-person .name { font-weight: 600; line-height: 1.25; overflow-wrap: anywhere; } .em-hinweis { display: block; font-size: var(--schrift-s); line-height: 1.3; color: var(--warn); } .em-marken { display: block; line-height: 1.3; }
  .em-fkt { position: relative; display: grid; place-items: center; min-width: 4.4rem; min-height: 44px; padding: 0 .4rem; box-sizing: border-box; border: 1px solid var(--rand-stark); border-radius: var(--radius-m); background: var(--eingabe); font-size: var(--schrift-s); font-weight: 600; } .em-fkt.offen { color: var(--muted); font-weight: 400; }
  .em-fkt select { position: absolute; inset: -1px; width: calc(100% + 2px); height: calc(100% + 2px); opacity: 0; font-size: 16px; cursor: pointer; } .em-fkt:focus-within { outline: 3px solid var(--akzent); outline-offset: 2px; }
  .em-weg { width: 44px; height: 44px; display: grid; place-items: center; border: 0; border-radius: var(--radius-m); background: transparent; color: var(--ink2); cursor: pointer; padding: 0; } .em-weg svg { width: 1.2rem; height: 1.2rem; } .em-weg:hover { background: var(--surface3); }
  .em-leer { padding: .6rem .8rem; font-size: var(--schrift-s); color: var(--muted); border-top: 1px solid var(--line); } .em-kachel > .knopf { margin: .4rem .6rem .6rem; justify-content: center; }
  .em-liste { list-style: none; margin: 0; padding: 0; } .em-liste > li[hidden] { display: none; } .em-liste > li { display: flex; align-items: center; min-height: 56px; border-top: 1px solid var(--line); } .em-liste > li:first-child { border-top: 0; } .em-liste > li > .em-auf { padding: .45rem .2rem; }
  .em-person .em-auf { padding: .4rem .2rem; } .em-person .hinzu, .em-neu .hinzu { flex: none; width: 1.3rem; height: 1.3rem; color: var(--akzent); } .em-person .em-auf, .em-neu .em-auf { grid-template-columns: minmax(0, 1fr) auto; align-items: center; } .em-neu .em-auf { grid-template-columns: 4rem minmax(0, 1fr) auto; gap: .6rem; } .em-neu .em-bild { margin: 0; } .em-neu .em-bild svg, .em-mini .em-bild svg { width: 1.6rem; height: 1.6rem; }
  .em-gruppe { margin: .9rem 0 0; font-size: var(--schrift-s); font-weight: 600; color: var(--muted); } .em-gruppe:first-of-type { margin-top: 0; }
  /* Abschnitte: Organigramm. Ab 744 px füllt es genau den Bildschirm, die Seite rollt nicht; nur ein übervoller Kasten rollt in sich */
  .em-plan { gap: .75rem; } .em-oben { display: grid; gap: .75rem; min-width: 0; } .em-gesamt { display: grid; align-content: center; gap: .1rem; } .em-gesamt > span:first-child { font-size: var(--schrift-s); color: var(--ink2); } .em-gesamt .em-st { font-family: var(--zahl); font-size: var(--schrift-2xl); font-weight: 700; line-height: 1.4; }
  .em-uea-neu { display: none; } .em-uea-neu .knopf { width: 100%; margin-top: .75rem; justify-content: center; }
  /* nur mit genug Höhe: auf niedrigen Bildschirmen braucht das Organigramm die ganze Breite, damit es ohne Scrollen passt */
  @media (min-width: 1100px) and (min-height: 800px) { .em-plan:has(> .em-uea-neu) { grid-template-columns: minmax(0, 1fr) 17rem; column-gap: 1rem; } .em-plan > :not(.em-uea-neu) { grid-column: 1; }
    .em-uea-neu { display: block; grid-column: 2; grid-row: 1 / -1; align-self: start; max-height: 100%; overflow-y: auto; box-sizing: border-box; } .em-werk .knopf[data-neu] { display: none; } }
  .em-werk { display: flex; flex-wrap: wrap; gap: .5rem; } .em-werk .knopf { display: inline-flex; align-items: center; justify-content: center; gap: .4rem; flex: 1 1 9rem; margin: 0; } .em-werk svg, .em-planleiste svg { width: 1.3rem; height: 1.3rem; flex: none; }
  .ez .em-knoten { overflow: visible; } .em-knoten { container: knoten / inline-size; position: relative; display: grid; grid-template: auto minmax(0, 1fr) / minmax(0, 1fr); min-width: 0; min-height: 0; margin: 0; padding: 0; border-radius: var(--radius-m); background: var(--surface); box-shadow: inset 0 0 0 1px var(--rand); }
  .em-knoten > .em-kopf { display: flex; flex-wrap: nowrap; align-items: flex-start; gap: 0; margin: 0; padding: 0; border: 0; font-size: var(--schrift-m); } .ez .em-knoten > .em-kopf { font-size: var(--schrift-m); font-weight: 700; color: var(--ink); } .em-knoten > .em-kopf > .em-auf { flex: 1 1 auto; min-width: 0; min-height: 44px; padding: .45rem 0 .35rem .6rem; border-radius: var(--radius-m) 0 0 0; align-content: start; gap: 0; } .em-knoten > .em-kopf > .knopf { flex: none; width: 44px; min-height: 44px; margin: 2px; color: var(--akzent); } .em-knoten > .em-kopf > .knopf svg { width: 1.3rem; height: 1.3rem; }
  .em-knoten .zeile { display: flex; align-items: center; gap: .4rem; min-width: 0; } .em-knoten .zeile .name, .em-knoten .wer { min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; } .em-knoten .wer { font-size: var(--schrift-s); font-weight: 400; line-height: 1.3rem; min-height: 1.3rem; color: var(--ink2); } .em-knoten .offen { color: var(--muted); } .em-knoten .em-kopf .em-st { font-family: var(--zahl); font-size: var(--schrift-l); font-weight: 700; line-height: 1.5rem; }
  .em-knoten .em-auf > .zeile { grid-area: n; } .em-knoten .em-auf > .em-st { grid-area: s; } .em-knoten .leiter { grid-area: l; } .em-knoten .funk { grid-area: f; } .em-knoten .auftrag { grid-area: a; } .em-knoten > .em-kopf > .em-auf { grid-template: "n" "s" "l" "f" "a" / minmax(0, 1fr); column-gap: .6rem; }
  @container knoten (min-width: 19rem) { .em-knoten > .em-kopf > .em-auf { grid-template: "n n" "s l" "f f" "a a" / auto minmax(0, 1fr); } } @container knoten (min-width: 25.5rem) { .em-knoten > .em-kopf > .em-auf { grid-template: "n n s" "l f f" "a a a" / auto minmax(0, 1fr) auto; } }
  .em-autos { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 13rem), 1fr)); grid-auto-rows: max-content; align-content: start; gap: 4px; min-height: 0; padding: 0 6px 6px; } .em-autos .em-leer { grid-column: 1 / -1; padding: .5rem .6rem; border: 1px dashed var(--rand-stark); border-radius: var(--radius-m); text-align: center; }
  /* Fahrzeug im Kasten: schmal steht der Rufname über die ganze Breite und das Bild klein neben der Stärke, breit steht das Bild links */
  .em-mini { display: flex; align-items: center; min-width: 0; container: mini / inline-size; border-radius: var(--radius-m); background: var(--surface2); box-shadow: inset 0 0 0 1px var(--line); } .em-mini .em-auf { display: grid; grid-template: "ruf ruf" 1.3rem "wert bild" 1.5rem / minmax(0, 1fr) auto; align-content: center; align-items: center; gap: 0 .5rem; min-height: 48px; padding: .2rem .5rem; } .em-mini .em-text { display: contents; } .em-mini .em-bild { grid-area: bild; width: 2.6rem; margin: 0; } .em-mini .em-bild svg { width: 1.3rem; height: 1.3rem; } .em-mini .ruf { grid-area: ruf; font-size: var(--schrift-s); } .em-mini .wert { grid-area: wert; } .em-mini .ruf, .em-mini .wert { min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; } .em-mini .wert .em-st { font-family: var(--zahl); font-size: var(--schrift-m); font-weight: 600; }
  @container mini (min-width: 17rem) { .em-mini .em-auf { grid-template: "bild ruf" 1.35rem "bild wert" 1.5rem / 4.4rem minmax(0, 1fr); } .em-mini .em-bild { width: 4.4rem; } .em-mini .ruf { font-size: var(--schrift-m); } .em-mini .em-bild svg { width: 1.8rem; height: 1.8rem; } }
  /* Größe der Fahrzeuge je Kasten (einpassen): groß mit Bild als Liste, sonst nebeneinander, erst zuletzt kompakt ohne Bild */
  .em-autos[data-st] { grid-template-columns: repeat(var(--n, 1), minmax(0, 1fr)); }
  [data-st="gross"] .em-mini .em-auf { grid-template: "bild ruf" 1.5rem "bild wert" 1.6rem / 7rem minmax(0, 1fr); min-height: 64px; padding: .3rem .6rem; } [data-st="gross"] .em-mini .em-bild { width: 7rem; } [data-st="gross"] .em-mini .ruf { font-size: var(--schrift-m); } [data-st="gross"] .em-mini .em-bild svg { width: 2rem; height: 2rem; }
  .em-plan.dicht { --gy: 16px; gap: .4rem; } .dicht .em-knoten > .em-kopf > .em-auf { padding-block: .15rem .1rem; } .dicht .em-knoten .wer { line-height: 1.2rem; min-height: 1.2rem; } .dicht .em-knoten .em-kopf .em-st { line-height: 1.3rem; } .dicht .em-knoten .auftrag { display: none; }
  [data-st="dicht"] { padding-bottom: 2px; } [data-st="dicht"] .em-mini .em-bild { display: none; } [data-st="dicht"] .em-mini .em-auf { grid-template: "ruf" 1.2rem "wert" 1.2rem / minmax(0, 1fr); min-height: 44px; padding: .1rem .5rem; } [data-st="dicht"] .em-mini .ruf { font-size: var(--schrift-xs); } [data-st="dicht"] .em-mini .wert .em-st { font-size: var(--schrift-s); }
  /* Wenn es eng wird, ragt die Klammer in den Zeilenabstand (Schriftkasten, nicht die Schrift selbst): ohne Scrollen auf dem iPad geht vor */
  .dicht .em-st .t { margin-block: -.3em; line-height: 1; }
  .em-pool > .em-kopf { align-items: baseline !important; padding: .45rem .6rem .35rem !important; gap: .6rem !important; } .em-pool { background: var(--surface3); } .em-pool .em-autos { grid-template-columns: repeat(auto-fill, minmax(min(100%, 14rem), 1fr)); }
  /* Linien: vom Kopf auf eine Querlinie, von dort in jeden Kasten; weitere Reihen hängen am Stamm links */
  .em-uea { position: relative; display: grid; gap: .75rem; } .em-uea > section::before, .em-uea > section::after, .em-uea > section > i, .em-leitung::after { content: ""; position: absolute; background: var(--rand-stark); pointer-events: none; }
  @media (max-width: 743.98px) { .em-uea { padding-left: 16px; } .em-uea > section::before { left: -12px; width: 12px; top: 1.4rem; height: 2px; } .em-uea > section::after { left: -12px; width: 2px; top: calc(-.75rem - 1px); bottom: 0; } .em-uea > section:last-of-type::after { bottom: auto; height: calc(2.15rem + 3px); } .em-uea > section > i, .em-leitung::after { display: none; } .em-knoten.em-leitung { order: -1; } }
  @media (min-width: 744px) {
    #abschnitteansicht.ez { padding-bottom: calc(.8rem + var(--nav-h)) !important; }
    .em-plan { box-sizing: border-box; height: max(25rem, calc(100vh - var(--kopf-hoehe, 0px) - 50px - 1.6rem - var(--nav-h))); height: max(25rem, calc(100dvh - var(--kopf-hoehe, 0px) - 50px - 1.6rem - var(--nav-h))); grid-template-rows: auto minmax(0, 1fr) auto; align-items: stretch; } .em-plan > datalist { display: none; }
    .em-oben { grid-template-columns: minmax(0, 1fr) minmax(0, min(34rem, 100% - 22rem)) minmax(0, 1fr); } .em-werk { flex-direction: column; justify-content: center; justify-self: end; width: min(100%, 13rem); } .em-werk .knopf { flex: none; }
    .em-leitung::after { left: calc(50% - 1px); top: 100%; width: 2px; height: calc(.75rem + 1px); } .em-leitung .em-autos { max-height: 106px; }
    .em-uea { grid-template-columns: repeat(var(--sp, 1), minmax(0, 36rem)); grid-auto-rows: minmax(0, 1fr); justify-content: center; column-gap: 1rem; row-gap: var(--gy, 24px); padding-top: 12px; min-height: 0; } .em-uea .ez-leer { grid-column: 1 / -1; align-self: center; }
    .em-uea > section::before { left: calc(50% - 1px); top: -13px; width: 2px; height: 13px; } .em-uea > section::after { left: -.5rem; right: -.5rem; top: -13px; height: 2px; } .em-uea > .erste::after { left: calc(50% - 1px); } .em-uea > .letzte::after { right: calc(50% - 1px); } .em-uea > .rand::after { left: -11px; } .em-uea > section > i { left: -11px; width: 2px; bottom: calc(100% + 11px); height: calc(100% + var(--gy, 24px)); }
    .em-autos { overflow-y: auto; overscroll-behavior: contain; } 
    .em-pool { grid-template: auto / 10rem minmax(0, 1fr); } .em-pool > .em-kopf { flex-direction: column; justify-content: center; gap: 0 !important; } .em-pool .em-autos { padding-top: 6px; max-height: 30vh; }
  }
  /* Übersichtsplan: weißes Blatt, auch im dunklen Modus */
  .em-planleiste { display: flex; flex-wrap: wrap; gap: .5rem; align-items: center; } .em-planleiste .knopf { display: inline-flex; align-items: center; justify-content: center; gap: .4rem; min-height: 48px; margin: 0; } .em-planleiste .ez-zoomgruppe { margin-left: auto; } .em-planleiste .ez-zoomgruppe .knopf { width: 48px; padding: 0; } .em-planseite > p { margin: 0; }
  #uebersichtsplanansicht.ez, #besatzungansicht.ez { padding-bottom: calc(.8rem + var(--nav-h)) !important; }
  .em-planseite > .eb-leer { align-self: center; box-sizing: border-box; width: 100%; max-width: 48rem; }
  .em-planseite { display: flex !important; flex-direction: column; align-items: stretch; gap: .6rem; box-sizing: border-box; min-height: 22rem; height: calc(100vh - var(--kopf-hoehe, 0px) - 1.6rem - var(--nav-h)); height: calc(100dvh - var(--kopf-hoehe, 0px) - 1.6rem - var(--nav-h)); } .em-planseite > * { flex: none; } .em-planseite > .em-blatt { flex: 1 1 auto; min-height: 12rem; }
  .em-blatt { overflow: auto; overscroll-behavior: contain; container-type: size; border-radius: var(--radius-m); background: var(--surface3); } .em-blatt img { display: block; width: calc(min(100cqw, 100cqh * 297 / 210) * var(--z, 1)); margin: 0 auto; background: #fff; } .hoch .em-blatt img { width: calc(min(100cqw, 100cqh * 210 / 297) * var(--z, 1)); }
  /* Teileinheiten klar getrennt: großer Name, dunkler Balken oben */
  .kachel.em-einheit { border-top: 6px solid var(--ink); } :root .ez-karte.em-einheit > h2.em-kopf:first-child { font-size: var(--schrift-xl); font-weight: 800; min-height: 56px; background: var(--surface2); } .em-einheit > .em-kopf .em-st { font-size: var(--schrift-l); }
  .em-felder { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: end; gap: .5rem .6rem; } .em-felder .breit { grid-column: 1 / -1; }
  .em-text { display: grid; grid-template-columns: minmax(0, 1fr); gap: .1rem .6rem; min-width: 0; } .em-neu .em-text { align-items: center; }
  .em-dazu { margin-top: .6rem; width: 100%; justify-content: center; }
  .em-kachel.al { background: none; box-shadow: none; } .em-kachel.al > .em-crew { padding: 0; } .em-kachel.al > .em-crew > li:first-child { border-top: 0; }
  .em-kachel.al > .em-leer { padding: .2rem 0 .5rem; border-top: 0; } .em-al-knoepfe { display: flex; flex-wrap: wrap; gap: .5rem; } .em-al-knoepfe > .knopf { flex: 1 1 11rem; justify-content: center; }
  /* Ziehen */
  .em-geist { position: fixed !important; left: 0; top: 0; z-index: 9999; margin: 0 !important; pointer-events: none; list-style: none; box-sizing: border-box; border-radius: var(--radius-m); background: var(--surface); color: var(--ink); font-size: 16px; box-shadow: 0 0 0 2px var(--akzent), 0 12px 28px rgba(0, 0, 0, .35); }
  [data-zieh] { -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; } [data-zieh][data-art="person"] { touch-action: pan-y; }
  /* Unterreiter haften unter der Reiterleiste (50px) und heben sich ab; --unter-h: ihre Höhe für die haftende Randspalte */
  :is(#mittelansicht, #poolansicht) { --unter-h: 74px; }
  :is(#mittelansicht, #poolansicht) > .em-unterleiste { position: sticky; top: calc(var(--kopf-hoehe, 0px) + 50px); z-index: 15; max-width: none; margin: 0; padding: 8px 0; box-sizing: border-box; background: var(--page); box-shadow: 0 8px 8px -8px rgb(0 0 0 / .45); }
  .em-unterleiste > div { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; max-width: 36rem; margin: 0 auto; padding: 4px; box-sizing: border-box; border: 1px solid var(--line); border-radius: var(--radius-m); background: var(--surface3); }
  .em-unterleiste a { display: flex; align-items: center; justify-content: center; min-height: 48px; padding: 0 .5rem; border-radius: calc(var(--radius-m) - 2px); color: var(--ink2); font-weight: 600; line-height: 1.2; text-align: center; text-decoration: none; }
  .em-unterleiste a.an { background: var(--akzent-voll, var(--akzent)); color: #fff; font-weight: 700; box-shadow: 0 1px 4px rgb(0 0 0 / .3); }
  .em-drin .em-auf { cursor: default; } .em-drin .em-im { flex: none; font-size: var(--schrift-s); font-weight: 700; color: var(--good); }
  .em-quelle { opacity: .35; } .em-zieht { -webkit-user-select: none; user-select: none; cursor: grabbing; } .em-zieht[data-art="person"] [data-ziel-art="person"], .em-zieht[data-art="mittel"] [data-ziel-art="mittel"] { outline: 2px dashed var(--akzent); outline-offset: -2px; }
  .em-zieht .em-ziel { background: var(--akzent-t) !important; outline-style: solid !important; }
  /* Fenster */
  .em-rahmen .em-bild { max-width: 22rem; } .em-rahmen.frei .em-bild { outline: 1px dashed var(--rand-stark); outline-offset: -1px; cursor: grab; touch-action: none; } .em-fenster summary { min-height: 44px; } .em-fenster .ez-mehr { margin-bottom: .5rem; } .em-fenster .ez-zoomzeile { flex-wrap: nowrap; margin-bottom: .5rem; } .em-fenster .ez-zoomzeile .knopf { flex: none; width: 56px; } .em-fenster .reihe + .reihe { margin-top: .5rem; } .em-fenster .em-pfeile .knopf { flex: 1 1 3rem; padding: 0; }
  .em-fenster h2 { overflow-wrap: anywhere; } .em-fenster .em-felder { margin-top: .75rem; }
  .em-zaehler { margin-top: .75rem; } .em-zaehler > div { display: grid; grid-template-columns: minmax(0, 1fr) 56px 3rem 56px; gap: .4rem; align-items: center; min-height: 60px; border-top: 1px solid var(--line); } .em-zaehler output { text-align: center; font-size: var(--schrift-xl); font-weight: 700; font-variant-numeric: tabular-nums; }
  .em-fenster .em-zaehler .knopf { min-height: 52px; padding: 0; } .em-summe { display: flex; flex-wrap: wrap; gap: .2rem .9rem; align-items: baseline; padding: .6rem .8rem; margin-top: .4rem; border-radius: var(--radius-m); background: var(--surface2); font-weight: 600; }
  /* Personalverwaltung: Matrix Person × Lehrgang; Kopfzeile und Namensspalte bleiben beim Rollen stehen */
  .pv-rahmen { width: fit-content; max-width: 100%; box-sizing: border-box; overflow: auto; max-height: calc(100vh - var(--kopf-hoehe, 0px) - var(--nav-h, 0px) - 13rem); max-height: calc(100dvh - var(--kopf-hoehe, 0px) - var(--nav-h, 0px) - 13rem); min-height: 18rem; margin-top: .75rem; border-radius: var(--radius-m); box-shadow: inset 0 0 0 1px var(--line); overscroll-behavior: contain; }
  .pv-matrix { border-collapse: separate; border-spacing: 0; } .pv-matrix th, .pv-matrix td { padding: 0; border-bottom: 1px solid var(--line); background: var(--surface); }
  .pv-matrix thead th { position: sticky; top: 0; z-index: 2; vertical-align: bottom; padding: .6rem 0 .5rem; font-size: var(--schrift-s); font-weight: 600; } .pv-matrix thead th > span { display: inline-block; writing-mode: vertical-rl; transform: rotate(180deg); white-space: nowrap; }
  .pv-matrix .pv-name { position: sticky; left: 0; z-index: 1; min-width: 9.5rem; max-width: 15rem; padding: .35rem .6rem; border-right: 1px solid var(--line); text-align: left; font-size: var(--schrift-m); } .pv-matrix thead .pv-name { z-index: 3; }
  .pv-name .name { display: block; font-weight: 600; line-height: 1.25; overflow-wrap: anywhere; } .pv-name small { display: block; font-size: var(--schrift-s); font-weight: 400; line-height: 1.3; color: var(--ink2); } .pv-name small.ausn { color: var(--warn); }
  /* Kästchen selbst gezeichnet, damit die ganze Zelle (44 px) die Tippfläche ist */
  .pv-zelle { display: block; width: 44px; height: 44px; } .pv-zelle input { -webkit-appearance: none; appearance: none; display: grid; place-items: center; width: 44px; height: 44px; margin: 0; border: 0; background: none; cursor: pointer; }
  .pv-zelle input::before { content: ""; width: 20px; height: 20px; box-sizing: border-box; border-radius: 5px; border: 2px solid var(--rand-stark); }
  .pv-zelle input:checked::before { border-color: var(--akzent); background: var(--akzent) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='white' stroke-width='3.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12.5l4.5 4.5L19 7'/%3E%3C/svg%3E") center / 15px no-repeat; }
  .pv-zelle input:focus-visible { outline: 3px solid var(--akzent); outline-offset: -3px; border-radius: var(--radius-s); }
  .pv-matrix td.abw .pv-zelle, .pv-muster { box-shadow: inset 0 0 0 2px var(--akzent); border-radius: var(--radius-s); } .pv-muster { display: inline-block; width: 1em; height: 1em; vertical-align: -.15em; }
  .pv-matrix tbody tr:hover > * { background: var(--surface2); }
  .em-fenster .em-liste { margin-top: .5rem; } .em-fenster .em-liste .em-auf { padding: .5rem .2rem; min-height: 56px; align-content: center; } .em-fenster .knopf { display: inline-flex; align-items: center; justify-content: center; gap: .5rem; } .em-fenster .knopf[hidden] { display: none; } .em-fenster .knopf svg { display: block; flex: none; width: 1.3rem; height: 1.3rem; } .em-fenster .reihe { display: flex; flex-wrap: wrap; gap: .5rem; } .em-fenster .reihe .knopf { flex: 1 1 9rem; }
  /* AAO: violett – hebt sich von der Bedienfarbe (blau) und den Gefahrenfarben (rot, gelb, grün) ab */
  :root { --aao: #b79cff; --aao-voll: #7c4dff; --aao-t: rgba(183, 156, 255, .14); } :root.hell { --aao: #6d28d9; --aao-voll: #6d28d9; --aao-t: rgba(109, 40, 217, .08); } :root.sonne { --aao: #4c1d95; --aao-voll: #4c1d95; --aao-t: rgba(76, 29, 149, .08); }
  .em-aao { background: var(--aao-t); box-shadow: inset 4px 0 0 var(--aao); } .em-seite .em-aao > h2 { color: var(--aao); } .em-aao h2 svg { width: 1.2em; height: 1.2em; vertical-align: -.2em; margin-right: .35rem; }
  .em-aao-lage { display: grid; gap: .15rem; margin-bottom: .6rem; } .em-aao-lage b { font-size: var(--schrift-m); } .em-aao-lage span { font-size: var(--schrift-s); color: var(--ink2); }
  .em-aao .em-liste .em-auf { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: .5rem; padding: .45rem .2rem; min-height: 44px; } .em-aao .hinzu { width: 1.3rem; height: 1.3rem; color: var(--aao); }
  :root .em-aao .knopf.primaer { background: var(--aao-voll) !important; border-color: var(--aao-voll) !important; } :root .em-aao .knopf.primaer:hover { filter: brightness(1.1); } .em-aao .knopf { margin-top: .6rem; } .em-aao .eb-feld { margin-top: .75rem; }
  .em-neu li.aao { background: var(--aao-t); box-shadow: inset 4px 0 0 var(--aao); border-radius: var(--radius-s); padding-left: .4rem; }
  .em-aao-marke { display: inline-block; margin-right: .4rem; padding: 0 .4rem; border-radius: 999px; background: var(--aao-voll); color: #fff; font-size: var(--schrift-xs); font-weight: 700; }
  @media (max-width: 743.98px) { .em-seite > .em-aao { order: -1; } }
  .em-aao-liste { display: grid; gap: .25rem; } .em-aao-wahl { display: grid; grid-template-columns: auto minmax(0, 1fr) 1.4rem; align-items: center; gap: .6rem; min-height: 44px; padding: .2rem .5rem; border-radius: var(--radius-s); cursor: pointer; }
  .em-aao-wahl input { width: 1.25rem; height: 1.25rem; margin: 0; accent-color: var(--aao-voll); } .em-aao-wahl.abw { background: var(--aao-t); } .em-aao-abw { font-weight: 800; font-size: 1.25em; color: var(--aao); text-align: center; }
  .em-aao-te { display: grid; gap: .5rem; } .em-aao-te > div { display: grid; grid-template-columns: minmax(8rem, 1fr) minmax(0, 1fr) minmax(0, 1.4fr); gap: .25rem .75rem; align-items: end; } .em-aao-te b { padding-bottom: .7rem; }
  @media (max-width: 600px) { .em-aao-te > div { grid-template-columns: 1fr 1fr; } .em-aao-te b { grid-column: 1 / -1; padding: .5rem 0 0; } }
  `;
  document.head.appendChild(stil);

  // ---------------------------------------------------------------- Vorlagen (Stammdaten)
  const PFAD = '_App/Einsatzmittel/', DATEI = 'fahrzeuge.json', LS = 'gsz-fahrzeuge';
  const ls = { get: k => { try { return localStorage.getItem(LS + k) || ''; } catch { return ''; } }, set: (k, w) => { try { localStorage.setItem(LS + k, w); } catch { meldung('Die Fahrzeuge konnten auf diesem Gerät nicht gespeichert werden (Speicher voll oder gesperrt).', 7000); } } };
  let stamm = (() => { try { return K.pruefen(JSON.parse(ls.get('') || 'null')); } catch { return K.pruefen(null); } })();
  let timer = null;
  const abgelegt = new Set();          // Bilder, die in dieser Sitzung schon übertragen wurden
  const verbunden = () => { const a = E.ad(); return !!(a && a.verbunden && a.verbunden() && a.ablegen); };
  const stammMerken = (offen, basis) => { ls.set('', JSON.stringify(stamm)); ls.set('-offen', offen ? '1' : ''); if (basis !== undefined) ls.set('-basis', basis); };
  async function fern() { const d = E.dateien.find(x => !x.ordner && x.pfad.normalize('NFC') === PFAD + DATEI); return d ? K.pruefen(JSON.parse(await (await E.ad().datei(d.pfad)).text())) : null; }
  async function stammLaden() {
    if (!verbunden()) return;
    if (!E.dateien.length) await E.listeHolen();
    if (ls.get('-offen')) return stammAblegen(true);
    try { const j = await fern(); if (j && j.geaendert > stamm.geaendert) { stamm = j; stammMerken(false, j.geaendert); zeichnen(); } } catch { /* gemerkter Stand */ }
  }
  function stammSetzen(neu) {
    stamm = K.pruefen({ ...neu, geaendert: new Date().toISOString() });
    stammMerken(true); zeichnen();
    clearTimeout(timer); timer = setTimeout(() => stammAblegen(), 700);
  }
  async function stammAblegen(leise = false) {
    clearTimeout(timer);
    if (!verbunden()) { if (!leise) meldung('Nicht mit der Dropbox verbunden. Fahrzeuge und Lehrgänge gelten vorerst nur auf diesem Gerät.', 6000); return; }
    try {
      const j = await fern().catch(() => null);
      // auf einem anderen Gerät geändert, seit dieses zuletzt abgeglichen hat: zusammenführen statt überschreiben
      if (j && j.geaendert > ls.get('-basis')) { stamm = { ...K.verbinden(stamm, j), geaendert: new Date().toISOString() }; stammMerken(true, j.geaendert); zeichnen(); }
      const s = stamm, dateien = [];
      for (const n of s.fahrzeuge.map(f => f.bild).filter(n => n && !abgelegt.has(n) && !E.dateien.some(d => d.pfad.normalize('NFC') === PFAD + n))) { const blob = await SP.hole('meta', 'fahrzeugbild:' + n).catch(() => null); if (blob) dateien.push({ name: n, blob }); }
      // shortcut: nicht mehr benutzte Bilder bleiben in der Dropbox liegen; aufräumen, falls der Ordner einmal stört
      await E.ad().ablegen('_App', 'Einsatzmittel', [...dateien, { name: DATEI, blob: new Blob([JSON.stringify(s, null, 1) + '\n'], { type: 'application/json' }) }]);
      for (const d of dateien) abgelegt.add(d.name);
      stammMerken(stamm !== s, s.geaendert);
    } catch (e) { if (!leise) meldung('Fahrzeuge und Lehrgänge nicht in der Dropbox gespeichert (wird beim nächsten Öffnen nachgeholt): ' + e.message, 7000); }
  }

  // ---------------------------------------------------------------- Bilder
  const urls = new Map();
  async function bildUrl(name) {
    if (!K.istBild(name)) return '';
    if (urls.has(name)) return urls.get(name);
    let blob = await SP.hole('meta', 'fahrzeugbild:' + name).catch(() => null);
    if (!blob && E.ad() && E.ad().verbunden()) { try { blob = await E.ad().datei(PFAD + name); SP.setze('meta', 'fahrzeugbild:' + name, blob).catch(() => {}); } catch { /* ohne Netz: Symbol */ } }
    if (blob) urls.set(name, URL.createObjectURL(blob));
    return urls.get(name) || '';
  }
  const schnittStil = s => { const k = K.schnitt(s); return k ? `transform:translate(${k.x}%,${k.y}%) scale(${k.z})` : ''; };
  const imgHtml = (url, stil) => `<img src="${url}" alt="" draggable="false" style="${stil}">`;
  // Bild und Ausschnitt kommen aus der Vorlage, solange es sie gibt: Wer sie ändert, sieht das auch im laufenden Einsatz
  function bildHtml(m) {
    const { bild, schnitt } = stamm.fahrzeuge.find(f => f.id === m.id) || m, stil = schnittStil(schnitt);
    return `<span class="em-bild"${bild && !urls.has(bild) ? ` data-em-bild="${esc(bild)}" data-stil="${stil}"` : ''}>${urls.has(bild) ? imgHtml(urls.get(bild), stil) : m.id === K.LEITUNG ? I.person : Z.fahrzeug}</span>`;
  }
  async function bilderSetzen(wurzel) {
    for (const el of wurzel.querySelectorAll('[data-em-bild]')) { const u = await bildUrl(el.dataset.emBild); if (u && el.isConnected) { el.removeAttribute('data-em-bild'); el.innerHTML = imgHtml(u, el.dataset.stil); } }
  }
  // Höchstens 1024 px, durchsichtige Ränder weg; Durchsichtigkeit bleibt erhalten (PNG), sonst JPEG
  async function bildAufbereiten(datei) {
    const url = URL.createObjectURL(datei), img = new Image();
    const leinwand = (b, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(b)); c.height = Math.max(1, Math.round(h)); return c; };
    try {
      img.src = url;
      await img.decode().catch(() => { throw new Error('Dieses Bild lässt sich nicht lesen. Bitte PNG oder JPEG wählen.'); });
      const f = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight, 1)), c = leinwand(img.naturalWidth * f, img.naturalHeight * f), x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(img, 0, 0, c.width, c.height);
      const d = x.getImageData(0, 0, c.width, c.height).data;
      let l = c.width, r = -1, o = c.height, u = -1, klar = false;
      for (let i = 3, n = 0; i < d.length; i += 4, n++) { if (d[i] < 250) klar = true; if (d[i] > 8) { const px = n % c.width, py = (n - px) / c.width; if (px < l) l = px; if (px > r) r = px; if (py < o) o = py; if (py > u) u = py; } }
      if (r < 0) throw new Error('Das Bild ist vollständig durchsichtig.');
      const b = r - l + 1, h = u - o + 1, g = Math.min(1, 1024 / Math.max(b, h)), ziel = leinwand(b * g, h * g);
      ziel.getContext('2d').drawImage(c, l, o, b, h, 0, 0, ziel.width, ziel.height);
      const blob = await new Promise(ok => ziel.toBlob(ok, klar ? 'image/png' : 'image/jpeg', .85));
      if (!blob) throw new Error('Das Bild konnte nicht umgewandelt werden.');
      return { blob, name: `${neueId()}.${klar ? 'png' : 'jpg'}` };
    } finally { URL.revokeObjectURL(url); }
  }

  // ---------------------------------------------------------------- Gemeinsames
  const neueId = () => Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
  const heute = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  const mittel = () => (B.einsatz && B.einsatz.mittel) || [];
  const gl = () => B.einsatz.abschnitte;
  // Die Abschnittsleitung ohne Fahrzeug gibt es immer: steht sie (noch) nicht in der Liste, kommt eine leere Vorlage zurück
  const nach = id => mittel().find(m => m.id === id) || (id === K.LEITUNG ? K.leitungNeu(Date.now()) : undefined);
  const fahrzeuge = () => mittel().filter(m => m.id !== K.LEITUNG);
  const name = m => m.rufname || m.bezeichnung;
  const staerke = s => `<span class="em-st" role="img" aria-label="Stärke: ${s.f} Zugführer, ${s.u} Gruppenführer, ${s.m} Mannschaft, gesamt ${s.g}, davon ${s.agt} AGT und ${s.csa} CSA-Träger"><span>${s.f}/${s.u}/${s.m} // <b>${s.g}</b></span> <span class="t">(<i data-q="AGT">${s.agt}</i>/<i data-q="CSA">${s.csa}</i>)</span></span>`;
  const namenHtml = m => `<span class="em-namen"><span class="ruf">${esc(name(m))}</span><span class="bez">${m.rufname && m.bezeichnung ? esc(m.bezeichnung) : ''}</span></span>`;
  const voll = m => esc([m.rufname, m.bezeichnung].filter(Boolean).join(' · '));
  const staerkeSatz = s => `Stärke ${K.staerkeText(s)}`;
  const personName = p => `${p.name}, ${p.vorname}`;
  const leute = () => K.personen(GSZ.personal, heute(), stamm.lehrgaenge);
  const wer = s => leute().find(x => x.schluessel === s);
  // Eignung für den Posten als Abschnittsleiter (nur Personal aus der Personaltabelle; getippte Namen bleiben frei)
  const AUSNAHME = 'Abschnittsleiter nur als Ausnahme: Zug- oder Verbandsführer ohne ABC2';
  const alHinweis = p => ({ ja: 'Als Abschnittsleiter geeignet (ABC2, Zug- oder Verbandsführer)', ausnahme: AUSNAHME, '': 'Als Abschnittsleiter nicht vorgesehen (ohne Zug- oder Verbandsführer)' })[K.eignungAL(p)];
  // Bis der Abschnittsleiter feststeht, kommen in die Abschnittsleitung nur als Abschnittsleiter Geeignete (danach auch z. B. ein Führungsassistent)
  const alSuche = () => !gl().leiter.name;
  const leitungGesperrt = p => alSuche() && !K.erlaubt('al', p);
  const abschnitte = () => [['leitung', 'Abschnittsleitung'], ...gl().uea.map(a => [a.id, a.name])];
  const abschnittName = id => (abschnitte().find(a => a[0] === id) || [, 'Nicht zugeordnet'])[1];
  const abschnittNr = id => { const i = gl().uea.findIndex(a => a.id === id); return i < 0 ? '' : String(i + 1); };
  // In der Liste steht die Abschnittsleitung nur, solange sie Stärke, Besatzung oder Auftrag hat
  function leitungFestlegen(m) {
    const drin = mittel().includes(m), leer = !K.staerkeVon(m).g && !m.auftrag;
    if (leer && drin) B.einsatz.mittel = mittel().filter(x => x !== m); else if (!leer && !drin) mittel().push(m); else return;
    B.sichern();
  }
  // Wer in der Abschnittsleitung die Funktion Abschnittsleiter hat, steht als Abschnittsleiter Gefahrstoffe im Organigramm (bis jemand einen Namen tippt)
  function leiterAbgleichen(p) {
    const l = gl().leiter, al = nach(K.LEITUNG).personal.some(x => x.schluessel === p.schluessel && x.funktion === 'al');
    if (al === (l.schluessel === p.schluessel)) return;
    Object.assign(l, al ? { name: `${p.vorname} ${p.name}`, schluessel: p.schluessel } : { name: '', schluessel: '' });
    B.eintragen(`Abschnittsleiter Gefahrstoffe: ${l.name || '–'}`, 'system');
  }
  const ansage = document.createElement('div');
  ansage.className = 'gsz-ebene'; ansage.setAttribute('aria-live', 'polite'); ansage.style.cssText = 'position:absolute;top:0;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)';
  document.body.appendChild(ansage);

  // Fenster; nach dem Schließen geht der Fokus auf das (neu gezeichnete) Element zurück, aus dem es geöffnet wurde
  function fenster(html, fokus = '') {
    const d = document.createElement('dialog');
    d.className = 'gsz-ebene eb-fenster em-fenster';
    d.innerHTML = html;
    document.body.appendChild(d);
    d.addEventListener('click', e => { if (e.target.closest('[data-zu]')) d.close(); });
    d.addEventListener('close', () => { d.remove(); requestAnimationFrame(() => { const z = fokus && document.querySelector(`main.aktiv [data-fokus="${CSS.escape(fokus)}"]`); if (z) z.focus({ preventScroll: true }); }); });
    d.showModal();
    bilderSetzen(d);
    return d;
  }
  // Auswahlliste: zeilen [id, HTML] → gewählte id oder null
  function auswahl(titel, zeilen, leer, fokus) {
    const d = fenster(`<h2>${esc(titel)}</h2>${zeilen.length ? `<ul class="em-liste">${zeilen.map(([id, html]) => `<li><button type="button" class="em-auf" data-wahl="${esc(id)}">${html}</button></li>`).join('')}</ul>` : `<p>${esc(leer)}</p>`}
      <div class="knoepfe"><button type="button" class="knopf" data-zu>Abbrechen</button></div>`, fokus);
    return new Promise(ok => { let wahl = null; d.addEventListener('click', e => { const k = e.target.closest('[data-wahl]'); if (k) { wahl = k.dataset.wahl; d.close(); } else if (e.target === d) d.close(); }); d.addEventListener('close', () => ok(wahl)); });
  }
  const ZAEHLER = [['f', 'Zugführer'], ['u', 'Gruppenführer'], ['m', 'Mannschaft'], ['agt', 'davon AGT'], ['csa', 'davon CSA-Träger']];
  // Mit Einsatzmittel m zählen die namentlich Eingeteilten mit (sie füllen die Zahl auf); f+u+m höchstens bis zur Maximalbesatzung, 0 = ohne Grenze
  const summeHtml = (w, m) => staerke(K.staerkeVon({ personal: (m && m.personal) || [], staerke: w, agt: w.agt, csa: w.csa }));
  const zaehlerHtml = (w, m) => `<div class="em-zaehler">${ZAEHLER.map(([id, t]) => `<div role="group" aria-label="${t}"><span>${t}</span><button type="button" class="knopf" data-z="${id}" data-um="-1" aria-label="${t}: einer weniger">${Z.minus}</button><output data-w="${id}">${w[id]}</output><button type="button" class="knopf" data-z="${id}" data-um="1" aria-label="${t}: einer mehr">${I.plus}</button></div>`).join('')}</div>
    <div class="em-summe" aria-live="polite">${summeHtml(w, m)}</div>`;
  const zaehlerBeleben = (d, w, m) => d.addEventListener('click', e => { const k = e.target.closest('[data-um]'); if (!k) return;
    const z = k.dataset.z, um = Number(k.dataset.um), grenze = d.querySelector('[data-grenze]');
    if (um > 0 && m && m.max && ['f', 'u', 'm'].includes(z) && w.f + w.u + w.m >= m.max) { if (grenze) { grenze.textContent = `Maximalbesatzung ${m.max} erreicht.`; grenze.classList.add('ez-warn'); } return; }
    w[z] = K.zahl(w[z] + um); d.querySelector(`[data-w="${z}"]`).textContent = w[z]; d.querySelector('.em-summe').innerHTML = summeHtml(w, m); });

  // ---------------------------------------------------------------- Ziehen: [data-zieh] auf [data-ziel], beide mit der Art „person“ bzw. „mittel“
  // Griff sofort, Maus an der ganzen Zeile, Finger nach kurzem Halten (sonst würde die Seite nicht mehr rollen); Personen mit dem Finger
  // auch sofort, wenn er seitwärts zieht (touch-action: pan-y, senkrecht rollt die Seite); Fahrzeuge haben keinen Griff
  let zieht = null, gezogenAm = 0, nachgezogen = false;
  function ziehbar(wurzel, ablegen) {
    let warten = null;
    const los = () => { if (warten) clearTimeout(warten.halt); warten = null; };
    const zielBei = (x, y) => { const el = document.elementFromPoint(x, y), z = el && el.closest('[data-ziel]'); return z && z.dataset.zielArt === zieht.art ? z : null; };
    const markieren = z => { for (const m of wurzel.querySelectorAll('.em-ziel')) if (m !== z) m.classList.remove('em-ziel'); if (z) z.classList.add('em-ziel'); zieht.ziel = z; };
    function bewegen(x, y) {
      zieht.x = x; zieht.y = y;
      zieht.geist.style.transform = `translate(${Math.round(x - zieht.dx)}px, ${Math.round(y - zieht.dy)}px)`;
      markieren(zielBei(x, y));
    }
    function rollen() {
      if (!zieht) return;
      const oben = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--kopf-hoehe')) + 48 || 100) + (parseFloat(getComputedStyle(wurzel).getPropertyValue('--unter-h')) || 0), unten = innerHeight - 60, weg = zieht.y < oben + 50 ? -Math.ceil((oben + 50 - zieht.y) / 6) : zieht.y > unten - 50 ? Math.ceil((zieht.y - unten + 50) / 6) : 0;
      if (weg) { scrollBy(0, weg); markieren(zielBei(zieht.x, zieht.y)); }
      requestAnimationFrame(rollen);
    }
    function starten({ el, x, y }) {
      los();
      const r = el.getBoundingClientRect(), kopie = el.cloneNode(true), li = el.tagName === 'LI';
      // Listenzeilen in einer Hülle mit der Klasse ihrer Liste – sonst fehlt ihnen das Layout (.em-liste > li, .em-crew > li) und die Zeile wird gequetscht
      const geist = li ? document.createElement('ul') : kopie;
      if (li) { geist.className = el.parentElement.className; kopie.style.cssText = 'border-top:0;height:100%;box-sizing:border-box'; geist.appendChild(kopie); }
      geist.className += ' gsz-ebene em-geist'; geist.style.cssText = `width:${r.width}px;height:${r.height}px${li ? ';padding:0' : ''}`;
      kopie.removeAttribute('data-zieh');
      document.body.appendChild(geist);
      zieht = { el, geist, id: el.dataset.zieh, art: el.dataset.art, dx: x - r.left, dy: y - r.top, x, y, ziel: null };
      el.classList.add('em-quelle'); wurzel.classList.add('em-zieht'); wurzel.dataset.art = zieht.art;
      if (navigator.vibrate) try { navigator.vibrate(12); } catch { /* egal */ }
      bewegen(x, y); requestAnimationFrame(rollen);
    }
    function beenden(abbruch) {
      los();
      if (!zieht) return;
      const { el, geist, id, ziel } = zieht;
      markieren(null); zieht = null; gezogenAm = Date.now();
      geist.remove(); el.classList.remove('em-quelle'); wurzel.classList.remove('em-zieht'); delete wurzel.dataset.art;
      if (!abbruch && ziel) ablegen(id, ziel.dataset.ziel);
      if (nachgezogen) { nachgezogen = false; zeichnen(); }
    }
    wurzel.addEventListener('pointerdown', e => {
      const el = e.target.closest('[data-zieh]'), griff = e.target.closest('[data-griff]');
      if (zieht || !el || e.button > 0 || (!griff && e.target.closest('select, input, .em-fkt, .em-weg'))) return;
      los();
      warten = { el, x: e.clientX, y: e.clientY, sofort: !!griff || e.pointerType === 'mouse', halt: griff || e.pointerType === 'mouse' ? 0 : setTimeout(() => warten && starten(warten), 280) };
      if (griff) { e.preventDefault(); try { griff.setPointerCapture(e.pointerId); } catch { /* egal */ } }
    });
    addEventListener('pointermove', e => {
      if (zieht && wurzel.contains(zieht.el)) return bewegen(e.clientX, e.clientY);
      const dx = warten && Math.abs(e.clientX - warten.x), dy = warten && Math.abs(e.clientY - warten.y);
      if (!warten || Math.hypot(dx, dy) < 10) return;
      if (warten.sofort || (warten.el.dataset.art === 'person' && dx > 1.5 * dy)) { starten(warten); bewegen(e.clientX, e.clientY); } else los();
    });
    addEventListener('pointerup', () => { if (zieht ? wurzel.contains(zieht.el) : warten) beenden(false); });
    addEventListener('pointercancel', () => { if (zieht ? wurzel.contains(zieht.el) : warten) beenden(true); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && zieht && wurzel.contains(zieht.el)) beenden(true); });
    wurzel.addEventListener('touchmove', e => { if (zieht) e.preventDefault(); }, { passive: false });
    wurzel.addEventListener('contextmenu', e => { if (zieht || warten) e.preventDefault(); });
    wurzel.addEventListener('click', e => { if (Date.now() - gezogenAm < 350) { e.preventDefault(); e.stopPropagation(); } }, true);
  }
  const griff = (text, fokus) => `<button type="button" class="ez-griff" data-griff data-fokus="${esc(fokus)}" aria-label="${esc(text)}">${I.griff}</button>`;

  // ---------------------------------------------------------------- Änderungen am laufenden Einsatz (mit Tagebuch)
  function zuweisen(f) {
    const m = K.fuerEinsatz(f, stamm, Date.now());
    mittel().push(m);
    B.eintragen(`Einsatzmittel zugewiesen: ${name(m)}${m.rufname && m.bezeichnung ? ` (${m.bezeichnung})` : ''}, ${staerkeSatz(K.staerkeVon(m))}`, 'system');
    ansage.textContent = `${name(m)} ist im Einsatz.`;
    return m;
  }
  function herausnehmen(m) {
    if (m.personal.length && !confirm(`${name(m)} aus dem Einsatz nehmen? Die Besatzung (${m.personal.length}) wird dabei wieder frei.`)) return false;
    B.einsatz.mittel = mittel().filter(x => x !== m);
    B.eintragen(`Einsatzmittel aus dem Einsatz genommen: ${name(m)}`, 'system');
    return true;
  }
  function verschieben(id, ziel) {
    const m = nach(id);
    if (!m || (abschnitte().some(a => a[0] === m.abschnitt) ? m.abschnitt : '') === ziel) return;
    m.abschnitt = ziel;
    B.eintragen(`${name(m)}: ${!ziel ? 'keinem Abschnitt mehr zugeordnet' : ziel === 'leitung' ? 'der Abschnittsleitung zugeordnet' : 'Abschnitt ' + abschnittName(ziel)}`, 'system');
    ansage.textContent = `${name(m)}: ${abschnittName(ziel)}.`;
  }
  function besetzen(schluessel, mittelId) {
    const p = leute().find(x => x.schluessel === schluessel) || mittel().flatMap(m => m.personal).find(x => x.schluessel === schluessel), alt = mittel().find(m => m.personal.some(x => x.schluessel === schluessel));
    if (!p || (alt ? alt.id : '') === mittelId) return;
    if (mittelId === K.LEITUNG && leitungGesperrt(wer(schluessel))) {
      const t = `${personName(p)} ist nicht als Abschnittsleiter vorgesehen (ohne Zug- oder Verbandsführer). Weitere Personen kommen erst dazu, wenn der Abschnittsleiter feststeht.`;
      meldung(t, 6000); ansage.textContent = t; return;
    }
    const ziel = mittelId && nach(mittelId);
    if (ziel && ziel.max && ziel.personal.length >= ziel.max) { meldung(`${name(ziel)} ist voll: Maximalbesatzung ${ziel.max}.`, 4000); ansage.textContent = `${name(ziel)} ist voll.`; return; }
    if (ziel && !mittel().includes(ziel)) mittel().push(ziel);
    // In der Abschnittsleitung wird der Erste Abschnittsleiter, solange keiner eingetragen ist
    K.zuteilen(mittel(), p, mittelId || null, mittelId === K.LEITUNG && !gl().leiter.name && K.erlaubt('al', wer(p.schluessel)) ? 'al' : '');
    leitungFestlegen(nach(K.LEITUNG)); leiterAbgleichen(p);
    B.sichern();
    ansage.textContent = !mittelId ? `${personName(p)} ist wieder frei.` : mittelId === K.LEITUNG ? `${personName(p)} ist in der Abschnittsleitung.` : `${personName(p)} sitzt auf ${name(nach(mittelId))}.`;
  }
  function staerkeSetzen(m, w) {
    const vorher = K.staerkeText(K.staerkeVon(m));
    m.staerke = { f: w.f, u: w.u, m: w.m }; m.agt = w.agt; m.csa = w.csa;
    const neu = K.staerkeText(K.staerkeVon(m)); if (neu !== vorher) B.eintragen(`${name(m)}: Stärke ${neu} (vorher ${vorher})`, 'system');
  }
  // Fenster eines Einsatzmittels: Stärke anpassen, Abschnitt, Auftrag; die Abschnittsleitung ohne Fahrzeug bleibt in ihrem Abschnitt
  function mittelFenster(m, fokus) {
    const s = K.staerkeVon(m), w = { f: s.f, u: s.u, m: s.m, agt: s.agt, csa: s.csa }, n = m.personal.length, ohne = m.id === K.LEITUNG;
    const d = fenster(`<h2>${esc(name(m))}</h2>${m.rufname && m.bezeichnung ? `<div>${esc(m.bezeichnung)}</div>` : ''}${m.bild ? bildHtml(m) : ''}
      <h3 class="eb-zwischen">Stärke</h3><p class="ez-klein" data-grenze aria-live="polite">${ohne ? 'Ohne Fahrzeug, zum Beispiel Abschnittsleiter und Führungsassistent.' : m.max ? `Maximalbesatzung ${m.max}.` : 'Keine Maximalbesatzung hinterlegt.'}${n ? ` ${n} namentlich eingeteilt, sie füllen die Zahl auf.` : ''}</p>${zaehlerHtml(w, m)}
      <div class="em-felder">${ohne ? '' : `<label class="eb-feld breit">Abschnitt<select name="abschnitt"><option value="">Nicht zugeordnet</option>${abschnitte().map(([id, n]) => `<option value="${esc(id)}"${m.abschnitt === id ? ' selected' : ''}>${abschnittNr(id) ? abschnittNr(id) + ' ' : ''}${esc(n)}</option>`).join('')}</select></label>`}
        <label class="eb-feld breit">Auftrag<input name="auftrag" maxlength="160" autocomplete="off" value="${esc(m.auftrag)}"></label></div>
      <div class="knoepfe"><button type="button" class="knopf primaer" data-zu>Fertig</button>${ohne ? '' : '<button type="button" class="knopf" data-raus>Aus dem Einsatz nehmen</button>'}</div>`, fokus);
    zaehlerBeleben(d, w, m);
    d.addEventListener('click', e => { if (e.target.closest('[data-raus]') && herausnehmen(m)) d.close('raus'); });
    d.addEventListener('close', () => {
      if (d.returnValue === 'raus' || !B.aktiv() || !nach(m.id)) return;
      staerkeSetzen(m, w);
      const auftrag = d.querySelector('[name="auftrag"]').value.trim();
      if (auftrag !== m.auftrag) { m.auftrag = auftrag; B.eintragen(`${name(m)}: ${auftrag ? 'Auftrag „' + auftrag + '“' : 'Auftrag aufgehoben'}`, 'system'); }
      if (ohne) leitungFestlegen(m); else verschieben(m.id, d.querySelector('[name="abschnitt"]').value);
    });
  }

  // ---------------------------------------------------------------- Rahmen der Ansichten: nur neu zeichnen, wenn sich etwas geändert hat, nie während des Ziehens
  const ansichten = {};
  let stand = '';
  const schluessel = () => JSON.stringify([GSZ.aktuell.ansicht, B.aktiv() && [mittel(), B.einsatz.abschnitte, B.einsatz.stichwort, B.einsatz.aaoVg, window.GSZKarte && GSZKarte.unfallort()], aaoS, aaoG, stamm, !!GSZ.personal && leute()]);
  function zeichnen(immer = false) {
    const a = ansichten[GSZ.aktuell.ansicht];
    if (!a) return;
    if (zieht) { nachgezogen = true; return; }
    const neu = schluessel();
    if (!immer && neu === stand) return;
    stand = neu;
    const fokus = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.fokus : '';
    const y = scrollY, roll = [...a.el.querySelectorAll('.em-rand, .em-autos, .pv-rahmen')].map(x => [x.scrollTop, x.scrollLeft]);
    a.inhalt();
    a.el.querySelectorAll('.em-rand, .em-autos, .pv-rahmen').forEach((x, i) => { if (roll[i]) [x.scrollTop, x.scrollLeft] = roll[i]; });
    if (!immer && scrollY !== y) scrollTo(scrollX, y);
    bilderSetzen(a.el);
    // Eine Auswahlliste bekommt den Fokus nicht zurück, iPhone und iPad klappten sie sonst sofort wieder auf; er bleibt in ihrer Zeile (Griff)
    const z = fokus && a.el.querySelector(`[data-fokus="${CSS.escape(fokus)}"]`), zeile = z && z.tagName === 'SELECT' && z.closest('[data-zieh]');
    const ziel = zeile ? zeile.querySelector('[data-griff]') : z && z.tagName !== 'SELECT' ? z : null;
    if (ziel) ziel.focus({ preventScroll: true });
  }
  function ansicht(id, { titel, unter, reiter = false, unterleiste = '', eltern = 'start', inhalt, zoom = false, immer = false }) {
    const el = E.ansichtElement(id + 'ansicht');
    ansichten[id] = { el, inhalt() { const s = el.querySelector('.em-seite'); if (s) inhalt(s); const u = el.querySelector('.ez-titel > div'); if (u) u.textContent = unter(); } };
    GSZ.ansicht(id, { element: el, titel: () => titel, verlassen() { if (zoom) E.zoomErlauben(false); }, anzeigen() {
      if (zoom) E.zoomErlauben(true);
      el.innerHTML = '';
      el.appendChild(E.kopf({ titel, unter: esc(unter()), eltern }));
      if (reiter) B.reiter(el, reiter === true ? id : reiter);
      if (reiter && !B.aktiv()) { el.insertAdjacentHTML('beforeend', B.keinEinsatz()); stammLaden(); return; }
      el.insertAdjacentHTML('beforeend', unterleiste + '<div class="em-seite"></div>');
      zeichnen(true);
      stammLaden();
    } });
    return el;
  }
  document.addEventListener('gsz-einsatz', () => zeichnen());
  document.addEventListener('gsz-personal', () => zeichnen());

  // ---------------------------------------------------------------- Ansichten #pool (Fahrzeugpool GSZ) und #mittel (Fahrzeuge im Einsatz)
  // Zwei Seiten unter dem Reiter Einsatzmittel: beim Zuweisen und beim Einteilen verrutscht so nichts mehr unter dem Finger
  let suchePerson = '', sucheMittel = '', schnellOffen = false, aaoS = 'G1 Grundstufe', aaoG = '';
  const passt = (text, suche) => suche.toLowerCase().split(/\s+/).every(w => text.toLowerCase().includes(w));
  const ortHtml = m => { const n = abschnittNr(m.abschnitt), t = abschnittName(m.abschnitt); return `<span class="ort">${n ? `<span class="em-nr" aria-hidden="true">${n}</span>` : ''}${esc(t)}</span>`; };
  const marken = p => [p.agt ? 'AGT' : '', p.csa ? 'CSA' : '', ...['VF', 'ZF', 'GF'].filter(q => (p.quali || []).includes(q)).slice(0, 1), (p.quali || []).includes('ABC2') ? 'ABC2' : ''].filter(Boolean).map(t => `<span class="em-q">${t}</span>`).join('');
  const personHtml = (p, mehr = []) => `<span><span class="name">${esc(personName(p))}</span>${marken(p) ? `<span class="em-marken">${marken(p)}</span>` : ''}${[p.hinweis, ...mehr].filter(Boolean).map(h => `<span class="em-hinweis">${esc(h)}</span>`).join('')}</span>`;
  // Gruppenführer nur mit GF, ZF oder VF; Abschnittsleiter mit ZF oder VF, ohne ABC2 als Ausnahme. Ohne geladenes Personal keine Sperre.
  const sperrText = (id, q) => id === 'gf' ? ' – nur mit GF, ZF oder VF' : id === 'al' ? (!q ? '' : K.eignungAL(q) === 'ausnahme' ? ' – Ausnahme: ohne ABC2' : K.eignungAL(q) ? '' : ' – nur mit ZF oder VF') : '';
  const fktHinweis = (p, q) => q && p.funktion === 'al' && K.eignungAL(q) !== 'ja' ? alHinweis(q) : q && p.funktion === 'gf' && !K.eignungGF(q) ? 'Als Gruppenführer nicht vorgesehen (ohne GF, ZF oder VF)' : '';
  const crewHtml = (m, p) => { const q = wer(p.schluessel); return `<li data-zieh="${esc(p.schluessel)}" data-art="person">${griff(`${personName(p)} verschieben`, 'g:' + p.schluessel)}${personHtml(q ? { ...p, quali: q.quali } : p, [fktHinweis(p, q)])}
    <label class="em-fkt${p.funktion === 'mann' ? ' offen' : ''}"><span aria-hidden="true">${K.funktion(p.funktion)[2] || 'Funktion'}</span><select data-fkt="${esc(p.schluessel)}" data-fokus="f:${esc(p.schluessel)}" aria-label="Funktion von ${esc(personName(p))}">${[...(m.id === K.LEITUNG ? [['fwdv100', 'FwDV 100']] : []), ['fwdv3', 'FwDV 3'], ['rlp', 'Gefahrstoffkonzept RLP'], ['', '']].map(([g, titel]) => { const o = K.FUNKTIONEN.filter(f => f[3] === g).map(([id, n, k]) => `<option value="${id}"${id === p.funktion ? ' selected' : ''}${K.erlaubt(id, q) ? '' : ' disabled'}>${n}${k ? ` (${k})` : ''}${q && (id === 'al' || !K.erlaubt(id, q)) ? sperrText(id, q) : ''}</option>`).join(''); return titel ? `<optgroup label="${titel}">${o}</optgroup>` : o; }).join('')}</select></label>
    <button type="button" class="em-weg" data-absitzen="${esc(p.schluessel)}" aria-label="${esc(personName(p))} vom Fahrzeug nehmen">${Z.x}</button></li>`; };
  const namentlich = (m, s) => { const n = m.personal.length, rest = s.g - n;
    return !s.g ? (m.id === K.LEITUNG ? 'Ohne Fahrzeug: Person hierher ziehen oder antippen und Stärke eintragen.' : 'Noch keine Stärke eingetragen: Fahrzeug antippen.') : `${n} von ${s.g} namentlich${rest > 0 ? ` · ${rest} ${rest === 1 ? 'fehlt' : 'fehlen'} noch` : ' · vollständig'}`; };
  function kachelHtml(m) {
    const s = K.staerkeVon(m), heimat = m.einheit === K.HEIMAT || m.id === K.LEITUNG;
    // Abschnittsleitung kompakt: Name und Stärke stehen schon im Kopf des Abschnitts, ein Bild hat sie nicht
    if (m.id === K.LEITUNG) return `<article class="em-kachel al" data-ziel="${esc(m.id)}" data-ziel-art="person">${m.personal.length ? `<ul class="em-crew">${m.personal.map(p => crewHtml(m, p)).join('')}</ul>` : ''}
      <div class="em-leer">${namentlich(m, s)}${m.auftrag ? ` · Auftrag: ${esc(m.auftrag)}` : ''}</div><div class="em-al-knoepfe"><button type="button" class="knopf" data-dazu="${esc(m.id)}" data-fokus="d:${esc(m.id)}">${I.plus}Person zuteilen</button>
      <button type="button" class="knopf" data-mittel="${esc(m.id)}" data-fokus="m:${esc(m.id)}">Stärke und Auftrag</button></div></article>`;
    return `<article class="em-kachel"${heimat ? ` data-ziel="${esc(m.id)}" data-ziel-art="person"` : ''}><button type="button" class="em-auf" data-mittel="${esc(m.id)}" data-fokus="m:${esc(m.id)}" title="${voll(m)}">
        ${namenHtml(m)}${bildHtml(m)}${staerke(s)}${ortHtml(m)}<span class="auf">${esc(m.auftrag)}</span></button>
      ${heimat ? (m.personal.length ? `<ul class="em-crew">${m.personal.map(p => crewHtml(m, p)).join('')}</ul>` : '') + `<div class="em-leer">${namentlich(m, s)}</div><button type="button" class="knopf" data-dazu="${esc(m.id)}" data-fokus="d:${esc(m.id)}">${I.plus}Person zuteilen</button>` : s.g ? '' : `<div class="em-leer">${namentlich(m, s)}</div>`}</article>`;
  }
  const zeileHtml = (f, al) => { const g = K.staerkeVon(f).g; return `${bildHtml(f)}<span class="em-text">${namenHtml(f)}<span class="wert">${al ? '<span class="em-aao-marke">AAO</span>' : ''}${g ? `Maximalbesatzung ${g}` : 'ohne Maximalbesatzung'}</span></span>`; };
  function personalHtml() {
    const alle = leute(), frei = alle.filter(p => !mittel().some(m => m.personal.some(x => x.schluessel === p.schluessel)));
    if (!GSZ.personal) return `<p class="ez-klein" style="margin-top:0">Die Mitglieder kommen aus der Personaltabelle (Übungsanwesenheit).</p><button type="button" class="knopf primaer em-dazu" data-personal>Personal laden</button>`;
    return `<p class="ez-klein" style="margin-top:0">${alle.length - frei.length} von ${alle.length} eingeteilt. Auf ein Fahrzeug oder die Abschnittsleitung ziehen oder antippen.</p>
      <label class="eb-feld">Suchen<input type="search" data-suche="person" data-fokus="suche-person" autocomplete="off" value="${esc(suchePerson)}"></label>
      <ul class="em-liste" style="margin-top:.5rem">${frei.map(p => `<li class="em-person" data-zieh="${esc(p.schluessel)}" data-art="person" data-text="${esc(personName(p))}"${passt(personName(p), suchePerson) ? '' : ' hidden'}>${griff(`${personName(p)} auf ein Fahrzeug ziehen`, 'g:' + p.schluessel)}
        <button type="button" class="em-auf" data-person="${esc(p.schluessel)}" data-fokus="p:${esc(p.schluessel)}">${personHtml(p)}<span class="hinzu">${I.plus}</span></button></li>`).join('')}</ul>${frei.length ? '' : '<div class="ez-leer">Alle eingeteilt.</div>'}`;
  }
  // AAO im laufenden Einsatz: Stichwort und Gebiet (Einsatzort → Gemeinde → VG; von Hand änderbar)
  const vgName = vg => (window.GSZGebiete && GSZGebiete.VG[vg]) || vg;
  const teName = id => (stamm.einheiten.find(e => e.id === id) || {}).name || '';
  const ortJetzt = () => { const u = window.GSZKarte && GSZKarte.unfallort(); return u && window.GSZGebiete ? GSZGebiete.ortVon(u.lat, u.lon) : null; };
  const aaoJetzt = () => { const e = B.einsatz || {}, o = ortJetzt(), vg = e.aaoVg || (o && o.vg) || ''; return { ...K.alarmiert(stamm, e.stichwort || '', vg), ort: e.aaoVg ? null : o, stichwort: e.stichwort || '' }; };
  function aaoHtml(al) {
    const l = al.fahrzeuge.map(id => stamm.fahrzeuge.find(f => f.id === id)), offen = l.filter(f => !nach(f.id)), o = ortJetzt(), V = window.GSZGebiete ? GSZGebiete.VG : {};
    const zeile = f => { const innen = `<span class="em-text">${namenHtml(f)}<span class="wert">TE ${esc(teName(f.einheit))}</span></span>`;
      return nach(f.id) ? `<li class="em-drin"><div class="em-auf">${innen}<span class="em-im">Im Einsatz</span></div></li>`
        : `<li><button type="button" class="em-auf" data-zuweisen="${esc(f.id)}" data-fokus="a:${esc(f.id)}" aria-label="${esc(name(f))} dem Einsatz zuweisen">${innen}<span class="hinzu">${I.plus}</span></button></li>`; };
    const lage = [al.ort && al.ort.gemeinde, al.vg ? vgName(al.vg) : 'Gebiet unbekannt – Grund-AAO', al.tb && 'Teilbereich ' + al.tb].filter(Boolean).map(esc).join(' · ');
    return `<aside class="kachel ez-karte em-rand em-aao" aria-label="Alarm- und Ausrückeordnung"><h2 class="em-kopf"><span class="name">${Z.aao}AAO</span><a class="knopf" href="#aao" aria-label="AAO bearbeiten" title="AAO bearbeiten">${Z.stift}</a></h2>
      <div class="em-aao-lage"><b>${esc(al.stichwort || 'Kein Alarmstichwort')}</b><span>${lage}</span></div>
      ${!al.stichwort ? '<p class="ez-klein">Mit dem Alarmstichwort erscheinen hier die alarmierten Fahrzeuge.</p><a class="knopf breit" href="#doku">Stichwort wählen</a>'
        : l.length ? `<ul class="em-liste">${l.map(zeile).join('')}</ul>${offen.length > 1 ? `<button type="button" class="knopf primaer breit" data-aao-alle data-fokus="aao-alle">${I.plus}Alle ${offen.length} zuweisen</button>` : ''}`
        : '<p class="ez-klein">Für dieses Stichwort und Gebiet ist noch keine AAO hinterlegt.</p><a class="knopf breit" href="#aao">AAO festlegen</a>'}
      <label class="eb-feld">Gebiet<select data-aao-vg data-fokus="aao-vg"><option value="">${o ? 'Einsatzort: ' + esc(vgName(o.vg)) : 'nach Einsatzort (nicht gesetzt oder außerhalb)'}</option>${Object.entries(V).map(([k, v]) => `<option value="${k}"${k === (B.einsatz.aaoVg || '') ? ' selected' : ''}>${esc(v)}</option>`).join('')}</select></label></aside>`;
  }
  const unterleiste = hier => `<nav class="em-unterleiste" aria-label="Einsatzmittel"><div>${[['pool', 'Fahrzeugpool GSZ'], ['mittel', 'Fahrzeuge im Einsatz']].map(([id, t]) => `<a href="#${id}" data-ersetzen="1"${id === hier ? ' class="an" aria-current="page"' : ''}>${t}</a>`).join('')}</div></nav>`;
  const imEinsatz = () => `${fahrzeuge().length} ${fahrzeuge().length === 1 ? 'Fahrzeug' : 'Fahrzeuge'} im Einsatz`;
  const mEl = ansicht('mittel', { titel: 'Einsatzmittel', reiter: true, unterleiste: unterleiste('mittel'), unter: () => B.aktiv() ? imEinsatz() : 'Fahrzeuge, Personal und Stärken',
    inhalt(s) {
      // Die Abschnittsleitung steht immer da, auch ohne Fahrzeug im Einsatz: Personal lässt sich ihr jederzeit zuteilen
      const ges = K.summe(mittel()), lm = nach(K.LEITUNG), je = K.jeEinheit(mittel().includes(lm) ? mittel() : [lm, ...mittel()], stamm);
      s.className = 'em-seite mit-rand';
      s.innerHTML = `<div class="em-haupt">${fahrzeuge().length ? '' : `<section class="kachel ez-karte eb-leer"><div>Noch kein Fahrzeug im Einsatz.</div><a class="knopf primaer" href="#pool" data-ersetzen="1">${I.plus}Fahrzeuge aus dem Pool zuweisen</a></section>`}
        ${mittel().length ? `<section class="kachel ez-karte"><h2>Ausrückestärke</h2><dl class="em-werte"><div class="gesamt"><dt>Gefahrstoffzug gesamt</dt><dd>${staerke(ges)}</dd></div>
          ${K.jeEinheit(mittel(), stamm).map(e => `<div><dt>${esc(e.name)}</dt><dd>${staerke(e.staerke)}</dd></div>`).join('')}</dl><div class="ez-klein" style="margin-top:.5rem">Zugführer / Gruppenführer / Mannschaft // Gesamt</div><a class="knopf em-dazu" href="#besatzung">${I.teilen}Besatzungsliste (PDF, PNG)</a></section>` : ''}
        ${je.map(e => `<section class="kachel ez-karte em-einheit"><h2 class="em-kopf"><span class="name">${esc(e.name)}</span>${staerke(e.staerke)}</h2><div class="em-raster${e.id === K.LEITUNG ? ' al' : e.id === K.HEIMAT ? ' heimat' : ''}">${e.mittel.map(kachelHtml).join('')}</div></section>`).join('')}</div>
        <aside class="kachel ez-karte em-rand" data-ziel="" data-ziel-art="person" aria-label="Personal Miehlen"><h2>Personal ${esc(stamm.einheiten[0].name)}</h2>${personalHtml()}</aside>`;
    } });
  const pEl = ansicht('pool', { titel: 'Einsatzmittel', reiter: 'mittel', unterleiste: unterleiste('pool'), unter: () => B.aktiv() ? `Fahrzeugpool GSZ · ${imEinsatz()}` : 'Fahrzeugpool GSZ',
    inhalt(s) {
      const al = aaoJetzt(), an = new Set(al.fahrzeuge), zeile = f => { const t = name(f) + ' ' + f.bezeichnung, sicht = passt(t, sucheMittel) ? '' : ' hidden', k = an.has(f.id) ? ' aao' : '';
        return nach(f.id) ? `<li class="em-drin${k}" data-text="${esc(t)}"${sicht}><div class="em-auf">${zeileHtml(f, k)}<span class="em-im">Im Einsatz</span></div></li>`
          : `<li${k ? ' class="aao"' : ''} data-text="${esc(t)}"${sicht}><button type="button" class="em-auf" data-zuweisen="${esc(f.id)}" data-fokus="z:${esc(f.id)}" aria-label="${esc(name(f))} dem Einsatz zuweisen${k ? ' (laut AAO alarmiert)' : ''}">${zeileHtml(f, k)}<span class="hinzu">${I.plus}</span></button></li>`; };
      s.className = 'em-seite mit-rand';
      s.innerHTML = `<div class="em-haupt spalten">${stamm.fahrzeuge.length > 8 ? `<label class="eb-feld" style="grid-column:1/-1">Suchen<input type="search" data-suche="mittel" data-fokus="suche-mittel" autocomplete="off" value="${esc(sucheMittel)}"></label>` : ''}
        ${stamm.einheiten.map(e => [e, stamm.fahrzeuge.filter(f => f.einheit === e.id)]).filter(x => x[1].length).map(([e, l]) => `<section class="kachel ez-karte em-einheit em-neu"><h2 class="em-kopf"><span class="name">${esc(e.name)}</span></h2><ul class="em-liste">${l.map(zeile).join('')}</ul></section>`).join('')}
        <section class="kachel ez-karte em-neu"><h2>Weiteres Fahrzeug</h2>${stamm.fahrzeuge.length ? '' : `<p style="margin-top:0">Noch keine Fahrzeuge hinterlegt. Einmal angelegt, stehen sie hier in jedem Einsatz bereit.</p><a class="knopf primaer" href="#fahrzeuge">${I.plus}Fahrzeuge anlegen</a>`}
          <details class="ez-mehr" style="margin-top:.75rem"${schnellOffen ? ' open' : ''}><summary>Nicht hinterlegtes Fahrzeug</summary><form class="em-felder" data-schnell style="margin-top:.5rem"><label class="eb-feld">Funkrufname<input name="rufname" maxlength="60" autocomplete="off"></label><label class="eb-feld">Bezeichnung<input name="bezeichnung" maxlength="60" autocomplete="off"></label>
            <label class="eb-feld">Teileinheit<select name="einheit">${stamm.einheiten.map(e => `<option value="${esc(e.id)}">${esc(e.name)}</option>`).join('')}</select></label><button class="knopf breit" type="submit">Zuweisen und Stärke eintragen</button></form></details></section></div>${aaoHtml(al)}`;
    } });
  ziehbar(mEl, besetzen);
  mEl.addEventListener('click', async e => {
    const k = e.target.closest('button'); if (!k) return;
    if (k.dataset.mittel) mittelFenster(nach(k.dataset.mittel), k.dataset.fokus);
    else if (k.dataset.absitzen) besetzen(k.dataset.absitzen, '');
    else if (k.matches('[data-personal]')) GSZ.adapter.personalAnfordern('mittel');
    else if (k.dataset.person) {
      const p = leute().find(x => x.schluessel === k.dataset.person), l = [...fahrzeuge().filter(m => m.einheit === K.HEIMAT), ...(leitungGesperrt(p) ? [] : [nach(K.LEITUNG)])];
      const wahl = await auswahl(`${personName(p)} zuteilen`, l.map(m => [m.id, `<span class="ruf">${esc(name(m))}</span><span class="bez">${m.rufname && m.bezeichnung ? esc(m.bezeichnung) + ', ' : ''}${m.personal.length ? `${m.personal.length} eingeteilt` : 'noch niemand eingeteilt'}${m.max ? `, Maximalbesatzung ${m.max}` : ''}</span>${m.id === K.LEITUNG && alSuche() && K.eignungAL(p) === 'ausnahme' ? `<span class="em-hinweis">${esc(AUSNAHME)}</span>` : ''}`]), '', k.dataset.fokus);
      if (wahl) besetzen(p.schluessel, wahl);
    } else if (k.dataset.dazu) {
      const al = k.dataset.dazu === K.LEITUNG && alSuche(), rang = p => ({ ja: 0, ausnahme: 1, '': 2 })[K.eignungAL(p)];
      const frei = leute().filter(p => !mittel().some(m => m.personal.some(x => x.schluessel === p.schluessel))), l = frei.filter(p => !al || K.erlaubt('al', p)).sort((a, b) => al ? rang(a) - rang(b) : 0);
      const leer = !GSZ.personal ? 'Das Personal ist noch nicht geladen. Im Feld „Personal“ auf „Personal laden“ tippen.' : frei.length ? 'Niemand von den Freien ist als Abschnittsleiter vorgesehen (Zug- oder Verbandsführer). Lehrgänge prüfen: Einstellungen › Personalverwaltung.' : 'Alle Mitglieder sind eingeteilt.';
      const wahl = await auswahl(k.dataset.dazu === K.LEITUNG ? 'Abschnittsleitung: Person zuteilen' : 'Person zuteilen', l.map(p => [p.schluessel, personHtml(p, al && K.eignungAL(p) === 'ausnahme' ? [AUSNAHME] : [])]), leer, k.dataset.fokus);
      if (wahl) besetzen(wahl, k.dataset.dazu);
    }
  });
  mEl.addEventListener('change', e => { const f = e.target.closest('[data-fkt]'); if (!f) return;
    const m = mittel().find(x => x.personal.some(p => p.schluessel === f.dataset.fkt)), p = m && m.personal.find(x => x.schluessel === f.dataset.fkt);
    if (!p) return;
    p.funktion = f.value; leiterAbgleichen(p); B.sichern(); ansage.textContent = `${personName(p)}: ${K.funktion(f.value)[1]}.`; });
  const suchen = e => { const f = e.target.closest('[data-suche]'); if (!f) return;
    if (f.dataset.suche === 'person') suchePerson = f.value; else sucheMittel = f.value;
    for (const li of f.closest(f.dataset.suche === 'person' ? 'aside' : '.em-seite').querySelectorAll('[data-text]')) li.hidden = !passt(li.dataset.text, f.value); };
  mEl.addEventListener('input', suchen); pEl.addEventListener('input', suchen);
  pEl.addEventListener('click', e => {
    if (e.target.closest('[data-aao-alle]')) { for (const id of aaoJetzt().fahrzeuge) { const f = stamm.fahrzeuge.find(x => x.id === id); if (f && !nach(f.id)) zuweisen(f); } return; }
    const k = e.target.closest('[data-zuweisen]'); if (!k) return;
    const f = stamm.fahrzeuge.find(x => x.id === k.dataset.zuweisen); if (f && !nach(f.id)) zuweisen(f); });
  pEl.addEventListener('change', e => { const v = e.target.closest('[data-aao-vg]'); if (!v) return;
    B.einsatz.aaoVg = v.value; B.eintragen(`AAO-Gebiet ${v.value ? 'von Hand: ' + vgName(v.value) : 'wieder nach dem Einsatzort'}`, 'system'); });
  pEl.addEventListener('toggle', e => { if (e.target.matches('details')) schnellOffen = e.target.open; }, true);
  pEl.addEventListener('submit', e => { const f = e.target.closest('[data-schnell]'); if (!f) return;
    e.preventDefault();
    const [v] = K.pruefen({ einheiten: stamm.einheiten, fahrzeuge: [{ id: neueId(), einheit: f.einheit.value, rufname: f.rufname.value, bezeichnung: f.bezeichnung.value }] }).fahrzeuge;
    if (!v) { f.rufname.focus(); return meldung('Bitte Funkrufname oder Bezeichnung eintragen.', 4000); }
    schnellOffen = false;
    const m = zuweisen(v); mittelFenster(m, 'm:' + m.id); });

  // ---------------------------------------------------------------- Ansicht #abschnitte: Organigramm, ab 744 px genau bildschirmfüllend
  const miniHtml = m => `<div class="em-mini"${m.id === K.LEITUNG ? '' : ` data-zieh="${esc(m.id)}" data-art="mittel"`}><button type="button" class="em-auf" data-mittel="${esc(m.id)}" data-fokus="m:${esc(m.id)}" title="${voll(m)}">${bildHtml(m)}
    <span class="em-text"><span class="ruf">${esc(name(m))}</span><span class="wert">${staerke(K.staerkeVon(m))}</span></span></button></div>`;
  const autosHtml = (liste, leer) => `<div class="em-autos">${liste.map(miniHtml).join('') || `<div class="em-leer">${leer}</div>`}</div>`;
  // Kasten: Kopf antippen = bearbeiten, Plus = Fahrzeug zuordnen, ganzer Kasten = Ziel beim Ziehen
  function knotenHtml(id, nr, a, klasse = '') {
    const l = K.imAbschnitt(mittel(), gl(), id), funk = [a.rufname, a.kanal].filter(Boolean).join(' · ');
    return `<section class="kachel em-knoten ${klasse}"${nr ? ` data-uea="${esc(id)}"` : ''} data-ziel="${esc(id)}" data-ziel-art="mittel">${nr && klasse.includes('stamm') ? '<i aria-hidden="true"></i>' : ''}<h2 class="em-kopf"><button type="button" class="em-auf" data-aendern="${esc(id)}" data-fokus="e:${esc(id)}" title="${esc([a.name, a.leiter, funk, a.auftrag].filter(Boolean).join(' · '))}">
        <span class="zeile">${nr ? `<span class="em-nr" aria-hidden="true">${nr}</span>` : ''}<span class="name">${esc(a.name)}</span></span>${staerke(K.summe(l))}
        <span class="wer leiter">${a.leiter ? esc(a.leiter) : '<span class="offen">Leiter eintragen</span>'}</span><span class="wer funk">${esc(funk)}</span>${a.auftrag ? `<span class="wer auftrag">${esc(a.auftrag)}</span>` : ''}</button>
      <button type="button" class="knopf" data-dazu="${esc(id)}" data-fokus="d:${esc(id)}" aria-label="${esc(a.name)}: Fahrzeug zuordnen">${I.plus}</button></h2>${autosHtml(l, 'Fahrzeug hierher ziehen')}</section>`;
  }
  const spaltenJetzt = () => K.spalten(gl().uea.length, innerWidth < innerHeight ? 3 : 4);
  let spaltenStand = 0;
  // Je Kasten die größte Stufe, bei der alle Fahrzeuge ohne Scrollen passen: erst als Liste, dann nebeneinander (--n Spalten).
  // Die Unterabschnitte bekommen dieselbe Stufe, damit alle Fahrzeuge dort gleich groß sind. Unter 744 px scrollt die Seite.
  const STUFEN = [['gross', 17], ['normal', 13], ['dicht', 8.5]];
  const einpassen = () => {
    const s = aEl.querySelector('.em-plan'); if (!s) return;
    const boxen = [...s.querySelectorAll('.em-autos')], uea = boxen.filter(b => b.closest('.em-uea')), rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    s.classList.remove('dicht');
    if (innerWidth < 744) { boxen.forEach(b => { delete b.dataset.st; b.style.removeProperty('--n'); }); return; }
    const passt = (b, [st, min]) => { b.dataset.st = st; const max = Math.max(1, Math.floor((b.clientWidth - 8) / (min * rem + 4)));
      for (let n = 1; n <= max; n++) { b.style.setProperty('--n', n); if (b.scrollHeight <= b.clientHeight + 1) return true; } return false; };
    // Abschnittsleitung und „Nicht zugeordnet“ erst kompakt; sie wachsen danach nur, solange die Unterabschnitte weiter passen
    const andere = boxen.filter(b => !uea.includes(b)), ueaPasst = () => uea.every(b => b.scrollHeight <= b.clientHeight + 1);
    andere.forEach(b => passt(b, STUFEN[2]));
    const stufe = STUFEN.find(st => uea.every(b => passt(b, st))) || STUFEN[2];
    if (stufe === STUFEN[2]) s.classList.add('dicht');
    uea.forEach(b => passt(b, stufe));
    andere.forEach(b => STUFEN.some(st => st === STUFEN[2] ? (passt(b, st), true) : passt(b, st) && ueaPasst()));
  };
  // Unterabschnitt anlegen in der Seitenleiste rechts (ab 1100 × 800 px, sonst über „+ Unterabschnitt“ im Fenster); der Entwurf übersteht das Neuzeichnen
  const UEA_FELDER = [['name', 'Bezeichnung', 60], ['leiter', 'Unterabschnittsleiter', 80], ['rufname', 'Funkrufname', 60], ['kanal', 'Funkkanal', 40], ['auftrag', 'Auftrag', 160]];
  let ueaEntwurf = {};
  const ueaNeuHtml = () => `<aside class="kachel ez-karte em-uea-neu" aria-label="Unterabschnitt anlegen"><h2>Unterabschnitt anlegen</h2><form data-uea-neu><div class="em-felder">${UEA_FELDER.map(([f, t, max]) =>
    `<label class="eb-feld${/kanal|rufname/.test(f) ? '' : ' breit'}">${t}<input name="${f}" maxlength="${max}" autocomplete="off" data-fokus="un:${f}"${f === 'name' ? ' required' : ''}${f === 'leiter' ? ' list="em-namen"' : ''} value="${esc(ueaEntwurf[f] || '')}"></label>`).join('')}</div>
    <button class="knopf primaer breit" type="submit" data-fokus="un:los">${I.plus}Hinzufügen</button></form><p class="ez-klein">Ändern: im Organigramm auf den Kasten tippen.</p></aside>`;
  const aEl = ansicht('abschnitte', { titel: 'Abschnitte', reiter: true, unter: () => B.aktiv() ? `${gl().uea.length} ${gl().uea.length === 1 ? 'Unterabschnitt' : 'Unterabschnitte'}` : 'Abschnittsleiter und Unterabschnitte',
    inhalt(s) {
      const pool = K.imAbschnitt(mittel(), gl(), ''), l = gl().leiter, u = gl().uea, sp = spaltenStand = spaltenJetzt();
      const namen = [...new Set([...mittel().flatMap(m => m.personal).map(p => `${p.vorname} ${p.name}`), ...leute().filter(p => ['VF', 'ZF', 'GF'].some(q => p.quali.includes(q))).map(p => `${p.vorname} ${p.name}`)])];
      s.className = 'em-seite em-plan';
      s.style.setProperty('--sp', sp);
      const al = leute().filter(p => K.eignungAL(p)).sort((a, b) => (K.eignungAL(a) === 'ja' ? 0 : 1) - (K.eignungAL(b) === 'ja' ? 0 : 1));
      s.innerHTML = `<datalist id="em-namen">${namen.map(n => `<option value="${esc(n)}">`).join('')}</datalist><datalist id="em-al">${al.map(p => `<option value="${esc(`${p.vorname} ${p.name}`)}"${K.eignungAL(p) === 'ja' ? '' : ' label="Ausnahme: ohne ABC2"'}>`).join('')}</datalist>
        <div class="em-oben"><div class="em-gesamt"><span>Gefahrstoffzug gesamt</span>${staerke(K.summe(mittel()))}</div>
          ${knotenHtml('leitung', '', { name: 'Abschnittsleiter Gefahrstoffe', leiter: l.name, rufname: l.rufname, kanal: l.kanal }, 'em-leitung')}
          <div class="em-werk"><button type="button" class="knopf" data-neu data-fokus="neu">${I.plus}Unterabschnitt</button><a class="knopf" href="#uebersichtsplan">${Z.plan}Übersichtsplan</a></div></div>
        <div class="em-uea">${u.map((a, i) => knotenHtml(a.id, String(i + 1), a, [i % sp ? '' : 'erste', i % sp === sp - 1 || i === u.length - 1 ? 'letzte' : '', i % sp || u.length <= sp ? '' : 'rand', i && !(i % sp) ? 'stamm' : ''].join(' '))).join('') || '<div class="ez-leer">Noch kein Unterabschnitt. Die Bezeichnung ist frei wählbar.</div>'}</div>
        <aside class="kachel em-knoten em-pool" data-ziel="" data-ziel-art="mittel" aria-label="Nicht zugeordnete Fahrzeuge"><h2 class="em-kopf"><span class="name">Nicht zugeordnet</span>${staerke(K.summe(pool))}</h2>
          ${fahrzeuge().length ? autosHtml(pool, 'Alle Fahrzeuge sind einem Abschnitt zugeordnet.') : '<div class="em-autos"><a class="knopf" href="#pool" data-ersetzen="1">Einsatzmittel zuweisen</a></div>'}</aside>
        ${ueaNeuHtml()}`;
      requestAnimationFrame(einpassen);
    } });
  ziehbar(aEl, verschieben);
  aEl.addEventListener('input', e => { const f = e.target.closest('[data-uea-neu] input'); if (f) ueaEntwurf[f.name] = f.value; });
  aEl.addEventListener('submit', e => {
    const f = e.target.closest('[data-uea-neu]'); if (!f) return;
    e.preventDefault();
    const neu = Object.fromEntries(UEA_FELDER.map(([n]) => [n, f.querySelector(`[name="${n}"]`).value.trim()]));
    if (!neu.name) return;
    ueaEntwurf = {}; abschnittSpeichern(null, neu, UEA_FELDER); zeichnen();
    requestAnimationFrame(() => { const n = aEl.querySelector('[data-uea-neu] [name="name"]'); if (n) n.focus({ preventScroll: true }); });
  });
  new ResizeObserver(() => requestAnimationFrame(() => { if (GSZ.aktuell.ansicht !== 'abschnitte' || !B.aktiv()) return; if (spaltenJetzt() !== spaltenStand) zeichnen(true); else einpassen(); })).observe(aEl);
  aEl.addEventListener('click', async e => {
    const k = e.target.closest('button'); if (!k) return;
    if (k.dataset.mittel) mittelFenster(nach(k.dataset.mittel), k.dataset.fokus);
    else if (k.dataset.dazu) {
      const l = fahrzeuge().filter(m => m.abschnitt !== k.dataset.dazu);
      const wahl = await auswahl(`${abschnittName(k.dataset.dazu)}: Fahrzeug zuordnen`, l.map(m => [m.id, `<span class="ruf">${esc(name(m))}</span><span class="bez">${m.rufname && m.bezeichnung ? esc(m.bezeichnung) + ', ' : ''}${esc(abschnittName(m.abschnitt))}</span>`]), fahrzeuge().length ? 'Alle Fahrzeuge sind schon in diesem Abschnitt.' : 'Dem Einsatz sind noch keine Fahrzeuge zugewiesen. Das geht im Reiter „Einsatzmittel“.', k.dataset.fokus);
      if (wahl) verschieben(wahl, k.dataset.dazu);
    } else if (k.matches('[data-neu]')) abschnittFenster(null, 'neu');
    else if (k.dataset.aendern === 'leitung') abschnittFenster(gl().leiter, k.dataset.fokus, true);
    else if (k.dataset.aendern) abschnittFenster(gl().uea.find(a => a.id === k.dataset.aendern), k.dataset.fokus);
  });
  // Abschnitt anlegen (a = null) oder ändern; im Tagebuch steht, was sich geändert hat
  function abschnittSpeichern(a, neu, FELDER, leitung = false) {
    const ziel = a || K.leererAbschnitt(neueId(), neu.name), alt = ziel.name;
    if (leitung && neu.name !== ziel.name) ziel.schluessel = '';
    const text = FELDER.filter(([f]) => neu[f] !== ziel[f] && (f !== 'name' || leitung)).map(([f, t]) => `${t} ${neu[f] || '–'}`).join(', ');
    Object.assign(ziel, neu);
    if (!a) { gl().uea.push(ziel); B.eintragen(`Unterabschnitt gebildet: ${neu.name}`, 'system'); }
    else if (!leitung && neu.name !== alt) B.eintragen(`Unterabschnitt „${alt}“ heißt jetzt „${neu.name}“`, 'system');
    if (text) B.eintragen(`${leitung ? 'Abschnittsleiter Gefahrstoffe' : 'Unterabschnitt ' + neu.name}: ${text}`, 'system');
  }
  // Abschnitt bearbeiten im Fenster (schmale Bildschirme legen hier auch an); beim Abschnittsleiter auch die Stärke ohne Fahrzeug
  function abschnittFenster(a, fokus, leitung = false) {
    const lm = leitung ? nach(K.LEITUNG) : null, st = lm && K.staerkeVon(lm), w = lm && { f: st.f, u: st.u, m: st.m, agt: st.agt, csa: st.csa };
    const FELDER = leitung ? [['name', 'Name', 80], ['rufname', 'Funkrufname', 60], ['kanal', 'Funkkanal', 40]] : UEA_FELDER;
    const d = fenster(`<h2>${leitung ? 'Abschnittsleiter Gefahrstoffe' : a ? 'Unterabschnitt bearbeiten' : 'Unterabschnitt hinzufügen'}</h2>
      <form><div class="em-felder">${FELDER.map(([f, t, max]) => `<label class="eb-feld${/kanal|rufname/.test(f) ? '' : ' breit'}">${t}<input name="${f}" maxlength="${max}" autocomplete="off"${f === 'name' && !leitung ? ' required' : ''}${f === 'leiter' ? ' list="em-namen"' : f === 'name' && leitung ? ' list="em-al" data-al' : ''} value="${esc(a ? a[f] : '')}"></label>`).join('')}</div>${leitung ? '<p class="ez-klein" data-al-hinweis aria-live="polite"></p>' : ''}
      ${lm ? `<h3 class="eb-zwischen">Stärke ohne Fahrzeug</h3><p class="ez-klein">Wer ohne Fahrzeug zur Abschnittsleitung kommt, zum Beispiel der Abschnittsleiter mit Führungsassistent.${lm.personal.length ? ` ${lm.personal.length} namentlich eingeteilt, sie füllen die Zahl auf.` : ''}</p>${zaehlerHtml(w, lm)}` : ''}
      <div class="knoepfe"><button class="knopf primaer" type="submit">${a ? 'Speichern' : 'Hinzufügen'}</button>${a && !leitung ? '<button type="button" class="knopf" data-entfernen>Unterabschnitt entfernen</button>' : ''}<button type="button" class="knopf" data-zu>Abbrechen</button></div></form>`, fokus);
    if (lm) zaehlerBeleben(d, w, lm);
    // Getippter Name einer Person aus der Personaltabelle: Eignung als Abschnittsleiter gleich unter dem Feld
    const alFeld = d.querySelector('[data-al]'), alText = d.querySelector('[data-al-hinweis]');
    const alPruefen = () => { const t = alFeld.value.trim().toLowerCase(), p = t && leute().find(x => `${x.vorname} ${x.name}`.toLowerCase() === t || `${x.name}, ${x.vorname}`.toLowerCase() === t);
      alText.textContent = p ? alHinweis(p) : ''; alText.classList.toggle('ez-warn', !!p && K.eignungAL(p) !== 'ja'); alText.hidden = !p; };
    if (alFeld) { alFeld.addEventListener('input', alPruefen); alPruefen(); }
    d.addEventListener('submit', e => {
      e.preventDefault();
      const neu = Object.fromEntries(FELDER.map(([f]) => [f, d.querySelector(`[name="${f}"]`).value.trim()]));
      if (!neu.name && !leitung) return;
      abschnittSpeichern(a, neu, FELDER, leitung);
      if (lm) { staerkeSetzen(lm, w); leitungFestlegen(lm); }
      d.close();
    });
    d.addEventListener('click', e => {
      if (!e.target.closest('[data-entfernen]')) return;
      const drin = K.imAbschnitt(mittel(), gl(), a.id);
      if ((drin.length || a.leiter) && !confirm(`Unterabschnitt „${a.name}“ entfernen? ${drin.length ? 'Die Fahrzeuge stehen danach unter „Nicht zugeordnet“.' : ''}`)) return;
      for (const m of drin) m.abschnitt = '';
      gl().uea = gl().uea.filter(x => x !== a); B.eintragen(`Unterabschnitt aufgelöst: ${a.name}`, 'system'); d.close();
    });
  }

  // ---------------------------------------------------------------- Blätter zum Teilen (AirDrop), als PDF oder PNG: #uebersichtsplan (Organigramm, A4 quer), #besatzung (Besatzungsliste, A4 hoch)
  const zweistellig = n => String(n).padStart(2, '0'), tag = d => `${zweistellig(d.getDate())}.${zweistellig(d.getMonth() + 1)}.${d.getFullYear()}`;
  let mess = null;
  const kopfdaten = () => {
    const e = B.einsatz, jetzt = new Date();
    mess = mess || document.createElement('canvas').getContext('2d');
    return { titel: e.stichwort || 'Einsatz', unter: [e.ort, `Beginn ${tag(new Date(e.beginn))} ${B.uhr(e.beginn)} Uhr`].filter(Boolean).join(' · '), stand: `Stand ${tag(jetzt)} ${B.uhr(jetzt.getTime())} Uhr`,
      mittel: mittel(), stamm, mass: (t, px, fett) => { mess.font = `${fett ? '700 ' : ''}${px}px Helvetica, Arial, sans-serif`; return mess.measureText(t).width; } };
  };
  const alsBild = svg => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  const istIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const kannTeilen = () => !!(window.csa && window.csa.teilen) || !!(navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.pdf', { type: 'application/pdf' })] }));
  // Datei aus Blättern A4 mit 300 dpi: PDF mit einer Seite je Blatt, PNG mit allen Blättern untereinander.
  // seiten(): [{ svg, quer, grund }] – grund: Bild (z. B. Formularvorlage), das unter das SVG kommt.
  // Safari erlaubt das Teilen nur unmittelbar nach dem Tippen: vorbereiten() legt beide Dateien schon bereit.
  function teiler(datei, seiten) {
    let fuerStand = null;
    const fertig = {};
    const laden = src => new Promise((ok, nein) => { const b = new Image(); b.onload = () => ok(b); b.onerror = () => nein(new Error('Bild nicht erzeugt')); b.src = src; });
    const blob = (c, typ) => new Promise((ok, nein) => c.toBlob(b => b ? ok(b) : nein(new Error('zu wenig Speicher')), typ, .92));
    const masse = (s, f) => (s.quer ? [3508, 2480] : [2480, 3508]).map(v => Math.round(v * f));
    async function zeichnen(x, s, y, b, h) {
      const bild = await laden(alsBild(s.svg));
      x.fillStyle = '#fff'; x.fillRect(0, y, b, h); if (s.grund) x.drawImage(s.grund, 0, y, b, h); x.drawImage(bild, 0, y, b, h);
    }
    async function erzeugen(art) {
      const l = await seiten(), d = new Date(), c = document.createElement('canvas');
      const name = `${datei} ${d.getFullYear()}-${zweistellig(d.getMonth() + 1)}-${zweistellig(d.getDate())} ${zweistellig(d.getHours())}-${zweistellig(d.getMinutes())}.${art}`;
      if (art === 'pdf') {
        // Blatt für Blatt auf derselben Leinwand: auf iPhone und iPad liegt nur ein großes Bild im Speicher
        const teile = [];
        for (const s of l) { [c.width, c.height] = masse(s, 1); await zeichnen(c.getContext('2d'), s, 0, c.width, c.height); teile.push([new Uint8Array(await (await blob(c, 'image/jpeg')).arrayBuffer()), c.width, c.height]); }
        return new File([K.pdf(teile)], name, { type: 'application/pdf' });
      }
      // ab zwei Blättern mit halber Auflösung (Größengrenze der Leinwand auf iPhone und iPad)
      const m = l.map(s => masse(s, l.length > 1 ? .5 : 1));
      c.width = Math.max(...m.map(v => v[0])); c.height = m.reduce((h, v) => h + v[1], 0);
      let y = 0; for (const [i, s] of l.entries()) { await zeichnen(c.getContext('2d'), s, y, ...m[i]); y += m[i][1]; }
      return new File([await blob(c, 'image/png')], name, { type: 'image/png' });
    }
    // Teilen: auf iPhone und iPad der Teilen-Dialog (AirDrop, Dateien, Fotos), am Mac das Teilen-Menü
    async function ausgeben(art, teilen) {
      try {
        const v = fertig[art], f = v && v.f && v.stand === fuerStand ? v.f : await erzeugen(art);
        if (teilen && window.csa && window.csa.teilen) await window.csa.teilen(f.name, new Uint8Array(await f.arrayBuffer()));
        else if (teilen) await navigator.share({ files: [f], title: f.name });
        else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
      } catch (e) { if (e.name !== 'AbortError') meldung(`${teilen ? 'Teilen' : 'Speichern'} nicht möglich: ${e.message}`, 6000); }
    }
    async function vorbereiten(stand) {
      fuerStand = stand;
      for (const art of ['pdf', 'png']) { const f = await erzeugen(art).catch(() => null); if (stand !== fuerStand) return; fertig[art] = { stand, f }; }
    }
    const leiste = () => { const t = kannTeilen();
      return `<div class="em-planleiste">${t ? `<button type="button" class="knopf primaer" data-plan="pdf" data-teilen data-fokus="pdf-t">${I.teilen}PDF teilen</button><button type="button" class="knopf" data-plan="png" data-teilen data-fokus="png-t">${I.teilen}PNG teilen</button>` : ''}
            ${t && istIos() ? '' : `<button type="button" class="knopf" data-plan="pdf" data-fokus="pdf">PDF speichern</button><button type="button" class="knopf" data-plan="png" data-fokus="png">PNG speichern</button>`}
            <span class="ez-zoomgruppe"><button type="button" class="knopf" data-zoom="-.5" data-fokus="z-" aria-label="Kleiner">${Z.minus}</button><button type="button" class="knopf" data-zoom="0" data-fokus="z0" aria-label="Einpassen">${Z.ganz}</button><button type="button" class="knopf" data-zoom=".5" data-fokus="z+" aria-label="Größer">${I.plus}</button></span></div>
          ${t ? '<p class="ez-klein">Teilen: AirDrop, Nachrichten, Mail oder in Dateien und Fotos sichern.</p>' : ''}`; };
    return { ausgeben, vorbereiten, leiste, erzeugen };
  }
  function blatt(id, { titel, eltern, unter, datei, quer, svg, alt }) {
    let zoom = 1;
    const t = teiler(datei, () => [{ svg: svg(), quer }]);
    const el = ansicht(id, { titel, eltern, zoom: true, unter: () => B.aktiv() ? unter : 'Es läuft kein Einsatz',
      inhalt(s) {
        s.className = 'em-seite em-planseite' + (quer ? '' : ' hoch');
        if (!B.aktiv()) { s.innerHTML = B.keinEinsatz(); return; }
        s.innerHTML = `${t.leiste()}
          <div class="em-blatt" tabindex="0" role="region" aria-label="${titel}" style="--z:${zoom}"><img alt="${alt()}" src="${esc(alsBild(svg()))}"></div>`;
        t.vorbereiten(schluessel());
      } });
    el.addEventListener('click', e => {
      const k = e.target.closest('[data-plan], [data-zoom]'); if (!k) return;
      if (k.dataset.plan) return t.ausgeben(k.dataset.plan, k.hasAttribute('data-teilen'));
      zoom = k.dataset.zoom === '0' ? 1 : Math.min(4, Math.max(1, zoom + Number(k.dataset.zoom)));
      el.querySelector('.em-blatt').style.setProperty('--z', zoom);
    });
  }
  blatt('uebersichtsplan', { titel: 'Übersichtsplan', eltern: 'abschnitte', unter: 'Einsatzübersicht als Organigramm', datei: 'Einsatzübersicht', quer: true, svg: () => K.plan({ ...kopfdaten(), gliederung: gl() }),
    alt: () => `Organigramm: Abschnittsleiter Gefahrstoffe${gl().uea.map(a => `, ${esc(a.name)}`).join('')}. Stärke ${K.staerkeText(K.summe(mittel()))}` });
  blatt('besatzung', { titel: 'Besatzungsliste', eltern: 'mittel', unter: 'Fahrzeuge mit Besatzung und Funktion', datei: 'Besatzung', quer: false, svg: () => K.besatzung(kopfdaten()),
    alt: () => `Besatzungsliste: ${mittel().map(m => esc(name(m)) + (m.personal.length ? ': ' + m.personal.map(p => esc(`${K.funktion(p.funktion)[1]} ${personName(p)}`)).join(', ') : '')).join('; ')}` });

  // ---------------------------------------------------------------- Ansicht #fahrzeuge (Einstellungen)
  const fEl = ansicht('fahrzeuge', { titel: 'Fahrzeuge', eltern: 'einstellungen', unter: () => `${stamm.fahrzeuge.length} ${stamm.fahrzeuge.length === 1 ? 'Fahrzeug' : 'Fahrzeuge'} in ${stamm.einheiten.length} ${stamm.einheiten.length === 1 ? 'Teileinheit' : 'Teileinheiten'}`,
    inhalt(s) {
      s.innerHTML = `<div class="em-haupt spalten">${stamm.einheiten.map(e => { const l = stamm.fahrzeuge.filter(f => f.einheit === e.id), st = K.summe(l);
        return `<section class="kachel ez-karte em-einheit"><h2 class="em-kopf"><span class="name">${esc(e.name)}</span>${staerke(st)}<button type="button" class="knopf" data-einheit="${esc(e.id)}" data-fokus="e:${esc(e.id)}" aria-label="Teileinheit ${esc(e.name)} ändern">${Z.stift}</button></h2>
          ${l.length ? `<div class="em-raster">${l.map(f => { const s = K.staerkeVon(f); return `<article class="em-kachel"><button type="button" class="em-auf" data-fahrzeug="${esc(f.id)}" data-fokus="f:${esc(f.id)}" title="${voll(f)}">${namenHtml(f)}${bildHtml(f)}${staerke(s)}</button></article>`; }).join('')}</div>` : '<div class="ez-klein">Noch kein Fahrzeug.</div>'}
          <button type="button" class="knopf em-dazu" data-neu="${esc(e.id)}" data-fokus="n:${esc(e.id)}">${I.plus}Fahrzeug anlegen</button></section>`; }).join('')}
        <section class="kachel ez-karte"><h2>Teileinheiten</h2><p class="ez-klein" style="margin-top:0">Bei Fahrzeugen der ersten Teileinheit (${esc(stamm.einheiten[0].name)}) lässt sich im Einsatz Personal aus der Personaltabelle zuteilen. Bei allen anderen wird die Stärke eingetragen. Die hier hinterlegte Stärke ist die Maximalbesatzung, im Einsatz startet die Stärke bei null.</p>
          <button type="button" class="knopf" data-einheit="" data-fokus="e:neu">${I.plus}Teileinheit hinzufügen</button></section></div>`;
    } });
  fEl.addEventListener('click', e => {
    const k = e.target.closest('button'); if (!k) return;
    if (k.dataset.fahrzeug) fahrzeugFenster(stamm.fahrzeuge.find(f => f.id === k.dataset.fahrzeug), null, k.dataset.fokus);
    else if (k.dataset.neu) fahrzeugFenster(null, k.dataset.neu, k.dataset.fokus);
    else if (k.dataset.einheit !== undefined) einheitFenster(stamm.einheiten.find(x => x.id === k.dataset.einheit), k.dataset.fokus);
  });
  function fahrzeugFenster(f, einheit, fokus) {
    const w = f ? { ...f.staerke, agt: f.agt, csa: f.csa } : { f: 0, u: 0, m: 0, agt: 0, csa: 0 };
    let bild = f ? f.bild : '', neu = null, schnitt = (f && f.schnitt) || K.GANZ;
    const d = fenster(`<form><h2>${f ? 'Fahrzeug ändern' : 'Fahrzeug anlegen'}</h2><div class="em-rahmen" data-bild></div>
      <details class="ez-mehr" data-schnitt><summary>Bild anpassen</summary><div class="ez-zoomzeile"><button type="button" class="knopf" data-zoom="-.25" aria-label="Bild verkleinern">${Z.minus}</button><input type="range" min="${K.ZMIN}" max="${K.ZMAX}" step=".05" aria-label="Größe des Bildes"><button type="button" class="knopf" data-zoom=".25" aria-label="Bild vergrößern">${I.plus}</button><b></b></div>
        <div class="reihe em-pfeile">${[['links', '-4 0', 270], ['rechts', '4 0', 90], ['oben', '0 -4', 0], ['unten', '0 4', 180]].map(([t, um, grad]) => `<button type="button" class="knopf" data-schieb="${um}" aria-label="Bild nach ${t} schieben"><span style="transform:rotate(${grad}deg)">${Z.pfeil}</span></button>`).join('')}</div>
        <div class="reihe"><button type="button" class="knopf" data-ganz>Ganzes Bild</button><button type="button" class="knopf" data-fuellen>Rahmen füllen</button></div>
        <p class="ez-klein">Im Rahmen mit dem Finger verschieben, mit zwei Fingern oder dem Mausrad zoomen. Was über den Rahmen ragt, wird abgeschnitten.</p></details>
      <input type="file" accept="image/*" hidden><div class="reihe"><button type="button" class="knopf" data-waehlen>${I.bild}Bild wählen</button><button type="button" class="knopf" data-ohne>Bild entfernen</button></div>
      <div class="em-felder"><label class="eb-feld">Funkrufname<input name="rufname" maxlength="60" autocomplete="off" value="${esc(f ? f.rufname : '')}"></label><label class="eb-feld">Fahrzeugbezeichnung<input name="bezeichnung" maxlength="60" autocomplete="off" placeholder="z. B. GW-G" value="${esc(f ? f.bezeichnung : '')}"></label>
        <label class="eb-feld breit">Teileinheit<select name="einheit">${stamm.einheiten.map(e => `<option value="${esc(e.id)}"${e.id === (f ? f.einheit : einheit) ? ' selected' : ''}>${esc(e.name)}</option>`).join('')}</select></label></div>
      <h3 class="eb-zwischen">Maximalbesatzung</h3><p class="ez-klein" style="margin-top:0">Höchstens so viele fahren im Einsatz mit. Dort startet die Stärke bei null und wird eingetragen. Bleibt alles auf 0, gibt es keine Obergrenze.</p>${zaehlerHtml(w)}<p class="ez-warn" data-fehler role="alert" hidden></p>
      <div class="knoepfe"><button class="knopf primaer" type="submit">Speichern</button><button type="button" class="knopf" data-zu>Abbrechen</button>${f ? `<button type="button" class="knopf" data-loeschen>${I.muell}Fahrzeug löschen</button>` : ''}</div></form>`, fokus);
    const rahmen = d.querySelector('[data-bild]'), mehr = d.querySelector('[data-schnitt]'), regler = mehr.querySelector('input'), verhaeltnis = i => i.naturalWidth ? i.naturalWidth / i.naturalHeight : K.RAHMEN;
    const schnittSetzen = s => { const i = rahmen.querySelector('img'); if (!i) return; schnitt = K.schnittHalten(s, verhaeltnis(i)); i.setAttribute('style', schnittStil(schnitt)); regler.value = schnitt.z; mehr.querySelector('b').textContent = `${Math.round(schnitt.z * 100)} %`; };
    const bildZeigen = async () => { rahmen.innerHTML = neu ? `<span class="em-bild">${imgHtml(neu.url, '')}</span>` : bildHtml({ bild, schnitt }); mehr.hidden = d.querySelector('[data-ohne]').hidden = !neu && !bild; await bilderSetzen(d); schnittSetzen(schnitt); };
    // Finger oder Maus verschiebt, zwei Finger zoomen um ihre Mitte; nur solange „Bild anpassen“ offen ist, sonst rollt das Fenster
    const finger = new Map(); let griff = null;
    const lage = (punkte = [...finger.values()]) => { const r = rahmen.firstElementChild.getBoundingClientRect(), mitte = k => punkte.reduce((a, p) => a + p[k], 0) / punkte.length, [a, b] = punkte; return { x: (mitte('clientX') - r.left) / r.width * 100 - 50, y: (mitte('clientY') - r.top) / r.height * 100 - 50, weit: b ? Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) : 0 }; };
    const greifen = () => { griff = finger.size ? { ...lage(), schnitt } : null; };
    const loslassen = e => { finger.delete(e.pointerId); greifen(); };
    rahmen.addEventListener('pointerdown', e => { if (!mehr.open || !rahmen.querySelector('img')) return; e.preventDefault(); rahmen.setPointerCapture(e.pointerId); finger.set(e.pointerId, e); greifen(); });
    rahmen.addEventListener('pointermove', e => { if (!griff || !finger.has(e.pointerId)) return; finger.set(e.pointerId, e);
      const l = lage(), s = K.schnittZoom(griff.schnitt, griff.schnitt.z * (griff.weit ? l.weit / griff.weit : 1), griff.x, griff.y); schnittSetzen({ z: s.z, x: s.x + l.x - griff.x, y: s.y + l.y - griff.y }); });
    for (const t of ['pointerup', 'pointercancel']) rahmen.addEventListener(t, loslassen);
    rahmen.addEventListener('wheel', e => { if (!mehr.open) return; e.preventDefault(); const l = lage([e]); schnittSetzen(K.schnittZoom(schnitt, schnitt.z * (e.deltaY < 0 ? 1.08 : 1 / 1.08), l.x, l.y)); }, { passive: false });
    regler.addEventListener('input', () => schnittSetzen(K.schnittZoom(schnitt, Number(regler.value))));
    mehr.addEventListener('toggle', () => rahmen.classList.toggle('frei', mehr.open));
    const fehler = t => { const p = d.querySelector('[data-fehler]'); p.textContent = t; p.hidden = !t; if (t) p.scrollIntoView({ block: 'nearest' }); };
    const datei = d.querySelector('input[type="file"]');
    bildZeigen(); zaehlerBeleben(d, w);
    datei.addEventListener('change', async () => { const x = datei.files[0]; datei.value = ''; if (!x) return; fehler('');
      try { const b = await bildAufbereiten(x); if (neu) URL.revokeObjectURL(neu.url); neu = { ...b, url: URL.createObjectURL(b.blob) }; schnitt = K.GANZ; mehr.open = true; bildZeigen(); } catch (err) { fehler(err.message); } });
    d.addEventListener('click', e => {
      const um = e.target.closest('[data-schieb]'), zoom = e.target.closest('[data-zoom]'), img = rahmen.querySelector('img');
      if (um) { const [x, y] = um.dataset.schieb.split(' ').map(Number); schnittSetzen({ z: schnitt.z, x: schnitt.x + x, y: schnitt.y + y }); }
      else if (zoom) schnittSetzen(K.schnittZoom(schnitt, schnitt.z + Number(zoom.dataset.zoom)));
      else if (e.target.closest('[data-ganz]')) schnittSetzen(K.GANZ);
      else if (e.target.closest('[data-fuellen]') && img) schnittSetzen(K.schnittFuellen(verhaeltnis(img)));
      else if (e.target.closest('[data-waehlen]')) datei.click();
      else if (e.target.closest('[data-ohne]')) { if (neu) URL.revokeObjectURL(neu.url); neu = null; bild = ''; schnitt = K.GANZ; bildZeigen(); }
      else if (e.target.closest('[data-loeschen]') && confirm(`${name(f)} aus den Vorlagen löschen? Laufende und frühere Einsätze bleiben unverändert.`)) { stammSetzen({ ...stamm, fahrzeuge: stamm.fahrzeuge.filter(x => x.id !== f.id) }); d.close(); }
    });
    d.addEventListener('submit', async e => {
      e.preventDefault();
      const z = e.target, v = { id: f ? f.id : neueId(), einheit: z.einheit.value, rufname: z.rufname.value.trim(), bezeichnung: z.bezeichnung.value.trim(), bild, schnitt, staerke: { f: w.f, u: w.u, m: w.m }, agt: w.agt, csa: w.csa };
      if (!v.rufname && !v.bezeichnung) { fehler('Bitte Funkrufname oder Fahrzeugbezeichnung eintragen.'); z.rufname.focus(); return; }
      if (neu) { try { await SP.setze('meta', 'fahrzeugbild:' + neu.name, neu.blob); } catch (err) { return fehler('Das Bild konnte nicht gespeichert werden: ' + err.message); } urls.set(neu.name, neu.url); v.bild = neu.name; }
      stammSetzen({ ...stamm, fahrzeuge: f ? stamm.fahrzeuge.map(x => x.id === f.id ? v : x) : [...stamm.fahrzeuge, v] });
      d.close();
    });
  }
  function einheitFenster(x, fokus) {
    const leer = x && x.id !== K.HEIMAT && !stamm.fahrzeuge.some(f => f.einheit === x.id);
    const d = fenster(`<form><h2>${x ? 'Teileinheit ändern' : 'Teileinheit hinzufügen'}</h2><label class="eb-feld">Name<input name="name" maxlength="40" autocomplete="off" required value="${esc(x ? x.name : '')}"></label>
      <div class="knoepfe"><button class="knopf primaer" type="submit">${x ? 'Speichern' : 'Hinzufügen'}</button>${leer ? '<button type="button" class="knopf" data-entfernen>Teileinheit entfernen</button>' : ''}<button type="button" class="knopf" data-zu>Abbrechen</button></div>${x && !leer && x.id !== K.HEIMAT ? '<p class="ez-klein">Entfernen geht erst, wenn keine Fahrzeuge mehr zugeordnet sind.</p>' : ''}</form>`, fokus);
    d.addEventListener('submit', e => { e.preventDefault(); const n = e.target.elements.name.value.trim(); if (!n) return;
      stammSetzen({ ...stamm, einheiten: x ? stamm.einheiten.map(y => y.id === x.id ? { ...y, name: n } : y) : [...stamm.einheiten, { id: neueId(), name: n }] }); d.close(); });
    d.addEventListener('click', e => { if (e.target.closest('[data-entfernen]')) { stammSetzen({ ...stamm, einheiten: stamm.einheiten.filter(y => y.id !== x.id) }); d.close(); } });
  }

  // ---------------------------------------------------------------- Ansicht #personal (Einstellungen): Personalverwaltung, Lehrgänge je Person
  // Vorbelegt aus dem Ausbildungsstand der Personaltabelle. Ein geänderter Haken ist eine Abweichung, die in den Stammdaten liegt
  // (Gerät und Dropbox, wie die Fahrzeuge) und in den Einsatzmitteln gilt; die Excel-Datei bleibt unverändert.
  const kurse = () => (GSZ.personal && GSZ.personal.lehrgaenge) || [];
  const roh = s => ((GSZ.personal && GSZ.personal.personen) || []).find(x => x.schluessel === s) || {};
  const ausExcel = (s, k) => (roh(s).lehrgaenge || []).includes(k);
  const anzahlAbw = () => Object.values(stamm.lehrgaenge).reduce((n, a) => n + Object.keys(a).length, 0);
  const eignungHtml = p => { const al = K.eignungAL(p);
    return (al === 'ja' ? '<small>Abschnittsleiter, Gruppenführer</small>' : al ? '<small>Gruppenführer</small><small class="ausn">Abschnittsleiter nur als Ausnahme (ohne ABC2)</small>' : K.eignungGF(p) ? '<small>Gruppenführer</small>' : '')
      + (roh(p.schluessel).lehrgaenge ? '' : '<small>nicht in der Lehrgangsplanung</small>'); };
  const lEl = ansicht('personal', { titel: 'Personalverwaltung', eltern: 'einstellungen', unter: () => GSZ.personal ? `${leute().length} Mitglieder, ${kurse().length} Lehrgänge` : 'Lehrgänge je Person',
    inhalt(s) {
      const k = kurse(), l = leute(), n = anzahlAbw();
      if (!GSZ.personal) { s.innerHTML = '<section class="kachel ez-karte"><p style="margin-top:0">Mitglieder und Ausbildungsstand kommen aus der Personaltabelle.</p><button type="button" class="knopf primaer em-dazu" data-personal>Personal laden</button></section>'; return; }
      if (!k.length) { s.innerHTML = '<section class="kachel ez-karte"><p style="margin:0">In der Personaltabelle fehlt der Ausbildungsstand (Reiter „Lehrgangsplanung“, Block „Ausbildungsstand“). Ohne ihn gibt es keine Lehrgänge zum Zuteilen.</p></section>'; return; }
      s.innerHTML = `<section class="kachel ez-karte"><h2>Lehrgänge je Person</h2><p class="ez-klein" style="margin-top:0">Vorbelegt aus der Personaltabelle (Lehrgangsplanung, Ausbildungsstand). Die Haken gelten in den Einsatzmitteln: Abschnittsleiter mit ABC2 und Zug- oder Verbandsführer, ohne ABC2 nur als Ausnahme; Gruppenführer mit GF, ZF oder VF.
          <span class="pv-muster" aria-hidden="true"></span> Umrandet: in der App geändert. Die Excel-Datei bleibt unverändert.</p>
        <div class="pv-rahmen"><table class="pv-matrix"><thead><tr><th scope="col" class="pv-name">Name</th>${k.map(x => `<th scope="col"><span>${esc(x)}</span></th>`).join('')}</tr></thead>
          <tbody>${l.map(p => `<tr><th scope="row" class="pv-name"><span class="name">${esc(personName(p))}</span>${eignungHtml(p)}</th>${k.map(x => { const an = p.lehrgaenge.includes(x), abw = an !== ausExcel(p.schluessel, x);
            return `<td${abw ? ' class="abw"' : ''}><label class="pv-zelle"><input type="checkbox" data-pv="${esc(p.schluessel)}" data-kurs="${esc(x)}" data-fokus="pv:${esc(p.schluessel)}:${esc(x)}"${an ? ' checked' : ''} aria-label="${esc(personName(p))}: ${esc(x)}${abw ? ', in der App geändert' : ''}"></label></td>`; }).join('')}</tr>`).join('')}</tbody></table></div>
        ${n ? `<button type="button" class="knopf em-dazu" data-pv-excel>Änderungen verwerfen, wieder wie in Excel (${n})</button>` : ''}</section>`;
    } });
  lEl.addEventListener('change', e => { const c = e.target.closest('[data-pv]'); if (!c) return;
    const s = c.dataset.pv, k = c.dataset.kurs, ab = { ...stamm.lehrgaenge, [s]: { ...stamm.lehrgaenge[s] } };
    if (c.checked === ausExcel(s, k)) delete ab[s][k]; else ab[s][k] = c.checked;
    if (!Object.keys(ab[s]).length) delete ab[s];
    stammSetzen({ ...stamm, lehrgaenge: ab }); });
  lEl.addEventListener('click', e => {
    if (e.target.closest('[data-personal]')) GSZ.adapter.personalAnfordern('personal');
    else if (e.target.closest('[data-pv-excel]') && confirm('Alle in der App geänderten Lehrgänge verwerfen? Dann gilt wieder der Ausbildungsstand aus der Excel-Datei.')) stammSetzen({ ...stamm, lehrgaenge: {} });
  });

  // ---------------------------------------------------------------- Ansicht #aao (Einstellungen): Grund-AAO je Stichwort, Abweichungen je Teilbereich und VG
  const tes = l => l.map(teName).filter(Boolean).map(x => 'TE ' + x).join(', ') || 'keine Teileinheit';
  const xEl = ansicht('aao', { titel: 'AAO', eltern: 'einstellungen', unter: () => 'Alarm- und Ausrückeordnung je Stichwort und Gebiet',
    inhalt(s) {
      const V = window.GSZGebiete ? GSZGebiete.VG : {}, gr = K.gruppeVon(aaoS), z = aaoG.startsWith('vg:') ? K.zustaendig(stamm, aaoG.slice(3)) : null;
      const obenG = !aaoG ? null : z && z.tb ? 'tb:' + z.tb : '';                       // übergeordnete Ebene: VG → Teilbereich → Grund-AAO
      const oben = obenG !== null ? K.wirksam(stamm, aaoS, obenG) : aaoS !== gr ? K.wirksam(stamm, gr, '') : null;
      const jetzt = K.wirksam(stamm, aaoS, aaoG), ab = (aaoG || aaoS !== gr) && K.weichtAb(stamm, aaoG, aaoS);
      const satz = !aaoG ? (aaoS === gr ? 'Grund-AAO: gilt im ganzen Kreis. Teilbereiche und Verbandsgemeinden legen nur Abweichungen davon fest.' : ab ? `Eigene Liste. Ohne sie gilt die ${gr}.` : `Folgt der ${gr}. Ein Haken hier legt eine eigene Liste an.`)
        : `${z ? `${vgName(z.vg)} (${tes(z.einheiten)}${z.tb ? ', Teilbereich ' + z.tb : ''})` : `Teilbereich ${aaoG.slice(3)} (${tes(stamm.einheiten.filter(e => K.gebietVon(e).tb === aaoG.slice(3)).map(e => e.id))})`}: Abweichungen gegenüber ${obenG ? 'dem Teilbereich ' + obenG.slice(3) : 'der Grund-AAO'}. ${ab ? '+ zusätzlich, − nicht alarmiert.' : 'Bisher keine.'}`;
      const opt = (v, txt) => `<option value="${v}"${v === aaoG ? ' selected' : ''}>${esc(txt)}${K.weichtAb(stamm, v, aaoS) ? ' · weicht ab' : ''}</option>`;
      const wahl = f => { const an = jetzt.includes(f.id), m = !oben || an === oben.includes(f.id) ? '' : an ? '+' : '−';
        return `<label class="em-aao-wahl${m ? ' abw' : ''}"><input type="checkbox" data-aao-fz="${esc(f.id)}" data-fokus="af:${esc(f.id)}"${an ? ' checked' : ''}><span class="em-namen"><span class="ruf">${esc(name(f))}</span><span class="bez">${f.rufname && f.bezeichnung ? esc(f.bezeichnung) : ''}</span></span><span class="em-aao-abw">${m}</span></label>`; };
      s.className = 'em-seite';
      s.innerHTML = `<div class="em-haupt spalten">
        <section class="kachel ez-karte em-aao" style="grid-column:1/-1"><h2 class="em-kopf"><span class="name">${Z.aao}Stichwort und Gebiet</span></h2>
          <div class="em-felder"><label class="eb-feld">Alarmstichwort<select data-aao-s data-fokus="aao-s">${K.STICHWORTE.map(([g, l]) => `<optgroup label="${g}">${l.map(x => `<option${x === aaoS ? ' selected' : ''}>${esc(x)}</option>`).join('')}</optgroup>`).join('')}</select></label>
            <label class="eb-feld">Gebiet<select data-aao-g data-fokus="aao-g"><option value="">Ganzer Kreis (Grund-AAO)</option><optgroup label="Teilbereiche">${K.TEILBEREICHE.map(x => opt('tb:' + x, 'Teilbereich ' + x)).join('')}</optgroup>
              <optgroup label="Verbandsgemeinden">${Object.keys(V).map(k => opt('vg:' + k, vgName(k))).join('')}</optgroup></select></label></div>
          <p class="ez-klein">${esc(satz)} <b>${jetzt.length} ${jetzt.length === 1 ? 'Fahrzeug' : 'Fahrzeuge'} alarmiert.</b></p>${ab ? `<button type="button" class="knopf" data-aao-zurueck data-fokus="aao-zurueck">${aaoG ? 'Abweichung aufheben' : 'Eigene Liste aufheben'}</button>` : ''}</section>
        ${stamm.einheiten.map(e => [e, stamm.fahrzeuge.filter(f => f.einheit === e.id)]).filter(x => x[1].length).map(([e, l]) => `<section class="kachel ez-karte"><h2>${esc(e.name)}</h2><div class="em-aao-liste">${l.map(wahl).join('')}</div></section>`).join('')
          || '<section class="kachel ez-karte"><p style="margin-top:0">Noch keine Fahrzeuge hinterlegt.</p><a class="knopf" href="#fahrzeuge">Fahrzeuge anlegen</a></section>'}
        <section class="kachel ez-karte" style="grid-column:1/-1"><h2>Teileinheiten: Teilbereich und Gebiet</h2><p class="ez-klein" style="margin-top:0">Der Einsatzort ergibt Gemeinde und Verbandsgemeinde, daraus die zuständige Teileinheit und ihren Teilbereich.</p>
          <div class="em-aao-te">${stamm.einheiten.map(e => { const g = K.gebietVon(e); return `<div><b>${esc(e.name)}</b><label class="eb-feld">Teilbereich<select data-te-tb="${esc(e.id)}" data-fokus="tt:${esc(e.id)}"><option value="">kein Teilbereich</option>${K.TEILBEREICHE.map(x => `<option value="${x}"${x === g.tb ? ' selected' : ''}>${x}</option>`).join('')}</select></label>
            <label class="eb-feld">Gebiet<select data-te-vg="${esc(e.id)}" data-fokus="tv:${esc(e.id)}"><option value="">kein Gebiet</option>${Object.entries(V).map(([k, v]) => `<option value="${k}"${k === g.vg ? ' selected' : ''}>${esc(v)}</option>`).join('')}</select></label></div>`; }).join('')}</div>
          <p class="ez-klein">${esc(window.GSZGebiete ? GSZGebiete.QUELLE : '')}</p></section></div>`;
    } });
  xEl.addEventListener('change', e => { const x = e.target;
    if (x.matches('[data-aao-s]')) { aaoS = x.value; zeichnen(true); }
    else if (x.matches('[data-aao-g]')) { aaoG = x.value; zeichnen(true); }
    else if (x.matches('[data-aao-fz]')) stammSetzen({ ...stamm, aao: K.aaoSetzen(stamm, aaoG, aaoS, [...xEl.querySelectorAll('[data-aao-fz]:checked')].map(c => c.dataset.aaoFz)) });
    else if (x.matches('[data-te-tb], [data-te-vg]')) { const feld = x.matches('[data-te-tb]') ? 'tb' : 'vg', id = x.dataset.teTb || x.dataset.teVg;
      stammSetzen({ ...stamm, einheiten: stamm.einheiten.map(y => y.id === id ? { ...y, [feld]: x.value } : y) }); } });
  xEl.addEventListener('click', e => { if (!e.target.closest('[data-aao-zurueck]')) return; const a = stamm.aao;
    stammSetzen({ ...stamm, aao: aaoG ? { ...a, abw: { ...a.abw, [aaoG]: { ...a.abw[aaoG], [aaoS]: null } } } : { ...a, grund: { ...a.grund, [aaoS]: null } } }); });

  window.GSZMittel = { teiler, symbol: Z.fahrzeug, aaoSymbol: Z.aao, get stamm() { return stamm; }, stammSetzen, staerke, gesamt: () => K.summe(mittel()) };
})();
