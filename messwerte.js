// Messwerte des Mehrgasmessgeräts (X-am 5000): eingeben (eigener Ziffernblock, für Handschuhe), groß anzeigen, Verlauf am Messpunkt,
// Messpunkt auf Wunsch per Pin auf der Karte (kein GPS – Messungen werden oft nachgetragen). Gespeichert wird im laufenden Einsatz
// (GSZBericht.einsatz.messungen); gestrichen und korrigiert wird dokumentenecht über GSZBericht.
(function () {
  'use strict';
  const E = window.GSZEinsatz, GSZ = window.GSZ, { esc, meldung, I } = E;
  const B = window.GSZBericht, uhr = B.uhr;
  const zahl = t => { const s = String(t ?? '').trim().replace(',', '.'); const v = s === '' ? NaN : Number(s); return isFinite(v) ? v : null; };
  const zt = v => String(v).replace('.', ',');
  // Anzeigebereich der Balken und Schwellen (Schwellen wie KANAL.auff: Ex ab 10, O₂ 19–23, CO über 30, CO₂ über 0,5)
  const SKALA = { ex: [0, 20, [10]], o2: [15, 25, [19, 23]], co: [0, 60, [30]], co2: [0, 1, [.5]] };
  const MIEHLEN = { lat: 50.2263, lon: 7.8317 };

  const stil = document.createElement('style');
  stil.textContent = `
  .mw-kanal { display: grid; grid-template-columns: auto 1fr; gap: .15rem .75rem; align-items: baseline; padding: .75rem 0; border-top: 1px solid var(--line); }
  .mw-kanal:first-of-type { border-top: 0; padding-top: 0; }
  .mw-kanal .name { font-weight: 600; } .mw-kanal .wert { text-align: right; font-size: var(--schrift-2xl); font-weight: 700; font-variant-numeric: tabular-nums; line-height: 1.1; }
  .mw-kanal .wert small { font-size: var(--schrift-s); font-weight: 600; color: var(--muted); }
  .mw-balken { grid-column: 1 / -1; position: relative; height: 12px; margin: .35rem 0 .1rem; border-radius: 4px; background: var(--surface2); box-shadow: inset 0 0 0 1px var(--rand-stark); }
  .mw-balken i { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 4px 0 0 4px; background: var(--good-voll); }
  .mw-balken.auff i { background: var(--crit-voll); } .mw-balken em { position: absolute; top: -4px; bottom: -4px; width: 3px; margin-left: -1.5px; background: var(--ink); }
  .mw-wort { grid-column: 1 / -1; display: flex; gap: .4rem; align-items: center; font-size: var(--schrift-s); font-weight: 600; color: var(--ink2); } .mw-wort.auff { color: var(--crit); }
  .mw-form { flex: none; width: .9rem; height: .9rem; } .mw-form path { fill: currentColor; }
  .mw-grund { display: grid; gap: 1rem; } .mw-felder { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .5rem; }
  .mw-felder label { display: grid; gap: .1rem; padding: .5rem .75rem; border: 1px solid var(--rand-stark); border-radius: var(--radius-m); background: var(--eingabe, var(--surface)); font-size: var(--schrift-s); color: var(--muted); }
  .mw-felder label:focus-within, .mw-felder label.an { border-color: var(--akzent); box-shadow: inset 0 0 0 1px var(--akzent); }
  .mw-felder label.auff { border-color: var(--crit); }
  :root .mw-felder input { width: 100%; min-height: 44px; border: 0; padding: 0; background: transparent; color: var(--ink); font: inherit; font-size: var(--schrift-2xl); font-weight: 700; font-variant-numeric: tabular-nums; outline: 0; }
  .mw-felder small { min-height: 1.2em; font-size: var(--schrift-xs); } .mw-felder .auff small { color: var(--crit); font-weight: 600; }
  .gsz-ziffern { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .5rem; }
  .gsz-ziffern button { min-height: 62px; border: 1px solid var(--rand-stark); border-radius: var(--radius-m); background: var(--surface2); color: var(--ink); font: inherit; font-size: var(--schrift-2xl); font-weight: 600; cursor: pointer; display: grid; place-items: center; touch-action: manipulation; }
  .gsz-ziffern svg { width: 1.6rem; height: 1.6rem; }
  .mw-karte { height: 300px; margin-top: .6rem; border-radius: var(--radius-m); overflow: hidden; border: 1px solid var(--rand); background: var(--surface2); position: relative; z-index: 0; }
  .mw-pin-seg { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .5rem; }
  .mw-pin-seg button { min-height: 52px; font: inherit; font-weight: 600; border-radius: var(--radius-m); border: 1px solid var(--rand-stark); background: var(--surface); color: var(--ink); cursor: pointer; }
  .mw-pin-seg button[aria-pressed="true"] { background: var(--akzent-t); border-color: var(--akzent); color: var(--akzent); box-shadow: inset 0 0 0 1px var(--akzent); }
  .mw-punkt { position: absolute; left: -17px; top: -17px; width: 34px; height: 34px; } .mw-punkt svg { width: 34px; height: 34px; overflow: visible; }
  .mw-punkt text { font: 700 13px system-ui, sans-serif; fill: #fff; text-anchor: middle; }
  .mw-info { display: grid; gap: .2rem; min-width: 11rem; color: #1b1f24; font: 400 14px/1.35 system-ui, -apple-system, sans-serif; }
  .mw-info-kopf { font-size: 16px; } .mw-info-art { color: #4a5360; font-size: 13px; }
  .mw-info-wort { display: flex; gap: .35rem; align-items: center; font-size: 13px; font-weight: 600; }
  .mw-info table { border-collapse: collapse; margin-top: .15rem; font-variant-numeric: tabular-nums; }
  .mw-info th { padding: .15rem .6rem .15rem 0; text-align: left; vertical-align: top; font-weight: 400; color: #4a5360; } .mw-info td { padding: .15rem 0; font-weight: 600; color: #1b1f24; }
  .mw-info tr.auff td { color: #c62828; }
  .mw-info a.mw-info-mehr { display: flex; align-items: center; justify-content: center; min-height: 44px; margin-top: .35rem; border-radius: 8px; background: #e8eef7; color: #1f4f9f; font-weight: 600; text-decoration: none; }
  .mw-liste { list-style: none; margin: 0; padding: 0; } .mw-liste a { display: grid; grid-template-columns: 3.4rem 1fr auto; gap: .5rem; align-items: center; min-height: 56px; border-top: 1px solid var(--line); color: inherit; text-decoration: none; }
  .mw-liste .mw-wort { grid-column: auto; margin: 0; } .mw-liste li:first-child a { border-top: 0; } .mw-liste b { font-variant-numeric: tabular-nums; }
  .mw-verlauf { margin-top: .75rem; } .mw-verlauf svg { display: block; width: 100%; height: 72px; } .mw-verlauf figcaption { display: flex; justify-content: space-between; font-size: var(--schrift-xs); color: var(--muted); font-variant-numeric: tabular-nums; }
  .mw-verlauf figure { margin: .5rem 0 0; } .mw-verlauf h3 { font-size: var(--schrift-s); margin: 0; }
  @media (min-width: 744px) { .mw-grund { grid-template-columns: minmax(0, 1fr) minmax(0, 22rem); align-items: start; } .mw-grund > .breit { grid-column: 1 / -1; } }
  `;
  document.head.appendChild(stil);

  const FORM = { ok: 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20z', auff: 'M12 2 23 21H1z', grenze: 'M12 0 24 12 12 24 0 12z', probe: 'M3 3h18v18H3z' };
  const WORT = { ok: 'in Ordnung', auff: 'auffällig', grenze: 'über Grenzwert', probe: 'Probe' };
  const form = art => `<svg class="mw-form" viewBox="0 0 24 24" aria-hidden="true"><path d="${FORM[art]}"/></svg>`;
  const auff = (k, v) => v !== null && v !== undefined && k.auff(v);
  const vorhanden = m => B.KANAL.filter(k => m.werte[k.id] !== null && m.werte[k.id] !== undefined);
  const finde = zeit => (B.einsatz ? B.einsatz.messungen : []).find(m => String(m.zeit) === String(zeit));

  // ---------------------------------------------------------------- Balken mit Schwellenstrich, großer Wert, Wort
  const anteil = (id, v) => Math.max(0, Math.min(100, (v - SKALA[id][0]) / (SKALA[id][1] - SKALA[id][0]) * 100));
  function kanalHtml(k, v) {
    const a = auff(k, v);
    return `<div class="mw-kanal"><span class="name">${k.name}</span><span class="wert">${esc(zt(v))} <small>${k.einheit}</small></span>
      <span class="mw-balken${a ? ' auff' : ''}" aria-hidden="true"><i style="width:${anteil(k.id, v)}%"></i>${SKALA[k.id][2].map(s => `<em style="left:${anteil(k.id, s)}%"></em>`).join('')}</span>
      <span class="mw-wort${a ? ' auff' : ''}">${form(a ? 'grenze' : 'ok')}${a ? 'auffällig: ' + k.text : 'in Ordnung'}</span></div>`;
  }
  // Verlauf an einem Messpunkt ab vier Werten je Kanal; roter Bereich = auffällig
  const reihe = (messungen, ort, id) => messungen.map(m => ({ zeit: m.zeit, f: B.gueltig(m) })).filter(x => x.f && (x.f.ort || '').trim().toLowerCase() === ort.trim().toLowerCase() &&
    x.f.werte[id] !== null && x.f.werte[id] !== undefined).map(x => ({ zeit: x.zeit, v: x.f.werte[id] })).sort((a, b) => a.zeit - b.zeit);
  function verlaufHtml(ort) {
    if (!B.einsatz || !ort) return '';
    const teile = B.KANAL.map(k => ({ k, r: reihe(B.einsatz.messungen, ort, k.id) })).filter(x => x.r.length >= 4).map(({ k, r }) => {
      const t0 = r[0].zeit, t1 = r[r.length - 1].zeit, x = t => 4 + (t - t0) / ((t1 - t0) || 1) * 292, y = v => 68 - anteil(k.id, v) / 100 * 64;
      const [, , s] = SKALA[k.id], band = (a, b) => `<rect x="0" y="${Math.min(a, b)}" width="300" height="${Math.abs(a - b)}" fill="var(--crit-t)"/>`;
      const letzter = r[r.length - 1], a = auff(k, letzter.v);
      return `<figure><h3>${k.name} in ${k.einheit}</h3><svg viewBox="0 0 300 72" preserveAspectRatio="none" role="img" aria-label="${k.name}: ${r.map(p => uhr(p.zeit) + ' Uhr ' + zt(p.v)).join(', ')} ${k.einheit}">
        ${s.length === 2 ? band(y(s[0]), 72) + band(0, y(s[1])) : band(0, y(s[0]))}${s.map(v => `<line x1="0" x2="300" y1="${y(v)}" y2="${y(v)}" stroke="var(--crit)" stroke-width="1" vector-effect="non-scaling-stroke"/>`).join('')}
        <polyline points="${r.map(p => x(p.zeit).toFixed(1) + ',' + y(p.v).toFixed(1)).join(' ')}" fill="none" stroke="var(--ink)" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg>
        <figcaption><span>${uhr(t0)}</span><span class="mw-wort${a ? ' auff' : ''}">${form(a ? 'grenze' : 'ok')}zuletzt ${esc(zt(letzter.v))} ${k.einheit}</span><span>${uhr(t1)}</span></figcaption></figure>`;
    });
    return teile.length ? `<div class="mw-verlauf"><h2>Verlauf an diesem Messpunkt</h2>${teile.join('')}</div>` : '';
  }

  // ---------------------------------------------------------------- Punkte für die Karte (nur Messungen und Proben, bei denen ein Pin gesetzt wurde)
  // im Einsatz ab Einsatzbeginn, ohne Einsatz die von heute (X-am-Messwerte gibt es nur im Einsatz)
  // je Punkt: lat, lon, zeit, nr, art (ok/auff/grenze/probe), wort, was (Art der Messung), ort, zeilen [{ t, w, auff }], ziel, text
  function messpunkte() {
    const b = B.einsatz, ab = b ? b.beginn : new Date().setHours(0, 0, 0, 0);
    const aus = (b ? b.messungen : []).map(m => ({ zeit: m.zeit, f: B.gueltig(m) })).filter(x => x.f && x.f.pin)
      .map(({ zeit, f }) => ({ ...f.pin, zeit, art: B.kritisch(f) ? 'grenze' : 'ok', ziel: '#messung/zeigen/' + zeit, was: 'Mehrgasmessgerät X-am 5000', ort: f.ort || '',
        zeilen: [...vorhanden(f).map(k => ({ t: k.name, w: `${zt(f.werte[k.id])} ${k.einheit}`, auff: auff(k, f.werte[k.id]) })), ...(f.extra ? [{ t: 'Weitere Messung', w: f.extra }] : [])],
        text: [f.ort, ...vorhanden(f).map(k => `${k.name} ${zt(f.werte[k.id])} ${k.einheit}`)].filter(Boolean).join(' · ') }));
    // Röhrchen: Raute ab ETW-4, Dreieck bei Anzeige darunter bzw. ohne Bewertung, Kreis ohne Anzeige
    const ui = window.GSZMessenUI;
    for (const m of ui ? ui.daten().messungen : []) if (m.pin && m.beginn >= ab) {
      const z = ui.zeilen(m), stufen = z.map(x => x[4]).filter(Boolean);
      aus.push({ ...m.pin, zeit: m.beginn, ziel: '#messen/verlauf', was: m.lage === 'frei' ? ui.lageText(m) : 'Prüfröhrchen', ort: ui.ortText(m), text: [m.lage === 'frei' ? 'Eigene Messung' : 'Röhrchen', m.ort].filter(Boolean).join(' · '),
        zeilen: z.map(([t, w, bew, , st]) => ({ t, w: bew ? `${w} – ${bew}` : w, auff: st === 'etw1' || st === 'etw4' })),
        art: stufen.some(s => s === 'etw1' || s === 'etw4') ? 'grenze' : stufen.some(s => s !== 'neg') ? 'auff' : 'ok' });
    }
    const punkte = aus.sort((p, q) => p.zeit - q.zeit).map((p, i) => ({ ...p, nr: i + 1, wort: WORT[p.art] }));
    // Proben: Quadrat mit „P“ und der Zahl aus der Probennummer (eigene Zählung wie auf dem Probenbegleitschein)
    const pr = window.GSZProbenahme;
    return [...punkte, ...(pr ? pr.proben() : []).filter(p => p.pin && p.zeit >= ab).map(p => ({ ...p.pin, zeit: p.zeit, art: 'probe', wort: WORT.probe, probe: p.nr,
      nr: 'P' + (String(p.nr).match(/\d+/) || [''])[0].replace(/^0+(?=\d)/, ''), was: 'Probenahme', ort: p.ort || '', ziel: '#probe/' + encodeURIComponent(p.code),
      zeilen: [{ t: 'Probe', w: `${p.code} ${p.titel}` }, ...(p.bemerkung ? [{ t: 'Bemerkung', w: p.bemerkung }] : [])], text: ['Probe ' + p.nr, p.ort].filter(Boolean).join(' · ') }))];
  }
  const FARBE = { ok: '#1d7a43', auff: '#9a5b00', grenze: '#c62828', probe: '#455a64' };
  const punktTitel = p => p.art === 'probe' ? `Probe ${p.probe}${p.ort ? ': ' + p.ort : ''}` : `Messpunkt ${p.nr}: ${p.text} – ${p.wort}`;
  // kleines Fenster auf der Karte: Nummer, Art der Messung, Zeit, Bewertung, Ort und Werte (helle Fläche wie Leaflet und Google, daher feste Farben)
  const infoHtml = p => `<div class="mw-info"><b class="mw-info-kopf">${p.art === 'probe' ? 'Probe ' + esc(p.probe) : 'Messpunkt ' + p.nr}</b>
    <div class="mw-info-art">${esc(p.was)} · ${uhr(p.zeit)} Uhr</div>
    ${p.art === 'probe' ? '' : `<div class="mw-info-wort" style="color:${FARBE[p.art]}">${form(p.art)}${esc(p.wort)}</div>`}${p.ort ? `<div class="mw-info-art">${esc(p.ort)}</div>` : ''}
    ${p.zeilen.length ? `<table>${p.zeilen.map(z => `<tr${z.auff ? ' class="auff"' : ''}><th>${esc(z.t)}</th><td>${esc(z.w)}</td></tr>`).join('')}</table>` : '<div class="mw-info-art">Noch kein Ergebnis eingetragen.</div>'}
    <a class="mw-info-mehr" href="${esc(p.ziel)}">Öffnen</a></div>`;
  const punktHtml = p => `<span class="mw-punkt"><svg viewBox="0 0 24 24"><path d="${FORM[p.art]}" fill="${FARBE[p.art]}" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><text x="12" y="${p.art === 'auff' ? 18 : 16.5}" style="font-size:11px">${p.nr}</text></svg></span>`;
  // auf eine Leaflet-Karte zeichnen; liefert die Ebenen zum Entfernen
  const punkteZeichnen = (L, karte, { antippen = true } = {}) => messpunkte().map(p => {
    const m = L.marker([p.lat, p.lon], { title: punktTitel(p), interactive: antippen, keyboard: antippen, zIndexOffset: 600,
      icon: L.divIcon({ className: 'mw-punkt-anker', html: punktHtml(p), iconSize: [0, 0] }) }).addTo(karte);
    if (antippen) m.bindPopup(infoHtml(p), { maxWidth: 280, autoPanPadding: [16, 16], offset: [0, -12] });
    return m;
  });

  // ---------------------------------------------------------------- Feld „Auf der Karte einzeichnen“: Nein (Vorgabe) oder Pin von Hand setzen
  function pinFeld(el, pin, setzen, { frage = 'Messpunkt auf der Karte einzeichnen', tippen = 'Auf die Stelle tippen, an der gemessen wurde.', gesetzt = 'Messpunkt gesetzt.' } = {}) {
    if (!el) return;
    let an = !!pin, stand = pin || null, karte = null;
    const zeichnen = async () => {
      if (karte) { karte.remove(); karte = null; }
      el.innerHTML = `<h2>${frage}?</h2><div class="mw-pin-seg" role="group" aria-label="${frage}">
        <button type="button" data-pin="nein" aria-pressed="${!an}">Nein</button><button type="button" data-pin="ja" aria-pressed="${an}">Ja, Pin setzen</button></div>
        ${an ? `<div class="mw-karte" data-pin-karte><div class="ez-leer">Karte wird geladen …</div></div><div class="ez-klein" data-pin-text aria-live="polite"></div>` : ''}`;
      if (!an) return;
      const feld = el.querySelector('[data-pin-karte]'), text = el.querySelector('[data-pin-text]');
      const sagen = () => { text.textContent = stand ? gesetzt + ' Zum Verschieben an eine andere Stelle tippen.' : tippen; };
      sagen();
      try {
        const L = await GSZKarte.leaflet();
        if (!feld.isConnected) return;
        feld.innerHTML = '';
        const u = GSZKarte.unfallort(), punkte = messpunkte(), mitte = stand || u || punkte[punkte.length - 1] || MIEHLEN;
        karte = L.map(feld, { ...GSZKarte.FLUESSIG }).setView([mitte.lat, mitte.lon], 17);
        let grund = [];
        const ebene = art => { for (const e of grund) karte.removeLayer(e); grund = GSZKarte.ebenenErzeugen(L, art); for (const e of grund) e.addTo(karte); if (grund[0].bringToBack) grund[0].bringToBack(); };
        ebene(GSZKarte.ebeneGewaehlt()); GSZKarte.ebenenKnopf(L, karte, ebene);
        if (u) L.circleMarker([u.lat, u.lon], { radius: 8, color: '#fff', weight: 2, fillColor: '#c62828', fillOpacity: 1 }).bindTooltip('Unfallort').addTo(karte);
        punkteZeichnen(L, karte, { antippen: false });
        let nadel = null;
        const setzeNadel = () => { if (nadel) nadel.remove(); nadel = stand ? L.circleMarker([stand.lat, stand.lon], { radius: 12, color: '#fff', weight: 3, fillColor: '#1f5fbf', fillOpacity: 1 }).addTo(karte) : null; };
        setzeNadel();
        karte.on('click', e => { stand = { lat: e.latlng.lat, lon: e.latlng.lng }; setzeNadel(); sagen(); setzen(stand, an); });
      } catch (e) { feld.innerHTML = `<div class="ez-leer">Karte nicht verfügbar (${esc(e.message)}). Messpunkt als Text eintragen.</div>`; }
    };
    el.addEventListener('click', e => { const k = e.target.closest('[data-pin]'); if (!k) return; an = k.dataset.pin === 'ja'; setzen(an ? stand : null, an); zeichnen(); });
    zeichnen();
  }

  // ---------------------------------------------------------------- Ansicht #messung: neu · korr/<zeit> · zeigen/<zeit>
  const el = E.ansichtElement('messungansicht');
  const kopf = (titel, unter = '') => { el.innerHTML = ''; el.classList.remove('mit-liste'); el.appendChild(E.kopf({ titel, unter, eltern: 'messen' })); };
  const leer = (text, knopf) => el.insertAdjacentHTML('beforeend', `<section class="kachel ez-karte eb-leer"><div>${text}</div>${knopf}</section>`);
  const beginnenKnopf = '<a class="knopf primaer gross" href="#doku">Einsatz beginnen</a>';
  const LOESCH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6h11v12H9l-5-6z"/><path d="m12 9.500 5 5m0-5-5 5"/></svg>';
  const ziffernHtml = (komma = true) => `<div class="gsz-ziffern" role="group" aria-label="Ziffernblock">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(z => `<button type="button" data-ziffer="${z}">${z}</button>`).join('')}
    ${komma ? '<button type="button" data-ziffer="," aria-label="Komma">,</button>' : '<button type="button" data-ziffer="leer" aria-label="Alles löschen">C</button>'}<button type="button" data-ziffer="0">0</button><button type="button" data-ziffer="weg" aria-label="Letzte Ziffer löschen">${LOESCH}</button></div>`;

  function eingabe(alt) {
    const start = alt ? B.gueltig(alt) : { werte: {}, ort: '', extra: '', pin: null };
    let pin = start.pin || null, pinAn = !!pin, aktiv = 0;
    kopf(alt ? 'Messung korrigieren' : 'Neue Messung', alt ? `eingetragen ${uhr(alt.zeit)} – die alte Fassung bleibt durchgestrichen stehen` : 'X-am 5000');
    const orte = [...new Set(B.einsatz.messungen.map(B.gueltig).filter(Boolean).map(m => (m.ort || '').trim()).filter(Boolean))].slice(0, 6);
    el.insertAdjacentHTML('beforeend', `<form id="eb-mess" class="mw-grund">
      <section class="kachel ez-karte"><h2>Messwerte</h2><div class="mw-felder">${B.KANAL.map(k => { const v = start.werte[k.id];
        return `<label data-feld="${k.id}">${k.name} in ${k.einheit}<input data-kanal="${k.id}" inputmode="none" autocomplete="off" maxlength="7" value="${v === null || v === undefined ? '' : esc(zt(v))}"><small></small></label>`; }).join('')}</div></section>
      <section class="kachel ez-karte">${ziffernHtml()}</section>
      <section class="kachel ez-karte breit"><h2>Messpunkt</h2><div class="eb-zeile"><label class="eb-feld">Ort der Messung<input id="eb-mess-ort" list="mw-orte" maxlength="80" autocomplete="off" placeholder="z. B. Punkt 1, Keller, Nordseite" value="${esc(start.ort || '')}"></label>
        <datalist id="mw-orte">${orte.map(o => `<option value="${esc(o)}">`).join('')}</datalist>
        <label class="eb-feld">Weitere Messung<input id="eb-mess-extra" maxlength="80" autocomplete="off" placeholder="z. B. Röhrchen, PID, pH" value="${esc(start.extra || '')}"></label></div></section>
      <section class="kachel ez-karte breit" id="mw-pin"></section>
      <div class="gsz-fuss"><button type="button" class="knopf" id="mw-weiter"></button><button type="submit" class="knopf primaer">${alt ? 'Korrektur eintragen' : 'Messung eintragen'}</button></div></form>`);
    const f = el.querySelector('#eb-mess'), felder = [...f.querySelectorAll('[data-kanal]')], weiter = f.querySelector('#mw-weiter');
    const pruefen = i => { const k = B.KANAL.find(x => x.id === i.dataset.kanal), v = zahl(i.value), a = auff(k, v), l = i.closest('label');
      l.classList.toggle('auff', a); l.querySelector('small').textContent = a ? 'auffällig: ' + k.text : i.value.trim() && v === null ? 'keine Zahl' : ''; };
    const waehlen = (n, fokus = true) => { aktiv = n; felder.forEach((x, i) => x.closest('label').classList.toggle('an', i === n));
      weiter.hidden = n >= felder.length - 1; if (!weiter.hidden) weiter.textContent = 'Weiter zu ' + B.KANAL[n + 1].name; if (fokus) felder[n].focus(); };
    felder.forEach((i, n) => { pruefen(i); i.addEventListener('focus', () => waehlen(n, false)); i.addEventListener('input', () => pruefen(i)); });
    f.querySelector('.gsz-ziffern').addEventListener('click', e => {
      const z = (e.target.closest('[data-ziffer]') || { dataset: {} }).dataset.ziffer, i = felder[aktiv];
      if (z === undefined) return;
      i.value = z === 'weg' ? i.value.slice(0, -1) : z === ',' && i.value.includes(',') ? i.value : (i.value + z).slice(0, 7);
      pruefen(i);
    });
    // der Ziffernblock soll dem Feld den Fokus nicht nehmen
    f.querySelector('.gsz-ziffern').addEventListener('pointerdown', e => e.preventDefault());
    weiter.addEventListener('click', () => waehlen(aktiv + 1));
    waehlen(0, false);
    pinFeld(f.querySelector('#mw-pin'), pin, (p, an) => { pin = p; pinAn = an; });
    f.addEventListener('submit', e => {
      e.preventDefault();
      const kaputt = felder.find(i => i.value.trim() && zahl(i.value) === null);
      if (kaputt) { meldung('„' + kaputt.value + '“ ist keine Zahl.', 4000); kaputt.focus(); return; }
      const werte = {}; for (const i of felder) werte[i.dataset.kanal] = zahl(i.value);
      const extra = f.querySelector('#eb-mess-extra').value.trim(), ort = f.querySelector('#eb-mess-ort').value.trim();
      if (Object.values(werte).every(v => v === null) && !extra) { meldung('Noch keine Messwerte eingetragen.', 4000); return; }
      if (pinAn && !pin) { meldung('Messpunkt auf der Karte antippen oder „Nein“ wählen.', 5000); f.querySelector('#mw-pin').scrollIntoView({ block: 'center' }); return; }
      const neu = { werte, extra, ort, ...(pin ? { pin } : {}) };
      if (!B.aktiv()) { meldung('Der Einsatz ist beendet – die Messung wurde nicht eingetragen.', 6000); return; }
      const zeit = alt ? alt.zeit : Date.now();
      if (alt) B.korrigieren(alt, neu); else { B.einsatz.messungen.unshift({ zeit, ...neu }); B.sichern(); }
      location.replace('#messung/zeigen/' + zeit);
    });
  }
  function gross(m) {
    const g = B.gueltig(m), n = B.einsatz.messungen.slice().sort((p, q) => p.zeit - q.zeit).indexOf(m) + 1;
    kopf('Messung ' + n, `${uhr(m.zeit)}${g && g.ort ? ' · ' + esc(g.ort) : ''}`);
    const p = messpunkte().find(x => x.zeit === m.zeit);
    el.insertAdjacentHTML('beforeend', `<section class="kachel ez-karte">${g ? vorhanden(g).map(k => kanalHtml(k, g.werte[k.id])).join('') + (g.extra ? `<p><b>Weitere Messung:</b> ${esc(g.extra)}</p>` : '') : `<div class="mw-wort">Diese Messung wurde um ${uhr(m.zeit)} eingetragen und um ${uhr(m.weg)} gestrichen.</div>`}
      ${g ? verlaufHtml(g.ort || '') : ''}</section>
      ${g ? `<section class="kachel ez-karte"><h2>Messpunkt</h2><div>${g.ort ? esc(g.ort) : 'kein Ort eingetragen'}</div><div class="ez-klein">${p ? `auf der Karte: Nummer ${p.nr} (${p.wort}) · ${g.pin.lat.toFixed(5)}, ${g.pin.lon.toFixed(5)}` : 'nicht auf der Karte eingezeichnet'}</div></section>` : ''}
      ${(m.korr && m.korr.length) || m.weg ? `<section class="kachel ez-karte"><h2>Fassungen</h2><ul class="eb-achse">${B.achseHtml({ tagebuch: [], messungen: [m] })}</ul></section>` : ''}
      ${g && B.aktiv() ? `<div class="gsz-fuss"><a class="knopf" href="#protokoll/xam/${m.zeit}">Messprotokoll</a><a class="knopf" href="#messung/korr/${m.zeit}">Korrigieren</a><button type="button" class="knopf" data-streichen>Streichen</button><a class="knopf primaer" href="#messung/neu">Neue Messung</a></div>` : ''}`);
    GSZLeitstand.liste(el, 'Messungen', B.einsatz.messungen.map(x => ['#messung/zeigen/' + x.zeit, `<span>${uhr(x.zeit)}<small>${kurzHtml(x)}</small></span>`, x === m]));
    const s = el.querySelector('[data-streichen]');
    if (s) s.addEventListener('click', () => { if (!confirm('Messung streichen? Sie bleibt durchgestrichen im Tagebuch und im Bericht stehen.')) return; B.streichen(m); gross(m); });
  }
  GSZ.ansicht('messung', { element: el, titel: () => 'Messung', anzeigen(p) {
    const [art, zeit] = String(p || 'neu').split('/');
    if (!B.aktiv()) { kopf('Messung'); leer('Messwerte gehören zu einem laufenden Einsatz.', beginnenKnopf); return; }
    const m = zeit && finde(zeit);
    if (art === 'neu') eingabe(null);
    else if (!m) { kopf('Messung'); leer('Diese Messung gehört nicht zum laufenden Einsatz.', '<a class="knopf" href="#messen">Zu den Messungen</a>'); }
    else if (art === 'korr' && !m.weg) eingabe(m);
    else gross(m);
  } });

  // ---------------------------------------------------------------- Karte „Messwerte“ oben in #messen
  const kurz = f => [f.ort, ...vorhanden(f).map(k => `${k.name} ${zt(f.werte[k.id])}`), f.extra].filter(Boolean).join(' · ');
  const kurzHtml = m => { const x = B.gueltig(m); return x ? esc(kurz(x)) : `<del>${esc(kurz(B.fassungen(m).pop().f))}</del>`; };
  function karteHtml() {
    if (!B.aktiv()) return `<section class="kachel ez-karte eb-leer" id="mw-start"><h2>Messwerte X-am 5000</h2><div>Im laufenden Einsatz kommen die Werte ins Einsatztagebuch. Ohne Einsatz: über „Eigene Messung“ festhalten.</div><div class="ez-aktionen"><a class="knopf" href="#messen/frei">Eigene Messung</a><a class="knopf" href="#doku">Einsatz beginnen</a></div></section>`;
    const alle = B.einsatz.messungen, letzte = alle.find(m => !m.weg), g = letzte && B.gueltig(letzte);
    return `<section class="kachel ez-karte" id="mw-start"><h2>Messwerte X-am 5000</h2>
      ${g ? `<div class="ez-klein">zuletzt ${uhr(letzte.zeit)}${g.ort ? ' · ' + esc(g.ort) : ''}</div>${vorhanden(g).map(k => kanalHtml(k, g.werte[k.id])).join('')}${verlaufHtml(g.ort || '')}` : '<div class="ez-klein">Noch keine Messung in diesem Einsatz.</div>'}
      ${alle.length ? `<ul class="mw-liste" id="mw-liste">${alle.map(m => { const x = B.gueltig(m);
        return `<li><a href="#messung/zeigen/${m.zeit}"><b>${uhr(m.zeit)}</b><span>${kurzHtml(m)}</span><span class="mw-wort${x && B.kritisch(x) ? ' auff' : ''}">${x ? form(B.kritisch(x) ? 'grenze' : 'ok') + (B.kritisch(x) ? 'auffällig' : 'in Ordnung') : 'gestrichen'}</span></a></li>`; }).join('')}</ul>` : ''}</section>`;
  }
  window.GSZMesswerte = { karteHtml, messpunkte, punkteZeichnen, punktHtml, punktTitel, infoHtml, pinFeld, ziffernHtml, kanalHtml, form };
})();
