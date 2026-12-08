// Aussehen „Einsatztablet“ (ab 2.5.0): ein Erscheinungsbild für das ganze Programm nach dem Vorbild verkaufter Einsatz-
// programme (Feuer Software EinsatzApp/EinsatzTablet, fireplan.pad, DIVERA 24/7, Tablet Command): rote Titelleiste,
// ruhige Flächen mit Kopfstreifen und Bezeichnung–Wert-Zeilen, Listen mit farbiger Kante, große Schaltflächen, Leiste unten
// mit roter Markierung, Symbolraster als Schnellzugriff; Dunkel als Grundform für den Einsatz bei Nacht, Hell für Tageslicht.
// Wird als letztes Skript geladen und überschreibt die Grundstile der Ansichten (Regeln mit :root davor, damit sie gewinnen).
// Logos: freigestellt, auf der roten Leiste mit weißer Schrift, auf hellem Grund mit schwarzer.
'use strict';
(() => {
  const css = `
  /* ------------------------------------------------------------ Token „Leitstand“ (2.8.0, Designvorgabe DESIGN.md)
     Graphitgraue flache Flächen, Rot nur für Titelleiste und Gefahr, Blau für Bedienung, Grün für in Ordnung.
     Kontraste nach WCAG 2.2 AA gerechnet: Text ≥ 4,5:1 auf allen Flächen, Füllungen unter weißer Schrift ≥ 5:1, Feldränder ≥ 3:1. */
  :root { color-scheme: dark;
    --bar: #b3261e; --bar2: #9b2019; --bar-hover: #9e211a; --bar-ink: #ffffff; --bar-ink2: rgba(255, 255, 255, .82); --rot: var(--bar);
    --page: #0d1014; --surface: #161a1f; --surface2: #1e232a; --surface3: #272d36; --kopf: #1a1f25; --leiste-bg: #161a1f; --reiter: #2c333d;
    --line: #2b313a; --rand: #3c444f; --rand-stark: #6c7785;
    --ink: #e9edf1; --ink2: #b7c0ca; --muted: #8f99a5; --ink-aus: #5d6672;
    --akzent: #5c9df5; --akzent-voll: #2563c9; --akzent-voll-hover: #1f55ad; --akzent-voll-aktiv: #1a4893; --akzent-t: rgba(92, 157, 245, .16);
    --crit: #ff6b61; --crit-voll: #c62828; --crit-t: rgba(255, 107, 97, .14); --crit-voll-hover: #a51f1f;
    --ser: #f5894f; --ser-voll: #c2410c; --ser-t: rgba(245, 137, 79, .14);
    --warn: #f2b01e; --warn-voll: #f2b01e; --warn-t: rgba(242, 176, 30, .14); --auf-warn: #1a1400;
    --good: #3dbb70; --good-voll: #1d7a43; --good-t: rgba(61, 187, 112, .14);
    --info: var(--akzent); --grau-voll: #5f6873; --bedingt-voll: #8a6100;
    --eingabe: #11151a; --eingabe-rand: var(--rand-stark);
    --schrift-xs: max(13px, .8125rem); --schrift-s: max(13px, .875rem); --schrift-m: 1rem; --schrift-l: 1.125rem; --schrift-xl: 1.25rem; --schrift-2xl: 1.75rem; --schrift-3xl: 2.25rem;
    --radius-s: .25rem; --radius-m: .375rem; --radius-l: .5rem; --rund: var(--radius-l);
    --schatten: 0 0 0 1px var(--line); --schatten-ebene: 0 0 0 1px var(--rand), 0 8px 24px rgba(0, 0, 0, .5); }
  :root.hell { color-scheme: light;
    --page: #eef0f3; --surface: #ffffff; --surface2: #f5f7f9; --surface3: #e8ebef; --kopf: #f5f7f9; --leiste-bg: #ffffff; --reiter: #d3dae2;
    --line: #dfe3e8; --rand: #c5ccd5; --rand-stark: #7b8591;
    --ink: #111418; --ink2: #38414b; --muted: #59636f; --ink-aus: #9aa3ad;
    --akzent: #1f5fbf; --akzent-voll: #1f5fbf; --akzent-voll-hover: #1a4f9f; --akzent-voll-aktiv: #153f80; --akzent-t: rgba(31, 95, 191, .12);
    --crit: #c0261d; --crit-t: rgba(192, 38, 29, .12); --ser: #b53d0a; --ser-t: rgba(181, 61, 10, .12);
    --warn: #8a5a00; --warn-t: rgba(138, 90, 0, .12); --good: #17773d; --good-t: rgba(23, 119, 61, .12);
    --eingabe: #ffffff;
    --schatten: 0 0 0 1px var(--line), 0 1px 2px rgba(16, 24, 40, .05); --schatten-ebene: 0 0 0 1px var(--line), 0 8px 24px rgba(16, 24, 40, .14); }
  /* Lichtstufe „Sonne“ (reines Weiß, schwarze Linien, kräftigere Schrift) – nicht im CSA-Monitor, dessen Farben bleiben */
  :root.sonne:not(:has(body[data-ansicht="monitor"])) { --page: #fff; --surface: #fff; --surface2: #fff; --surface3: #fff; --kopf: #fff; --leiste-bg: #fff; --reiter: #d6d6d6;
    --line: #000; --rand: #000; --rand-stark: #000; --eingabe-rand: #000; --ink: #000; --ink2: #000; --muted: #000; --ink-aus: #444;
    --akzent: #003c9e; --akzent-voll: #003c9e; --akzent-voll-hover: #002f7d; --akzent-voll-aktiv: #00235e; --crit: #a30000; --crit-voll: #a30000; --ser: #7a2600; --ser-voll: #7a2600;
    --warn: #6b4400; --good: #00551f; --good-voll: #00551f; --bar: #a30000; --bar2: #7d0000; }
  :root.sonne body:not([data-ansicht="monitor"]) { font-weight: 500; }
  :root .ez, :root .gsz-ansicht { --rund: var(--radius-l); }
  :root body:not([data-ansicht="monitor"]) #statusband { background: var(--bar) !important; }

  /* ------------------------------------------------------------ Barrierefreiheit (WCAG 2.1 AA, Prüfung 2.5.1)
     Schriftfarben: im Dunkeln helle, im Hellen dunkle Töne – jeweils mindestens 4,5:1 zum Grund.
     Füllfarben unter weißer Schrift: immer die dunklen Töne (--…-voll, ≥ 5:1), Gelb mit dunkler Schrift. */
  :root .ez-stufe.gut { --c: var(--good-voll); } :root .ez-stufe.bedingt { --c: var(--bedingt-voll); } :root .ez-stufe.nicht { --c: var(--crit-voll); }
  :root .ez-stufe.gemischt { --c: var(--ser-voll); } :root .ez-stufe.unbekannt, :root .ez-stufe.keine, :root .ez-stufe.offen { --c: var(--grau-voll); }
  :root .ez-signal { background: var(--crit-voll); } :root .ez-signal.achtung { background: var(--ser-voll); }
  :root .ez-aegl tr.a1 td:first-child b { background: var(--bedingt-voll); } :root .ez-aegl tr.a2 td:first-child b { background: var(--ser-voll); }
  :root .ez-aegl tr.a3 td:first-child b { background: var(--crit-voll); }
  :root .ez-dateien .typ { background: color-mix(in srgb, var(--c, var(--muted)) 80%, #000); }
  :root .ez .knopf[style*="var(--crit)"] { background: var(--crit-voll) !important; border-color: var(--crit-voll) !important; color: #fff !important; }
  :root .ez-filter button.an, :root .ez-anordnung button[aria-checked="true"], :root .ez-unwahl button.an, :root .lg-kompass button.an,
  :root .aw-chip.gewaehlt, :root .aw-filter button.an, :root .aw-bue[aria-pressed="true"] {
    background: var(--akzent-voll) !important; border-color: var(--akzent-voll) !important; color: #fff !important; }
  :root .aw-speichern:not(.x) { background: var(--akzent-voll) !important; border-color: var(--akzent-voll) !important; }
  :root .aw-p.bue .aw-haken { background: var(--akzent-voll); border-color: var(--akzent-voll); }
  :root .lg-regel::before { background: var(--akzent-voll); }
  :root [data-lg-k-info] a, :root .lg-klein a, :root .ez-klein a { color: var(--akzent); }
  :root.hell .ez-gepr, :root.hell small .gut, :root.hell .ez-status .gut, :root.hell .ez-verf.an { color: var(--good); }
  :root.hell .ez-tabelle td.gut { color: #176b38; }
  /* grauer Kleintext auf getönten Kästen (Ausbreitung, Spaltenwahl): etwas dunkler */
  :root.hell .ez-ausbr .lvz, :root.hell .ez-ausbr .ueber, :root.hell .ez-spalte small { color: #4b535c; }
  /* farbiges Band an den Geräten und Schilder mit Farbe im Stil-Attribut (PSA): dunkle Füllung unter weißer Schrift */
  :root .ez-band.gut { background: var(--good-voll); } :root .ez-band.nicht { background: var(--crit-voll); }
  :root .ez-band.bedingt { background: var(--bedingt-voll); } :root .ez-band.gemischt { background: var(--ser-voll); }
  :root .ez-stufe[style*="var(--crit)"] { --c: var(--crit-voll) !important; } :root .ez-stufe[style*="var(--ser)"] { --c: var(--ser-voll) !important; }
  :root .ez-stufe[style*="var(--akzent)"] { --c: var(--akzent-voll) !important; } :root .ez-stufe[style*="var(--good)"] { --c: var(--good-voll) !important; }
  :root.hell .ez-aegl .legende span[style*="#b88a00"] { --c: #8a6100 !important; }

  /* Tippflächen: mindestens 44 px (Bedienung mit Handschuhen); Filter und Segmente einheitlich eckig */
  :root .ez .knopf, :root .gsz-ansicht .knopf { min-height: 44px; min-width: 44px; }
  :root .lg-regel button { min-height: 44px; }

  /* Feinschliff nach der Design-Kritik (2.5.1) */
  /* „jetzt“ (Tag/Nacht nach Sonnenstand, Wind der ERG-Tabelle) nicht unterstreichen – sah aus wie ein Link */
  :root .lg-abstand b.jetzt, :root .lg-abstand b:not(.jetzt) + b.jetzt { text-decoration: none; }
  :root .lg-abstand b.jetzt::after { content: " · jetzt"; font-size: .62em; font-weight: 700; color: var(--muted); letter-spacing: .02em; }
  :root .ez-tabelle td.jetzt, :root .lg-t3 span.jetzt { text-decoration: none; background: color-mix(in srgb, var(--akzent) 14%, transparent); border-radius: var(--radius-s); padding: 0 .2rem; }
  /* ohne laufenden Einsatz: Titel zurückhaltend, der rote Knopf ist die Aufforderung */
  :root .eb-status:not(.laeuft) .eb-titel { font-size: var(--schrift-m); color: var(--muted); letter-spacing: .06em; }
  /* Schalter RLP ⟷ FwDV 500 wie die übrigen Knöpfe eckig */
  :root .lg-regel { border-radius: var(--radius-m); } :root .lg-regel::before, :root .lg-regel button { border-radius: var(--radius-m); }
  /* Trennlinie vor „Sicherheitsdatenblatt importieren“ durchgezogen */
  :root .ez-import-zeile { border-top-style: solid; border-top-color: var(--line); }
  :root .ez-un, :root .lg-voll-auf, :root .lg-voll-zu { min-height: 44px; }
  :root .ez-filter button, :root .ez-anordnung button, :root .lg-seg button, :root .lg-kompass button { min-height: 44px; min-width: 44px; border-radius: var(--radius-m); }
  :root .st-suche input, :root .ez-suchfeld input, :root .st-suche button { min-height: 44px; }
  /* Suchfelder: großes Lösch-Kreuz, sobald etwas drinsteht (eigenes X nur in der Stoffsuche des Einsatzes) */
  :where(input[type="search"])::-webkit-search-cancel-button { -webkit-appearance: none; appearance: none; width: 1.75rem; height: 1.75rem; margin-inline-start: .4rem;
    opacity: 1; pointer-events: auto; cursor: pointer; background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Ccircle cx='12' cy='12' r='12' fill='%23858b94'/%3E%3Cpath d='M8 8l8 8M16 8l-8 8' stroke='white' stroke-width='2.4' stroke-linecap='round'/%3E%3C/svg%3E") center / contain no-repeat; }
  :root .ez-anordnung button { min-width: 44px; }
  :root .ez-db-suche, :root .eb-feld input, :root .eb-feld select, :root .aw-werkzeuge input { min-height: 44px; }
  :root .st-neu .zu { width: 44px; height: 44px; }
  :root .ez details > summary, :root .gsz-ansicht details > summary { min-height: 44px; display: flex; align-items: center; gap: .35rem; }

  /* ------------------------------------------------------------ Titelleiste (alle Ansichten) */
  /* Roter Balken über die ganze Breite: der Schatten links deckt den Kopf der Seitenleiste; in sehr niedrigen Fenstern nicht, dort begännen die Reiter darunter */
  :root { --bar-linie: color-mix(in srgb, var(--bar) 70%, #000); --balken: calc(-1 * var(--nav-b, 0px)) 0 0 var(--bar), 0 1px 0 var(--bar-linie), calc(-1 * var(--nav-b, 0px)) 1px 0 var(--bar-linie); } @media (max-height: 639.98px) { :root { --balken: 0 1px 0 var(--bar-linie); } }
  :root .ez > .ez-kopf { background: var(--bar); color: var(--bar-ink); border-bottom: 0; box-shadow: var(--balken); gap: .45rem;
    padding-top: calc(.45rem + var(--frei-oben)); padding-bottom: .45rem; min-height: calc(3.6rem + var(--frei-oben)); }
  /* Handy hoch und quer: flacher, die Knöpfe (44 px) bestimmen die Höhe */
  @media (max-width: 743.98px), screen and (min-width: 560px) and (max-height: 500px) {
    :root .ez > .ez-kopf { padding-top: calc(.2rem + var(--frei-oben)); padding-bottom: .2rem; min-height: calc(3rem + var(--frei-oben)); } }
  @media (max-width: 743.98px) { :root .lt-band { margin-bottom: -.2rem; } }   /* Einsatz-Band schließt weiter bündig mit dem Kopf ab */
  :root .ez > .ez-kopf .ez-titel h1 { color: #fff; font-size: var(--schrift-xl); font-weight: 700; letter-spacing: 0; }
  :root .ez > .ez-kopf .ez-titel div { color: rgba(255, 255, 255, .8); font-size: var(--schrift-xs); }
  :root .ez > .ez-kopf .knopf { background: transparent !important; border: 0 !important; color: #fff !important;
    box-shadow: none !important; min-width: 44px; min-height: 44px; border-radius: var(--radius-m); padding: .4rem .55rem; }
  /* Anwesenheit: Knöpfe so groß wie bisher (der Titel braucht die Breite), nur hell auf Rot */
  :root .aw-kopf .knopf { background: transparent !important; border: 0 !important; color: #fff !important; box-shadow: none !important; }
  :root .ez > .ez-kopf .knopf:hover, :root .aw-kopf .knopf:hover { background: rgba(255, 255, 255, .14) !important; }
  :root .ez > .ez-kopf .knopf[aria-pressed="true"] { background: rgba(255, 255, 255, .24) !important; }
  :root .ez > .ez-kopf .knopf svg { width: 1.3rem; height: 1.3rem; }
  :root .ez > .ez-kopf .eb-chip { background: #fff; color: var(--bar); box-shadow: none; } :root .ez > .ez-kopf .eb-chip i { background: var(--bar); }
  /* Logo auf Rot: freigestellt mit weißer Schrift – in Hell und Dunkel */
  /* (stärker als die Hell/Dunkel-Regel der Logos in oberflaeche.js) */
  :root .ez-kopf img.logo-hell:not(.x):not(.y), :root .st-logo img.logo-hell:not(.x):not(.y), :root .aw-kopf img.logo-hell:not(.x):not(.y) { display: none !important; }
  :root .ez-kopf img.logo-dunkel:not(.x):not(.y), :root .st-logo img.logo-dunkel:not(.x):not(.y), :root .aw-kopf img.logo-dunkel:not(.x):not(.y) { display: block !important; }
  :root .ez > .ez-kopf img { height: 3.2rem; margin-block: -.2rem; }

  /* ------------------------------------------------------------ Flächen, Überschriften, Knöpfe */
  :root .kachel { border-radius: var(--rund); box-shadow: var(--schatten); }
  :root .ez { gap: .7rem; }
  :root .ez h2, :root .gsz-ansicht h2 { font-size: var(--schrift-xs); letter-spacing: .09em; color: var(--muted); font-weight: 800; }
  /* Kopfstreifen einer Fläche: erste Überschrift über die ganze Breite, abgesetzt */
  :root .ez-karte > h2:first-child { margin: -.8rem -.9rem .75rem; padding: .6rem .9rem; background: var(--surface2); border-bottom: 1px solid var(--line);
    border-radius: var(--rund) var(--rund) 0 0; color: var(--ink2); }
  :root .ez-bereich > h2 { margin: .35rem .15rem .45rem; color: var(--muted); }
  :root .ez .knopf, :root .gsz-ansicht .knopf { border-radius: var(--radius-m); background: var(--surface2); border: 1px solid var(--rand); color: var(--ink);
    font-weight: 600; min-height: 44px; box-shadow: none; }
  :root .ez .knopf:hover, :root .gsz-ansicht .knopf:hover { border-color: var(--muted); }
  :root .ez .knopf.los, :root .knopf.primaer { background: var(--rot) !important; border-color: var(--rot) !important; color: #fff !important; }
  :root .ez-warn { border-radius: var(--radius-m); }
  :root .ez-chip { border-radius: var(--radius-m); }

  /* ------------------------------------------------------------ Suche */
  :root .ez-held { padding: .8rem .9rem .9rem; }
  :root .ez-held-kopf b { font-size: var(--schrift-m); }
  :root .ez-held-kopf small { border-radius: var(--radius-s); color: var(--muted); border-color: var(--rand); }
  :root .ez-suchfeld { border-radius: var(--radius-m); border: 1px solid var(--rand); background: var(--surface2); min-height: 3.4rem; }
  :root .ez-suchfeld:focus-within { border-color: var(--akzent); box-shadow: 0 0 0 3px color-mix(in srgb, var(--akzent) 25%, transparent); }
  :root .ez-los { border-radius: var(--radius-m); background: var(--rot); }
  :root .ez-un { border-radius: var(--radius-m); }
  :root .ez-un[aria-pressed="true"] { background: var(--rot); border-color: var(--rot); }
  :root .ez-import-knopf { border-radius: var(--radius-m); }
  :root .ez-import-knopf .sym { border-radius: var(--radius-m); background: color-mix(in srgb, var(--rot) 16%, transparent); color: var(--rot); }

  /* ------------------------------------------------------------ Listen mit farbiger Kante (Unterlagen, Treffer, Zuletzt) */
  :root #ez-ordner { display: flex; flex-direction: column; gap: 0; background: var(--surface); border-radius: var(--rund); box-shadow: var(--schatten); overflow: hidden; }
  :root #ez-ordner .ez-ok { display: grid; grid-template-columns: 2.5rem minmax(0, 1fr) auto; grid-template-rows: auto auto; column-gap: .75rem; row-gap: .05rem;
    align-items: center; min-height: 3.6rem; padding: .6rem .85rem .6rem .75rem; border-radius: 0; box-shadow: none; background: transparent;
    border: 0; border-bottom: 1px solid var(--line); }
  :root #ez-ordner .ez-ok:last-child { border-bottom: 0; }
  :root #ez-ordner .ez-ok::after { content: ""; grid-column: 3; grid-row: 1 / span 2; width: .5rem; height: .5rem; margin-right: .2rem; border: solid var(--muted); border-width: 1.9px 1.9px 0 0; transform: rotate(45deg); }
  :root #ez-ordner .ez-ok .sym { grid-column: 1; grid-row: 1 / span 2; width: 2.5rem; height: 2.5rem; border-radius: var(--radius-m); margin: 0; }
  :root #ez-ordner .ez-ok b { grid-column: 2; grid-row: 1; font-size: var(--schrift-m); margin: 0; }
  :root #ez-ordner .ez-ok small { grid-column: 2; grid-row: 2; margin: 0; }
  :root #ez-ordner .ez-ok .fotos { grid-column: 2 / span 2; grid-row: 3; margin-top: .4rem; }
  :root #ez-ordner .ez-ok:hover { background: var(--surface2); }
  :root .ez-treffer a { border-radius: var(--radius-m); }

  /* ------------------------------------------------------------ Stoff: Kennwerte als Bezeichnung–Wert-Zeilen */
  :root .ez-kw { gap: 0 1.2rem; }
  :root .ez-kw > div:not(.ez-ausbr) { background: transparent; border: 0; border-bottom: 1px solid var(--line); border-radius: 0; padding: .55rem .1rem .6rem; }
  :root .ez-ausbr { border-radius: var(--radius-m); }

  /* ------------------------------------------------------------ Einsatz: Status wie in der EinsatzApp (Zeitzeile, große Knöpfe) */
  :root #eb-start-karte { padding: 0; overflow: hidden; }
  .eb-status { padding: .85rem .95rem .95rem; display: flex; flex-direction: column; gap: .6rem; }
  .eb-titel { font-size: var(--schrift-l); font-weight: 800; letter-spacing: .02em; text-transform: uppercase; }
  .eb-stichwort { font-size: var(--schrift-m); color: var(--ink2); margin-top: -.35rem; }
  .eb-zeiten { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }
  .eb-zeiten > div { display: flex; flex-direction: column; align-items: center; gap: .1rem; padding: .55rem .3rem; text-align: center; }
  .eb-zeiten > div + div { border-left: 1px solid var(--line); }
  .eb-zeiten small { font-size: var(--schrift-xs); color: var(--muted); }
  .eb-zeiten b { font-size: var(--schrift-xl); font-variant-numeric: tabular-nums; letter-spacing: .02em; }
  .eb-zeiten span { font-size: var(--schrift-xs); color: var(--muted); }
  .eb-knoepfe { display: flex; gap: .5rem; flex-wrap: wrap; }
  .eb-knoepfe .knopf { flex: 1 1 9rem; min-height: 3rem !important; font-size: var(--schrift-m) !important; }

  /* ------------------------------------------------------------ Einsatz-Seite: zwei Spalten ab iPad hochkant (744 px), auf dem Handy eine */
  :root #einsatz .ez-saeule { display: contents; }
  :root #einsatz .ez-saeule > * { width: 100%; max-width: 62rem; margin-left: auto; margin-right: auto; box-sizing: border-box; }
  @media (min-width: 744px) {
    :root #einsatz { --rand-l: max(calc(.9rem + var(--sicher-links)), calc((100vw - 78rem) / 2)); --rand-r: max(calc(.9rem + var(--sicher-rechts)), calc((100vw - 78rem) / 2));
      display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr); gap: .8rem 1rem; align-items: start; }
    :root #einsatz > .ez-kopf { grid-column: 1 / -1; }
    :root #einsatz > .ez-saeule { display: flex; flex-direction: column; gap: .8rem; width: auto; max-width: none; margin: 0; min-width: 0; }
    :root #einsatz .ez-saeule > * { max-width: none; }
  }

  /* ------------------------------------------------------------ Stoff-Übersicht: ab iPad hochkant zwei Spalten (Flächen ungeteilt) */
  @media (min-width: 744px) {
    :root #stoffansicht > .ez-stoff-inhalt.uebersicht { display: block !important; columns: 2; column-gap: 1rem; max-width: 78rem; }
    :root #stoffansicht > .ez-stoff-inhalt.uebersicht > *, :root #stoffansicht > .ez-stoff-inhalt.uebersicht > :is(.ez-ue-hinweise, .ez-ue-weitere) > *, :root #stoffansicht > .ez-stoff-inhalt.uebersicht > .ez-ue-weitere > :is(.ez-ue-a, .ez-ue-b) > * { break-inside: avoid; margin: 0 0 .8rem; }
  }

  /* ------------------------------------------------------------ Startseite: rote Leiste mit Uhr und Suche, Hauptmenü in Gruppen */
  :root .st-held { position: relative; z-index: 26; background: var(--bar); color: #fff; border-bottom: 0; box-shadow: var(--balken); }
  /* mit Seitenleiste steht das Logo groß in der Ecke über ihr; so bleibt der Kopf niedrig und verdeckt nie einen Reiter */
  @media screen and (min-width: 1100px) and (min-height: 640px) { :root.mit-nav .st-logo { position: absolute; left: -75px; top: calc(50% + var(--frei-oben, 0px) / 2); height: 112px; transform: translateY(-50%); } }
  :root #startseite h1 { color: #fff; }
  :root .st-ueber { color: rgba(255, 255, 255, .72); } :root .st-te { color: rgba(255, 255, 255, .9); }
  :root .st-uhr b { color: #fff; } :root .st-uhr span { color: rgba(255, 255, 255, .78); }
  :root .st-suche { background: #fff; border: 0; border-radius: var(--radius-m); box-shadow: 0 2px 10px rgba(0, 0, 0, .25); }
  :root .st-suche input { color: #14171a; } :root .st-suche input::placeholder { color: #6b7380; } :root .st-suche svg { color: #6b7380; }
  :root .st-suche button { background: var(--akzent-voll); border-radius: var(--radius-m); }
  :root .st-lage a, :root .st-lage span { background: rgba(255, 255, 255, .14); border-color: rgba(255, 255, 255, .25); color: #fff; border-radius: var(--radius-m); }
  :root .st-lage svg { color: #fff; }
  :root .st-lage .laeuft { background: #fff; color: var(--bar); border-color: #fff; }
  .st-menue { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; align-items: start; } .st-gruppe { margin: 0; min-width: 0; text-align: left; }
  .st-zeilen { display: grid; grid-template-columns: minmax(0, 1fr); margin: -.35rem 0; } #einstellungenansicht .st-gruppe { max-width: 48rem; }
  .st-zeile { display: grid; grid-template-columns: 44px minmax(0, 1fr) auto; gap: .75rem; align-items: center; min-height: 64px; width: 100%; box-sizing: border-box; padding: .45rem 0; border: 0; border-top: 1px solid var(--line); background: none;
    color: var(--ink); font: inherit; text-align: left; text-decoration: none; cursor: pointer; -webkit-tap-highlight-color: transparent; }
  .st-zeile:first-child { border-top: 0; } .st-zeile b { display: block; font-size: var(--schrift-m); font-weight: 600; line-height: 1.3; } .st-zeile small, .st-zeile em { display: block; font-size: var(--schrift-s); font-style: normal; line-height: 1.35; color: var(--ink2); }
  .st-zeile em:empty { display: none; } .st-zeile em small { display: inline; } .st-zeile em b { display: inline; font-size: inherit; color: var(--ink); } .st-zeile em .krit { color: var(--crit); font-weight: 600; } .st-zeile em .warn { color: var(--warn); font-weight: 600; } .st-zeile em .gut { color: var(--good); font-weight: 600; }
  .st-zeile .sym { width: 44px; height: 44px; display: grid; place-items: center; border-radius: var(--radius-m); background: var(--surface2); color: var(--ink2); } .st-zeile .sym svg { width: 1.6rem; height: 1.6rem; } .st-zeile:hover .sym { background: var(--surface3); }
  .st-zeile .pfeil { display: grid; color: var(--muted); } .st-zeile .pfeil svg { width: 1.3rem; height: 1.3rem; } .st-zeile select { font: inherit; font-size: 16px; min-height: 44px; max-width: 11rem; padding: 0 .5rem; border: 1px solid var(--rand-stark); border-radius: var(--radius-m); background: var(--eingabe); color: var(--ink); }
  /* Anfahrt: erste Phase des Einsatzes – als einzige Zeile farbig (Blau = Bedienung) */
  .st-anfahrt .sym, .st-anfahrt:hover .sym { background: var(--akzent-voll); color: #fff; }
  @media (min-width: 744px) { .st-menue { grid-template-columns: repeat(2, minmax(0, 1fr)); } .st-gruppe.breit { grid-column: 1 / -1; } .st-gruppe.breit .st-zeilen { grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 2rem; } .st-gruppe.breit .st-zeile:nth-child(2) { border-top: 0; } }
  @media (min-width: 1100px) { .st-menue { grid-template-columns: repeat(3, minmax(0, 1fr)); } .st-gruppe.breit { grid-column: auto; } .st-gruppe.breit .st-zeilen { grid-template-columns: minmax(0, 1fr); } .st-gruppe.breit .st-zeile:nth-child(2) { border-top: 1px solid var(--line); } }
  @media (max-width: 340px) {
    :root .aw-te { display: none; } :root .eb-schnell button { padding-inline: .4rem; } :root .nv-knoepfe button { font-size: var(--schrift-xs); padding-inline: 0; letter-spacing: -.03em; }
    :root .ez-aegl td { font-size: var(--schrift-xs); padding-inline: 0; } :root .ez-aegl td:first-child b { padding-inline: .15rem; } :root .ez-dateiliste small { hyphens: auto; -webkit-hyphens: auto; overflow-wrap: anywhere; } }

  /* ------------------------------------------------------------ Anwesenheit: dieselbe rote Leiste */
  :root .aw-kopf { background: var(--bar); color: #fff; box-shadow: var(--balken); }
  :root .aw-titel h1 { color: #fff; } :root .aw-titel div { color: rgba(255, 255, 255, .8); }
  /* Knöpfe der Leiste 44 px (Handschuh): dafür enger gesetzt, damit der Titel wie bisher passt und das Logo die Höhe füllt */
  @media (max-width: 640px) {
    :root .aw-kopf { gap: .3rem; }
    :root .aw-titel { margin-left: .2rem; }
    :root .aw-titel h1 { font-size: var(--schrift-l); }
  }
  @media (max-width: 400px) {
    :root .aw-kopf { gap: .25rem; }
    :root .aw-titel h1 { font-size: var(--schrift-m); }
  }
  @media (max-width: 374px) {
    :root .aw-kopf { gap: .25rem; }
    :root .gsz-ansicht .aw-kopf .knopf { min-width: 44px; padding-left: .3rem; padding-right: .3rem; }
    :root .aw-titel h1 { font-size: var(--schrift-m); }
    :root .aw-titel div { font-size: var(--schrift-xs); }
  }

  /* ------------------------------------------------------------ CSA-Monitor: rote Leiste, Kennzahlen als weiße Schilder (Farbe der Zahl bleibt) */
  :root .kopfleiste { background: var(--bar); color: #fff; box-shadow: 0 1px 0 rgba(0, 0, 0, .3); }
  :root .kopfleiste .titel h1 { color: #fff; } :root .kopfleiste .titel .unter { color: rgba(255, 255, 255, .8); }
  :root .kopfleiste .kennz { border-left-color: rgba(255, 255, 255, .28); gap: .5rem; }
  :root .kopfleiste .bereit, :root .kopfleiste .kpi { background: #fff; color: #14171a; border: 0; border-radius: var(--radius-m); padding: .3rem .75rem; }
  :root .kopfleiste .bereit span, :root .kopfleiste .kpi span, :root .kopfleiste .bereit b small { color: #4b535c; }
  :root .kopfleiste .bereit b { color: #14171a; }
  :root .kopfleiste .kpi b { filter: saturate(1.2) brightness(.85); }
  :root .kopfleiste .ring .spur { stroke: #e3e6ea; }
  :root .kopfleiste .uhr b { color: #fff; } :root .kopfleiste .uhr span { color: rgba(255, 255, 255, .8); }
  :root .kopfleiste .knopf { background: transparent !important; border: 1px solid rgba(255, 255, 255, .4) !important; color: #fff !important; box-shadow: none !important; }
  :root .kopfleiste img.logo-hell:not(.x):not(.y) { display: none !important; }
  :root .kopfleiste img.logo-dunkel:not(.x):not(.y) { display: block !important; }

  /* ============================================================ Leitstand (2.8.0): Farbrollen, ruhige Köpfe, ein Auswahlstil */
  /* Blau = Bedienung: Hauptaktionen, Suche, Auswahl, aktiver Reiter. Rot bleibt Titelleiste und Gefahr. */
  :root .ez .knopf.los, :root .gsz-ansicht .knopf.los, :root .knopf.primaer { background: var(--akzent-voll) !important; border-color: var(--akzent-voll) !important; color: #fff !important; }
  :root .ez .knopf.los:hover, :root .gsz-ansicht .knopf.los:hover, :root .knopf.primaer:hover { background: var(--akzent-voll-hover) !important; border-color: var(--akzent-voll-hover) !important; }
  :root .ez-los { background: var(--akzent-voll); }
  :root .ez-suchfeld { border-color: var(--rand-stark); background: var(--eingabe); }
  :root .ez-suchfeld:focus-within { border-color: var(--akzent); box-shadow: 0 0 0 3px var(--akzent-t); }
  :root .ez-un[aria-pressed="true"] { background: var(--akzent-voll); border-color: var(--akzent-voll); color: #fff; }
  :root .ez-import-knopf .sym { background: var(--surface2); color: var(--ink2); }
  :root .ez-treffer a { border-left: 1px solid var(--line); }
  /* Kategorien bekommen Symbole und Wörter, keine Farben: Unterlagen, Startkarten, Schnellzugriff, Erste Hilfe/Dekon */
  :root #ez-ordner .ez-ok .sym { background: var(--surface2) !important; color: var(--ink2) !important; box-shadow: inset 0 0 0 1px var(--line); }
  :root #ez-ordner .ez-ok .sym svg { color: var(--ink2) !important; }
  :root .ez .knopf.lg-zur-anfahrt, :root .ez-bereich > h2 .knopf.lg-zur-anfahrt { background: var(--akzent-voll); border-color: var(--akzent-voll); color: #fff; }
  :root .ez .knopf.lg-zur-anfahrt:hover { background: var(--akzent-voll-hover); border-color: var(--akzent-voll-hover); }
  :root .ez-eh h3 svg { color: var(--ink2); }
  /* Abschnittsköpfe: Satzschreibung, halbfett, Text 1 – keine gesperrten Großbuchstaben, keine getönte Kopffläche */
  :root .ez h2, :root .gsz-ansicht h2 { text-transform: none; letter-spacing: 0; font-weight: 600; }
  :root .ez-karte > h2:first-child { font-size: var(--schrift-m); color: var(--ink); background: var(--surface); line-height: 1.35; min-height: 44px; box-sizing: border-box;
    padding-top: .7rem; padding-bottom: .65rem; }
  :root .ez-bereich > h2 { font-size: var(--schrift-s); color: var(--ink2); }
  :root .eb-titel { font-weight: 700; letter-spacing: 0; text-transform: none; }
  :root .eb-status:not(.laeuft) .eb-titel { letter-spacing: 0; font-weight: 600; }
  /* Mindestschrift 13 px */
  :root .ez-klein, :root .lg-klein, :root .ez-gepr, :root .ez-ungeprueft, :root .st-ueber, :root .eb-zeiten small, :root .eb-zeiten span,
  :root .ez-chip, :root .ez-hinweis, :root .ms-hinweis, :root .ez-dateien small, :root .ez-geraete .zeile { font-size: var(--schrift-s); }
  /* Ein Auswahlstil für Segmente und Filter: Blau gefüllt, sonst still; kein Lila, keine Pillen */
  :root .lg-seg button[aria-checked="true"], :root .lg-seg button.an { background: var(--akzent-voll); border-color: var(--akzent-voll); color: #fff; }
  :root .lg-seg button, :root .ez-filter button, :root .ez-anordnung button, :root .aw-filter button, :root .ms-seg button { border-radius: var(--radius-m); font-weight: 600; }
  :root .ez-filter button:not(.an), :root .lg-seg button:not([aria-checked="true"]):not(.an) { background: var(--surface2); border-color: var(--rand); color: var(--ink2); }
  /* Eingabefelder: ein Stil (eingelassene Fläche, Rand ≥ 3:1) */
  :root .eb-feld input, :root .eb-feld select, :root .eb-feld textarea, :root .ms-feld input, :root .ez-formular input, :root .ez-formular select, :root .ez-formular textarea {
    background: var(--eingabe); border-color: var(--rand-stark); }
  /* Fokus deutlich sichtbar (WCAG 2.4.7) */
  :root .gsz-ansicht :is(a, button, input, select, textarea, summary):focus-visible { outline: 3px solid var(--akzent); outline-offset: 2px; }
  :root .ez > .ez-kopf :is(a, button):focus-visible { outline-color: #fff; }
  /* Ziffern in Tabellenbreite für Werte, Zeiten und Abstände */
  :root .ez-kw b, :root .lg-abstand b, :root .eb-zeiten b, :root .ez-tabelle td, :root .ms-werte dd { font-variant-numeric: tabular-nums; }
  /* Titelleiste mit „Zurück“ und „Menü“ bleibt beim Scrollen oben – in allen Ansichten */
  :root .ez > .ez-kopf, :root .kopfleiste { position: sticky; top: 0; z-index: 30; }
  :root .aw-kopf { position: sticky; top: var(--frei-oben, 0px); z-index: 30; }
  :root .ez-ordnen-leiste { top: calc(var(--kopf-hoehe, 0px) + .4rem); }
  html { scroll-padding-top: calc(var(--kopf-hoehe, 0px) + .5rem); }
  /* Satzschreibung statt gesperrter Großbuchstaben (Ausnahmen: GHS-Signalwort, Einheiten im Band an den Geräten) */
  :root .ez-ausbr .ueber, :root .ez-kw > div:not(.ez-ausbr) > span, :root .ez-aegl .kopfzeile > span, :root .ez-db h3, :root details.ez-mehr .inhalt b,
  :root .st-ueber, :root .st-neu h2, :root .st-zuletzt h2, :root .lg-ergaenzend, :root .karte > h2, :root .liste h3, :root .pg-kopf h3 {
    text-transform: none; letter-spacing: 0; }
  :root .ez-kw > div:not(.ez-ausbr) > span, :root .ez-aegl .kopfzeile > span, :root .ez-ausbr .ueber { font-size: var(--schrift-xs); }
  :root .lg-ergaenzend, :root .ez-db h3, :root .st-neu h2, :root .st-zuletzt h2 { font-size: var(--schrift-s); font-weight: 600; }
  :root .st-ueber { font-size: var(--schrift-xs); font-weight: 600; color: var(--bar-ink2); }
  /* Kennzahl-Kacheln (Abstände): Fläche 2 ohne bunte Kante – die Bedeutung trägt ein Farbfeld vor der Bezeichnung */
  :root .lg-abstand { border-radius: var(--radius-m); background: var(--surface2); box-shadow: inset 0 0 0 1px var(--line); padding: .7rem .8rem; }
  :root .lg-abstand b { font-size: var(--schrift-2xl); font-weight: 700; line-height: 1.1; }
  /* Handschuh: Zeilenhöhe 1,25 statt 1,1 – sonst überdeckten sich die umbrochenen Zeilen der ERG-Kachel „Tag … · Nacht …“ (die Schrift
     ragt bei 1,1 über ihre Zeile hinaus) */
  :root.gross .lg-abstand b { line-height: 1.25; }
  :root .lg-abstand > span:first-of-type::before { content: ""; display: inline-block; width: .75rem; height: .75rem; border-radius: 2px; background: var(--c, var(--akzent));
    margin-right: .4rem; vertical-align: -.05rem; box-shadow: 0 0 0 1px rgba(0, 0, 0, .25); }
  :root .lg-abstand span { font-size: var(--schrift-s); overflow-wrap: anywhere; -webkit-hyphens: auto; hyphens: auto; }
  /* Kennzahlen schmal (2.18.0): nur Schriften, die auf den Geräten schon vorhanden sind */
  :root { --zahl: "Avenir Next Condensed", "Arial Narrow", "Roboto Condensed", system-ui, sans-serif; }
  :root :is(.lt-zeit, .lt-werte dd, .mw-kanal .wert, .mw-felder input, .gsz-ziffern button, .fu-trupp .zeit, .lg-abstand b, .st-uhr b, #lt-sperre .dauer, #lt-sperre .abstand, .lt-tafel) { font-family: var(--zahl); font-variant-numeric: tabular-nums; }
  /* Bewegung: Zustandswechsel 180 ms, Druck sofort und ohne Größenänderung; CSA-Monitor bleibt */
  :root body:not([data-ansicht="monitor"]) :is(.knopf, button, summary, .st-zeile, #gsz-nav a, .ms-lage) { transition: background-color .18s ease-out, border-color .18s ease-out, color .18s ease-out; }
  :root body:not([data-ansicht="monitor"]) :is(.knopf, button, summary, .st-zeile, #gsz-nav a, .ms-lage):active:not(:disabled) { filter: brightness(.82); transition-duration: 0s; }
  @media (prefers-reduced-motion: reduce) { :root *, :root *::before, :root *::after { transition-duration: 0s !important; scroll-behavior: auto !important; } }
  `;
  // Safari wertet :active nur mit Touch-Empfänger aus (Druckreaktion)
  document.addEventListener('touchstart', () => {}, { passive: true });
  // WCAG 2.2 · 2.4.11 (Fokus nicht verdeckt): Ein Element, das den Tastaturfokus bekommt, wird unter feststehenden Leisten
  // hervorgeholt – Reiterleiste der Stoffseite unten, Leiste der Anwesenheit unten, Anordnen-Leiste oben
  const LEISTEN = '#gsz-nav, .gsz-fuss, .ez-leiste, .aw-leiste, .ez-ordnen-leiste, main.aktiv > .ez-kopf, .aw-kopf, .kopfleiste';
  document.addEventListener('focusin', e => {
    const el = e.target;
    // nicht in Dialogen (liegen über allen Leisten) und nicht in den Leisten selbst: sonst rollte die Seite beim Sperrbildschirm
    // (Knopf unten über der Navigation) und beim Fokus zurück auf den Menüknopf im Kopf (über der Reiterleiste)
    if (!(el instanceof Element) || el === document.body || el.closest('dialog[open], ' + LEISTEN)) return;
    requestAnimationFrame(() => {
      const r = el.getBoundingClientRect();
      if (!r.height) return;
      let oben = 0, unten = innerHeight;
      for (const l of document.querySelectorAll(LEISTEN)) {
        const s = getComputedStyle(l), b = l.getBoundingClientRect();
        if (s.display === 'none' || s.visibility === 'hidden' || !b.height || !b.width || !/fixed|sticky/.test(s.position)) continue;
        if (b.width < innerWidth / 2) continue;      // Seitenleiste links (ab 1100 px, breit.js): verdeckt nichts, der Inhalt steht rechts davon
        if (b.top > innerHeight / 2) unten = Math.min(unten, b.top); else if (b.top <= 1 + parseFloat(s.top || 0) + 8) oben = Math.max(oben, b.bottom);
      }
      if (r.bottom > unten - 4) window.scrollBy(0, r.bottom - unten + 12);
      else if (r.top < oben + 4) window.scrollBy(0, r.top - oben - 12);
    });
  });
  // Höhe der haftenden Titelleiste der sichtbaren Ansicht → --kopf-hoehe (Abstand für weitere haftende Leisten und Sprungziele)
  const kopf = () => [...document.querySelectorAll('main.gsz-ansicht.aktiv > .ez-kopf, .aw-kopf, .kopfleiste')].find(x => x.offsetParent !== null);
  const kopfMessen = () => {
    const k = kopf();
    const h = k ? Math.round((parseFloat(getComputedStyle(k).top) || 0) + k.offsetHeight) : 0;
    document.documentElement.style.setProperty('--kopf-hoehe', h + 'px');
  };
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(kopfMessen) : null;
  let beobachtet = null;
  // den sichtbaren Kopf beobachten – der erste Treffer im Dokument ist eine verborgene .kopfleiste
  const kopfBeobachten = () => { kopfMessen(); const k = kopf();
    if (ro && k && k !== beobachtet) { if (beobachtet) ro.unobserve(beobachtet); ro.observe(k); beobachtet = k; } };
  addEventListener('hashchange', () => setTimeout(kopfBeobachten, 50));
  addEventListener('resize', kopfMessen);
  // Ansichtswechsel, oder der beobachtete Kopf wurde neu gebaut (Tagebuch beim Einsatzbeginn: darunter Uhr und Wind, also höher)
  new MutationObserver(l => { if (l.some(m => m.type === 'attributes') || (beobachtet && !beobachtet.isConnected)) kopfBeobachten(); })
    .observe(document.body, { attributes: true, attributeFilter: ['data-ansicht'], childList: true, subtree: true });
  setTimeout(kopfBeobachten, 300);
  const st = document.createElement('style');
  st.id = 'gsz-aussehen';
  st.textContent = css;
  document.head.appendChild(st);
})();
