// Laptop-Layout (ab 2.17.0): Regeln, die erst ab 1100 px Breite gelten – Seitenrand bis auf einen schmalen Rest
// ausnutzen, Abschnitte in Spalten nebeneinander, Reiterleiste links statt unten. Unter 1100 px ändert dieses Modul
// nichts, Handy und Tablet hochkant bleiben wie bisher. Alle Blöcke gelten nur am Bildschirm (screen): Beim Drucken mit
// Verkleinerung wäre die Seite sonst „breiter“ als 1100 px, und Seitenleiste bzw. Spalten landeten auf dem Papier.
// Wird als letztes Stil-Skript nach aussehen.js geladen (siehe web-bauen.js/seite-bauen.js): Regeln ohne :root davor
// liegen damit über den Grundstilen der Ansichten, aber :root-Regeln aus aussehen.js gewinnen weiter (Spezifität) –
// wo eine :root-Regel überschrieben wird, steht hier dieselbe Spezifität.
// Aufgabe 2: Grundgerüst – volle Breite mit 24 px Seitenrand, Kopfleisten über die volle Breite, Reiterleiste der
// Stoffseite als Seitenleiste links. Die Spalten je Seite folgen in den nächsten Aufgaben.
// Aufgabe 3: Hauptmenü in Spalten (Schnellzugriff 11 in einer Reihe oder 6 + 5, „Was ist neu“ und „Zuletzt“ nebeneinander).
// Aufgabe 4: Einsatz-Seite in drei Säulen (Suche und Einsatz · Lage und Wind · Unterlagen), Stoff-Übersicht ab 1320 px in drei
// Spalten (Kennzeichnung + Kennwerte · Absperren · Weitere), AEGL als eigenes Panel.
// Aufgabe 5: Stoff-Unterseiten – PSA im Spaltenfluss, Beständigkeit und Datenblatt mit Spalten im Panel, EH/Dekon
// nebeneinander, Absperren mit Wind und Messen links neben der Karte.
// Aufgabe 6: eigenes Sicherheitsdatenblatt wie die Stoffseite (:is(#stoffansicht, #sdbansicht)), Ordner mit Dateien als Raster,
// Gerätekacheln so viele je Reihe, wie hinpassen, Gerät mit Bild/Angaben neben der Spaltenwahl (sonst einspaltig mittig) und
// der Tabelle darunter, Gerät anlegen in zwei Spalten in Lesereihenfolge (Angaben und Foto | Bildanzeige, darunter Liste |
// Werkstoff, Speichern).
// Aufgabe 7: Messen, Probenahme, Einsatz-Doku – Übersichten (Messen, Messprotokoll, Simultantest-Sets, Probenahme) im Spaltenfluss,
// Arbeitsseiten (unbekannter Stoff, Röhrchen, Brand, bekannter Stoff, Anleitung einer Probe, laufender Einsatz) als Raster mit festen
// Plätzen, Material und Schritte einer Probe in Spalten. Korrekturrunde 1: Lagekarte wie „Absperren“ der Stoffseite, Einsatzbericht
// als Papier in A4-Breite mittig, Röhrchenkarte beim bekannten Stoff in festen Spalten, Doku ohne Einsatz zweispaltig, eine Regel
// für den Schattenausgleich im Spaltenfluss (auch PSA).
// Aufgabe 8: Übungsanwesenheit – „Übung“ in Spalten, Personen als Raster; Datenblatt importieren als Formular von 48rem mittig;
// Fenster und Ebenen (Claude, Bildanzeige bzw. Dateiansicht, „Was ist neu“, Hinweise unten) mittig, höchstens 70 % breit, Text
// höchstens 48rem je Zeile. Korrekturrunde 1: Hinweise unten über Anfahrt und CSA-Monitor unverändert, Bildanzeige so breit wie das
// Bild, Original des eigenen Datenblatts als Fenster, Kopfleiste der Fenster auf das Fenster gemittelt, „Übung“ ab 1800 px dreispaltig.
'use strict';
(() => {
  const css = `
  @media screen and (min-width: 1100px) {
    /* ---------------------------------------------------------- Seitenrand 24 px statt „höchstens 62rem, mittig“
       --seitenleiste: Breite der Reiterleiste links (88 px, auf dem iPad quer plus Geräterand)
       --karte-innen: waagrechter Innenabstand eines Panels zusammen (.ez-karte in einsatz.js: padding .8rem .9rem → 2 × .9rem),
       für Fenster, deren Text genau 48rem breit sein soll
       Ausgenommen: Anfahrt (#anfahrtansicht, eigenes Layout, bleibt unverändert) und Claude ohne Mac (#claudeansicht,
       gilt als Fenster – siehe unten). */
    :root { --seitenleiste: calc(88px + var(--sicher-links, 0px)); --karte-innen: 1.8rem; }
    .ez:not(#anfahrtansicht):not(#claudeansicht), :root #einsatz { --rand-l: calc(24px + var(--sicher-links)); --rand-r: calc(24px + var(--sicher-rechts)); }
    .ez:not(#anfahrtansicht):not(#claudeansicht) > :not(.ez-kopf):not(.ez-leiste) { max-width: none; }
    :root :is(#stoffansicht, #sdbansicht) > .ez-stoff-inhalt.uebersicht { max-width: none; }
    /* Kopfleiste: über die volle Breite (Ränder wie bisher über --rand-l/-r), Inhalt 24 px vom Rand statt auf 62rem gemittelt.
       Ansichten als Fenster (Aufgabe 8, Korrekturrunde 1: Dateiansicht, Original des eigenen Datenblatts) setzen --fenster – dann
       stehen Knöpfe und Titel wie bei Claude auf die Fensterbreite gemittelt; ohne --fenster (100 %) bleibt es beim Rand. */
    .ez:not(#anfahrtansicht):not(#claudeansicht) > .ez-kopf { padding-left: max(var(--rand-l), calc((100% - var(--fenster, 100%)) / 2 + var(--rand-l)));
      padding-right: max(var(--rand-r), calc((100% - var(--fenster, 100%)) / 2 + var(--rand-r))); }
    /* Claude ohne Mac als Fenster: mittig, höchstens 70 % der Breite; Text höchstens 48rem je Zeile (Aufgabe 8, vorher 62rem) –
       das Fenster ist 48rem plus Innenabstand der Panels (--karte-innen) breit. Titel und Knöpfe der Kopfleiste auf dieselbe
       Breite gemittelt wie in einsatz.js */
    #claudeansicht { --fenster: min(calc(48rem + var(--karte-innen)), 70vw); }
    #claudeansicht > :not(.ez-kopf):not(.ez-leiste) { max-width: var(--fenster); }
    #claudeansicht > .ez-kopf { padding-left: max(var(--rand-l), calc((100% - var(--fenster)) / 2 + var(--rand-l)));
      padding-right: max(var(--rand-r), calc((100% - var(--fenster)) / 2 + var(--rand-r))); }

    /* ---------------------------------------------------------- Reiterleiste der Stoffseite als Seitenleiste links
       unter der Kopfleiste (--kopf-h setzt einsatz.js) bis zum unteren Rand; Reiter untereinander, Markierung links */
    .ez.mit-leiste { padding-left: calc(var(--seitenleiste) + var(--rand-l)); padding-bottom: calc(1.4rem + var(--sicher-unten)); }
    .ez.mit-leiste > .ez-kopf { margin-left: calc(-1 * (var(--seitenleiste) + var(--rand-l))); }
    :root .ez-leiste { top: var(--kopf-h, 4rem); bottom: 0; left: 0; right: auto; width: var(--seitenleiste); box-sizing: border-box;
      display: flex; flex-direction: column; justify-content: flex-start; gap: .15rem; overflow-y: auto; overscroll-behavior: contain;
      padding: .5rem 0 calc(.5rem + var(--sicher-unten)) var(--sicher-links);
      border-top: 0; border-right: 1px solid var(--line); box-shadow: 2px 0 10px rgba(0, 0, 0, .18); }
    :root .ez-leiste a { flex: none; min-height: 4rem; border-top: 0; border-left: 3px solid transparent; padding: .55rem .3rem .55rem calc(.3rem - 3px); }
    :root .ez-leiste a.an { border-left-color: var(--akzent); }
    :root .ez-leiste a span { font-size: .8rem; }
    /* Fokusrahmen nach innen: Die Leiste scrollt in sich (overflow-y) und schnitte einen äußeren Rahmen links und rechts ab */
    :root .ez-leiste a:focus-visible { outline-offset: -3px; }
    /* Handschuh: größere Reiter (Symbol und Abstände aus einsatz.js), Schrift etwas größer, Leiste bleibt 88 px breit */
    :root.gross .ez-leiste a { min-height: 5rem; }
    :root.gross .ez-leiste a span { font-size: .86rem; }

    /* ---------------------------------------------------------- Startseite und Übungen: ohne 46/60rem-Grenze */
    .st-held { padding-left: calc(24px + var(--sicher-links)); padding-right: calc(24px + var(--sicher-rechts)); }
    .st-held-innen, .st-inhalt { width: 100%; }
    .st-inhalt { padding-left: calc(24px + var(--sicher-links)); padding-right: calc(24px + var(--sicher-rechts)); }
    #uebungen { align-items: stretch; padding-left: calc(24px + var(--sicher-links)); padding-right: calc(24px + var(--sicher-rechts)); }
    :root .ue-kopf { width: auto; margin-left: calc(-24px - var(--sicher-links)); margin-right: calc(-24px - var(--sicher-rechts));
      padding-left: calc(24px + var(--sicher-links)); padding-right: calc(24px + var(--sicher-rechts)); }
    #uebungen .st-kacheln { width: 100%; }
    #uebungen .st-fuss { max-width: none; }

    /* ---------------------------------------------------------- Hauptmenü in Spalten (Aufgabe 3)
       Suche (in der Kopfleiste) und Fußzeile über die volle Breite, „Einsatz“/„Übungen“ nebeneinander (2 Spalten wie bisher),
       darunter der Schnellzugriff, darunter „Was ist neu“ und „Zuletzt geöffnet“ nebeneinander; die Fußzeile bleibt unten.
       Ist nur einer der beiden Abschnitte sichtbar, nimmt er die ganze Breite. Raster statt Flex – die Reihenfolge im Markup
       bleibt, nur die Anordnung ändert sich. */
    .st-inhalt { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); grid-template-rows: auto auto auto 1fr;
      align-items: start; column-gap: 1.2rem; }
    .st-inhalt > * { grid-column: 1 / -1; min-width: 0; }
    .st-inhalt > .st-neu { grid-column: 1; grid-row: 3; }
    .st-inhalt > .st-zuletzt { grid-column: 2; grid-row: 3; }
    .st-inhalt > .st-neu[hidden] + .st-zuletzt, .st-inhalt > .st-neu:has(+ .st-zuletzt[hidden]) { grid-column: 1 / -1; }
    #startseite .st-fuss { grid-row: 4; align-self: end; margin-top: 0; }
    /* Schnellzugriff (11 Module) ohne Lücke: zwei Reihen 6 + 5, beide bis zum rechten Rand – Raster mit 30 Spuren, die
       ersten sechs Module über je 5, die übrigen fünf über je 6 Spuren. Ab 1464 px Fensterbreite (Abschnitt 88,5rem =
       11 × 7,5rem + 10 Lücken à .6rem; das Hauptmenü hat keine Seitenleiste, Abschnitt = Fenster − 2 × 24 px) alle 11 in
       einer Reihe. Bewusst Fensterbreite statt Container-Abfrage: WebKit malte das Raster bei @container teils noch mit
       der alten Spaltenzahl. Der Handschuh-Modus vergrößert die Schrift auf dem Hauptmenü nicht (oberflaeche.js). */
    .st-module { grid-template-columns: repeat(30, minmax(0, 1fr)); }
    .st-module > .st-modul { grid-column: span 5; }
    .st-module > .st-modul:nth-child(n+7) { grid-column: span 6; }
    @media screen and (min-width: 1464px) {
      .st-module { grid-template-columns: repeat(11, minmax(0, 1fr)); }
      .st-module > .st-modul, .st-module > .st-modul:nth-child(n+7) { grid-column: auto; }
    }

    /* ---------------------------------------------------------- Einsatz-Seite (Aufgabe 4)
       Raster aus Säulen von mindestens 26rem. Unter 1360 px passen nur zwei: links Suche, Einsatz und Lage, rechts
       Unterlagen (wie bisher, nur gleich breit). Ab 1360 px drei Säulen: Stoff suchen und Einsatz · Lage und Wind ·
       Unterlagen. Dafür löst sich die linke Säule auf (display: contents) und „Lage“ (#lg-start) bekommt die mittlere
       Spalte. Die drei Spalten stehen dort fest (repeat(3, …)), nicht über auto-fit: im Handschuh-Modus ist 1rem 1,2-mal
       so groß, auto-fit ergäbe nur zwei Spuren, und die dritte Säule landete in einer unbemessenen Zusatzspalte.
       Zeilen: Kopf · Suche · 1fr – „Lage“ und „Unterlagen“ reichen über beide Zeilen; ist eine davon höher als Suche und
       Einsatz zusammen, wächst nur die letzte (flexible) Zeile, und zwischen Suche und Einsatz bleibt keine Lücke.
       Jede Säule höchstens 48rem (minmax(0, 48rem) füllt bis dahin die Breite gleichmäßig). Ab rund 2380 px gibt es keinen
       vierten Block – die Säulen stehen dann mittig: links und rechts je eine leere 1fr-Spur, die bis dahin 0 breit ist.
       Damit deren Spaltenabstand (1rem) den Rand nicht verbreitert, ist der Innenabstand der Seite um 1rem kleiner; die
       Kopfleiste reicht über alle Spuren und gleicht das mit ihrem Außenabstand aus (weiter über die volle Breite,
       Titel 24 px vom Rand). Nicht über justify-content: center – dann schrumpfte auch die Kopfleiste auf die Säulen. */
    :root #einsatz { grid-template-columns: repeat(auto-fit, minmax(min(100%, 26rem), 1fr)); }
    @media screen and (min-width: 1360px) {
      :root #einsatz { grid-template-columns: minmax(0, 1fr) repeat(3, minmax(0, 48rem)) minmax(0, 1fr); grid-template-rows: auto auto 1fr;
        padding-left: calc(var(--rand-l) - 1rem); padding-right: calc(var(--rand-r) - 1rem); }
      :root #einsatz > .ez-kopf { margin-left: calc(1rem - var(--rand-l)); margin-right: calc(1rem - var(--rand-r)); }
      :root #einsatz > .ez-links { display: contents; }
      :root #einsatz > .ez-links > * { grid-column: 2; }
      :root #einsatz > .ez-links > #lg-start { grid-column: 3; grid-row: 2 / span 2; }
      :root #einsatz > .ez-rechts { grid-column: 4; grid-row: 2 / span 2; }
    }

    /* ---------------------------------------------------------- Stoff-Übersicht (Aufgabe 4)
       Ab 1320 px Raster mit festen Gruppen statt Mehrspaltensatz (columns): Das Panel „Absperren · Wind“ ist in einer
       schmalen Spalte sehr hoch und steht im Markup an zweiter Stelle – im Mehrspaltensatz endete die erste Spalte deshalb
       entweder nach der Kennzeichnung (fast leer) oder erst nach „Absperren“, und die letzte blieb kurz. Jetzt:
         Spalte 1: Kennzeichnung, darunter Kennwerte · Spalte 2: Absperren · Wind · Spalte 3: alles Weitere
       (AEGL, Löschmittel, H-Sätze, Gefahrgut, Bestandteile, Quelle – Hülle .ez-ue-weitere); Hinweise (offline, Anmerkung)
       über die volle Breite oben. Auch auf dem Monitor drei Spalten (je rund 36rem): eine vierte müsste „Weitere“ im
       Mehrspaltensatz teilen, und den gleicht WebKit mit ungeteilten Panels nicht aus (Panel-Reste in der Nachbarspalte).
       Zeilen: Hinweise · Kennzeichnung · 1fr – „Absperren“ und „Weitere“ reichen über die beiden unteren; ist eine davon
       höher als Kennzeichnung und Kennwerte zusammen, wächst nur die letzte (flexible) Zeile, unter der Kennzeichnung
       bleibt keine Lücke.
       1100–1319 px (iPad quer): drei Spalten wären schmaler als 24rem – dort bleibt der zweispaltige Satz aus aussehen.js
       (Hüllen ohne Box, Reihenfolge wie auf dem Tablet).
       AEGL steht ab 1100 px als eigenes Panel nach den Kennwerten; die Tabelle in den Kennwerten entfällt (Handy und Tablet
       unverändert). */
    @media screen and (min-width: 1320px) {
      :root :is(#stoffansicht, #sdbansicht) > .ez-stoff-inhalt.uebersicht { display: grid !important; columns: auto; grid-template-columns: repeat(3, minmax(0, 1fr));
        grid-template-rows: auto auto 1fr; column-gap: 1rem; row-gap: 0; align-items: start; }
      :is(#stoffansicht, #sdbansicht) > .ez-stoff-inhalt.uebersicht > * { min-width: 0; }
      :is(#stoffansicht, #sdbansicht) > .ez-stoff-inhalt.uebersicht > .ez-ue-hinweise { display: block; grid-column: 1 / -1; grid-row: 1; }
      :is(#stoffansicht, #sdbansicht) > .ez-stoff-inhalt.uebersicht > .ez-kennz-karte { grid-column: 1; grid-row: 2; }
      :is(#stoffansicht, #sdbansicht) > .ez-stoff-inhalt.uebersicht > .ez-kw-karte { grid-column: 1; grid-row: 3; }
      :is(#stoffansicht, #sdbansicht) > .ez-stoff-inhalt.uebersicht > #lg-karte { grid-column: 2; grid-row: 2 / span 2; }
      :is(#stoffansicht, #sdbansicht) > .ez-stoff-inhalt.uebersicht > .ez-ue-weitere { display: block; grid-column: 3; grid-row: 2 / span 2; }
      :is(#stoffansicht, #sdbansicht) > .ez-stoff-inhalt.uebersicht > .ez-ue-weitere > :is(.ez-ue-a, .ez-ue-b) { display: block; }
    }
    /* Sehr breit (ab 2472 px wären drei Spalten breiter als 48rem): eine vierte Spalte statt gestreckter – „Weitere“ teilt sich
       in AEGL + Löschmittel (Spalte 3) und H-Sätze, Gefahrgut, Bestandteile, Quelle (Spalte 4). Spalten höchstens 48rem;
       wäre auch das zu wenig (ab rund 3260 px), steht das Raster mittig. */
    @media screen and (min-width: 2472px) {
      :root :is(#stoffansicht, #sdbansicht) > .ez-stoff-inhalt.uebersicht { grid-template-columns: repeat(4, minmax(0, 48rem)); justify-content: center; }
      :is(#stoffansicht, #sdbansicht) > .ez-stoff-inhalt.uebersicht > .ez-ue-weitere { display: contents; }
      :is(#stoffansicht, #sdbansicht) > .ez-stoff-inhalt.uebersicht > .ez-ue-weitere > .ez-ue-a { grid-column: 3; grid-row: 2 / span 2; min-width: 0; }
      :is(#stoffansicht, #sdbansicht) > .ez-stoff-inhalt.uebersicht > .ez-ue-weitere > .ez-ue-b { grid-column: 4; grid-row: 2 / span 2; min-width: 0; }
    }
    /* Kennwerte in einer Spalte von 27–36rem: drei statt vier Werte je Zeile (Bezeichnungen wie „Aggregatzustand“ ungetrennt) */
    :is(#stoffansicht, #sdbansicht) > .ez-stoff-inhalt.uebersicht .ez-kw { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    /* Handschuh (größere Schrift): zwei Werte je Zeile – bei drei brachen Bezeichnungen mitten im Wort („Aggregatzustan|d“) */
    :root.gross :is(#stoffansicht, #sdbansicht) > .ez-stoff-inhalt.uebersicht .ez-kw { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    :is(#stoffansicht, #sdbansicht) > .ez-stoff-inhalt.uebersicht .ez-aegl-karte { display: block; }
    :is(#stoffansicht, #sdbansicht) > .ez-stoff-inhalt.uebersicht .ez-kw > .ez-aegl { display: none; }
    /* im eigenen Panel steht die Bezeichnung schon als Panel-Kopf – die kleine Zeile darüber entfällt (Einheit und Stand bleiben) */
    :is(#stoffansicht, #sdbansicht) > .ez-stoff-inhalt.uebersicht .ez-aegl-karte .kopfzeile > span { display: none; }
    :is(#stoffansicht, #sdbansicht) > .ez-stoff-inhalt.uebersicht .ez-aegl-karte .kopfzeile { justify-content: flex-end; }

    /* ---------------------------------------------------------- Stoff-Unterseiten (Aufgabe 5)
       Inhalt der Unterseite: .ez-stoff-inhalt:not(.uebersicht), unterschieden am Inhalt (:has – die Übersicht enthält mit
       „Absperren · Wind“ ebenfalls [data-lg-wind], daher :not(.uebersicht)). Der Inhalt ist im Markup per
       style-Attribut eine Flex-Spalte – wo er zum Raster wird, daher display mit !important. Nur auf der Stoffseite und dem eigenen Datenblatt (#sdbansicht, Aufgabe 6).
       Mehrspaltensatz (columns) in WebKit: Die ungeteilten Teile stehen als inline-block (volle Spaltenbreite) im Satz statt
       als Block mit break-inside: avoid. Mit Blöcken glich WebKit die Spalten nicht aus (Laptop: dritte Spalte leer, iPad quer:
       alles in der ersten Spalte) und malte nach einem Neuaufbau (Handschuh, Nachladen) anders, als es maß; ebenso mit
       column-span: all über ungeteilten Panels. Zeilen (inline-block) teilt WebKit zuverlässig.
       Spalten 22–48rem, höchstens vier; wären auch vier breiter als 48rem (ab rund 3100 px), steht der Satz mittig. */
    :is(#stoffansicht, #sdbansicht) .ez-psa-fluss { display: block; columns: 22rem 4; column-gap: 1rem; }
    :is(#stoffansicht, #sdbansicht) .ez-db { columns: 22rem 4; column-gap: 1.5rem; }
    :is(#stoffansicht, #sdbansicht) #ez-best > .ez-geraete { display: block; columns: 2; column-gap: .8rem; }
    :is(#stoffansicht, #sdbansicht) :is(.ez-psa-fluss, .ez-db, #ez-best > .ez-geraete) { max-width: calc(4 * 48rem + 4.5rem); margin-left: auto; margin-right: auto; }
    :is(#stoffansicht, #sdbansicht) :is(.ez-psa-fluss > *, .ez-db > h3, .ez-db > details:not([open]), #ez-best > .ez-geraete > li) {
      display: inline-block; width: 100%; box-sizing: border-box; vertical-align: top; }
    /* PSA: Abschnitte im Spaltenfluss (iPad quer zwei, Laptop drei, Monitor vier Spalten), spaltenweise von oben nach unten,
       Panels ungeteilt. „Auf einen Blick“ und Quelle stehen außerhalb der Hülle .ez-psa-fluss (einsatz.js, unter 1100 px ohne
       eigene Box) und damit über die volle Breite. */
    /* Abstände der Panels im PSA-Fluss: siehe „Schattenausgleich im Spaltenfluss“ (Aufgabe 7, Korrekturrunde 1) */
    /* Beständigkeit: Kopf und Filter über die volle Breite, die Geräte darunter in Spalten: zwei, ab 1360 px drei; ab 2472 px
       vier, sonst wären drei breiter als 48rem. Ein Gerät mit seinen Untergeräten ist eine Gruppe (li.ez-gruppe, einsatz.js)
       und bleibt in einer Spalte – Einrückung und Verbindungslinie der Untergeräte (einsatz.js) gelten unverändert, nur der
       Abstand nach unten kommt hinzu. Der Hinweis darunter höchstens 48rem lang. */
    :is(#stoffansicht, #sdbansicht) #ez-best > .ez-geraete > li { margin-bottom: .55rem; }
    :is(#stoffansicht, #sdbansicht) #ez-best > .ez-geraete > li.ez-kind { width: calc(100% - var(--tiefe, 1) * 1.4rem); }
    :is(#stoffansicht, #sdbansicht) #ez-best > .ez-geraete > li.ez-gruppe > .ez-geraete { display: flex; }
    :is(#stoffansicht, #sdbansicht) #ez-best > .ez-klein { max-width: 48rem; }
    @media screen and (min-width: 1360px) { :is(#stoffansicht, #sdbansicht) #ez-best > .ez-geraete { columns: 3; } }
    @media screen and (min-width: 2472px) { :is(#stoffansicht, #sdbansicht) #ez-best > .ez-geraete { columns: 4; } }
    /* Datenblatt: Suche über die volle Breite, darunter fließen die Abschnitte in Spalten; geschlossene Abschnitte ungeteilt,
       ein geöffneter langer Text darf in die nächste Spalte laufen. Die Gruppenüberschrift bleibt bei ihrem ersten Abschnitt:
       Sie reserviert unter sich eine Zeile (Polster unten, gleich viel weniger Außenabstand – sichtbar bleibt .2rem wie
       bisher), steht also nie allein am Fuß einer Spalte; der Abschnitt danach liegt darüber und bleibt antippbar. */
    :is(#stoffansicht, #sdbansicht) .ez-db > h3 { padding-bottom: 3rem; margin-bottom: calc(.2rem - 3rem); }
    /* EH/Dekon: nur zwei – lange, ungeteilte – Panels; im Spaltenfluss bliebe eine Spalte leer. Daher ein Raster: Erste Hilfe |
       Dekontamination, Quelle darunter über die volle Breite. Die Breiten folgen der Menge:
         - 1:1 (iPad quer, wenige Erste-Hilfe-Blöcke)
         - viel Erste Hilfe (ab vier Blöcken): ab 1360 px 2:1, ab 2472 px 3:2
         - keine Erste-Hilfe-Blöcke (nur „Keine Angaben …“): ab 1360 px 1:2, ab 2472 px 1:3
       Ist ein Panel breit genug (≥ 2 × 22rem), fließen seine Blöcke in zwei (Dekontamination neben kurzer Erster Hilfe: drei)
       Spalten – zusammen höchstens vier. Kopf, Hinweise, aufklappbare Teile und Fußzeile über die Panelbreite (Text höchstens
       48rem). Blöcke hier mit break-inside: avoid, nicht als inline-block: Nach einem Element über alle Spalten lieferte WebKit
       für inline-blocks falsche Maße (0 × 0), die Blöcke misst und malt es gleich. Trennlinie unter statt über jedem Block –
       so stehen die Köpfe am Spaltenanfang auf einer Höhe. */
    :root :is(#stoffansicht, #sdbansicht) > .ez-stoff-inhalt:not(.uebersicht):has(> #ez-eh) { display: grid !important; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .8rem 1rem; align-items: start; }
    :is(#stoffansicht, #sdbansicht) > .ez-stoff-inhalt:not(.uebersicht):has(> #ez-eh) > :not(#ez-eh):not(#ez-dekon) { grid-column: 1 / -1; min-width: 0; }
    :is(#stoffansicht, #sdbansicht) > .ez-stoff-inhalt:not(.uebersicht):has(> #ez-eh) > :is(#ez-eh, #ez-dekon) { min-width: 0; columns: 22rem 2; column-gap: 1.5rem; }
    :is(#stoffansicht, #sdbansicht) > .ez-stoff-inhalt:not(.uebersicht):has(> #ez-eh) > :is(#ez-eh, #ez-dekon) > .ez-eh { break-inside: avoid; }
    :is(#stoffansicht, #sdbansicht) > .ez-stoff-inhalt:not(.uebersicht):has(> #ez-eh) > :is(#ez-eh, #ez-dekon) > :not(.ez-eh) { column-span: all; }
    :is(#stoffansicht, #sdbansicht) > .ez-stoff-inhalt:not(.uebersicht):has(> #ez-eh) > :is(#ez-eh, #ez-dekon) > :not(.ez-eh):not(h2) { max-width: 48rem; }
    :root :is(#stoffansicht, #sdbansicht) > .ez-stoff-inhalt:not(.uebersicht):has(> #ez-eh) .ez-eh + .ez-eh { margin-top: 0; padding-top: 0; border-top: 0; }
    :root :is(#stoffansicht, #sdbansicht) > .ez-stoff-inhalt:not(.uebersicht):has(> #ez-eh) .ez-eh:has(~ .ez-eh) { margin-bottom: .85rem; padding-bottom: .75rem; border-bottom: 1px solid var(--line); }
    @media screen and (min-width: 1360px) {
      :root :is(#stoffansicht, #sdbansicht) > .ez-stoff-inhalt:not(.uebersicht):has(> #ez-eh > div.ez-eh:nth-of-type(4)) { grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); }
      :root :is(#stoffansicht, #sdbansicht) > .ez-stoff-inhalt:not(.uebersicht):has(> #ez-eh > .ez-leer) { grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); }
      :is(#stoffansicht, #sdbansicht) > .ez-stoff-inhalt:not(.uebersicht):has(> #ez-eh > .ez-leer) > #ez-dekon { columns: 22rem 3; }
    }
    @media screen and (min-width: 2472px) {
      :root :is(#stoffansicht, #sdbansicht) > .ez-stoff-inhalt:not(.uebersicht):has(> #ez-eh > div.ez-eh:nth-of-type(4)) { grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); }
      :root :is(#stoffansicht, #sdbansicht) > .ez-stoff-inhalt:not(.uebersicht):has(> #ez-eh > .ez-leer) { grid-template-columns: minmax(0, 1fr) minmax(0, 3fr); }
    }
    /* Absperren: oben Wind und Messen nebeneinander (je höchstens 48rem, gleich hoch), darunter das Panel „Absperren“ über die
       volle Breite (Karten dürfen breiter als 48rem sein). Ab 1360 px steht im Panel links die Karte mit ihrer Bedienung, rechts
       Abstände und Texte (höchstens 48rem bzw. die halbe Breite, Hüllen .lg-abs-karte/.lg-abs-text aus lage.js); die Karte
       wächst nach unten mit, bis beide Seiten gleich lang sind (höchstens bis zur Höhe von „Karte groß“). Darunter (iPad quer)
       stehen Karte und Texte im Panel untereinander wie bisher. */
    :root :is(#stoffansicht, #sdbansicht) > .ez-stoff-inhalt:not(.uebersicht):has(> section [data-lg-wind]) { display: grid !important;
      grid-template-columns: repeat(2, minmax(0, 48rem)) minmax(0, 1fr); gap: .8rem 1rem; align-items: stretch; }
    :is(#stoffansicht, #sdbansicht) > .ez-stoff-inhalt:not(.uebersicht):has(> section [data-lg-wind]) > * { grid-column: 1 / -1; min-width: 0; }
    :is(#stoffansicht, #sdbansicht) > .ez-stoff-inhalt:not(.uebersicht):has(> section [data-lg-wind]) > section:has([data-lg-wind]) { grid-column: 1; grid-row: 1; }
    :is(#stoffansicht, #sdbansicht) > .ez-stoff-inhalt:not(.uebersicht):has(> section [data-lg-wind]) > #lg-messen { grid-column: 2; grid-row: 1; }
    @media screen and (min-width: 1360px) {
      :is(#stoffansicht, #sdbansicht, #lagekarteansicht) .ez-karte:has(> .lg-abs-karte) { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, min(48rem, 50%));
        grid-template-rows: auto 1fr; column-gap: 1.2rem; align-items: stretch; }
      :is(#stoffansicht, #sdbansicht, #lagekarteansicht) .ez-karte:has(> .lg-abs-karte) > h2 { grid-column: 1 / -1; }
      :is(#stoffansicht, #sdbansicht, #lagekarteansicht) .ez-karte > .lg-abs-karte { display: flex; flex-direction: column; min-width: 0; }
      :is(#stoffansicht, #sdbansicht, #lagekarteansicht) .ez-karte > .lg-abs-text { display: block; min-width: 0; }
      :is(#stoffansicht, #sdbansicht, #lagekarteansicht) .lg-abs-karte > .lg-karte-rahmen:not(.gross):not(.voll) { flex: 1 1 auto; display: flex; flex-direction: column;
        max-height: calc(100vh - 9rem); }
      :is(#stoffansicht, #sdbansicht, #lagekarteansicht) .lg-abs-karte > .lg-karte-rahmen:not(.gross):not(.voll) > .lg-karte { flex: 1 1 auto; height: auto; min-height: min(62vh, 26rem); }
    }

    /* ---------------------------------------------------------- Eigenes Sicherheitsdatenblatt (Aufgabe 6)
       #sdbansicht ist eine Stoffseite (stoffSeite in einsatz.js) – die Regeln der Aufgaben 4 und 5 gelten oben für beide
       (:is(#stoffansicht, #sdbansicht)). Dazu kommt auf jeder Seite oben ein Band: der Stand der Auswertung
       (.sdb-auswertung: Claude | Texterkennung) und eine Knopfzeile (.sdb-zeile).
         - Unterseiten (und Übersicht unter 1320 px): Band über die volle Breite wie der Inhalt darunter, die beiden Kästen
           teilen sich die Breite (wie bisher, nur ohne 62rem-Grenze).
         - Übersicht ab 1320 px: Das Band ist die erste Zeile des Spaltenrasters – Claude und Texterkennung in Spalte 1 und 2
           (subgrid, also genau über den Spalten darunter), die Knopfzeile in der dritten (bzw. dritten und vierten) Spalte;
           alles andere rückt um eine Zeile nach unten. So ist das Band bündig mit dem Raster, auch wenn es ab 2472 px mittig
           steht.
         - Absperren: Band in den ersten beiden Zeilen, Wind und Messen darunter (sonst stünde das Band unter dem Raster).
       Übersicht unter 1320 px (iPad quer) zweispaltig wie die Stoffseite ab 744 px (die Regel in aussehen.js gilt nur für
       #stoffansicht), Abstände der Flächen wie dort. */
    #sdbansicht > .ez-stoff-inhalt.uebersicht > *, #sdbansicht > .ez-stoff-inhalt.uebersicht > :is(.ez-ue-hinweise, .ez-ue-weitere) > *,
    #sdbansicht > .ez-stoff-inhalt.uebersicht > .ez-ue-weitere > :is(.ez-ue-a, .ez-ue-b) > * { break-inside: avoid; margin: 0 0 .8rem; }
    @media screen and (max-width: 1319.98px) {
      :root #sdbansicht > .ez-stoff-inhalt.uebersicht { display: block !important; columns: 2; column-gap: 1rem; }
    }
    @media screen and (min-width: 1320px) {
      :root #sdbansicht > .ez-stoff-inhalt.uebersicht { grid-template-rows: auto auto auto 1fr; }
      #sdbansicht > .ez-stoff-inhalt.uebersicht > .sdb-auswertung { grid-column: 1 / 3; grid-row: 1; grid-template-columns: subgrid; column-gap: 1rem; }
      #sdbansicht > .ez-stoff-inhalt.uebersicht > .sdb-zeile { grid-column: 3 / -1; grid-row: 1; align-self: start; align-content: flex-start; }
      #sdbansicht > .ez-stoff-inhalt.uebersicht > .ez-ue-hinweise { grid-row: 2; }
      #sdbansicht > .ez-stoff-inhalt.uebersicht > .ez-kennz-karte { grid-row: 3; }
      #sdbansicht > .ez-stoff-inhalt.uebersicht > .ez-kw-karte { grid-row: 4; }
      #sdbansicht > .ez-stoff-inhalt.uebersicht > :is(#lg-karte, .ez-ue-weitere) { grid-row: 3 / span 2; }
    }
    /* ab 2472 px: Ein Datenblatt hat in der Regel keine AEGL-Werte – die vierte Spalte der Stoffseite (AEGL + Löschmittel |
       Übriges) bliebe dann halb leer. Ohne AEGL daher drei Spalten (je höchstens 48rem, mittig), „Weitere“ zusammen. */
    @media screen and (min-width: 2472px) {
      #sdbansicht > .ez-stoff-inhalt.uebersicht > .ez-ue-weitere > :is(.ez-ue-a, .ez-ue-b) { grid-row: 3 / span 2; }
      :root #sdbansicht > .ez-stoff-inhalt.uebersicht:not(:has(.ez-aegl-karte)) { grid-template-columns: repeat(3, minmax(0, 48rem)); }
      #sdbansicht > .ez-stoff-inhalt.uebersicht:not(:has(.ez-aegl-karte)) > .ez-ue-weitere { display: block; grid-column: 3; grid-row: 3 / span 2; }
      #sdbansicht > .ez-stoff-inhalt.uebersicht:not(:has(.ez-aegl-karte)) > .ez-ue-weitere > :is(.ez-ue-a, .ez-ue-b) { display: block; }
    }
    #sdbansicht > .ez-stoff-inhalt:not(.uebersicht):has(> section [data-lg-wind]) > .sdb-auswertung { grid-row: 1; }
    #sdbansicht > .ez-stoff-inhalt:not(.uebersicht):has(> section [data-lg-wind]) > .sdb-zeile { grid-row: 2; }
    #sdbansicht > .ez-stoff-inhalt:not(.uebersicht):has(> section [data-lg-wind]) > :is(section:has([data-lg-wind]), #lg-messen) { grid-row: 3; }

    /* ---------------------------------------------------------- Unterlagen (Ordner) und Beständigkeitslisten (Aufgabe 6)
       Ordner: Dateien (und Unterordner) als Raster, Spalten mindestens 20rem (also stets unter 48rem), so viele wie
       hinpassen; das Panel bleibt über die volle Breite. Hinweise und Leer-Texte höchstens 48rem lang.
       Beständigkeitslisten: Gerätekacheln so viele je Reihe, wie hinpassen („4 × 4“ = klein: mindestens 10rem je Kachel;
       „3 × 3“ 13rem, „2 × 2“ 18rem, „Groß“ wie bisher 22rem, „Symbole“ wie bisher). Ein Gerät mit Untergeräten
       (.ez-familie, Rahmen über die ganze Reihe) übernimmt die Spuren des Rasters (subgrid) – mit „inherit“ rechnete es
       auto-fill in seiner eigenen, um den Rahmen schmaleren Breite neu und bekam eine Spur weniger, die Kacheln standen
       dann nicht bündig. Die Liste läuft in Spalten von mindestens 24rem; eine Familie bleibt dort zusammen in einer Zelle,
       eingerückt wie bisher. Knopf- und Filterleiste über die volle Breite (wie bisher). */
    #ordneransicht .ez-dateien { display: grid; grid-template-columns: repeat(auto-fill, minmax(20rem, 1fr)); column-gap: 1rem; }
    #ordneransicht .ez-karte > :is(.ez-klein, .ez-leer) { max-width: 48rem; }
    #ordneransicht .ez-raster.an-4 { grid-template-columns: repeat(auto-fill, minmax(10rem, 1fr)); }
    #ordneransicht .ez-raster.an-3 { grid-template-columns: repeat(auto-fill, minmax(13rem, 1fr)); }
    #ordneransicht .ez-raster.an-2 { grid-template-columns: repeat(auto-fill, minmax(18rem, 1fr)); }
    #ordneransicht .ez-raster:not(.an-liste) > .ez-familie { grid-template-columns: subgrid; }
    #ordneransicht .ez-raster.an-liste { grid-template-columns: repeat(auto-fill, minmax(24rem, 1fr)); align-items: start; }
    #ordneransicht .ez-raster.an-liste > .ez-familie { grid-column: auto; grid-template-columns: minmax(0, 1fr); }

    /* ---------------------------------------------------------- Gerät (Aufgabe 6)
       Zwei Spalten nur, wenn rechts genug steht – mit „Für unser Gerät gilt“ (#ez-spaltenwahl): links (höchstens 48rem) das
       Panel mit Bild, Angaben (Bild links, Angaben rechts daneben wie bisher) und Original, rechts (höchstens 40rem, weniger
       Inhalt) „Ohne Mac: mit Claude …“ (#cd-karte) und die Spaltenwahl untereinander; die Spaltenwahl reicht bis zur
       Unterkante des linken Panels. Zeilen: Kopf · Claude · Spaltenwahl · 1fr · Tabelle – das linke Panel reicht über die
       drei mittleren; ist es höher als die rechte Spalte, wächst nur die flexible Zeile.
       Sonst (Liste nicht ausgewertet, nur eine Spalte in der Liste, gar keine Liste) eine Spalte von 48rem, mittig: das
       Panel, darunter die Claude-Karte – neben dem Panel stünde sie fast leer bzw. bliebe die rechte Spalte frei.
       Die geordnete Liste (Tabelle) immer über die volle Breite darunter. Die Spalten stehen an ihrer Grenze mittig (leere
       1fr-Spuren links und rechts, wie auf der Einsatz-Seite: Innenabstand um 1rem kleiner, Kopfleiste und Tabelle gleichen
       das mit ihrem Außenabstand aus und bleiben über die volle Breite). */
    :root #geraetansicht { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 48rem) minmax(0, 1fr);
      column-gap: 1rem; row-gap: .8rem; align-items: start; align-content: start;
      padding-left: calc(var(--rand-l) - 1rem); padding-right: calc(var(--rand-r) - 1rem); }
    #geraetansicht > * { grid-column: 2; min-width: 0; }
    :root #geraetansicht > .ez-kopf { grid-column: 1 / -1; grid-row: 1; margin-left: calc(1rem - var(--rand-l)); margin-right: calc(1rem - var(--rand-r)); }
    #geraetansicht > #ez-liste-karte { grid-column: 1 / -1; width: auto; margin-left: 1rem; margin-right: 1rem; }
    :root #geraetansicht:has(> #ez-spaltenwahl) { grid-template-columns: minmax(0, 1fr) minmax(0, 48rem) minmax(0, 40rem) minmax(0, 1fr);
      grid-template-rows: auto auto auto 1fr auto; }
    #geraetansicht:has(> #ez-spaltenwahl) > .kachel:has(> .ez-oben) { grid-column: 2; grid-row: 2 / 5; }
    #geraetansicht:has(> #ez-spaltenwahl) > #cd-karte { grid-column: 3; grid-row: 2; }
    #geraetansicht:has(> #ez-spaltenwahl) > #ez-spaltenwahl { grid-column: 3; grid-row: 3 / 5; align-self: stretch; }
    #geraetansicht:has(> #ez-spaltenwahl) > #ez-liste-karte { grid-row: 5; }

    /* ---------------------------------------------------------- Gerät anlegen bzw. bearbeiten (Aufgabe 6)
       Formular in zwei Spalten (je höchstens 48rem, mittig), gelesen wird wie im Markup (und wie mit der Tabulatortaste):
         oben links  Nr./Bezeichnung, Gruppe, Untergerät, Foto   – rechts daneben die Bildanzeige
         darunter    Beständigkeitsliste des Herstellers        – rechts daneben Werkstoff, Speichern
       also spaltenweise von oben nach unten, erst der obere, dann der untere Teil. Die Zeile unter dem Foto ist flexibel:
       Ist die Bildanzeige höher als die Felder links, wächst nur sie, und die Felder bleiben dicht untereinander. Ohne
       Nr./Bezeichnung (Bearbeiten) beginnt links gleich die Gruppe; ohne „Untergerät von“ bleibt dessen Zeile leer.
       „Dateien des Geräts“ (beim Bearbeiten): Dateien als Raster wie im Ordner, Hinweis und „Gerät löschen“ höchstens 48rem. */
    #geraetneu #gn-form { display: grid; grid-template-columns: repeat(2, minmax(0, 48rem)); justify-content: center; column-gap: 1.5rem; row-gap: .8rem;
      grid-template-areas: "nr bild" "kat bild" "eltern bild" "foto bild" ". bild" "liste info" ". los" ". status";
      grid-template-rows: auto auto auto auto 1fr auto auto auto; align-items: start; }
    #geraetneu #gn-form:not(:has(> .reihe)) { grid-template-areas: "kat bild" "eltern bild" "foto bild" ". bild" "liste info" ". los" ". status";
      grid-template-rows: auto auto auto 1fr auto auto auto; }
    #gn-form > * { min-width: 0; }
    #gn-form > .reihe { grid-area: nr; }
    #gn-form > .feld:has(#gn-kat) { grid-area: kat; }
    #gn-form > .feld:has(#gn-eltern) { grid-area: eltern; }
    #gn-form > .feld:has(#gn-foto) { grid-area: foto; }
    #gn-form > #gn-bild { grid-area: bild; }
    #gn-form > .feld:has(#gn-liste) { grid-area: liste; }
    #gn-form > .feld:has(#gn-info) { grid-area: info; }
    #gn-form > #gn-los { grid-area: los; }
    #gn-form > #gn-status { grid-area: status; }
    #geraetneu .ez-dateiliste { display: grid; grid-template-columns: repeat(auto-fill, minmax(20rem, 1fr)); gap: .45rem 1rem; }
    #geraetneu .ez-karte > :is(.ez-klein, .ez-gefahr) { max-width: 48rem; }

    /* ---------------------------------------------------------- Messen, Probenahme, Lagekarte, Einsatz-Doku und Bericht (Aufgabe 7)
       Spalten höchstens 48rem; reicht die Breite für mehr, als die Seite Spalten hat, stehen sie mittig. Gelesen wird wie im
       Markup (und wie mit der Tabulatortaste): spaltenweise von oben nach unten.
       Übersichten mit mehreren ähnlich langen Panels im Spaltenfluss (columns; Panels als inline-block über die volle
       Spaltenbreite wie in Aufgabe 5 – so gleicht WebKit die Spalten aus und misst, wie es malt):
         - Messen (Lage wählen, Was soll gemessen werden?, Grundsätze), Messprotokoll und Probenahme (Welche Probe?, Ablauf,
           Checkliste, Grundsätze, Unterlagen): zwei Spalten
         - Simultantest-Sets: Spalten ab 30rem – zwei (iPad quer, Laptop), drei (Monitor); die Tabellen haben vier kurze Spalten
       Arbeitsseiten als Raster mit festen Plätzen (nichts springt beim Messen zwischen den Spalten):
         - Unbekannter Stoff: links „Messung“, rechts „Ablauf“, darunter „Auswertung“
         - Röhrchen (z. B. über Querempfindlichkeit): links Hinweis und „Messung“, rechts „Messen“ mit der Röhrchenkarte
         - Brand: links „Messung“ und „Simultantest“, rechts über zwei Spalten „Einzelröhrchen“ mit den vier Karten in zwei
           Spalten (Hülle .ms-einzel-karten aus messen.js; sehr breit alle vier nebeneinander); Neue Messung/Protokoll darunter
         - Bekannter Stoff ohne Auswahl: die Stoffliste im Spaltenfluss
         - Bekannter Stoff: Panels untereinander über die volle Breite – „Stoff“ und „Anzeige mit weiterer Messtechnik“ mit
           ihren Werten als Raster (je Wert eine Zelle, wie bisher), „Messen“ mit der Röhrchenkarte in zwei festen Spalten
           (Kopf, Zeichnung, Umschlag, Hubzahl | Zähler, Querempfindlichkeit, Ergebnis, Bewertung); Hinweise höchstens 48rem lang
         - Anleitung einer Probe: Hinweis, „Material“ und „Durchführung“ über die volle Breite mit Material bzw. Schritten im
           Spaltenfluss (Spalten ab 22rem, bis zu drei), darunter „Probe erfassen“ und „Hintergrund“ nebeneinander
         - Lagekarte: wie „Absperren“ der Stoffseite – „Wind“ oben, „Absperren“ darunter über die volle Breite
         - Einsatz-Doku: mit laufendem Einsatz links „Einsatz“ und das Tagebuch, rechts „Messwerte“, „Stoffe“ und „Einsatz
           beenden“; ohne laufenden Einsatz „Einsatz beginnen“ und „Frühere Berichte“ nebeneinander
         - Einsatzbericht: ein Dokument – das Papier in A4-Breite mittig, die Knöpfe gleich breit darüber
       Die Panels stehen unter der Kopfleiste in der Hülle .ms-inhalt bzw. .pr-inhalt (messen.js, probenahme.js); Doku und
       Lagekarte haben keine Hülle – dort ist die Ansicht selbst das Raster. */
    /* Spaltenfluss: Messen, Messprotokoll (je Messung ein Panel, neueste zuerst; kurze Tabellen mit drei Spalten), Probenahme,
       Simultantest-Sets. Breite über width (max-width hebt breit.js oben für alle Ansichten auf; mittig wie bisher über
       margin: auto). */
    #messenansicht > .ms-inhalt:is(:has(> #ms-was-karte), :has(> .ez-aktionen > #ms-leeren)), #probeansicht > .pr-inhalt:has(> section .pr-arten) { columns: 2; column-gap: 1rem; width: min(100%, calc(2 * 48rem + 1rem)); }
    #messenansicht > .ms-inhalt:has(> section.ms-set) { columns: 30rem 3; column-gap: 1rem; width: min(100%, calc(3 * 48rem + 2rem)); }
    #messenansicht > .ms-inhalt:is(:has(> #ms-was-karte), :has(> section.ms-set), :has(> .ez-aktionen > #ms-leeren)) > *, #probeansicht > .pr-inhalt:has(> section .pr-arten) > * {
      display: inline-block; width: 100%; box-sizing: border-box; vertical-align: top; }
    /* Schattenausgleich im Spaltenfluss – eine Regel für alle Spaltensätze aus Panels mit Schatten (auch den PSA-Fluss aus Aufgabe 5):
       Ragt der Schatten eines Panels über seine Zeile hinaus, schiebt WebKit die erste Zeile jeder weiteren Spalte um diesen
       Überstand nach unten (gemessen: Spalte 2 bis 4 begannen 2 px tiefer als Spalte 1). Daher oben 3 px Außenabstand je Panel
       (in seiner Zeile liegt der Schatten dann ganz), unten 3 px weniger, die Hülle 3 px höher – Abstände wie zuvor. */
    :is(#stoffansicht, #sdbansicht) .ez-psa-fluss, #messenansicht > .ms-inhalt:is(:has(> #ms-was-karte), :has(> section.ms-set), :has(> .ez-aktionen > #ms-leeren)),
      #probeansicht > .pr-inhalt:has(> section .pr-arten) { margin-top: -3px; }
    :is(#stoffansicht, #sdbansicht) .ez-psa-fluss > *, #messenansicht > .ms-inhalt:is(:has(> #ms-was-karte), :has(> section.ms-set), :has(> .ez-aktionen > #ms-leeren)) > *,
      #probeansicht > .pr-inhalt:has(> section .pr-arten) > * { margin: 3px 0 calc(.8rem - 3px); }
    /* nur ein Hinweis (noch keine Messungen, Röhrchen bzw. Probenart nicht gefunden, Anleitung fehlt): eine Spalte von 48rem, mittig */
    #messenansicht > .ms-inhalt:has(> .kachel:only-child > .ez-leer:only-child), #probeansicht > .pr-inhalt:has(> .kachel:only-child > .ez-leer:only-child) { width: min(100%, 48rem); }
    /* Raster der Arbeitsseiten (Abstände wie auf den übrigen Seiten) */
    #messenansicht > .ms-inhalt:is(:has(> #ms-ablauf), :has(> #ms-messen), :has(> #ms-einzel)), #probeansicht > .pr-inhalt:has(> #pr-material) {
      display: grid; gap: .8rem 1rem; align-items: start; }
    #messenansicht > .ms-inhalt:is(:has(> #ms-ablauf), :has(> #ms-messen), :has(> #ms-einzel)) > *, #probeansicht > .pr-inhalt:has(> #pr-material) > * {
      grid-column: 1 / -1; min-width: 0; }
    /* Hinweisboxen ohne Panel höchstens 48rem; der Abstand nach unten (style im Markup bzw. probenahme.js) kommt hier vom Raster */
    #messenansicht > .ms-inhalt > .ms-warn { margin-bottom: 0 !important; max-width: 48rem; }
    #probeansicht > .pr-inhalt > .pr-hinweis { margin-bottom: 0; max-width: 48rem; }
    /* Unbekannter Stoff: Messung | Ablauf, Auswertung. Die Zeile von „Ablauf“ passt sich an, die zweite ist flexibel – ist
       „Messung“ höher als beide, wächst nur die zweite, unter „Ablauf“ bleibt keine Lücke */
    #messenansicht > .ms-inhalt:has(> #ms-ablauf) { grid-template-columns: repeat(2, minmax(0, 48rem)); justify-content: center; grid-template-rows: auto 1fr; }
    #messenansicht > .ms-inhalt:has(> #ms-ablauf) > #ms-kopf { grid-column: 1; grid-row: 1 / 3; }
    #messenansicht > .ms-inhalt:has(> #ms-ablauf) > #ms-ablauf { grid-column: 2; grid-row: 1; }
    #messenansicht > .ms-inhalt:has(> #ms-ablauf) > #ms-auswertung { grid-column: 2; grid-row: 2; }
    /* Röhrchen: (Hinweis,) Messung | Messen; ein Knopf darunter über beide Spalten */
    #messenansicht > .ms-inhalt:has(> #ms-kopf):has(> #ms-messen) { grid-template-columns: repeat(2, minmax(0, 48rem)); justify-content: center; grid-template-rows: auto 1fr; }
    #messenansicht > .ms-inhalt:has(> #ms-kopf):has(> #ms-messen) > .ms-warn { grid-column: 1; grid-row: 1; }
    #messenansicht > .ms-inhalt:has(> #ms-kopf):has(> #ms-messen) > #ms-kopf { grid-column: 1; grid-row: 1 / 3; }
    #messenansicht > .ms-inhalt:has(> #ms-kopf):has(> #ms-messen):has(> .ms-warn) > #ms-kopf { grid-row: 2; }
    #messenansicht > .ms-inhalt:has(> #ms-kopf):has(> #ms-messen) > #ms-messen { grid-column: 2; grid-row: 1 / 3; }
    /* Brand: drei Spuren – Messung und Simultantest links, Einzelröhrchen über die beiden rechten, die Karten darin in zwei Spalten.
       Auch unter 1328 px (iPad quer, Spuren 23rem): Zwei Spalten gleichen sich hier nicht aus – Messung | Simultantest endeten
       45 % auseinander (iPad quer gemessen: 513 gegen 927 px), Messung und Simultantest neben vier gestapelten Karten noch mehr.
       Dort stehen Messort und Messtrupp untereinander (sonst schnitten die Felder den Platzhalter ab).
       Ab 2385 px wären drei Spuren breiter als 48rem: links 48rem, rechts der Rest mit den vier Karten nebeneinander (je rund
       23–26rem; zwei Spalten zu 48rem endeten rund 25 % unter der linken Spalte) */
    #messenansicht > .ms-inhalt:has(> #ms-einzel) { grid-template-columns: repeat(3, minmax(0, 1fr)); grid-template-rows: auto 1fr auto; }
    #messenansicht > .ms-inhalt:has(> #ms-einzel) > #ms-kopf { grid-column: 1; grid-row: 1; }
    #messenansicht > .ms-inhalt:has(> #ms-einzel) > #ms-set { grid-column: 1; grid-row: 2; }
    #messenansicht > .ms-inhalt:has(> #ms-einzel) > #ms-einzel { grid-column: 2 / -1; grid-row: 1 / 3; }
    #messenansicht > .ms-inhalt:has(> #ms-einzel) > .ez-aktionen { grid-row: 3; }
    #ms-einzel > .ms-einzel-karten { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .8rem 1rem; align-items: start; margin-top: .45rem; }
    #ms-einzel > .ms-einzel-karten > .ms-r { margin-top: 0; min-width: 0; }
    @media screen and (max-width: 1327.98px) { #messenansicht > .ms-inhalt:has(> #ms-einzel) > #ms-kopf > .ms-kopfzeile:first-of-type { grid-template-columns: minmax(0, 1fr); } }
    /* Kanäle des Simultantests: Ist die linke Spur schmaler als Name und Knöpfe nebeneinander (unter 1600 px), stehen die Knöpfe
       unter dem Namen – wie auf dem Handy (messen.js, bis 560 px) */
    @media screen and (max-width: 1599.98px) { #messenansicht > .ms-inhalt:has(> #ms-einzel) > #ms-set .ms-kanal { grid-template-columns: minmax(0, 1fr); } }
    @media screen and (min-width: 2385px) {
      #messenansicht > .ms-inhalt:has(> #ms-einzel) { grid-template-columns: minmax(0, 48rem) minmax(0, 1fr); }
      #ms-einzel > .ms-einzel-karten { grid-template-columns: repeat(4, minmax(0, 1fr)); }
    }
    /* Bekannter Stoff: Panels untereinander; die Röhrchenkarte in zwei festen Spalten zu höchstens 48rem (mittig, wenn breiter) aus
       ihren Hüllen .ms-r-a | .ms-r-b (messen.js, sonst display: contents) – ein Ergebnis kommt rechts unten dazu, nichts springt
       (vorher Spaltenfluss: nach „Übernehmen“ wanderten Zähler und Ergebnis in die erste Spalte); Hinweise höchstens 48rem */
    #messenansicht > .ms-inhalt:has(> #ms-messen):not(:has(> #ms-kopf)) { grid-template-columns: minmax(0, 1fr); }
    #messenansicht > .ms-inhalt:has(> #ms-messen):not(:has(> #ms-kopf)) > #ms-messen > .ms-r { display: grid; grid-template-columns: repeat(2, minmax(0, 48rem));
      justify-content: center; column-gap: 1.5rem; align-items: start; }
    #messenansicht > .ms-inhalt:has(> #ms-messen):not(:has(> #ms-kopf)) > #ms-messen > .ms-r > :is(.ms-r-a, .ms-r-b) { display: flex; flex-direction: column; gap: .65rem; min-width: 0; }
    #messenansicht > .ms-inhalt:has(> #ms-messen):not(:has(> #ms-kopf)) > .kachel > :is(.ms-hinweis, .ms-warn) { max-width: 48rem; }
    /* Bekannter Stoff ohne Auswahl (Stoff wählen): ein Panel über die volle Breite, die 44 Stoffe darin im Spaltenfluss (ab 26rem –
       UN-Nummer und Röhrchen brechen nicht um –, bis zu vier Spalten), Suchfeld, Treffer über Querempfindlichkeit und Quelle
       höchstens 48rem */
    #messenansicht > .ms-inhalt > .kachel > #ms-stoffe { display: block; columns: 26rem 4; column-gap: 1rem; }
    #messenansicht > .ms-inhalt > .kachel > #ms-stoffe > li { display: inline-block; width: 100%; box-sizing: border-box; vertical-align: top; margin: 0 0 .35rem; }
    #messenansicht > .ms-inhalt > .kachel:has(> #ms-stoffe) > :is(.ms-feld, #ms-bek-quer, .ez-klein) { max-width: 48rem; }
    /* Anleitung einer Probe: Hinweis, Material, Durchführung über die volle Breite, dann Probe erfassen | Hintergrund */
    #probeansicht > .pr-inhalt:has(> #pr-material) { grid-template-columns: repeat(2, minmax(0, 48rem)); justify-content: center; }
    #probeansicht > .pr-inhalt:has(> #pr-material) > #pr-erfassen { grid-column: 1; }
    #probeansicht > .pr-inhalt:has(> #pr-material) > #pr-erfassen + section { grid-column: 2; }
    #probeansicht > .pr-inhalt:has(> #pr-material):not(:has(> #pr-erfassen + section)) > #pr-erfassen { grid-column: 1 / -1; justify-self: center; width: 100%; max-width: 48rem; }
    #probeansicht :is(#pr-material, #pr-durchfuehrung) > .pr-liste { display: block; columns: 22rem 3; column-gap: 1rem; }
    #probeansicht :is(#pr-material, #pr-durchfuehrung) > .pr-liste > li { display: inline-block; width: 100%; box-sizing: border-box; vertical-align: top; margin: 0 0 .4rem; }
    #probeansicht #pr-durchfuehrung > .pr-liste > li.pr-schritt { display: inline-grid; }
    #probeansicht :is(#pr-material, #pr-durchfuehrung) > :is(.pr-hinweis, .ez-klein) { max-width: 48rem; }
    /* Lagekarte (ohne Stoff; Inhalt aus lage.js wie „Absperren“ der Stoffseite, aber ohne Hülle – die Ansicht selbst ist das Raster,
       die Kopfleiste über alle Spuren): „Wind“ (und „Messen“, wenn vorhanden) oben je höchstens 48rem, gleich hoch, darunter
       „Absperren“ über die volle Breite; darin ab 1360 px Karte links, Abstände und Texte rechts (Regeln der Stoffseite oben,
       um #lagekarteansicht erweitert) */
    :root #lagekarteansicht { display: grid; grid-template-columns: repeat(2, minmax(0, 48rem)) minmax(0, 1fr); column-gap: 1rem; align-items: stretch; align-content: start; }
    #lagekarteansicht > * { grid-column: 1 / -1; min-width: 0; }
    #lagekarteansicht > section:has([data-lg-wind]) { grid-column: 1; grid-row: 2; }
    #lagekarteansicht > #lg-messen { grid-column: 2; grid-row: 2; }
    /* Einsatz-Doku: Raster über die ganze Ansicht – leere 1fr-Spuren links und rechts (die Spalten stehen an ihrer Grenze mittig),
       Innenabstand um 1rem kleiner, die Kopfleiste gleicht das mit ihrem Außenabstand aus (wie beim Gerät) */
    :root #dokuansicht { display: grid; grid-template-columns: minmax(0, 1fr) repeat(2, minmax(0, 48rem)) minmax(0, 1fr); column-gap: 1rem;
      align-items: start; align-content: start; padding-left: calc(var(--rand-l) - 1rem); padding-right: calc(var(--rand-r) - 1rem); }
    :root #dokuansicht > .ez-kopf { grid-column: 1 / -1; margin-left: calc(1rem - var(--rand-l)); margin-right: calc(1rem - var(--rand-r)); }
    #dokuansicht > :not(.ez-kopf) { grid-column: 2 / 4; min-width: 0; }
    /* ohne laufenden Einsatz: Einsatz beginnen | Frühere Berichte */
    #dokuansicht > section:has(#eb-beginnen) { grid-column: 2; }
    #dokuansicht > section:has(#eb-alte) { grid-column: 3; }
    /* laufender Einsatz – Zeilen: Kopf · Einsatz · (Rest von Messwerte) · Stoffe · 1fr. „Messwerte“ reicht über die zweite und dritte
       Zeile: Die zweite ist so hoch wie „Einsatz“, nur die dritte wächst, wenn „Messwerte“ höher ist – das Tagebuch beginnt direkt
       unter „Einsatz“, „Stoffe“ direkt unter „Messwerte“. Das Tagebuch reicht bis in die letzte (flexible) Zeile. */
    :root #dokuansicht:has(#eb-tb) { grid-template-rows: auto auto auto auto 1fr; }
    #dokuansicht:has(#eb-tb) > section:has(#eb-wind) { grid-column: 2; grid-row: 2; }
    #dokuansicht:has(#eb-tb) > section:has(#eb-tb) { grid-column: 2; grid-row: 3 / 6; }
    #dokuansicht:has(#eb-tb) > section:has(#eb-mess) { grid-column: 3; grid-row: 2 / 4; }
    #dokuansicht:has(#eb-tb) > section:has(#eb-stoffe) { grid-column: 3; grid-row: 4; }
    #dokuansicht:has(#eb-tb) > section:has(#eb-ende) { grid-column: 3; grid-row: 5; }
    /* Einsatzbericht: das Papier in A4-Breite (210 mm), mittig (margin: auto aus einsatz.js), die Knöpfe gleich breit darüber */
    #berichtansicht > :is(.eb-papier, div:has(> #eb-drucken)) { width: min(100%, 210mm); }

    /* ---------------------------------------------------------- Übungsanwesenheit: ohne 56rem-Grenze, Kopf als Leiste über die volle Breite
       Aufgabe 8 – Kopf und Speichern-Leiste bleiben über die volle Breite; dazwischen:
         - „Übung“ (Panel über die volle Breite): Datum und Thema (höchstens 36rem) | Auswahl der Übungen (höchstens 48rem – auf dem
           Laptop stehen die sechs Übungen der Testdatei in zwei Zeilen), darunter der Hinweis zur gewählten Übung (höchstens 48rem lang); der
           Titel darüber nur so breit wie sein Text. Ab 1800 px steht der Hinweis als dritte Spalte daneben und nimmt den Rest der
           Breite (mindestens 12rem; sonst bliebe rechts im Panel ein Viertel und mehr leer); ab 2237 px wäre der Rest breiter als
           48rem – dann hat auch die dritte Spalte höchstens 48rem (2237 px = 36rem + 2 × 48rem + 2 Abstände zu 1.5rem + Innenabstand
           des Panels 2 × .9rem – .aw-uebung in oberflaeche.js – + Seitenrand 2 × 24 px). Drei gleich breite Spalten schon auf dem Laptop machten die Auswahl fünfzeilig
           und das Panel höher als vorher. Gelesen wird wie im Markup (und wie mit der Tabulatortaste).
         - „Wer war da?“: Suche und Filter höchstens 48rem lang, darunter die Personen als Raster – Spalten ab 16rem, so viele, wie
           hinpassen, eine Zelle je Person wie bisher eine Zeile; zeilenweise in der Reihenfolge der Liste (Tabulatortaste ebenso).
         - Hinweis über der Übung (Reiter fehlt, Dropbox neu verbinden) höchstens 48rem lang. */
    #anwesenheit { max-width: none; padding-left: calc(24px + var(--sicher-links)); padding-right: calc(24px + var(--sicher-rechts)); }
    :root .aw-kopf { margin: -.7rem calc(-24px - var(--sicher-rechts)) 0 calc(-24px - var(--sicher-links)); border-radius: 0;
      padding-left: calc(24px + var(--sicher-links)); padding-right: calc(24px + var(--sicher-rechts)); }
    .aw-leiste { padding-left: calc(24px + var(--sicher-links)); padding-right: calc(24px + var(--sicher-rechts)); }
    #anwesenheit > .aw-warnung { max-width: 48rem; }
    #anwesenheit > .aw-uebung { display: grid; grid-template-columns: minmax(0, 36rem) minmax(0, 48rem); column-gap: 1.5rem; align-items: start;
      grid-template-areas: "titel titel" "felder auswahl" "hinweis hinweis"; }
    #anwesenheit > .aw-uebung > h2 { grid-area: titel; justify-self: start; }
    #anwesenheit > .aw-uebung > .aw-felder { grid-area: felder; }
    #anwesenheit > .aw-uebung > .aw-chips { grid-area: auswahl; margin-top: 0; }
    #anwesenheit > .aw-uebung > .aw-hinweis { grid-area: hinweis; justify-self: start; max-width: 48rem; }
    @media screen and (min-width: 1800px) {
      #anwesenheit > .aw-uebung { grid-template-columns: minmax(0, 36rem) minmax(0, 48rem) minmax(12rem, 1fr); grid-template-areas: "titel titel titel" "felder auswahl hinweis"; }
      #anwesenheit > .aw-uebung > .aw-hinweis { margin-top: 0; }
    }
    @media screen and (min-width: 2237px) { #anwesenheit > .aw-uebung { grid-template-columns: minmax(0, 36rem) repeat(2, minmax(0, 48rem)); } }
    #anwesenheit > .aw-liste > .aw-werkzeuge { max-width: 48rem; }
    #aw-personen { display: grid; grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr)); column-gap: 1rem; }

    /* ---------------------------------------------------------- Datenblatt importieren (Aufgabe 8)
       Ein einzelnes Formular (Knopf „Bild oder PDF wählen“ mit Hinweisen): eine Spalte von höchstens 48rem, mittig */
    #sdbneu > :not(.ez-kopf) { width: min(100%, 48rem); }

    /* ---------------------------------------------------------- Fenster und Ebenen (Aufgabe 8)
       Fenster und Dialoge stehen mittig und sind höchstens 70 % so breit wie das Fenster; Fließtext darin höchstens 48rem je Zeile,
       große Bilder und PDF-Seiten dürfen die 70 % nutzen:
         - Claude ohne Mac: siehe oben (Aufgabe 2, Text jetzt bis 48rem)
         - Bildanzeige bzw. Dateiansicht (#datei/…: Foto, PDF, Text) und (Korrekturrunde 1) das Original eines eigenen Datenblatts
           (#sdb/…/original, dieselbe Anzeige aus einsatz.js, je Datei Knopfzeile und Fläche in einer Hülle, sdb-import.js): Fenster
           von 70 % (--fenster), eine Textdatei in einer Spalte von 48rem plus Innenabstand. Ein Bild bestimmt die Breite selbst:
           Knopfzeile und Fläche stehen in einer Rasterspalte fit-content – so breit wie das Bild mit Innenabstand, höchstens 70 %,
           mittig, beide gleich breit (ein kleines Gerätefoto steht damit nicht mehr allein in einer weißen Fläche von 70 %). PDF-Seiten
           werden nach der Breite der Fläche gezeichnet (einsatz.js, pdfZeigen) und behalten daher die feste Breite von 70 %. Die
           Kopfleiste ist auf --fenster gemittelt (siehe oben); passt sich das Fenster einem kleinen Bild an, umfassen Knöpfe und Titel
           das größtmögliche Fenster.
         - „Was ist neu“ (#gsz-neu-ebene): Text bis 48rem statt 40rem – plus Innenabstand 2 × 1.2rem (oberflaeche.js,
           #gsz-neu-ebene > div: padding 1rem 1.2rem)
         - Hinweise unten – #ez-meldung (einsatz.js, Stil im Element, daher !important), #web-meldung (Web-App), #update (Mac- bzw.
           Windows-App): höchstens 48rem statt 90–92 % der Breite. Nur in den Ansichten des Laptop-Layouts: über der Anfahrt (sie
           ruft dieselbe Meldung auf) und dem CSA-Monitor bleiben sie wie bisher (Ansicht aus body[data-ansicht], oberflaeche.js).
       Unverändert, weil schon passend: Einstellungen (#einst, Menü am Zahnrad, rund 25rem) und Anmeldung (#anmeldung, 30rem mittig).
       Kein Fenster, sondern Vollbild: Karte im Vollbild (.lg-karte-rahmen.voll) und Navigation (.nv, Teil der Anfahrt). */
    #dateiansicht, #sdbansicht:has(> div > div > .ez-datei-leiste) { --fenster: 70vw; }
    #dateiansicht:has(> .kachel > .ez-text) { --fenster: calc(48rem + var(--karte-innen)); }
    #dateiansicht > :not(.ez-kopf), #sdbansicht > div:has(> div > .ez-datei-leiste) { width: min(100%, var(--fenster)); }
    :root #dateiansicht:has(> .kachel > .ez-bildansicht) { display: grid; grid-template-columns: minmax(0, 1fr) fit-content(70vw) minmax(0, 1fr);
      column-gap: 0; align-content: start; }
    #dateiansicht:has(> .kachel > .ez-bildansicht) > :not(.ez-kopf) { grid-column: 2; width: auto; min-width: 0; margin-left: 0; margin-right: 0; }
    #dateiansicht:has(> .kachel > .ez-bildansicht) > .ez-kopf { grid-column: 1 / -1; }
    #sdbansicht > div > div:has(> .kachel > .ez-bildansicht) { display: grid; grid-template-columns: fit-content(100%); justify-content: center; }
    #gsz-neu-ebene > div { max-width: min(70vw, calc(48rem + 2.4rem)); }
    :root body[data-ansicht]:not([data-ansicht^="anfahrt"]):not([data-ansicht="monitor"]) #ez-meldung { max-width: min(70vw, 48rem) !important; }
    :root body[data-ansicht]:not([data-ansicht^="anfahrt"]):not([data-ansicht="monitor"]) :is(#web-meldung, #update) { max-width: min(70vw, 48rem); }
  }
  `;
  const st = document.createElement('style');
  st.id = 'gsz-breit';
  st.textContent = css;
  document.head.appendChild(st);
})();
