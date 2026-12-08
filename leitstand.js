// Leitstand: Rahmen um alle Einsatz-Seiten – Einsatz-Band in der Kopfleiste, Hauptnavigation (unten, ab 1100 px links), Menü, Netz- und
// Datenstand, Lagebild auf der Startseite, Bildschirm wachhalten und Sperrbildschirm. Lädt nach einsatzbericht.js und fuehrung.js.
(function () {
  'use strict';
  const E = window.GSZEinsatz, GSZ = window.GSZ, B = window.GSZBericht, F = window.GSZFuehrung, GG = window.GSZGefahrgut, { esc, meldung } = E, uhr = B.uhr;
  const LS = { get(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } }, set(k, w) { try { localStorage.setItem(k, JSON.stringify(w)); } catch { /* privat */ } } };
  const SVG = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const Z = {
    lage: SVG('<path d="M3 11 12 3l9 8"/><path d="M5 10v10h5v-6h4v6h5V10"/>'), stoff: SVG('<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M3 12h18"/>'),
    karte: SVG('<path d="M9 4 3 6.5v13.500l6-2.5 6 2.5 6-2.5V4l-6 2.5z"/><path d="M9 4v13.500M15 6.500V20"/>'), messen: SVG('<path d="M4 18a9 9 0 1 1 16 0"/><path d="m12 14 4.500-4.500"/><circle cx="12" cy="14" r="1.4"/>'),
    buch: SVG('<path d="M7 16v-4a5 5 0 0 1 10 0v4zM5 16h14v4H5zM12 2.500V5M4.500 5.500 6.200 7.200M19.500 5.500l-1.700 1.700M2.500 11.500H4.500M19.500 11.500h2"/>'), stift: SVG('<path d="m4 20 1-4L16 5l3 3L8 19z"/><path d="m14 7 3 3"/>'), x: SVG('<path d="M6 6l12 12M18 6 6 18"/>'),
    schloss: SVG('<rect x="5" y="11" width="14" height="10" rx="1.5"/><path d="M8 11V7.500a4 4 0 0 1 8 0V11"/>'), zahnrad: SVG('<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>'),
    netz: SVG('<path d="M2.500 9a14 14 0 0 1 19 0M5.800 12.500a9 9 0 0 1 12.400 0M9 16a4.500 4.500 0 0 1 6 0"/><circle cx="12" cy="19.500" r=".6"/>'), keinnetz: SVG('<path d="M2.500 9a14 14 0 0 1 8-3.800M14.500 5.400a14 14 0 0 1 7 3.600M5.800 12.500a9 9 0 0 1 4-2.300M9 16a4.500 4.500 0 0 1 6 0M4 3l16 18"/>'),
    weiter: SVG('<path d="m9 5 7 7-7 7"/>'), buchzeile: SVG('<path d="M6 3h12v18H6z"/><path d="M9.500 8h5M9.500 12h5M9.500 16h3"/>'), pfeil: SVG('<path d="M12 20V5M6.500 10.500 12 5l5.500 5.500"/>'), warn: SVG('<path d="M12 4 2.500 20h19z"/><path d="M12 10v4.500M12 17.200v.3"/>'), uhr: SVG('<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3 2"/>'),
  };

  const stil = document.createElement('style');
  stil.textContent = `
  :root { --nav-h: 0px; --nav-b: 0px; }
  :root.mit-nav { --nav-h: calc(62px + var(--sicher-unten, 0px)); }
  /* Reiter wie im Browser: der gewählte ist eine Karte in der Seitenfarbe, die mit runden Füßen in den Inhalt übergeht; die anderen liegen flach im Streifen */
  #gsz-nav { --tab: var(--page); --fuss: 10px; position: fixed; z-index: 25; left: 0; right: 0; bottom: 0; display: flex; background: var(--reiter); padding: 0 calc(var(--fuss) + var(--sicher-rechts, 0px)) var(--sicher-unten, 0px) calc(var(--fuss) + var(--sicher-links, 0px)); }
  :root:not(.mit-nav) #gsz-nav { display: none; }
  #gsz-nav a { position: relative; flex: 1 1 0; min-width: 0; min-height: 58px; padding: 4px 0 10px; margin-bottom: 4px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; border-radius: var(--fuss); color: var(--ink2); text-decoration: none; font-size: 13px; font-weight: 600; } @media (max-width: 360px) { #gsz-nav a { flex: 1 1 auto; } }
  #gsz-nav svg { width: 26px; height: 26px; } #gsz-nav a:not([aria-current]):hover { background: color-mix(in srgb, var(--ink) 8%, transparent); }
  #gsz-nav a[aria-current] { z-index: 1; border-radius: 0 0 var(--fuss) var(--fuss); background: var(--tab); color: var(--ink); font-weight: 700; box-shadow: inset 0 -4px 0 var(--akzent); } #gsz-nav a[aria-current] svg { color: var(--akzent); }
  #gsz-nav a[aria-current]::before, #gsz-nav a[aria-current]::after { content: ""; position: absolute; top: 0; width: var(--fuss); height: var(--fuss); pointer-events: none; }
  #gsz-nav a[aria-current]::before { right: 100%; background: radial-gradient(circle at 0 100%, transparent calc(var(--fuss) - .5px), var(--tab) var(--fuss)); } #gsz-nav a[aria-current]::after { left: 100%; background: radial-gradient(circle at 100% 100%, transparent calc(var(--fuss) - .5px), var(--tab) var(--fuss)); }
  #gsz-nav a:not([aria-current]) + a:not([aria-current])::before { content: ""; position: absolute; left: 0; top: 18px; bottom: 18px; width: 1px; background: var(--rand-stark); opacity: .6; } #gsz-nav a:not([aria-current]):hover::before, #gsz-nav a:hover + a:not([aria-current])::before { opacity: 0; }
  #gsz-nav a:focus-visible { outline-offset: -3px; }
  /* iPadOS als eigene App: zwischen Leiste und Bildschirmrand bleibt sonst ein Streifen, in dem der Inhalt durchscheint */
  #gsz-nav::after { content: ""; position: absolute; top: 100%; left: 0; right: 0; height: 4rem; background: inherit; }
  :root.mit-nav .ez, :root.mit-nav #startseite { padding-bottom: calc(1.4rem + var(--nav-h)); }
  :root.mit-nav #ez-meldung { bottom: calc(1rem + max(var(--nav-h), var(--sicher-unten, 0px))) !important; }
  /* Handy hochkant: Leiste 14 px tiefer in den Home-Balken-Bereich (der Balken liegt in den untersten 13 px; iPhone 14, 08.12.2026) */
  @media (max-width: 743.98px) { :root.mit-nav { --nav-h: calc(58px + max(0px, var(--sicher-unten, 0px) - 14px)); } #gsz-nav { padding-bottom: max(0px, var(--sicher-unten, 0px) - 14px); } #gsz-nav a { margin-bottom: 0; } }
  /* Seitenleiste ab 1100 px und auf dem Handy quer (dort fehlt die Höhe, die Breite ist da) */
  @media screen and (min-width: 1100px), screen and (min-width: 560px) and (max-height: 500px) {
    :root.mit-nav { --nav-h: 0px; --nav-b: calc(88px + var(--sicher-links, 0px)); }
    /* Seitenleiste: die Reiter beginnen unter dem Kopfbild der Startseite, damit der gewählte immer in die Seite und nie in die rote Leiste übergeht */
    #gsz-nav { --fuss: 12px; top: 0; right: auto; width: var(--nav-b); box-sizing: border-box; flex-direction: column; padding: calc(max(min(228px, 100vh - 400px), 50vh - 190px) + var(--sicher-oben, 0px)) 0 var(--sicher-unten, 0px) calc(8px + var(--sicher-links, 0px)); }
    #gsz-nav a { flex: none; min-height: 76px; margin: 0; padding: 0 4px 0 0; border-radius: var(--fuss) 0 0 var(--fuss); } #gsz-nav a[aria-current] { border-radius: var(--fuss) 0 0 var(--fuss); box-shadow: inset 4px 0 0 var(--akzent); }
    #gsz-nav a[aria-current]::before { top: auto; bottom: 100%; left: auto; right: 0; background: radial-gradient(circle at 0 0, transparent calc(var(--fuss) - .5px), var(--tab) var(--fuss)); } #gsz-nav a[aria-current]::after { top: 100%; left: auto; right: 0; background: radial-gradient(circle at 0 100%, transparent calc(var(--fuss) - .5px), var(--tab) var(--fuss)); }
    #gsz-nav a:not([aria-current]) + a:not([aria-current])::before { left: 14px; right: 18px; top: 0; bottom: auto; width: auto; height: 1px; }
    :root.mit-nav body[data-ansicht]:not([data-ansicht="monitor"]) { padding-left: var(--nav-b); }
    :root.mit-nav body > main { --sicher-links: 0px; }
  }
  /* Handy quer: Reiter ab oben (unter dem Statusband), fünf passen in die Höhe */
  @media screen and (min-width: 560px) and (max-height: 500px) {
    #gsz-nav { padding-top: calc(var(--frei-oben, 0px) + 4px); }
    #gsz-nav a { min-height: min(76px, calc((100vh - var(--frei-oben, 0px) - var(--sicher-unten, 0px) - 8px) / 5)); min-height: min(76px, calc((100dvh - var(--frei-oben, 0px) - var(--sicher-unten, 0px) - 8px) / 5)); }
  }
  @media print { #gsz-nav { display: none !important; } :root.mit-nav body[data-ansicht] { padding-left: 0 !important; } }
  /* Einsatz-Band: letzte Zeile der Kopfleiste, 44 px; ab 1100 px rechts neben dem Titel */
  .ez-kopf:has(> .lt-band:not([hidden])), .aw-kopf:has(> .lt-band:not([hidden])) { flex-wrap: wrap; }
  .lt-band { flex: 1 0 100%; display: flex; align-items: stretch; min-height: 44px; margin: .3rem 0 -.3rem; color: #fff; font-size: var(--schrift-s); font-weight: 600; border-top: 1px solid rgba(255, 255, 255, .35); }
  .lt-band[hidden] { display: none; } .lt-band > * { display: inline-flex; align-items: center; gap: .3rem; padding: 0 .6rem; color: inherit; text-decoration: none; white-space: nowrap; min-width: 0; }
  .lt-band > * + * { border-left: 1px solid rgba(255, 255, 255, .35); } .lt-band > :first-child { padding-left: .2rem; } .lt-band svg { width: 1.15rem; height: 1.15rem; flex: none; }
  .lt-band b { font-variant-numeric: tabular-nums; } .lt-band .stich { flex: 1 1 0; overflow: hidden; text-overflow: ellipsis; line-height: 44px; display: none; } .lt-band .eintrag { margin-left: auto; min-width: 44px; justify-content: center; }
  .lt-band .dreht { background: #ffd43b; color: #111; white-space: normal; line-height: 1.15; flex: 1 1 auto; } .lt-band .trupp { background: #ffd43b; color: #111; } .lt-band .trupp[data-z="ueber"] { background: #fff; color: #a30000; }
  @media (min-width: 744px) and (max-width: 1099.98px), (min-width: 1320px) { .lt-band .stich { display: block; } } @media (max-width: 743px) { .lt-band .wort { position: absolute; clip-path: inset(50%); } .lt-band:has(.trupp) .nach { display: none; } }
  @media screen and (min-width: 1100px), screen and (min-width: 560px) and (max-height: 500px) { .ez-kopf:has(> .lt-band:not([hidden])) { flex-wrap: nowrap; } .lt-band { flex: 0 1 auto; margin: 0; border-top: 0; order: 1; } .lt-band .stich { max-width: clamp(9rem, 22vw - 7rem, 18rem); } .ez-kopf:has(> .lt-band:not([hidden])) > .ez-titel { flex: 1 1 11rem; min-width: 0; } .ez-kopf > .lt-netz, .ez-kopf > .knopf:not(.zur) { order: 2; } }
  @media screen and (min-width: 1100px) { :root.gross .ez-kopf:has(> .lt-band:not([hidden])) > .gross-knopf .lang { display: none; } }
  /* Handy quer: Kopf in einer Zeile – Band neben dem Titel (s. o.), ohne Untertitel, Stichwort und Knopftexte */
  @media screen and (min-width: 560px) and (max-height: 500px) { .ez-kopf .knopf .lang, .lt-band .stich, :root .ez > .ez-kopf .ez-titel div { display: none; } }
  /* Trupp-Alarm: Band in eigener Zeile und umbrechend, damit die Zeit nie gekürzt wird und „Eintrag“ nie neben dem Bildschirm liegt */
  :root .ez-kopf:has(.lt-band .trupp) { flex-wrap: wrap; } :root .lt-band:has(.trupp) { flex: 1 0 100%; min-width: 0; order: 3; flex-wrap: wrap; } .lt-band:has(.trupp) > * { min-height: 44px; }
  .lt-band > .trupp { flex: none; } .lt-band > .trupp + .dreht { order: 1; flex: 1 0 100%; justify-content: center; }
  .lt-tafel { display: inline-grid; background: #ff8c00; color: #111; border: 1.5px solid #111; border-radius: 2px; font-weight: 700; font-size: 12px; line-height: 1.15; text-align: center; min-width: 2.6rem; } .lt-tafel i { font-style: normal; padding: 0 .3rem; } .lt-tafel i + i { border-top: 1.5px solid #111; }
  .lt-netz { display: inline-flex; align-items: center; gap: .3rem; font-size: var(--schrift-xs); font-weight: 600; line-height: 1.2; white-space: nowrap; } .lt-netz svg { width: 1.2rem; height: 1.2rem; } @media (max-width: 743px), screen and (min-width: 560px) and (max-height: 500px) { .lt-netz[data-an] { display: none; } .lt-netz span { display: none; } }
  /* Fußleiste mit der Hauptaktion (56 px), haftet über der Navigation */
  :root main.aktiv:has(.gsz-fuss) { min-height: 100vh; min-height: 100dvh; box-sizing: border-box; padding-bottom: var(--nav-h); }
  .gsz-fuss { margin-top: auto; position: sticky; bottom: var(--nav-h); z-index: 15; display: flex; gap: .5rem; padding: .5rem; background: var(--surface); border-top: 1px solid var(--line); border-radius: var(--radius-m) var(--radius-m) 0 0; grid-column: 1 / -1; }
  .gsz-fuss .knopf { flex: 1 1 0; min-width: 0; min-height: 56px !important; justify-content: center; text-align: center; white-space: normal; } .gsz-fuss .knopf[hidden] { display: none; }
  /* Handy: flacher, im Handschuh-Modus bleibt der Knopf 56 px hoch; quer ohne Leiste darunter den Home-Balken freihalten */
  @media (max-width: 743.98px), screen and (min-width: 560px) and (max-height: 500px) { :root .gsz-fuss { padding: .35rem; } :root:not(.gross) .gsz-fuss .knopf { min-height: 48px !important; } }
  @media screen and (min-width: 560px) and (max-height: 500px) { :root .gsz-fuss { padding-bottom: max(.35rem, var(--sicher-unten, 0px)); } }
  /* iPad quer: Liste links, Detail rechts. Ab 1320 px gilt das mehrspaltige Laptop-Layout (breit.js) */
  @media screen and (min-width: 1100px) { .gsz-fuss { padding-bottom: calc(.5rem + var(--sicher-unten, 0px)); } }
  .lt-liste { display: none; }
  @media screen and (min-width: 1000px) and (max-width: 1319.98px) {
    :root .ez.mit-liste:not(#anfahrtansicht):not(#claudeansicht) { --rand-l: calc(340px + 24px + var(--sicher-links, 0px)); --rand-r: calc(24px + var(--sicher-rechts, 0px)); --fenster: 100%; }
    :root .ez.mit-liste:not(#anfahrtansicht):not(#claudeansicht) > .ez-kopf { padding-left: calc(24px + var(--sicher-links, 0px)); }
    :root .ez.mit-liste > .ez-wechsel { display: none !important; }
    /* Reiter gehören zum Inhalt rechts: sie beginnen neben der Liste und liegen nie über ihr */
    :root .ez.mit-liste > .ez-leiste { margin-left: -24px; padding: 4px calc(10px + var(--sicher-rechts, 0px)) 0 10px; } :root:has(main.aktiv.mit-liste:not(#anfahrtansicht):not(#claudeansicht)) #gsz-nav { --tab: var(--surface); }
    :root .ez.mit-liste .ez-aegl td { font-size: var(--schrift-xs); }
    :root #geraetansicht.mit-liste.aktiv, :root #dateiansicht.mit-liste.aktiv { display: flex; align-items: stretch; } #geraetansicht.mit-liste > #ez-liste-karte { margin-left: 0; margin-right: 0; }
    :root .ez.mit-liste > .lt-liste { display: block; position: fixed; z-index: 10; left: var(--nav-b); top: var(--kopf-hoehe, 0px); bottom: var(--nav-h); width: calc(340px + var(--sicher-links, 0px)); padding: 0 0 0 var(--sicher-links, 0px); margin: 0;
      overflow-y: auto; overscroll-behavior: contain; background: var(--surface); border-right: 1px solid var(--line); box-sizing: border-box; }
    .lt-liste h2 { position: sticky; top: 0; z-index: 1; display: flex; align-items: center; min-height: 48px; box-sizing: border-box; margin: 0; padding: 0 1rem; font-size: var(--schrift-m); background: var(--surface3); border-bottom: 1px solid var(--line); }
    .lt-liste a { display: flex; align-items: center; gap: .6rem; min-height: 60px; box-sizing: border-box; padding: .4rem 1rem; color: var(--ink); text-decoration: none; font-weight: 600; box-shadow: inset 0 -1px 0 var(--line); overflow-wrap: anywhere; }
    .lt-liste a[aria-current] { border-radius: 12px 0 0 12px; background: var(--akzent-t); box-shadow: inset 4px 0 0 var(--akzent); font-weight: 700; } .lt-liste a:focus-visible { outline-offset: -3px; } .lt-liste small { display: block; font-weight: 400; color: var(--ink2); font-size: var(--schrift-s); } .lt-liste .ez-mini-tafel { flex: none; }
  }
  @media print { .lt-liste { display: none !important; } }
  /* Übergänge: Detailseite von rechts (zurück: von links), Fenster von unten */
  @media (prefers-reduced-motion: no-preference) {
    @media (max-width: 999.98px) { main[data-rein] { overflow-x: clip; } }
    main[data-rein] > :not(.ez-kopf, .ez-leiste, .ez-wechsel, .gsz-fuss, .lt-liste) { animation: lt-rein .18s ease-out; }
    main[data-rein="zurueck"] { --weg: -20px; } dialog[open]:not(#lt-sperre) { animation: lt-hoch .18s ease-out; }
    body[data-ansicht="monitor"] dialog { animation: none; }
    @media screen and (min-width: 1000px) { main[data-rein] { --weg: 0px; } }
  }
  @keyframes lt-rein { from { opacity: .2; transform: translateX(var(--weg, 20px)); } } @keyframes lt-hoch { from { opacity: .2; transform: translateY(24px); } }
  /* Fenster */
  dialog.eb-fenster, dialog.lt-menue { border: 1px solid var(--rand-stark); border-radius: var(--radius-l); background: var(--surface); color: var(--ink); padding: 1.1rem; width: min(34rem, calc(100vw - 2rem)); max-height: calc(100dvh - 2rem); overflow: auto; box-sizing: border-box; }
  dialog.eb-fenster::backdrop, dialog.lt-menue::backdrop { background: rgba(0, 0, 0, .55); } dialog.eb-fenster h2, dialog.lt-menue h2 { margin: 0 0 .5rem; font-size: var(--schrift-xl); text-transform: none; color: var(--ink); }
  .eb-fenster .knoepfe { display: grid; gap: .5rem; margin-top: 1rem; } .eb-fenster .knopf { min-height: 56px; justify-content: center; } .eb-offen { margin: .75rem 0 0; padding: .75rem .9rem; list-style: none; background: var(--warn-t, var(--surface2)); border: 1px solid var(--warn); border-radius: var(--radius-m); }
  .lt-menue header { display: flex; align-items: center; justify-content: space-between; } .lt-menue header .knopf { min-width: 48px; min-height: 48px; padding: 0; justify-content: center; } .lt-menue header svg { width: 1.4rem; height: 1.4rem; }
  .lt-menue .zeile { display: grid; grid-template-columns: 1fr auto; gap: .75rem; align-items: center; min-height: 56px; width: 100%; padding: .3rem 0; border: 0; border-top: 1px solid var(--line); background: none; color: inherit; font: inherit; text-align: left; text-decoration: none; cursor: pointer; box-sizing: border-box; }
  .lt-menue .zeile small { color: var(--muted); font-size: var(--schrift-s); } .lt-menue .zeile svg { width: 1.4rem; height: 1.4rem; } .lt-menue select { font: inherit; min-height: 44px; } .lt-menue input[type="checkbox"] { width: 26px; height: 26px; }
  .lt-licht { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: .4rem; } @media (max-width: 480px) { .lt-licht { grid-template-columns: repeat(2, minmax(0, 1fr)); } } .lt-licht button { min-height: 52px; font: inherit; font-weight: 600; border: 1px solid var(--rand-stark); border-radius: var(--radius-m); background: var(--surface); color: var(--ink); } .lt-licht [aria-pressed="true"] { background: var(--akzent-t); border-color: var(--akzent); color: var(--akzent); box-shadow: inset 0 0 0 1px var(--akzent); }
  /* Lagebild (Startseite) */
  #lt-lagebild { display: grid; gap: 1rem; text-align: left; } #lt-lagebild > section { margin: 0; } .lt-feld { display: flex; flex-direction: column; gap: .6rem; } .lt-feld h2 { margin: 0; }
  .lt-zeit { font-size: var(--schrift-3xl); font-weight: 700; line-height: 1; font-variant-numeric: tabular-nums; } .lt-karte { min-height: 260px; flex: 1; border-radius: var(--radius-m); overflow: hidden; position: relative; z-index: 0; background: var(--surface2); }
  .lt-knoepfe { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .5rem; } .lt-knoepfe .knopf, .lt-mitte > .knopf { display: flex; align-items: center; text-decoration: none; min-height: 56px; justify-content: center; text-align: center; white-space: normal; } .lt-knoepfe .voll { grid-column: 1 / -1; }
  .lt-gams { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: .25rem; text-decoration: none; color: inherit; text-align: center; min-height: 56px; } .lt-gams > span { display: grid; justify-items: center; align-content: center; gap: .15rem; } .lt-gams small { font-size: var(--schrift-xs); color: var(--muted); hyphens: manual; }
  .lt-gams .fertig .fu-marke { background: var(--good-voll); color: #fff; box-shadow: none; } .lt-gams [data-jetzt] .fu-marke { background: var(--akzent-voll); color: #fff; box-shadow: none; }
  .lt-werte { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .5rem; margin: 0; } .lt-werte div { padding: .6rem .75rem; border-radius: var(--radius-m); background: var(--surface2); } .lt-werte dt { font-size: var(--schrift-s); color: var(--muted); } .lt-werte dd { margin: 0; font-size: var(--schrift-2xl); font-weight: 700; line-height: 1.15; } .lt-werte dd.klein .em-q { display: block; margin: 0; font-weight: 600; color: var(--ink); }
  .lt-stoff { display: flex; gap: .75rem; align-items: center; min-height: 56px; color: inherit; text-decoration: none; font-weight: 700; font-size: var(--schrift-l); } .lt-stoff .lt-tafel { font-size: var(--schrift-l); min-width: 4rem; }
  .lt-wind { display: flex; gap: .5rem; align-items: center; font-weight: 600; } .lt-wind svg { width: 1.8rem; height: 1.8rem; flex: none; }
  @media (min-width: 744px) { .lt-bereit { display: grid; grid-template-columns: 1fr minmax(16rem, 22rem); align-items: center; } #lt-lagebild > .lt-bereit > h2 { margin: 0; padding: 0; border: 0; } #lt-lagebild.laeuft { grid-template-columns: repeat(2, minmax(0, 1fr)); } #lt-lagebild.laeuft .lt-mitte { grid-column: 1 / -1; order: 3; } .lt-karte { min-height: 340px; } }
  @media (min-width: 1100px) { #lt-lagebild.laeuft { grid-template-columns: minmax(0, 20rem) minmax(0, 1fr) minmax(0, 22rem); align-items: stretch; } #lt-lagebild.laeuft .lt-mitte { grid-column: auto; order: 0; } .lt-karte { min-height: 460px; } }
  #startseite.einsatz-laeuft .st-lage .laeuft { display: none; }
  @media (min-width: 1100px) { #truppsansicht.aktiv { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); grid-template-rows: auto auto 1fr; align-items: start; column-gap: 1rem; } #truppsansicht > :is(.ez-kopf, .ez-leiste) { grid-column: 1 / -1; } }
  /* Sperrbildschirm */
  #lt-sperre { position: fixed; inset: 0; width: 100vw; height: 100dvh; max-width: none; max-height: none; margin: 0; padding: calc(1rem + var(--sicher-oben, 0px)) 1rem calc(1rem + var(--sicher-unten, 0px)); border: 0; background: #0b0f14; color: #fff; box-sizing: border-box; overflow: auto; }
  #lt-sperre[open] { display: grid; grid-template-rows: auto 1fr auto auto; gap: 1rem; } #lt-sperre::backdrop { background: #0b0f14; }
  #lt-sperre .oben { display: flex; align-items: center; justify-content: space-between; gap: 1rem; } #lt-sperre .st { display: flex; flex-direction: column; align-items: flex-end; gap: .4rem; text-align: right; } #lt-sperre .st .lt-tafel { font-size: clamp(1.5rem, 6vw, 2.5rem); min-width: 6.5rem; border-width: 3px; } #lt-sperre .st .name { font-size: var(--schrift-l); font-weight: 700; max-width: 50vw; overflow-wrap: anywhere; } #lt-sperre .dauer { font-size: clamp(3rem, 14vw, 6rem); font-weight: 700; line-height: 1; font-variant-numeric: tabular-nums; }
  #lt-sperre .mitte { display: grid; gap: 1rem; align-content: center; justify-items: center; text-align: center; } #lt-sperre .fahne { color: #fff; width: min(64vw, 38vh); } #lt-sperre .fahne svg { width: 100%; height: auto; color: #fff; } #lt-sperre .richtung { font-size: clamp(1.5rem, 6vw, 2.5rem); font-weight: 700; }
  #lt-sperre .abstand { font-size: clamp(1.75rem, 8vw, 3.25rem); font-weight: 700; } #lt-sperre .abstand small, #lt-sperre .trupp small { font-size: var(--schrift-m); font-weight: 600; opacity: .8; display: block; } #lt-sperre .trupp { font-size: clamp(1.5rem, 6vw, 2.25rem); font-weight: 700; font-variant-numeric: tabular-nums; } #lt-sperre .trupp[data-z="vorwarnung"] { color: #ffd43b; } #lt-sperre .trupp[data-z="ueber"] { color: #ff8a80; }
  #lt-sperre button { position: relative; overflow: hidden; min-height: 76px; border: 2px solid #fff; border-radius: 8px; background: transparent; color: #fff; font: inherit; font-size: var(--schrift-xl); font-weight: 700; touch-action: none; -webkit-user-select: none; user-select: none; } #lt-sperre button::before { content: ""; position: absolute; inset: 0; background: rgba(255, 255, 255, .3); transform: scaleX(0); transform-origin: left; } #lt-sperre button.haelt::before { transform: scaleX(1); transition: transform 2s linear; }
  #lt-sperre .kraefte { display: flex; flex-wrap: wrap; gap: .75rem 2rem; align-items: flex-start; padding-top: .75rem; border-top: 1px solid rgb(255 255 255 / .25); } #lt-sperre .kraefte small { display: block; font-size: var(--schrift-s); font-weight: 600; opacity: .75; }
  #lt-sperre .kraefte .zahl b { font-size: clamp(1.5rem, 6vw, 2.25rem); font-weight: 700; font-variant-numeric: tabular-nums; } #lt-sperre .abschn { flex: 1 1 14rem; font-size: var(--schrift-m); } #lt-sperre .abschn ul { display: flex; flex-wrap: wrap; gap: .35rem; margin: .35rem 0 0; padding: 0; list-style: none; } #lt-sperre .abschn li { padding: .15rem .55rem; border: 1px solid rgb(255 255 255 / .45); border-radius: 999px; }
  @media (min-width: 744px) and (orientation: landscape) { #lt-sperre .mitte { grid-template-columns: 1fr 1fr; align-items: center; } }
  `;
  document.head.appendChild(stil);

  // ---------------------------------------------------------------- Lage in Zahlen (Band, Lagebild, Sperrbildschirm, Lagemeldung)
  const wind = () => { const m = window.GSZLage && GSZLage.manuell(); if (m) return { richtung: m.richtung, zeit: m.zeit, quelle: 'vor Ort bestimmt' };
    const w = LS.get('gsz-wind'); return w && isFinite(w.richtung) ? { richtung: w.richtung, kmh: w.kmh, zeit: w.abgerufen || w.zeit, quelle: 'DWD' } : null; };
  const wort = grad => { const r = GG.himmelsrichtung(grad); return GG.RICHTUNG_LANG[r] || r; };
  // Winkel zwischen zwei Windrichtungen (0–180°)
  const winkel = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);
  const schwelle = () => { const s = LS.get('gsz-wind-schwelle'); return s === null ? 45 : s; };
  function lage() {
    if (!B.aktiv()) return null;
    const b = B.einsatz, w = wind(), stoff = b.stoffe.find(s => s.zvg === b.stoff) || b.stoffe[b.stoffe.length - 1] || null;
    const a = window.GSZLage ? GSZLage.abstaendeHtml((stoff && stoff.un) || '') : {};
    const fest = b.wind.length ? b.wind[b.wind.length - 1] : null;
    const dreht = !!(w && fest && schwelle() && w.zeit > fest.zeit && winkel(w.richtung, fest.richtung) >= schwelle());
    const min = Math.max(0, Math.floor((Date.now() - b.beginn) / 60000));
    return { b, stoff, gefahr_m: a.gefahr_m, absperr_m: a.absperr_m, von: w ? w.richtung : null, aus: w ? wort(w.richtung) : '', zug: w ? GG.ausbreitungsrichtung(w.richtung) : null, nach: w ? wort(GG.ausbreitungsrichtung(w.richtung)) : '',
      windZeit: w ? w.zeit : null, fest, dreht, dauer: `${Math.floor(min / 60)}:${String(min % 60).padStart(2, '0')}` };
  }
  const tafel = s => s && (s.un || s.kemler) ? `<span class="lt-tafel"><i>${esc(s.kemler || '–')}</i><i>${esc(s.un || '–')}</i></span>` : '';
  const richtung = (zug, inhalt = Z.pfeil) => inhalt.replace('<svg ', `<svg style="transform:rotate(${Math.round(zug)}deg)" `);
  const stoffZiel = () => { const b = B.aktiv() && B.einsatz, s = b && (b.stoffe.find(x => x.zvg === b.stoff) || b.stoffe[b.stoffe.length - 1]); return s ? '#stoff/' + s.zvg : '#einsatz'; };
  document.addEventListener('gsz-stoff', e => { if (B.aktiv() && e.detail && e.detail.zvg) { B.einsatz.stoff = String(e.detail.zvg); B.sichern(); } });

  // ---------------------------------------------------------------- Einsatz-Band
  function bandHtml(l) {
    const t = F.laufende().map(x => ({ x, st: F.truppStand(x) })).sort((p, q) => q.st.anteil - p.st.anteil)[0], alarm = t && ['vorwarnung', 'ueber'].includes(t.st.zustand);
    return `<a href="#start" aria-label="Einsatz läuft seit ${l.dauer}">${Z.uhr}<b>${l.dauer}</b></a>` +
      (l.stoff && tafel(l.stoff) ? `<a href="#stoff/${esc(l.stoff.zvg)}" aria-label="${esc(l.stoff.name)}">${tafel(l.stoff)}</a>` : '') +
      (alarm ? `<a class="trupp" data-z="${t.st.zustand}" href="#trupps">${Z.warn}<b>${esc(t.x.name)} ${t.st.zeit}</b></a>` : '') +
      (l.dreht ? `<a class="dreht" href="#lagekarte">${Z.warn}<span>${uhr(l.windZeit)} Wind jetzt nach ${esc(l.nach)}</span></a>` : l.von !== null ? `<a class="nach" href="#lagekarte">${richtung(l.zug)}<span>nach ${esc(l.nach)}</span></a>` : '') +
      (l.b.stichwort ? `<span class="stich">${esc(l.b.stichwort)}</span>` : '') + `<a class="eintrag" href="#doku" aria-label="Eintrag ins Tagebuch">${Z.stift}<span class="wort">Eintrag</span></a>`;
  }
  function bandZeigen() {
    const l = GSZ.aktuell.ansicht === 'start' ? null : lage();
    for (const b of document.querySelectorAll('[data-lt-band]')) { const neu = l ? bandHtml(l) : ''; b.hidden = !neu; if (b.dataset.stand !== neu) { b.dataset.stand = neu; b.innerHTML = neu; } }
  }
  document.addEventListener('click', e => { if (e.target.closest('.lt-band .eintrag')) setTimeout(() => { const f = document.getElementById('eb-tb-text'); if (f) f.focus(); }, 150); });

  // ---------------------------------------------------------------- Netz- und Datenstand
  const alter = t => { const m = Math.floor((Date.now() - t) / 60000); return m < 1 ? 'eben' : m < 60 ? `vor ${m} min` : m < 1440 ? `vor ${Math.floor(m / 60)} h` : `vor ${Math.floor(m / 1440)} d`; };
  function netzZeigen() {
    const w = wind(), an = navigator.onLine, text = `${an ? 'online' : 'offline'}${w && w.zeit ? ' · Wind ' + alter(w.zeit) : ''}`;
    for (const n of document.querySelectorAll('[data-lt-netz]')) { n.toggleAttribute('data-an', an); n.innerHTML = `${an ? Z.netz : Z.keinnetz}<span>${esc(text)}</span>`; n.title = text; n.setAttribute('aria-label', text); }
  }

  // ---------------------------------------------------------------- Hauptnavigation
  const OHNE = ['anfahrt', 'monitor', 'anwesenheit', 'geraet-neu', 'sdb-neu'];
  const ZIEL = { lage: ['start', 'einstellungen', 'fahrzeuge', 'personal'], stoff: ['einsatz', 'stoff', 'sdb', 'ordner', 'geraet', 'datei', 'claude', 'probe'], karte: ['lagekarte'], messen: ['messen', 'messung'], buch: ['doku', 'bericht', 'mittel', 'pool', 'abschnitte', 'uebersichtsplan', 'besatzung', 'trupps', 'gams', 'lagemeldung'] };
  const nav = document.createElement('nav');
  nav.id = 'gsz-nav'; nav.className = 'gsz-ebene'; nav.setAttribute('aria-label', 'Hauptnavigation');
  nav.innerHTML = [['lage', '#start', 'Start'], ['buch', '#doku', 'Einsatz'], ['stoff', '#einsatz', 'Stoff'], ['karte', '#lagekarte', 'Karte'], ['messen', '#messen', 'Messen']].map(([id, z, t]) => `<a href="${z}" data-nav="${id}">${Z[id]}<span>${t}</span></a>`).join('');
  document.body.appendChild(nav);
  // Ansichtswechsel: kurz markieren, woher die Seite kommt; Wechsel zwischen den fünf Bereichen und die Karte ohne Bewegung
  const weg = [];
  function wechsel() {
    const h = location.hash, m = document.querySelector('main.gsz-ansicht.aktiv');
    if (h === weg[weg.length - 1]) return;
    const zurueck = weg.length > 1 && h === weg[weg.length - 2];
    if (zurueck) weg.pop(); else weg.push(h);
    if (!m || ['#start', '#einsatz', '#lagekarte', '#messen', '#doku', '#mittel', '#pool', '#abschnitte', '#trupps', ''].includes(h) && !zurueck) return;
    if (['anfahrt', 'lagekarte'].includes(GSZ.aktuell.ansicht)) return;
    m.dataset.rein = zurueck ? 'zurueck' : 'vor';
    setTimeout(() => delete m.dataset.rein, 250);
  }
  // Liste neben der Detailseite (iPad quer); zeilen: [Ziel, HTML, aktiv]
  function liste(el, titel, zeilen) {
    const alt = el.querySelector(':scope > .lt-liste'); if (alt) alt.remove();
    el.classList.toggle('mit-liste', zeilen.length > 1);
    if (zeilen.length < 2) return;
    el.insertAdjacentHTML('beforeend', `<nav class="lt-liste" aria-label="${titel}"><h2>${titel}</h2>${zeilen.map(([ziel, html, an]) => `<a href="${ziel}" data-ersetzen="1"${an ? ' aria-current="page"' : ''}>${html}</a>`).join('')}</nav>`);
    const nav = el.lastElementChild, an = nav.querySelector('[aria-current]');
    if (an) nav.scrollTop = an.offsetTop - nav.clientHeight / 2;
  }
  function navZeigen() {
    const a = GSZ.aktuell.ansicht;
    document.documentElement.classList.toggle('mit-nav', !!a && !OHNE.includes(a));
    for (const k of nav.children) { if (ZIEL[k.dataset.nav].includes(a)) k.setAttribute('aria-current', 'page'); else k.removeAttribute('aria-current'); }
    // „Stoff“ führt im Einsatz zum zuletzt geöffneten Stoff – von dort aus (bereits im Bereich Stoff) zur Suche
    nav.querySelector('[data-nav="stoff"]').setAttribute('href', ZIEL.stoff.includes(a) ? '#einsatz' : stoffZiel());
  }

  // ---------------------------------------------------------------- Menü (Kopfleiste)
  const schalterText = () => document.documentElement.classList.contains('gross') ? 'an' : 'aus';
  function menue(knopf) {
    const d = document.createElement('dialog'), w = wind(), M = window.GSZModus, st = M ? M.stand() : 'auto';
    d.className = 'gsz-ebene lt-menue'; d.setAttribute('aria-label', 'Menü');
    d.innerHTML = `<header><h2>Menü</h2><button type="button" class="knopf" data-zu aria-label="Menü schließen">${Z.x}</button></header>
      <div class="lt-licht" role="group" aria-label="Licht">${[['auto', 'Automatisch'], ['dunkel', 'Nacht'], ['hell', 'Tag'], ['sonne', 'Sonne']].map(([m, t]) => `<button type="button" data-licht="${m}" aria-pressed="${m === st}">${t}</button>`).join('')}</div>
      <a class="zeile" href="#start" data-zu style="margin-top:.75rem"><span>Hauptmenü</span>${Z.lage}</a>
      ${B.aktiv() ? `<button type="button" class="zeile" data-sperre><span>Sperrbildschirm<br><small>Lage groß zeigen, Bedienung gesperrt</small></span>${Z.schloss}</button>` : ''}
      <button type="button" class="zeile" data-gross><span>Handschuh-Modus<br><small>größere Schrift und Knöpfe</small></span><b>${schalterText()}</b></button>
      <label class="zeile"><span>Bildschirm bleibt im Einsatz an</span><input type="checkbox" data-wach ${LS.get('gsz-wach') === false ? '' : 'checked'}></label>
      <label class="zeile"><span>Hinweis, wenn der Wind dreht<br><small>gegen „Wind festgehalten“ im Tagebuch</small></span><select data-schwelle>${[[0, 'aus'], [30, 'ab 30°'], [45, 'ab 45°'], [60, 'ab 60°'], [90, 'ab 90°']].map(([v, t]) => `<option value="${v}"${v === schwelle() ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
      <div class="zeile" style="cursor:default"><span>${navigator.onLine ? 'online' : 'offline'}<br><small>${w && w.zeit ? `Wind ${uhr(w.zeit)} Uhr (${alter(w.zeit)}, ${esc(w.quelle)})` : 'noch keine Winddaten'}${GSZ.adapter && GSZ.adapter.version ? ' · ' + esc(GSZ.adapter.version) : ''}</small></span>${navigator.onLine ? Z.netz : Z.keinnetz}</div>
      <a class="zeile" href="#einstellungen" data-zu><span>Einstellungen<br><small>Fahrzeuge, Personal, Verbindung</small></span>${Z.zahnrad}</a>`;
    document.body.appendChild(d);
    d.addEventListener('click', e => {
      const k = e.target.closest('button, a');
      if (e.target === d || (k && k.matches('[data-zu]'))) return d.close();
      if (!k) return;
      if (k.dataset.licht) { M.setzen(k.dataset.licht); for (const x of d.querySelectorAll('[data-licht]')) x.setAttribute('aria-pressed', String(x === k)); }
      else if (k.matches('[data-gross]')) { GSZ.grossWechseln(); k.querySelector('b').textContent = schalterText(); }
      else if (k.matches('[data-sperre]')) { d.close(); sperren(); }
    });
    d.querySelector('[data-wach]').addEventListener('change', e => { LS.set('gsz-wach', e.target.checked); wachHalten(); });
    d.querySelector('[data-schwelle]').addEventListener('change', e => { LS.set('gsz-wind-schwelle', Number(e.target.value)); allesZeigen(); });
    d.addEventListener('close', () => { d.remove(); if (knopf.isConnected) knopf.focus(); });
    d.showModal();
  }
  document.addEventListener('click', e => { const k = e.target.closest('[data-lt-menue]'); if (k) menue(k); });

  // ---------------------------------------------------------------- Einstellungen
  const eEl = E.ansichtElement('einstellungenansicht');
  const eZeile = (kopf, symbol, name, satz) => `<${kopf}><span class="sym">${symbol}</span><span><b>${name}</b><small>${satz}</small></span><span class="pfeil">${Z.weiter}</span></${kopf.split(' ')[0]}>`;
  function einstellungenZeigen() {
    const A = GSZ.adapter || {}, M = window.GSZMittel, n = M.stamm.fahrzeuge.length, start = localStorage.getItem('gsz-start') || '';
    eEl.innerHTML = ''; eEl.appendChild(E.kopf({ titel: 'Einstellungen', unter: 'Fahrzeuge, Personal, Anzeige und Verbindung', eltern: 'start' }));
    eEl.insertAdjacentHTML('beforeend', `<div class="em-haupt spalten"><section class="kachel ez-karte st-gruppe"><h2>Einsatzmittel</h2><div class="st-zeilen">${eZeile('a class="st-zeile" href="#fahrzeuge"', M.symbol, 'Fahrzeuge und Teileinheiten', n ? `${n} hinterlegt: Bild, Funkrufname, Ausrückestärke` : 'Fahrzeuge mit Bild, Funkrufname und Ausrückestärke voranlegen')}
        ${eZeile('a class="st-zeile" href="#personal"', E.I.person, 'Personalverwaltung', 'Lehrgänge je Person, Eignung als Abschnittsleiter und Gruppenführer')}
        ${eZeile('a class="st-zeile" href="#aao"', M.aaoSymbol, 'AAO', 'Alarm- und Ausrückeordnung je Stichwort, Teilbereich und VG')}</div></section>
      <section class="kachel ez-karte st-gruppe"><h2>App</h2><div class="st-zeilen">${eZeile('button type="button" class="st-zeile" data-lt-menue', Z.zahnrad, 'Anzeige und Bedienung', 'Licht, Handschuh-Modus, Bildschirm, Windhinweis')}
        ${A.einstellungen ? eZeile('button type="button" class="st-zeile" data-verbindung', Z.netz, 'Verbindung und Kennwort', 'Dropbox, Personaltabelle, dieses Gerät') : ''}
        <label class="st-zeile"><span class="sym">${Z.lage}</span><span><b>Beim Start zeigen</b><small>gilt für dieses Gerät</small></span><select data-start>${[['', 'Hauptmenü'], ['einsatz', 'Stoff'], ['monitor', 'CSA-Monitor']].map(([v, t]) => `<option value="${v}"${v === start ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
        ${eZeile('button type="button" class="st-zeile" data-neu', Z.buchzeile, 'Was ist neu', A.version ? esc(A.version) : 'Änderungen je Version')}</div></section></div>`);
    eEl.querySelector('[data-start]').addEventListener('change', e => { try { if (e.target.value) localStorage.setItem('gsz-start', e.target.value); else localStorage.removeItem('gsz-start'); } catch { /* privat */ } });
  }
  eEl.addEventListener('click', e => { const k = e.target.closest('[data-verbindung], [data-neu]'); if (!k) return;
    if (k.matches('[data-neu]')) GSZ.alleNeuigkeiten(); else { e.stopPropagation(); setTimeout(() => GSZ.adapter.einstellungen(k), 0); } });
  GSZ.ansicht('einstellungen', { element: eEl, titel: () => 'Einstellungen', anzeigen: einstellungenZeigen });

  // ---------------------------------------------------------------- Bildschirm bleibt an (bei laufendem Einsatz, abschaltbar)
  let wach = null;
  async function wachHalten() {
    const soll = B.aktiv() && LS.get('gsz-wach') !== false && !document.hidden;
    if (!soll) { if (wach) { wach.release().catch(() => {}); wach = null; } return; }
    if (wach || !navigator.wakeLock) return;
    try { wach = await navigator.wakeLock.request('screen'); wach.addEventListener('release', () => { wach = null; }); } catch { /* nicht möglich (z. B. Stromsparmodus) */ }
  }

  // ---------------------------------------------------------------- Sperrbildschirm: entsperren mit 2 s halten oder zweimal tippen
  let sperre = null;
  function sperreInhalt() {
    const l = lage(); if (!sperre) return; if (!l) return sperre.close();
    const t = F.laufende().map(x => ({ x, st: F.truppStand(x) })).sort((p, q) => q.st.anteil - p.st.anteil || q.st.s - p.st.s)[0];
    const neu = `<div class="fahne">${l.von !== null ? GSZLage.rose(l.von).replace('var(--akzent)', '#6cb2ff') : ''}</div><div><div class="richtung">${l.von !== null ? `Ausbreitung nach ${esc(l.nach)}` : 'Wind nicht bekannt'}${l.dreht ? '<br>Wind hat gedreht' : ''}</div>
      ${l.gefahr_m ? `<div class="abstand"><small>Gefahrenbereich</small>${l.gefahr_m} m</div>` : ''}${t ? `<div class="trupp" data-z="${t.st.zustand}"><small>${esc(t.x.name)}</small>${t.st.zeit}</div>` : ''}</div>`;
    sperre.querySelector('.dauer').textContent = l.dauer;
    sperre.querySelector('.st').innerHTML = l.stoff ? `${tafel(l.stoff)}<span class="name">${esc(l.stoff.name || '')}</span>` : '';
    const m = sperre.querySelector('.mitte'); if (m.dataset.stand !== neu) { m.dataset.stand = neu; m.innerHTML = neu; }
    // Kräfte klein (Vorgabe 07.12.2026): Gesamtstärke und CSA-Träger, Abschnitte nur mit Namen – ohne Stärke und Fahrzeuge je Abschnitt
    const g = window.GSZMittel ? GSZMittel.gesamt() : null, uea = ((l.b.abschnitte || {}).uea || []);
    const kr = (g ? `<div class="zahl"><small>Gesamtstärke</small><b>${g.f}/${g.u}/${g.m} // ${g.g}</b></div><div class="zahl"><small>CSA-Träger</small><b>${g.csa}</b></div>` : '') +
      `<div class="abschn"><small>Abschnitte</small><b>Abschnitt Gefahrstoffe</b>${uea.length ? `<ul>${uea.map(a => `<li>${esc(a.name)}</li>`).join('')}</ul>` : ''}</div>`;
    const k = sperre.querySelector('.kraefte'); if (k.dataset.stand !== kr) { k.dataset.stand = kr; k.innerHTML = kr; }
  }
  function sperren() {
    if (sperre || !B.aktiv()) return;
    sperre = document.createElement('dialog');
    sperre.id = 'lt-sperre'; sperre.className = 'gsz-ebene'; sperre.setAttribute('aria-label', 'Sperrbildschirm');
    sperre.innerHTML = '<div class="oben"><span class="dauer"></span><span class="st"></span></div><div class="mitte"></div><div class="kraefte"></div><button type="button">Entsperren: 2 s halten oder zweimal tippen</button>';
    document.body.appendChild(sperre);
    const k = sperre.querySelector('button'); let halt = null, letzter = 0;
    const los = () => { clearTimeout(halt); halt = null; k.classList.remove('haelt'); };
    k.addEventListener('pointerdown', () => { k.classList.add('haelt'); halt = setTimeout(() => sperre && sperre.close(), 2000); });
    for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) k.addEventListener(ev, los);
    k.addEventListener('click', () => { const t = Date.now(); if (t - letzter < 1500) sperre.close(); letzter = t; });
    sperre.addEventListener('cancel', e => e.preventDefault());
    sperre.addEventListener('close', () => { los(); sperre.remove(); sperre = null; });
    sperre.showModal();
    sperreInhalt();
  }

  // ---------------------------------------------------------------- Lagebild auf der Startseite: Bereitschaft bzw. Einsatz läuft
  const bild = document.createElement('div');
  bild.id = 'lt-lagebild';
  const inhalt = document.querySelector('#startseite .st-inhalt');
  if (inhalt) inhalt.prepend(bild);
  let bildKarte = null, bildStand = '';
  const letzter = b => { const t = b.tagebuch.find(x => !x.weg && x.art !== 'stoff'); return t ? `<div class="ez-klein">${uhr(t.zeit)} ${esc(B.gueltig(t).text)}</div>` : ''; };
  function lagebildZeigen() {
    if (!inhalt || GSZ.aktuell.ansicht !== 'start') { if (bildKarte) { bildKarte.zerstoeren(); bildKarte = null; bildStand = ''; } return; }
    const l = lage();
    bild.classList.toggle('laeuft', !!l);
    document.getElementById('startseite').classList.toggle('einsatz-laeuft', !!l);
    const schluessel = l ? [l.b.id, l.b.tagebuch.length, l.b.messungen.length, l.stoff && l.stoff.zvg, l.gefahr_m, l.von, l.dreht, JSON.stringify(l.b.gams || {}), F.laufende().length, JSON.stringify(GSZMittel.gesamt())].join('|') : 'bereit';
    if (schluessel === bildStand && bild.firstChild) { const d = bild.querySelector('.lt-zeit'); if (d && l) d.textContent = l.dauer; return; }
    bildStand = schluessel;
    if (bildKarte) { bildKarte.zerstoeren(); bildKarte = null; }
    if (!l) {
      bild.innerHTML = `<section class="kachel ez-karte lt-feld lt-bereit"><h2>Kein laufender Einsatz</h2><div class="lt-knoepfe"><a class="knopf primaer voll" href="#doku" id="lt-beginnen">Einsatz beginnen</a></div></section>`;
      return;
    }
    const trupps = F.laufende(), st = GSZMittel.gesamt();
    bild.innerHTML = `<section class="kachel ez-karte lt-feld"><h2>Einsatz läuft</h2><div class="lt-zeit">${l.dauer}</div><div>seit ${uhr(l.b.beginn)} Uhr${l.b.stichwort ? ' · ' + esc(l.b.stichwort) : ''}${l.b.ort ? '<br>' + esc(l.b.ort) : ''}</div>
        ${F.gamsLeiste()}${st.g || l.b.mittel.length ? `<dl class="lt-werte"><div style="grid-column:1/-1"><dt>Ausrückestärke</dt><dd>${GSZMittel.staerke(st)}</dd></div></dl>` : ''}${trupps.length ? trupps.map(F.truppHtml).join('').replace(/<button.*?<\/button>/g, '') : ''}${letzter(l.b)}
        <div class="lt-knoepfe"><a class="knopf primaer" href="#doku">Tagebuch</a><a class="knopf" href="#pool">Einsatzmittel</a><a class="knopf" href="#abschnitte">Abschnitte</a><a class="knopf" href="#trupps">Trupps</a><a class="knopf" href="#lagemeldung">Lagemeldung</a><button type="button" class="knopf" data-lt-sperre>Sperrbildschirm</button><button type="button" class="knopf voll" data-lt-ende>Einsatz beenden</button></div></section>
      <section class="kachel ez-karte lt-feld lt-mitte"><h2>Karte</h2><div class="lt-karte" data-lt-karte></div><a class="knopf" href="#lagekarte">Karte öffnen</a></section>
      <section class="kachel ez-karte lt-feld"><h2>Gefahr</h2>${l.stoff ? `<a class="lt-stoff" href="#stoff/${esc(l.stoff.zvg)}">${tafel(l.stoff)}<span>${esc(l.stoff.name)}</span></a>` : '<div>Stoff noch nicht bekannt.</div>'}
        <dl class="lt-werte"><div><dt>Gefahrenbereich</dt><dd>${l.gefahr_m ? l.gefahr_m + ' m' : '–'}</dd></div><div><dt>Absperrbereich</dt><dd>${l.absperr_m ? l.absperr_m + ' m' : '–'}</dd></div></dl>
        ${l.von !== null ? `<div class="lt-wind">${richtung(l.zug)}<span>Ausbreitung nach ${esc(l.nach)}<br><span class="ez-klein">Wind aus ${esc(l.aus)}, ${uhr(l.windZeit)} Uhr</span></span></div>` : '<div>Wind noch nicht bekannt.</div>'}
        ${l.dreht ? `<div class="ez-warn">Wind hat gedreht: festgehalten um ${uhr(l.fest.zeit)} Uhr aus ${esc(l.fest.text)}, jetzt aus ${esc(l.aus)}.</div>` : ''}
        <div class="lt-knoepfe">${l.stoff ? `<a class="knopf primaer" href="#stoff/${esc(l.stoff.zvg)}">Stoff öffnen</a>` : '<a class="knopf primaer" href="#einsatz">Stoff suchen</a>'}<a class="knopf" href="#messung/neu">Messung</a></div></section>`;
    const feld = bild.querySelector('[data-lt-karte]');
    if (window.GSZKarte) {
      const u = GSZKarte.unfallort(), opts = u ? { unfallort: u, gefahr_m: l.gefahr_m, absperr_m: l.absperr_m, zugGrad: l.zug, ziehbar: false, zoomPos: false, ebene: GSZKarte.ebeneGewaehlt(), ebenenKnopf: false, ...(window.GSZLage && GSZLage.ausbreitungPlanen ? (({ olive, still }) => ({ olive, still }))(GSZLage.ausbreitungPlanen(LS.get('gsz-wind'), l.von)) : {}) } : null;
      if (!opts) feld.innerHTML = '<div class="ez-leer" style="padding:1rem">Unfallort noch nicht gesetzt. Auf der Karte festlegen.</div>';
      else GSZKarte.zeigen(feld, opts).then(k => { if (!feld.isConnected) return k.zerstoeren(); bildKarte = k; }).catch(() => { feld.innerHTML = '<div class="ez-leer" style="padding:1rem">Karte ohne Netz nicht verfügbar.</div>'; });
    }
  }
  bild.addEventListener('click', e => { if (e.target.closest('[data-lt-sperre]')) sperren(); if (e.target.closest('[data-lt-ende]')) B.beenden(); });

  // ---------------------------------------------------------------- Takt
  function allesZeigen() { if (document.hidden) return; navZeigen(); bandZeigen(); netzZeigen(); lagebildZeigen(); sperreInhalt(); }
  document.addEventListener('gsz-einsatz', () => { allesZeigen(); wachHalten(); });
  addEventListener('hashchange', () => setTimeout(allesZeigen, 0));
  new MutationObserver(() => { wechsel(); allesZeigen(); }).observe(document.body, { attributes: true, attributeFilter: ['data-ansicht'] });
  for (const ev of ['online', 'offline']) addEventListener(ev, allesZeigen);
  document.addEventListener('visibilitychange', () => { allesZeigen(); wachHalten(); });
  setInterval(() => { if (B.aktiv()) { bandZeigen(); sperreInhalt(); } }, 1000);
  setInterval(allesZeigen, 10000);
  setTimeout(() => { allesZeigen(); wachHalten(); }, 0);
  window.GSZLeitstand = { lage, winkel, allesZeigen, sperren, menue, tafel, wind, stoffZiel, liste, Z };
})();
