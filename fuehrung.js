// Führung im laufenden Einsatz: Trupp-Zeiten (#trupps, DESIGN.md 8.12), GAMS-Schritte (#gams, 8.11), Lagemeldung zum Vorlesen (#lagemeldung).
// Alles steht im laufenden Einsatz (GSZBericht.einsatz: trupps, gams) und damit auch nach einem Neustart wieder da.
(function () {
  'use strict';
  const E = window.GSZEinsatz, GSZ = window.GSZ, B = window.GSZBericht, { esc, meldung, I } = E, uhr = B.uhr;
  const p2 = n => String(n).padStart(2, '0');
  const zeitText = s => s >= 3600 ? `${Math.floor(s / 3600)}:${p2(Math.floor(s % 3600 / 60))}:${p2(s % 60)}` : `${p2(Math.floor(s / 60))}:${p2(s % 60)}`;
  const stil = document.createElement('style');
  stil.textContent = `
  .fu-trupp { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: .1rem .75rem; align-items: center; padding: .9rem 0; border-top: 1px solid var(--line); }
  .fu-trupp:first-of-type { border-top: 0; } .fu-trupp .name { font-size: var(--schrift-s); font-weight: 600; } .fu-trupp .zeit { font-size: var(--schrift-3xl); font-weight: 700; line-height: 1.1; font-variant-numeric: tabular-nums; }
  .fu-trupp .bezug { font-size: var(--schrift-s); color: var(--muted); } .fu-trupp .knopf { min-height: 56px; grid-column: 2; grid-row: 1 / 4; }
  .fu-trupp .stand { grid-column: 1 / -1; font-weight: 600; font-size: var(--schrift-s); } .fu-trupp[data-z="vorwarnung"] :is(.zeit, .stand) { color: var(--warn); } .fu-trupp[data-z="ueber"] :is(.zeit, .stand) { color: var(--crit); }
  .fu-balken { grid-column: 1 / -1; height: 4px; margin-top: .4rem; border-radius: 2px; background: var(--line); overflow: hidden; } .fu-balken i { display: block; height: 100%; background: var(--akzent-voll); }
  .fu-trupp[data-z="vorwarnung"] .fu-balken i { background: var(--warn); } .fu-trupp[data-z="ueber"] .fu-balken i { background: var(--crit-voll); }
  .fu-gams { list-style: none; margin: 0; padding: 0; } .fu-gams li { display: grid; grid-template-columns: 28px minmax(0, 1fr) auto; gap: .75rem; align-items: center; min-height: 64px; border-top: 1px solid var(--line); }
  .fu-gams li:first-child { border-top: 0; } .fu-marke { width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center; font-weight: 700; box-shadow: inset 0 0 0 2px var(--rand-stark); }
  .fu-gams .fertig .fu-marke { background: var(--good-voll); color: #fff; box-shadow: none; } .fu-gams [aria-current] .fu-marke { background: var(--akzent-voll); color: #fff; box-shadow: none; }
  .fu-marke svg { width: 16px; height: 16px; } .fu-gams b { display: block; } .fu-gams small { color: var(--muted); font-size: var(--schrift-s); } .fu-gams .knopf { min-height: 48px; min-width: 7rem; }
  .fu-text p { font-size: var(--schrift-l); line-height: 1.5; margin: .2rem 0 1rem; max-width: 60ch; } .fu-text h2 { margin-bottom: 0; }
  .fu-form { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); gap: .6rem; }
  `;
  document.head.appendChild(stil);
  const HAKEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>';

  // ---------------------------------------------------------------- Trupps
  // Zustand eines Trupps zu einem Zeitpunkt; Vorwarnung ab 80 % der selbst gewählten Alarmzeit (DESIGN.md 8.12)
  function truppStand(t, jetzt = Date.now()) {
    const s = Math.max(0, Math.floor(((t.ende || jetzt) - t.start) / 1000)), ziel = (t.alarm || 0) * 60;
    const zustand = t.ende ? 'beendet' : ziel && s >= ziel ? 'ueber' : ziel && s >= ziel * .8 ? 'vorwarnung' : 'laeuft';
    const text = zustand === 'ueber' ? `überschritten seit ${zeitText(s - ziel)}` : zustand === 'vorwarnung' ? `Vorwarnung, noch ${zeitText(ziel - s)}` : zustand === 'beendet' ? `zurück um ${uhr(t.ende)} Uhr` : ziel ? `noch ${zeitText(ziel - s)}` : 'läuft';
    return { s, zustand, text, zeit: zeitText(s), anteil: ziel ? Math.min(100, s / ziel * 100) : 0 };
  }
  const trupps = () => (B.einsatz && B.einsatz.trupps) || [];
  const laufende = () => trupps().filter(t => !t.ende);
  const el = E.ansichtElement('truppsansicht');
  const anfang = (wurzel, titel, unter) => { wurzel.innerHTML = ''; wurzel.appendChild(E.kopf({ titel, unter, eltern: 'start' }));
    if (B.aktiv()) return true;
    wurzel.insertAdjacentHTML('beforeend', '<section class="kachel ez-karte eb-leer"><div>Es läuft kein Einsatz.</div><a class="knopf primaer gross" href="#doku">Einsatz beginnen</a></section>'); return false; };
  const truppHtml = t => { const st = truppStand(t); return `<div class="fu-trupp" data-trupp="${t.id}" data-z="${st.zustand}"><span class="name">${esc(t.name)}</span><span class="zeit">${st.zeit}</span>
    <span class="bezug">seit ${uhr(t.start)} Uhr${t.alarm ? ` · Alarm bei ${zeitText(t.alarm * 60)}` : ' · ohne Alarmzeit'}</span>${t.ende ? '' : '<button type="button" class="knopf" data-zurueck-trupp>Trupp zurück</button>'}
    <span class="stand">${st.text}</span>${t.alarm ? `<span class="fu-balken" aria-hidden="true"><i style="width:${st.anteil}%"></i></span>` : ''}</div>`; };
  function truppsZeigen() {
    if (!anfang(el, 'Trupps', 'Zeiten unter CSA')) return;
    const alarm = localStorage.getItem('gsz-trupp-alarm') || '';
    el.insertAdjacentHTML('beforeend', `<section class="kachel ez-karte"><h2>Im Einsatz</h2><div id="fu-liste"></div></section>
      <section class="kachel ez-karte"><h2>Trupp starten</h2><form id="fu-neu" class="fu-form"><label class="eb-feld">Bezeichnung<input name="name" maxlength="40" autocomplete="off" value="Trupp ${trupps().length + 1}"></label>
        <label class="eb-feld">Alarm nach (Minuten)<input name="alarm" inputmode="numeric" maxlength="3" autocomplete="off" value="${esc(alarm)}" placeholder="z. B. 20"></label></form>
        <div class="ez-klein" style="margin-top:.6rem">Die Anzeige unterstützt, sie ersetzt nicht die Atemschutzüberwachung.</div></section>
      <div class="gsz-fuss"><button type="submit" form="fu-neu" class="knopf primaer">${I.plus}Trupp starten</button></div>`);
    el.querySelector('#fu-neu').addEventListener('submit', e => {
      e.preventDefault();
      const f = e.target, name = f.name.value.trim() || 'Trupp ' + (trupps().length + 1), alarm = Math.max(0, Math.round(Number(f.alarm.value)) || 0);
      try { localStorage.setItem('gsz-trupp-alarm', alarm || ''); } catch { /* privat */ }
      const b = B.einsatz; b.trupps = b.trupps || [];
      b.trupps.push({ id: 't' + Date.now(), name, start: Date.now(), alarm });
      B.eintragen(`${name} unter CSA${alarm ? `, Alarm nach ${alarm} min` : ''}`, 'system');
      truppsZeigen();
    });
    listeZeigen();
  }
  const listeZeigen = () => { const l = el.querySelector('#fu-liste'); if (!l) return;
    l.innerHTML = laufende().map(truppHtml).join('') + trupps().filter(t => t.ende).map(truppHtml).join('') || '<div class="ez-leer">Noch kein Trupp gestartet. Bezeichnung und Alarmzeit eintragen, dann starten.</div>'; };
  el.addEventListener('click', e => { const k = e.target.closest('[data-zurueck-trupp]'); if (!k) return;
    const t = trupps().find(x => x.id === k.closest('[data-trupp]').dataset.trupp); if (!t || t.ende) return;
    t.ende = Date.now(); B.eintragen(`${t.name} zurück nach ${truppStand(t).zeit}`, 'system'); truppsZeigen(); });
  // Ansagen für Vorwarnung (höflich) und Überschreitung (sofort); Sekunden werden nicht angesagt
  const ansage = art => { const d = document.createElement('div'); d.className = 'gsz-ebene'; d.setAttribute('aria-live', art); d.style.cssText = 'position:absolute;top:0;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)'; document.body.appendChild(d); return d; };
  const leise = ansage('polite'), laut = ansage('assertive'), gemeldet = new Map();
  function takt() {
    if (!B.aktiv()) return;
    for (const t of laufende()) {
      const st = truppStand(t), vorher = gemeldet.get(t.id);
      const z = document.querySelector(`main.aktiv [data-trupp="${t.id}"]`);
      if (z) { z.dataset.z = st.zustand; z.querySelector('.zeit').textContent = st.zeit; z.querySelector('.stand').textContent = st.text; const b = z.querySelector('.fu-balken i'); if (b) b.style.width = st.anteil + '%'; }
      if (vorher === st.zustand) continue;
      gemeldet.set(t.id, st.zustand);
      if (st.zustand === 'vorwarnung') { leise.textContent = `${t.name}: ${st.text}`; meldung(`${t.name}: ${st.text}`, 10000); }
      if (st.zustand === 'ueber') { laut.textContent = `${t.name}: Alarmzeit überschritten`; meldung(`${t.name}: Alarmzeit ${t.alarm} min überschritten`, 0); }
    }
  }
  setInterval(takt, 1000);
  GSZ.ansicht('trupps', { element: el, titel: () => 'Trupps', anzeigen: truppsZeigen });

  // ---------------------------------------------------------------- GAMS
  const SCHRITTE = [['g', 'Gefahr erkennen'], ['a', 'Absperren'], ['m', 'Menschenrettung durchführen'], ['s', 'Spezialkräfte alarmieren']];
  const gams = () => (B.einsatz && B.einsatz.gams) || {};
  const gamsAktuell = () => SCHRITTE.findIndex(([id]) => !gams()[id]);
  const gEl = E.ansichtElement('gamsansicht');
  function gamsZeigen() {
    if (!anfang(gEl, 'GAMS', B.aktiv() ? (gamsAktuell() < 0 ? 'alle vier Schritte erledigt' : `Schritt ${gamsAktuell() + 1} von 4`) : '')) return;
    const n = gamsAktuell();
    gEl.insertAdjacentHTML('beforeend', `<section class="kachel ez-karte"><ol class="fu-gams">${SCHRITTE.map(([id, t], i) => { const z = gams()[id];
      return `<li class="${z ? 'fertig' : ''}"${i === n ? ' aria-current="step"' : ''}><span class="fu-marke" aria-hidden="true">${z ? HAKEN : i + 1}</span><span><b>${t}</b><small>${z ? `erledigt ${uhr(z)} Uhr` : i === n ? 'als Nächstes' : 'offen'}</small></span>
        <button type="button" class="knopf${i === n ? ' primaer' : ''}" data-gams="${id}">${z ? 'Zurücknehmen' : 'Erledigt'}</button></li>`; }).join('')}</ol>
      <div class="ez-klein" style="margin-top:.6rem">Jeder Schritt lässt sich jederzeit abhaken und wird mit Uhrzeit ins Tagebuch geschrieben.</div></section>`);
  }
  gEl.addEventListener('click', e => { const k = e.target.closest('[data-gams]'); if (!k || !B.aktiv()) return;
    const id = k.dataset.gams, t = SCHRITTE.find(x => x[0] === id)[1], b = B.einsatz; b.gams = b.gams || {};
    if (b.gams[id]) { delete b.gams[id]; B.eintragen(`GAMS: ${t} – zurückgenommen`, 'system'); } else { b.gams[id] = Date.now(); B.eintragen(`GAMS: ${t} – erledigt`, 'system'); }
    gamsZeigen(); });
  GSZ.ansicht('gams', { element: gEl, titel: () => 'GAMS', anzeigen: gamsZeigen });
  const gamsLeiste = () => { const n = gamsAktuell(); return `<a class="lt-gams" href="#gams" aria-label="GAMS, ${n < 0 ? 'alle vier Schritte erledigt' : `Schritt ${n + 1} von 4: ${SCHRITTE[n][1]}`}">${SCHRITTE.map(([id, t], i) =>
    `<span class="${gams()[id] ? 'fertig' : ''}"${i === n ? ' data-jetzt' : ''}><span class="fu-marke" aria-hidden="true">${gams()[id] ? HAKEN : id.toUpperCase()}</span><small>${t.split(' ')[0].replace('Menschenrettung', 'Menschen\u00ADrettung').replace('Spezialkräfte', 'Spezial\u00ADkräfte')}</small></span>`).join('')}</a>`; };

  // ---------------------------------------------------------------- Lagemeldung zum Vorlesen
  function lagemeldung(b = B.einsatz) {
    const L = window.GSZLeitstand.lage(), s = L && L.stoff, gueltig = b.messungen.map(m => ({ zeit: m.zeit, f: B.gueltig(m) })).filter(x => x.f).slice(0, 3);
    const massnahmen = [...SCHRITTE.filter(([id]) => (b.gams || {})[id]).map(([id, t]) => `${t} um ${uhr(b.gams[id])} Uhr erledigt`),
      ...b.tagebuch.filter(t => ['notiz', undefined].includes(t.art)).map(t => ({ zeit: t.zeit, f: B.gueltig(t) })).filter(x => x.f && !/^Lagemeldung/.test(x.f.text)).slice(0, 4).reverse().map(x => `${x.f.text} (${uhr(x.zeit)} Uhr)`),
      ...(b.trupps || []).filter(t => !t.ende).map(t => `${t.name} seit ${uhr(t.start)} Uhr unter CSA`)];
    return [['Lage', [b.stichwort || 'Gefahrstoffeinsatz', b.ort, `Beginn ${uhr(b.beginn)} Uhr`].filter(Boolean).join(', ') + '. ' +
        (s ? `Stoff: ${s.name}${s.un ? ', UN ' + s.un : ''}${s.kemler ? ', Gefahrnummer ' + s.kemler : ''}.${L.gefahr_m ? ` Gefahrenbereich ${L.gefahr_m} Meter` : ''}${L.absperr_m ? `, Absperrbereich ${L.absperr_m} Meter` : ''}${L.gefahr_m ? '.' : ''}` : 'Stoff noch nicht bekannt.')],
      ['Maßnahmen', massnahmen.length ? massnahmen.join('. ') + '.' : 'Noch keine Maßnahmen eingetragen.'],
      ['Messung', gueltig.length ? gueltig.map(({ zeit, f }) => `${uhr(zeit)} Uhr${f.ort ? ', ' + f.ort : ''}: ${[...B.KANAL.filter(k => f.werte[k.id] !== null && f.werte[k.id] !== undefined).map(k => `${k.name} ${String(f.werte[k.id]).replace('.', ',')} ${k.einheit}${k.auff(f.werte[k.id]) ? ' (auffällig)' : ''}`), f.extra].filter(Boolean).join(', ')}`).join('. ') + '.' : 'Noch keine Messung.'],
      ['Wind', L && L.von !== null ? `Wind aus ${L.aus}, Ausbreitung nach ${L.nach}.` : 'Windrichtung nicht bekannt.']];
  }
  const mEl = E.ansichtElement('lagemeldungansicht');
  function meldungZeigen() {
    if (!anfang(mEl, 'Lagemeldung', 'zum Vorlesen am Funk')) return;
    const t = lagemeldung();
    mEl.insertAdjacentHTML('beforeend', `<section class="kachel ez-karte fu-text">${t.map(([h, p]) => `<h2>${h}</h2><p>${esc(p)}</p>`).join('')}</section>
      <div class="gsz-fuss"><button type="button" class="knopf primaer" id="fu-abgesetzt">Als abgesetzt eintragen</button></div>`);
    mEl.querySelector('#fu-abgesetzt').addEventListener('click', () => { B.eintragen('Lagemeldung abgesetzt: ' + t.map(([h, p]) => `${h}: ${p}`).join(' ')); meldung('Lagemeldung ins Tagebuch eingetragen.', 3000); GSZ.zeige('doku'); });
  }
  GSZ.ansicht('lagemeldung', { element: mEl, titel: () => 'Lagemeldung', anzeigen: meldungZeigen });

  // Was beim Beenden noch offen ist
  function offenes(b) {
    const roehrchen = window.GSZMessenUI ? GSZMessenUI.daten().messungen.filter(m => !m.ende && m.beginn >= b.beginn && (GSZMessenUI.stufen(m).length || m.ort)) : [];
    return [...(b.trupps || []).filter(t => !t.ende).map(t => ({ was: t.name, text: 'ist noch unter CSA.' })), ...(roehrchen.length ? [{ was: 'Messen', text: 'Eine Röhrchen-Messung ist noch nicht abgeschlossen.' }] : [])];
  }
  window.GSZFuehrung = { truppStand, laufende, offenes, lagemeldung, gamsLeiste, truppHtml, zeitText, SCHRITTE };
})();
