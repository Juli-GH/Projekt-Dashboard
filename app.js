/* Projekt-Dashboard – Prototyp. Keine Pakete, keine Datenbank.
   Daten: beim ersten Start aus daten.json, danach im localStorage dieses Browsers. */
{
  const SPEICHER = 'projektDashboard.v1';
  const STATUS = { offen: 'offen', eingereicht: 'eingereicht', rueckfrage: 'Rückfrage', freigegeben: 'freigegeben' };
  const AMPELN = ['Grün', 'Gelb', 'Rot'];
  const BEWERTUNGEN = ['niedrig', 'mittel', 'hoch'];

  let daten = null;
  const ui = { rolle: 'lesend', pl: '', ansicht: 'dashboard', projektId: null, filterBereich: '', filterAbteilung: '', hinweis: null, entwurf: null, fehler: [] };

  const $ = (s) => document.querySelector(s);
  const inhalt = $('#inhalt');

  /* ---------- Hilfsfunktionen ---------- */
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const euroFmt = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
  const euro = (cent) => (cent == null ? '–' : euroFmt.format(cent / 100));
  const datum = (iso) => { if (!iso) return '–'; const [j, m, t] = iso.split('-'); return `${t}.${m}.${j}`; };
  const monatText = (m) => { if (!m) return '–'; const [j, mm] = m.split('-'); return `${mm}/${j}`; };
  const naechsterMonat = (m) => { let [j, mm] = m.split('-').map(Number); mm += 1; if (mm > 12) { mm = 1; j += 1; } return `${j}-${String(mm).padStart(2, '0')}`; };
  const ampelKlasse = (a) => ({ 'Grün': 'gruen', 'Gelb': 'gelb', 'Rot': 'rot' }[a] || '');
  const ampel = (a) => (a ? `<span class="ampel ${ampelKlasse(a)}">${esc(a)}</span>` : '–');
  const projekt = (id) => daten.projekte.find((p) => p.id === id);
  const meldungen = (id) => daten.meldungen.filter((m) => m.projektId === id);
  const aktuelleMeldung = (id) => daten.meldungen.find((m) => m.projektId === id && m.monat === daten.aktuellerMonat);
  const freigegebene = (id) => meldungen(id).filter((m) => m.status === 'freigegeben').sort((a, b) => b.monat.localeCompare(a.monat));
  const letzteFreigabe = (id) => freigegebene(id)[0];
  const td = (label, html, klasse = '') => `<td data-l="${esc(label)}"${klasse ? ` class="${klasse}"` : ''}>${html}</td>`;

  /* Hinweise (nur Warnungen, blockieren nichts) */
  function hinweise(p, m) {
    const h = [];
    if (!p || !m) return h;
    if (m.laufzeitprognose && m.laufzeitprognose > p.ende) h.push('Verzug');
    if (m.kostenprognoseCent != null && m.kostenprognoseCent > p.budgetCent) h.push('Budget überschritten');
    if (m.istKostenCent != null && m.kostenprognoseCent != null && m.istKostenCent > m.kostenprognoseCent) h.push('Ist-Kosten über Kostenprognose');
    return h;
  }
  const hinweisMarken = (liste) => liste.map((x) => `<span class="marke warn">${esc(x)}</span>`).join('') || '–';

  /* ---------- Speichern und Laden ---------- */
  function speichern() {
    try { localStorage.setItem(SPEICHER, JSON.stringify(daten)); return true; }
    catch { ui.hinweis = { art: 'fehler', text: 'Speichern im Browser ist nicht möglich. Eingaben gehen beim Neuladen verloren.' }; return false; }
  }
  async function testdatenLaden() {
    const r = await fetch('daten.json', { cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }
  async function laden() {
    try { const s = localStorage.getItem(SPEICHER); if (s) { daten = JSON.parse(s); return; } } catch { /* Browser-Speicher nicht verfügbar */ }
    daten = await testdatenLaden();
    speichern();
  }

  /* ---------- Rahmen: Rolle und Navigation ---------- */
  const ANSICHTEN = {
    lesend: [['dashboard', 'Dashboard']],
    pl: [['meine', 'Meine Projekte'], ['dashboard', 'Dashboard']],
    ppm: [['dashboard', 'Dashboard'], ['pruefung', 'Prüfung'], ['anlage', 'Projektanlage'], ['export', 'Export']],
  };
  function rahmen() {
    $('#monat').textContent = monatText(daten.aktuellerMonat);
    const plWahl = $('#pl-wahl');
    plWahl.innerHTML = daten.projektleitungen.map((n) => `<option${n === ui.pl ? ' selected' : ''}>${esc(n)}</option>`).join('');
    if (!ui.pl) ui.pl = daten.projektleitungen[0] || '';
    const istPl = ui.rolle === 'pl';
    plWahl.hidden = !istPl; $('#pl-label').hidden = !istPl;
    const aktiv = ['detail', 'formular'].includes(ui.ansicht) ? ui.zurueck : ui.ansicht;
    $('#nav').innerHTML = ANSICHTEN[ui.rolle].map(([k, t]) =>
      `<button type="button" data-aktion="ansicht" data-wert="${k}"${k === aktiv ? ' aria-current="page"' : ''}>${esc(t)}</button>`).join('');
  }
  function gehe(ansicht, extra = {}) {
    if (['detail', 'formular', 'pruefen'].includes(ansicht)) ui.zurueck = ['detail', 'formular', 'pruefen'].includes(ui.ansicht) ? ui.zurueck : ui.ansicht;
    Object.assign(ui, { ansicht, fehler: [] }, extra);
    zeichnen(true);
  }

  /* ---------- Ansichten ---------- */
  function hinweisBox() {
    if (!ui.hinweis) return '';
    const h = ui.hinweis; ui.hinweis = null;
    return `<div class="meldung ${h.art}" role="${h.art === 'fehler' ? 'alert' : 'status'}">${esc(h.text)}</div>`;
  }

  function dashboard() {
    const bereiche = Object.keys(daten.bereiche);
    const abteilungen = ui.filterBereich ? daten.bereiche[ui.filterBereich] || [] : bereiche.flatMap((b) => daten.bereiche[b]);
    const zeilen = daten.projekte
      .filter((p) => (!ui.filterBereich || p.bereich === ui.filterBereich) && (!ui.filterAbteilung || p.abteilung === ui.filterAbteilung))
      .map((p) => ({ p, m: letzteFreigabe(p.id) }))
      .filter((x) => x.m);
    const tabelle = zeilen.length ? `
      <div class="scroll"><table class="stack">
        <thead><tr><th>Projekt-ID</th><th>Projektname</th><th>Bereich</th><th>Abteilung</th><th>Ampel</th><th class="zahl">Fortschritt in %</th>
        <th>Laufzeitprognose</th><th class="zahl">Budget</th><th class="zahl">Kostenprognose</th><th class="zahl">Ist-Kosten</th><th>Berichtsmonat</th><th>Hinweise</th></tr></thead>
        <tbody>${zeilen.map(({ p, m }) => `<tr>
          ${td('Projekt-ID', `<button type="button" class="link" data-aktion="detail" data-wert="${esc(p.id)}">${esc(p.id)}</button>`)}
          ${td('Projektname', esc(p.name), 'name')}${td('Bereich', esc(p.bereich))}${td('Abteilung', esc(p.abteilung))}
          ${td('Ampel', ampel(m.ampel))}${td('Fortschritt in %', esc(m.fortschritt), 'zahl')}${td('Laufzeitprognose', datum(m.laufzeitprognose))}
          ${td('Budget', euro(p.budgetCent), 'zahl')}${td('Kostenprognose', euro(m.kostenprognoseCent), 'zahl')}${td('Ist-Kosten', euro(m.istKostenCent), 'zahl')}
          ${td('Berichtsmonat', monatText(m.monat))}${td('Hinweise', hinweisMarken(hinweise(p, m).filter((x) => x !== 'Ist-Kosten über Kostenprognose')))}
        </tr>`).join('')}</tbody></table></div>`
      : `<p class="leer">Für diese Auswahl gibt es noch keine freigegebenen Projektmeldungen.</p>`;
    return `<h2>Freigegebener Stand aller Projekte</h2>
      <p class="hilfe">Angezeigt wird je Projekt die zuletzt von PPM freigegebene Meldung.</p>
      <div class="leiste">
        <div><label for="f-bereich">Bereich</label><select id="f-bereich" data-filter="bereich"><option value="">Alle Bereiche</option>
          ${bereiche.map((b) => `<option${b === ui.filterBereich ? ' selected' : ''}>${esc(b)}</option>`).join('')}</select></div>
        <div><label for="f-abteilung">Abteilung</label><select id="f-abteilung" data-filter="abteilung"><option value="">Alle Abteilungen</option>
          ${abteilungen.map((a) => `<option${a === ui.filterAbteilung ? ' selected' : ''}>${esc(a)}</option>`).join('')}</select></div>
      </div>${tabelle}`;
  }

  function meldungAnzeigen(p, m) {
    const ms = (m.meilensteine || []).length ? `<div class="scroll"><table class="stack"><thead><tr><th>Meilenstein</th><th>Plandatum</th><th>Prognosedatum</th><th>Erreicht</th></tr></thead><tbody>
      ${m.meilensteine.map((x) => `<tr>${td('Meilenstein', esc(x.bezeichnung), 'name')}${td('Plandatum', datum(x.plan))}${td('Prognosedatum', datum(x.prognose))}${td('Erreicht', x.erreicht ? 'ja' : 'nein')}</tr>`).join('')}
      </tbody></table></div>` : '<p>Keine Meilensteine erfasst.</p>';
    const rs = (m.risiken || []).length ? `<div class="scroll"><table class="stack"><thead><tr><th>Risiko</th><th>Bewertung</th></tr></thead><tbody>
      ${m.risiken.map((x) => `<tr>${td('Risiko', esc(x.beschreibung), 'name')}${td('Bewertung', esc(x.bewertung))}</tr>`).join('')}
      </tbody></table></div>` : '<p>Keine Risiken erfasst.</p>';
    return `<dl class="daten">
        <dt>Berichtsmonat</dt><dd>${monatText(m.monat)}</dd>
        <dt>Status der Meldung</dt><dd>${esc(STATUS[m.status])}</dd>
        <dt>Ampel</dt><dd>${ampel(m.ampel)}</dd>
        <dt>Fortschritt</dt><dd>${m.fortschritt == null ? '–' : esc(m.fortschritt) + ' %'}</dd>
        <dt>Laufzeitprognose</dt><dd>${datum(m.laufzeitprognose)}</dd>
        <dt>Kostenprognose</dt><dd>${euro(m.kostenprognoseCent)}</dd>
        <dt>Ist-Kosten</dt><dd>${euro(m.istKostenCent)}</dd>
        <dt>Effekte</dt><dd>${euro(m.effekteCent)}${m.effekteText ? ' – ' + esc(m.effekteText) : ''}</dd>
        <dt>Wirtschaftlichkeit</dt><dd>${euro(m.wirtschaftlichkeitCent)}${m.wirtschaftlichkeitText ? ' – ' + esc(m.wirtschaftlichkeitText) : ''}</dd>
        <dt>Kommentar</dt><dd>${esc(m.kommentar) || '–'}</dd>
        <dt>Hinweise</dt><dd>${hinweisMarken(hinweise(p, m))}</dd>
      </dl>
      <h3>Meilensteine</h3>${ms}<h3>Risiken</h3>${rs}`;
  }

  function stammdaten(p) {
    return `<dl class="daten">
      <dt>Projekt-ID</dt><dd>${esc(p.id)}</dd><dt>Projektname</dt><dd>${esc(p.name)}</dd>
      <dt>Bereich</dt><dd>${esc(p.bereich)}</dd><dt>Abteilung</dt><dd>${esc(p.abteilung)}</dd>
      <dt>Projektleitung</dt><dd>${esc(p.pl)}</dd><dt>Projektverantwortung</dt><dd>${esc(p.pv)}</dd>
      <dt>Geplante Laufzeit</dt><dd>${datum(p.start)} bis ${datum(p.ende)}</dd><dt>Budget</dt><dd>${euro(p.budgetCent)}</dd>
    </dl>`;
  }

  function detail() {
    const p = projekt(ui.projektId);
    if (!p) return '<p class="leer">Projekt nicht gefunden.</p>';
    const f = freigegebene(p.id);
    const akt = aktuelleMeldung(p.id);
    const aktInfo = ui.rolle !== 'lesend' && akt && akt.status !== 'freigegeben'
      ? `<p class="meldung warn">Meldung ${monatText(akt.monat)}: Status „${esc(STATUS[akt.status])}“. Sie erscheint erst nach Freigabe durch PPM.</p>` : '';
    return `<p><button type="button" class="leise" data-aktion="zurueck">Zurück</button></p>
      <h2>${esc(p.id)} · ${esc(p.name)}</h2>
      <h3>Stammdaten</h3>${stammdaten(p)}${aktInfo}
      <h3>Letzter freigegebener Stand</h3>${f[0] ? meldungAnzeigen(p, f[0]) : '<p class="leer">Noch keine freigegebene Meldung.</p>'}
      <h3>Verlauf der freigegebenen Meldungen</h3>
      ${f.length ? `<div class="scroll"><table class="stack"><thead><tr><th>Berichtsmonat</th><th>Ampel</th><th class="zahl">Fortschritt in %</th><th>Laufzeitprognose</th><th class="zahl">Kostenprognose</th><th class="zahl">Ist-Kosten</th></tr></thead><tbody>
        ${f.map((m) => `<tr>${td('Berichtsmonat', monatText(m.monat))}${td('Ampel', ampel(m.ampel))}${td('Fortschritt in %', esc(m.fortschritt), 'zahl')}${td('Laufzeitprognose', datum(m.laufzeitprognose))}${td('Kostenprognose', euro(m.kostenprognoseCent), 'zahl')}${td('Ist-Kosten', euro(m.istKostenCent), 'zahl')}</tr>`).join('')}
      </tbody></table></div>` : '<p class="leer">Noch kein Verlauf vorhanden.</p>'}`;
  }

  /* ----- Projektleitung ----- */
  function meine() {
    const eigene = daten.projekte.filter((p) => p.pl === ui.pl);
    if (!eigene.length) return `<h2>Meine Projekte</h2><p class="leer">${esc(ui.pl)} ist noch keinem Projekt zugeordnet.</p>`;
    return `<h2>Meine Projekte</h2><p class="hilfe">Statusmeldungen für ${monatText(daten.aktuellerMonat)}.</p>
      <div class="scroll"><table class="stack"><thead><tr><th>Projekt-ID</th><th>Projektname</th><th>Status der Meldung</th><th>Aktion</th></tr></thead><tbody>
      ${eigene.map((p) => {
        const m = aktuelleMeldung(p.id);
        const bearbeitbar = m && ['offen', 'rueckfrage'].includes(m.status);
        const aktion = !m ? 'Noch nicht angefordert'
          : bearbeitbar ? `<button type="button" data-aktion="formular" data-wert="${esc(p.id)}">${m.status === 'rueckfrage' ? 'Korrigieren' : 'Ausfüllen'}</button>`
          : `<button type="button" class="leise" data-aktion="detail" data-wert="${esc(p.id)}">Ansehen</button>`;
        return `<tr>${td('Projekt-ID', esc(p.id))}${td('Projektname', esc(p.name), 'name')}${td('Status der Meldung', m ? esc(STATUS[m.status]) : '–')}${td('Aktion', aktion)}</tr>`;
      }).join('')}</tbody></table></div>`;
  }

  const kopie = (o) => JSON.parse(JSON.stringify(o));
  const centZuEingabe = (c) => (c == null ? '' : (c / 100).toFixed(2));

  function formular() {
    const p = projekt(ui.projektId);
    const e = ui.entwurf;
    if (!p || !e) return '<p class="leer">Keine Meldung ausgewählt.</p>';
    const fehlerFeld = (k) => (ui.fehler.some((f) => f.feld === k) ? ' aria-invalid="true"' : '');
    const betrag = (k, label) => `<div><label for="${k}">${label} (Euro)</label><input id="${k}" name="${k}" type="number" inputmode="decimal" step="0.01" min="0" value="${esc(centZuEingabe(e[k]))}"${fehlerFeld(k)}></div>`;
    return `<p><button type="button" class="leise" data-aktion="zurueck">Zurück</button></p>
      <h2>Statusmeldung ${monatText(e.monat)} · ${esc(p.id)}</h2>
      <p class="hilfe">${esc(p.name)} · geplantes Ende ${datum(p.ende)} · Budget ${euro(p.budgetCent)}</p>
      ${e.status === 'rueckfrage' && e.rueckfrage ? `<div class="meldung warn" role="note"><strong>Rückfrage von PPM:</strong> ${esc(e.rueckfrage)}</div>` : ''}
      ${ui.fehler.length ? `<div class="meldung fehler" role="alert" id="fehlerliste" tabindex="-1"><strong>Die Meldung wurde nicht eingereicht.</strong><ul>${ui.fehler.map((f) => `<li>${esc(f.text)}</li>`).join('')}</ul></div>` : ''}
      <div id="live-hinweise" aria-live="polite">${liveHinweise(p, e)}</div>
      <form id="meldeformular" novalidate>
        <fieldset><legend>Status</legend><div class="raster">
          <div><label for="monat-feld">Berichtsmonat</label><input id="monat-feld" value="${monatText(e.monat)}" readonly></div>
          <div><label for="ampel">Ampel</label><select id="ampel" name="ampel"${fehlerFeld('ampel')}><option value="">Bitte wählen</option>
            ${AMPELN.map((a) => `<option${a === e.ampel ? ' selected' : ''}>${a}</option>`).join('')}</select></div>
          <div><label for="fortschritt">Fortschritt in % (0–100)</label><input id="fortschritt" name="fortschritt" type="number" inputmode="numeric" step="1" value="${esc(e.fortschrittRoh ?? e.fortschritt ?? '')}"${fehlerFeld('fortschritt')}></div>
          <div><label for="laufzeitprognose">Laufzeitprognose (voraussichtliches Ende)</label><input id="laufzeitprognose" name="laufzeitprognose" type="date" value="${esc(e.laufzeitprognose)}"${fehlerFeld('laufzeitprognose')}></div>
        </div></fieldset>
        <fieldset><legend>Kosten</legend><div class="raster">${betrag('kostenprognoseCent', 'Kostenprognose')}${betrag('istKostenCent', 'Ist-Kosten')}</div></fieldset>
        <fieldset><legend>Meilensteine (mindestens einer)</legend>
          ${e.meilensteine.map((x, i) => `<div class="zeile">
            <div><label for="ms-b-${i}">Bezeichnung</label><input id="ms-b-${i}" data-ms="${i}" data-k="bezeichnung" value="${esc(x.bezeichnung)}"${fehlerFeld('ms-b-' + i)}></div>
            <div><label for="ms-p-${i}">Plandatum</label><input id="ms-p-${i}" type="date" data-ms="${i}" data-k="plan" value="${esc(x.plan)}"${fehlerFeld('ms-p-' + i)}></div>
            <div><label for="ms-g-${i}">Prognosedatum</label><input id="ms-g-${i}" type="date" data-ms="${i}" data-k="prognose" value="${esc(x.prognose)}"${fehlerFeld('ms-g-' + i)}></div>
            <div class="check"><input id="ms-e-${i}" type="checkbox" data-ms="${i}" data-k="erreicht"${x.erreicht ? ' checked' : ''}><label for="ms-e-${i}">erreicht</label></div>
            <div><button type="button" class="leise" data-aktion="ms-weg" data-wert="${i}">Meilenstein entfernen</button></div>
          </div>`).join('')}
          <div class="knoepfe"><button type="button" class="leise" data-aktion="ms-neu"${fehlerFeld('meilensteine')}>Meilenstein hinzufügen</button></div>
        </fieldset>
        <fieldset><legend>Risiken (mindestens eines)</legend>
          ${e.risiken.map((x, i) => `<div class="zeile">
            <div><label for="r-b-${i}">Beschreibung</label><input id="r-b-${i}" data-r="${i}" data-k="beschreibung" value="${esc(x.beschreibung)}"${fehlerFeld('r-b-' + i)}></div>
            <div><label for="r-w-${i}">Bewertung</label><select id="r-w-${i}" data-r="${i}" data-k="bewertung"${fehlerFeld('r-w-' + i)}><option value="">Bitte wählen</option>
              ${BEWERTUNGEN.map((b) => `<option${b === x.bewertung ? ' selected' : ''}>${b}</option>`).join('')}</select></div>
            <div><button type="button" class="leise" data-aktion="r-weg" data-wert="${i}">Risiko entfernen</button></div>
          </div>`).join('')}
          <div class="knoepfe"><button type="button" class="leise" data-aktion="r-neu"${fehlerFeld('risiken')}>Risiko hinzufügen</button></div>
        </fieldset>
        <fieldset><legend>Effekte und Wirtschaftlichkeit</legend><div class="raster">
          ${betrag('effekteCent', 'Effekte')}
          <div><label for="effekteText">Effekte: Erläuterung</label><input id="effekteText" name="effekteText" value="${esc(e.effekteText)}"${fehlerFeld('effekteText')}></div>
          ${betrag('wirtschaftlichkeitCent', 'Wirtschaftlichkeit')}
          <div><label for="wirtschaftlichkeitText">Wirtschaftlichkeit: Erläuterung</label><input id="wirtschaftlichkeitText" name="wirtschaftlichkeitText" value="${esc(e.wirtschaftlichkeitText)}"${fehlerFeld('wirtschaftlichkeitText')}></div>
        </div></fieldset>
        <fieldset><legend>Kommentar</legend>
          <label for="kommentar">Kommentar <span class="hilfe">(Pflicht, wenn die Ist-Kosten über der Kostenprognose liegen)</span></label>
          <textarea id="kommentar" name="kommentar"${fehlerFeld('kommentar')}>${esc(e.kommentar)}</textarea>
        </fieldset>
        <div class="knoepfe"><button type="submit">Meldung einreichen</button><button type="button" class="leise" data-aktion="zurueck">Abbrechen</button></div>
      </form>`;
  }

  function liveHinweise(p, e) {
    const h = hinweise(p, e);
    if (!h.length) return '';
    const texte = { 'Verzug': 'Verzug: Die Laufzeitprognose liegt nach dem geplanten Ende.', 'Budget überschritten': 'Budget überschritten: Die Kostenprognose übersteigt das Budget.', 'Ist-Kosten über Kostenprognose': 'Die Ist-Kosten liegen über der Kostenprognose. Bitte im Kommentar begründen.' };
    return `<div class="meldung warn"><strong>Hinweis (Einreichen bleibt möglich):</strong><ul>${h.map((x) => `<li>${esc(texte[x])}</li>`).join('')}</ul></div>`;
  }

  /* Formularwerte in den Entwurf übernehmen */
  function entwurfLesen() {
    const form = $('#meldeformular');
    if (!form || !ui.entwurf) return;
    const e = ui.entwurf;
    const wert = (n) => form.elements[n]?.value ?? '';
    const betrag = (n) => { const v = wert(n).trim(); if (v === '') return null; const z = Number(v); return Number.isFinite(z) ? Math.round(z * 100) : NaN; };
    e.ampel = wert('ampel');
    e.fortschrittRoh = wert('fortschritt').trim();
    e.laufzeitprognose = wert('laufzeitprognose');
    for (const k of ['kostenprognoseCent', 'istKostenCent', 'effekteCent', 'wirtschaftlichkeitCent']) e[k] = betrag(k);
    e.effekteText = wert('effekteText'); e.wirtschaftlichkeitText = wert('wirtschaftlichkeitText'); e.kommentar = wert('kommentar');
    form.querySelectorAll('[data-ms]').forEach((el) => { e.meilensteine[el.dataset.ms][el.dataset.k] = el.type === 'checkbox' ? el.checked : el.value; });
    form.querySelectorAll('[data-r]').forEach((el) => { e.risiken[el.dataset.r][el.dataset.k] = el.value; });
  }

  /* Prüfregeln: gemeinsam für Formular und Prüfansicht */
  function pruefen(e) {
    const f = [];
    const fehlt = (feld, name) => f.push({ feld, text: `Pflichtfeld fehlt: ${name}` });
    if (!e.ampel) fehlt('ampel', 'Ampel');
    if (e.fortschrittRoh === '') fehlt('fortschritt', 'Fortschritt');
    else if (!/^-?\d+$/.test(e.fortschrittRoh) || Number(e.fortschrittRoh) < 0 || Number(e.fortschrittRoh) > 100) f.push({ feld: 'fortschritt', text: 'Der Fortschritt muss eine ganze Zahl zwischen 0 und 100 sein.' });
    if (!e.laufzeitprognose) fehlt('laufzeitprognose', 'Laufzeitprognose');
    const betraege = { kostenprognoseCent: 'Kostenprognose', istKostenCent: 'Ist-Kosten', effekteCent: 'Effekte (Betrag)', wirtschaftlichkeitCent: 'Wirtschaftlichkeit (Betrag)' };
    for (const [k, n] of Object.entries(betraege)) {
      if (e[k] == null) fehlt(k, n);
      else if (Number.isNaN(e[k]) || e[k] < 0) f.push({ feld: k, text: `${n}: bitte einen Betrag in Euro ab 0 eingeben.` });
    }
    if (!e.effekteText.trim()) fehlt('effekteText', 'Effekte (Erläuterung)');
    if (!e.wirtschaftlichkeitText.trim()) fehlt('wirtschaftlichkeitText', 'Wirtschaftlichkeit (Erläuterung)');
    if (!e.meilensteine.length) fehlt('meilensteine', 'mindestens ein Meilenstein');
    e.meilensteine.forEach((m, i) => {
      if (!m.bezeichnung.trim()) fehlt('ms-b-' + i, `Meilenstein ${i + 1}: Bezeichnung`);
      if (!m.plan) fehlt('ms-p-' + i, `Meilenstein ${i + 1}: Plandatum`);
      if (!m.prognose) fehlt('ms-g-' + i, `Meilenstein ${i + 1}: Prognosedatum`);
    });
    if (!e.risiken.length) fehlt('risiken', 'mindestens ein Risiko');
    e.risiken.forEach((r, i) => {
      if (!r.beschreibung.trim()) fehlt('r-b-' + i, `Risiko ${i + 1}: Beschreibung`);
      if (!r.bewertung) fehlt('r-w-' + i, `Risiko ${i + 1}: Bewertung`);
    });
    if (e.istKostenCent > e.kostenprognoseCent && e.kostenprognoseCent != null && !e.kommentar.trim())
      f.push({ feld: 'kommentar', text: 'Die Ist-Kosten liegen über der Kostenprognose: Bitte im Kommentar begründen.' });
    return f;
  }

  function einreichen() {
    entwurfLesen();
    const e = ui.entwurf;
    ui.fehler = pruefen(e);
    if (ui.fehler.length) { zeichnen(); $('#fehlerliste')?.focus(); return; }
    const ziel = aktuelleMeldung(e.projektId);
    const { fortschrittRoh, ...rest } = e;
    Object.assign(ziel, rest, { fortschritt: Number(fortschrittRoh), status: 'eingereicht' });
    speichern();
    ui.entwurf = null;
    ui.hinweis = ui.hinweis || { art: 'ok', text: `Meldung ${e.projektId} für ${monatText(e.monat)} eingereicht. PPM prüft sie jetzt.` };
    gehe('meine');
  }

  /* ----- PPM ----- */
  const STATUS_ORDNUNG = { eingereicht: 0, rueckfrage: 1, offen: 2, freigegeben: 3 };
  function pruefung() {
    const zeilen = daten.projekte.map((p) => ({ p, m: aktuelleMeldung(p.id) }))
      .sort((a, b) => (a.m ? STATUS_ORDNUNG[a.m.status] : 4) - (b.m ? STATUS_ORDNUNG[b.m.status] : 4) || a.p.id.localeCompare(b.p.id));
    const ohne = zeilen.filter((z) => !z.m).length;
    return `<h2>Prüfung · Berichtsmonat ${monatText(daten.aktuellerMonat)}</h2>
      <p class="hilfe">Sortiert nach Status: eingereicht, Rückfrage, offen, freigegeben.</p>
      <div class="knoepfe" style="margin:0 0 16px">
        <button type="button" data-aktion="alle-anfordern"${ohne ? '' : ' disabled'}>Fehlende Meldungen anfordern (${ohne})</button>
        <button type="button" class="leise" data-aktion="monat-weiter">Nächsten Berichtsmonat starten (${monatText(naechsterMonat(daten.aktuellerMonat))})</button>
      </div>
      <div class="scroll"><table class="stack"><thead><tr><th>Projekt-ID</th><th>Projektname</th><th>Projektleitung</th><th>Status der Meldung</th><th>Hinweise</th><th>Aktion</th></tr></thead><tbody>
      ${zeilen.map(({ p, m }) => {
        const aktion = !m ? `<button type="button" data-aktion="anfordern" data-wert="${esc(p.id)}">Anfordern</button>`
          : m.status === 'eingereicht' ? `<button type="button" data-aktion="pruefen" data-wert="${esc(p.id)}">Prüfen</button>`
          : `<button type="button" class="leise" data-aktion="detail" data-wert="${esc(p.id)}">Ansehen</button>`;
        return `<tr>${td('Projekt-ID', esc(p.id))}${td('Projektname', esc(p.name), 'name')}${td('Projektleitung', esc(p.pl))}
          ${td('Status der Meldung', m ? esc(STATUS[m.status]) : 'nicht angefordert')}${td('Hinweise', m && m.status !== 'offen' ? hinweisMarken(hinweise(p, m)) : '–')}${td('Aktion', aktion)}</tr>`;
      }).join('')}</tbody></table></div>`;
  }

  function pruefenAnsicht() {
    const p = projekt(ui.projektId);
    const m = p && aktuelleMeldung(p.id);
    if (!m || m.status !== 'eingereicht') return `<p><button type="button" class="leise" data-aktion="zurueck">Zurück</button></p><p class="leer">Diese Meldung ist nicht zur Prüfung eingereicht.</p>`;
    const fehler = ui.fehler.length ? `<div class="meldung fehler" role="alert" id="fehlerliste" tabindex="-1">${ui.fehler.map((f) => esc(f.text)).join('<br>')}</div>` : '';
    return `<p><button type="button" class="leise" data-aktion="zurueck">Zurück</button></p>
      <h2>Meldung prüfen · ${esc(p.id)} · ${monatText(m.monat)}</h2>
      <p class="hilfe">${esc(p.name)} · Projektleitung ${esc(p.pl)} · geplantes Ende ${datum(p.ende)} · Budget ${euro(p.budgetCent)}</p>
      ${meldungAnzeigen(p, m)}
      <h3>Entscheidung</h3>${fehler}
      <label for="rueckfrage">Rückfrage an die Projektleitung</label>
      <textarea id="rueckfrage" ${ui.fehler.length ? 'aria-invalid="true"' : ''}></textarea>
      <div class="knoepfe">
        <button type="button" data-aktion="freigeben" data-wert="${esc(p.id)}">Freigeben</button>
        <button type="button" class="leise" data-aktion="rueckfrage" data-wert="${esc(p.id)}">Rückfrage senden</button>
      </div>`;
  }

  function anlage() {
    const fehlerFeld = (k) => (ui.fehler.some((f) => f.feld === k) ? ' aria-invalid="true"' : '');
    const w = ui.anlageWerte || {};
    const bereiche = Object.keys(daten.bereiche);
    const abteilungen = w.bereich ? daten.bereiche[w.bereich] || [] : [];
    const feld = (k, label, typ = 'text', extra = '') => `<div><label for="a-${k}">${label}</label><input id="a-${k}" name="${k}" type="${typ}" value="${esc(w[k])}"${extra}${fehlerFeld(k)}></div>`;
    return `<h2>Projekt anlegen</h2><p class="hilfe">Alle Felder sind Pflicht. Namen im Prototyp nur erfunden.</p>
      ${ui.fehler.length ? `<div class="meldung fehler" role="alert" id="fehlerliste" tabindex="-1"><strong>Das Projekt wurde nicht angelegt.</strong><ul>${ui.fehler.map((f) => `<li>${esc(f.text)}</li>`).join('')}</ul></div>` : ''}
      <form id="anlageformular" novalidate><div class="raster">
        ${feld('id', 'Projekt-ID (z. B. P-07)')}${feld('name', 'Projektname')}
        <div><label for="a-bereich">Bereich</label><select id="a-bereich" name="bereich"${fehlerFeld('bereich')}><option value="">Bitte wählen</option>
          ${bereiche.map((b) => `<option${b === w.bereich ? ' selected' : ''}>${esc(b)}</option>`).join('')}</select></div>
        <div><label for="a-abteilung">Abteilung</label><select id="a-abteilung" name="abteilung"${fehlerFeld('abteilung')}><option value="">${w.bereich ? 'Bitte wählen' : 'Zuerst Bereich wählen'}</option>
          ${abteilungen.map((a) => `<option${a === w.abteilung ? ' selected' : ''}>${esc(a)}</option>`).join('')}</select></div>
        <div><label for="a-pl">Projektleitung</label><select id="a-pl" name="pl"${fehlerFeld('pl')}><option value="">Bitte wählen</option>
          ${daten.projektleitungen.map((n) => `<option${n === w.pl ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></div>
        ${feld('pv', 'Projektverantwortung')}${feld('start', 'Geplanter Start', 'date')}${feld('ende', 'Geplantes Ende', 'date')}
        ${feld('budget', 'Budget (Euro)', 'number', ' inputmode="decimal" step="0.01" min="0"')}
      </div><div class="knoepfe"><button type="submit">Projekt anlegen</button></div></form>`;
  }

  function anlageLesen() {
    const form = $('#anlageformular');
    if (!form) return;
    ui.anlageWerte = Object.fromEntries(['id', 'name', 'bereich', 'abteilung', 'pl', 'pv', 'start', 'ende', 'budget'].map((k) => [k, form.elements[k].value]));
  }

  function anlegen() {
    anlageLesen();
    const w = ui.anlageWerte;
    const namen = { id: 'Projekt-ID', name: 'Projektname', bereich: 'Bereich', abteilung: 'Abteilung', pl: 'Projektleitung', pv: 'Projektverantwortung', start: 'Geplanter Start', ende: 'Geplantes Ende', budget: 'Budget' };
    const f = [];
    for (const [k, n] of Object.entries(namen)) if (!String(w[k]).trim()) f.push({ feld: k, text: `Pflichtfeld fehlt: ${n}` });
    const id = w.id.trim();
    if (id && daten.projekte.some((p) => p.id.toLowerCase() === id.toLowerCase())) f.push({ feld: 'id', text: `Die Projekt-ID ${id} gibt es schon.` });
    const budget = Number(w.budget);
    if (w.budget.trim() && (!Number.isFinite(budget) || budget < 0)) f.push({ feld: 'budget', text: 'Budget: bitte einen Betrag in Euro ab 0 eingeben.' });
    ui.fehler = f;
    if (f.length) { zeichnen(); $('#fehlerliste')?.focus(); return; }
    daten.projekte.push({ id, name: w.name.trim(), bereich: w.bereich, abteilung: w.abteilung, pl: w.pl, pv: w.pv.trim(), start: w.start, ende: w.ende, budgetCent: Math.round(budget * 100) });
    speichern();
    ui.anlageWerte = {};
    ui.hinweis = ui.hinweis || { art: 'ok', text: `Projekt ${id} angelegt. Die Statusmeldung kann in der Prüfansicht angefordert werden.` };
    gehe('anlage');
  }

  /* ----- Export ----- */
  function csvText() {
    const kopf = ['Projekt-ID', 'Projektname', 'Bereich', 'Abteilung', 'Projektleitung', 'Projektverantwortung', 'Geplanter Start', 'Geplantes Ende', 'Budget (EUR)',
      'Berichtsmonat', 'Ampel', 'Fortschritt (%)', 'Laufzeitprognose', 'Kostenprognose (EUR)', 'Ist-Kosten (EUR)', 'Meilensteine', 'Risiken',
      'Effekte (EUR)', 'Effekte Erläuterung', 'Wirtschaftlichkeit (EUR)', 'Wirtschaftlichkeit Erläuterung', 'Kommentar', 'Hinweise'];
    const betrag = (c) => (c == null ? '' : (c / 100).toFixed(2).replace('.', ','));
    const zelle = (v) => {
      let s = String(v ?? '');
      if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; /* Schutz vor Formeln beim Öffnen in Excel */
      return /[;"\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const zeilen = daten.projekte.map((p) => ({ p, m: letzteFreigabe(p.id) })).filter((x) => x.m).map(({ p, m }) => [
      p.id, p.name, p.bereich, p.abteilung, p.pl, p.pv, datum(p.start), datum(p.ende), betrag(p.budgetCent),
      monatText(m.monat), m.ampel, m.fortschritt, datum(m.laufzeitprognose), betrag(m.kostenprognoseCent), betrag(m.istKostenCent),
      m.meilensteine.map((x) => `${x.bezeichnung} (Plan ${datum(x.plan)}, Prognose ${datum(x.prognose)}, ${x.erreicht ? 'erreicht' : 'offen'})`).join(' | '),
      m.risiken.map((x) => `${x.beschreibung} (${x.bewertung})`).join(' | '),
      betrag(m.effekteCent), m.effekteText, betrag(m.wirtschaftlichkeitCent), m.wirtschaftlichkeitText, m.kommentar, hinweise(p, m).join(', '),
    ]);
    return [kopf, ...zeilen].map((z) => z.map(zelle).join(';')).join('\r\n');
  }
  function exportAnsicht() {
    const anzahl = daten.projekte.filter((p) => letzteFreigabe(p.id)).length;
    return `<h2>Export</h2>
      <p>Die CSV-Datei enthält ${anzahl} Projekte: Stammdaten und die jeweils letzte freigegebene Meldung. Trennzeichen Semikolon, Zeichensatz UTF-8, Excel zeigt Umlaute korrekt an.</p>
      <div class="knoepfe" style="margin:0 0 16px"><button type="button" data-aktion="csv-laden"${anzahl ? '' : ' disabled'}>CSV herunterladen</button>
        <button type="button" class="leise" data-aktion="csv-kopieren"${anzahl ? '' : ' disabled'}>In die Zwischenablage kopieren</button></div>
      <label for="csv-vorschau">Vorschau</label><textarea id="csv-vorschau" readonly rows="10">${esc(csvText())}</textarea>`;
  }

  /* ---------- Zeichnen ---------- */
  function zeichnen(fokus = false) {
    if (!ANSICHTEN[ui.rolle].some(([k]) => k === ui.ansicht) && !['detail', 'formular', 'pruefen'].includes(ui.ansicht)) ui.ansicht = ANSICHTEN[ui.rolle][0][0];
    rahmen();
    const ansichten = { dashboard, detail, meine, formular, pruefung, pruefen: pruefenAnsicht, anlage, export: exportAnsicht };
    inhalt.innerHTML = hinweisBox() + ansichten[ui.ansicht]();
    if (fokus) inhalt.querySelector('h2')?.setAttribute('tabindex', '-1'), inhalt.querySelector('h2')?.focus();
  }

  /* ---------- Ereignisse ---------- */
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-aktion]');
    if (!b) return;
    const w = b.dataset.wert;
    const a = b.dataset.aktion;
    if (ui.ansicht === 'formular') entwurfLesen();
    if (ui.ansicht === 'anlage') anlageLesen();
    if (a === 'ansicht') gehe(w);
    else if (a === 'detail') gehe('detail', { projektId: w });
    else if (a === 'pruefen') gehe('pruefen', { projektId: w });
    else if (a === 'zurueck') { ui.entwurf = null; gehe(ui.zurueck || ANSICHTEN[ui.rolle][0][0]); }
    else if (a === 'formular') {
      const m = aktuelleMeldung(w);
      const e = kopie(m); e.fortschrittRoh = m.fortschritt == null ? '' : String(m.fortschritt);
      e.meilensteine = e.meilensteine || []; e.risiken = e.risiken || [];
      for (const k of ['effekteText', 'wirtschaftlichkeitText', 'kommentar', 'laufzeitprognose', 'ampel']) e[k] = e[k] || '';
      gehe('formular', { projektId: w, entwurf: e });
    }
    else if (a === 'ms-neu') { ui.entwurf.meilensteine.push({ bezeichnung: '', plan: '', prognose: '', erreicht: false }); zeichnen(); $(`#ms-b-${ui.entwurf.meilensteine.length - 1}`)?.focus(); }
    else if (a === 'ms-weg') { ui.entwurf.meilensteine.splice(Number(w), 1); zeichnen(); }
    else if (a === 'r-neu') { ui.entwurf.risiken.push({ beschreibung: '', bewertung: '' }); zeichnen(); $(`#r-b-${ui.entwurf.risiken.length - 1}`)?.focus(); }
    else if (a === 'r-weg') { ui.entwurf.risiken.splice(Number(w), 1); zeichnen(); }
    else if (a === 'anfordern' || a === 'alle-anfordern') {
      const ids = a === 'anfordern' ? [w] : daten.projekte.filter((p) => !aktuelleMeldung(p.id)).map((p) => p.id);
      for (const id of ids) daten.meldungen.push({ projektId: id, monat: daten.aktuellerMonat, status: 'offen', ampel: '', fortschritt: null, laufzeitprognose: '', meilensteine: [], kostenprognoseCent: null, istKostenCent: null, risiken: [], effekteCent: null, effekteText: '', wirtschaftlichkeitCent: null, wirtschaftlichkeitText: '', kommentar: '', rueckfrage: '' });
      speichern();
      ui.hinweis = ui.hinweis || { art: 'ok', text: `Statusmeldung angefordert für: ${ids.join(', ')}.` };
      zeichnen();
    }
    else if (a === 'monat-weiter') {
      daten.aktuellerMonat = naechsterMonat(daten.aktuellerMonat);
      speichern();
      ui.hinweis = ui.hinweis || { art: 'ok', text: `Berichtsmonat ${monatText(daten.aktuellerMonat)} gestartet. Meldungen können jetzt angefordert werden.` };
      zeichnen();
    }
    else if (a === 'freigeben') {
      aktuelleMeldung(w).status = 'freigegeben';
      speichern();
      ui.hinweis = ui.hinweis || { art: 'ok', text: `Meldung ${w} freigegeben. Sie ist jetzt im Dashboard sichtbar.` };
      gehe('pruefung');
    }
    else if (a === 'rueckfrage') {
      const text = $('#rueckfrage').value.trim();
      if (!text) { ui.fehler = [{ feld: 'rueckfrage', text: 'Bitte die Rückfrage formulieren.' }]; zeichnen(); $('#fehlerliste')?.focus(); return; }
      Object.assign(aktuelleMeldung(w), { status: 'rueckfrage', rueckfrage: text });
      speichern();
      ui.hinweis = ui.hinweis || { art: 'ok', text: `Rückfrage zu ${w} gesendet. Die Projektleitung sieht sie am Projekt.` };
      gehe('pruefung');
    }
    else if (a === 'csv-laden') {
      const blob = new Blob(['﻿' + csvText()], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = Object.assign(document.createElement('a'), { href: url, download: `projekt-dashboard-${daten.aktuellerMonat}.csv` });
      document.body.append(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
    else if (a === 'csv-kopieren') {
      navigator.clipboard.writeText(csvText())
        .then(() => { ui.hinweis = { art: 'ok', text: 'CSV in die Zwischenablage kopiert.' }; zeichnen(); })
        .catch(() => { ui.hinweis = { art: 'fehler', text: 'Kopieren nicht möglich. Bitte den Text in der Vorschau markieren und kopieren.' }; zeichnen(); });
    }
    else if (a === 'reset-frage') $('#dialog').showModal();
    else if (a === 'reset-nein') $('#dialog').close();
    else if (a === 'reset-ja') {
      $('#dialog').close();
      testdatenLaden().then((d) => {
        daten = d; speichern();
        Object.assign(ui, { entwurf: null, anlageWerte: {}, fehler: [], filterBereich: '', filterAbteilung: '' });
        ui.hinweis = { art: 'ok', text: 'Testdaten wurden zurückgesetzt.' };
        gehe(ANSICHTEN[ui.rolle][0][0]);
      }).catch(() => { ui.hinweis = { art: 'fehler', text: 'daten.json konnte nicht geladen werden.' }; zeichnen(); });
    }
  });

  document.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const fid = ev.target.getAttribute('id');
    if (fid === 'meldeformular') einreichen();
    if (fid === 'anlageformular') anlegen();
  });

  document.addEventListener('input', (ev) => {
    if (ui.ansicht === 'formular' && ev.target.closest('#meldeformular')) {
      entwurfLesen();
      $('#live-hinweise').innerHTML = liveHinweise(projekt(ui.projektId), ui.entwurf);
    }
  });

  document.addEventListener('change', (ev) => {
    const t = ev.target;
    if (t.id === 'rolle') { ui.rolle = t.value; ui.entwurf = null; ui.ansicht = ANSICHTEN[ui.rolle][0][0]; zeichnen(); }
    else if (t.id === 'pl-wahl') { ui.pl = t.value; ui.entwurf = null; gehe('meine'); }
    else if (t.dataset.filter === 'bereich') { ui.filterBereich = t.value; ui.filterAbteilung = ''; zeichnen(); $('#f-bereich').focus(); }
    else if (t.dataset.filter === 'abteilung') { ui.filterAbteilung = t.value; zeichnen(); $('#f-abteilung').focus(); }
    else if (t.id === 'a-bereich') { anlageLesen(); ui.anlageWerte.abteilung = ''; zeichnen(); $('#a-bereich').focus(); }
  });

  /* ---------- Start ---------- */
  laden().then(() => zeichnen()).catch(() => {
    inhalt.innerHTML = '<div class="meldung fehler" role="alert">daten.json konnte nicht geladen werden. Bitte die Seite über einen Webserver öffnen (siehe README.md), nicht per Doppelklick.</div>';
  });
}
