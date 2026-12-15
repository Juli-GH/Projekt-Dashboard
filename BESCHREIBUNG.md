# Projekt-Dashboard

## Ziel

Wir bauen zuerst nur den monatlichen Statuszyklus: Die Projektleitung meldet den Projektstatus, PPM prüft und gibt frei, ein Dashboard zeigt allen Lesenden den freigegebenen Stand, mit erfundenen Testdaten, ohne Anmeldung und ohne Schnittstelle.

## Rollen

Die Rollen werden im Prototyp nur simuliert (Umschalter auf der Seite, keine Anmeldung).

- **PPM (Projektportfoliomanagement):** legt Projekte mit Stammdaten an, ordnet die Projektleitung zu, fordert zum Stichtag die Statusmeldung an, prüft, stellt Rückfragen und gibt frei.
- **Projektleitung (PL):** füllt für die eigenen Projekte die Statusmeldung aus, reicht sie ein und korrigiert bei Rückfrage. Beim Umschalten auf diese Rolle wird ausgewählt, welche PL man ist; danach sind nur deren Projekte sichtbar.
- **Lesende** (Projektverantwortung, Lenkungskreis, Bereichs- und Gruppenleitungen DuO, Projektmitarbeitende): sehen im Dashboard alle Projekte mit dem freigegebenen Stand, inklusive Kosten.

## Ablauf und Status

1. PPM legt das Projekt mit Stammdaten an und ordnet die PL zu.
2. PPM fordert zum Stichtag die Statusmeldung an. Status: **offen**.
3. Die PL füllt das Formular aus und reicht ein. Pflichtfelder und Plausibilität werden schon beim Erfassen geprüft. Status: **eingereicht**.
4. PPM prüft. Fehlt etwas oder ist es unplausibel, schreibt PPM eine Rückfrage, die sichtbar am Projekt hängt. Status: **Rückfrage**. Die PL korrigiert und reicht erneut ein (zurück zu Schritt 3).
5. PPM gibt frei. Status: **freigegeben**.
6. Das Dashboard zeigt den freigegebenen Stand aller Projekte.
7. Der Lenkungskreis entscheidet auf Basis des Dashboards.

Ab Schritt 2 wiederholt sich der Ablauf in jedem Berichtszyklus (monatlich). Mögliche Status einer Meldung: offen, eingereicht, Rückfrage, freigegeben.

**Speichern:** Alle Eingaben werden dauerhaft im Browser gespeichert und bleiben nach Neuladen und Neustart erhalten. Andere Personen sehen sie nicht. Ein Knopf „Testdaten zurücksetzen“ lädt wieder den Stand aus daten.json.

## Angaben

**Stammdaten (erfasst PPM einmalig)**

| Feld | Pflicht? | Format |
| --- | --- | --- |
| Projekt-ID | Ja | Text, eindeutig (z. B. P-01) |
| Projektname | Ja | Text |
| Bereich | Ja | Auswahlliste |
| Abteilung | Ja | Auswahlliste |
| Projektleitung | Ja | Name (im Prototyp erfunden) |
| Projektverantwortung | Ja | Name (im Prototyp erfunden) |
| Geplanter Start | Ja | Datum TT.MM.JJJJ |
| Geplantes Ende | Ja | Datum TT.MM.JJJJ |
| Budget | Ja | Betrag in Euro |

**Statusmeldung (erfasst die PL in jedem Zyklus)**

| Feld | Pflicht? | Format |
| --- | --- | --- |
| Berichtsmonat | Ja | MM/JJJJ, vorbelegt |
| Status | Ja | Auswahl Grün / Gelb / Rot |
| Fortschritt | Ja | Prozent 0–100 |
| Laufzeitprognose | Ja | voraussichtliches Enddatum TT.MM.JJJJ |
| Meilensteine | Ja | Liste: Bezeichnung, Plandatum, Prognosedatum, erreicht ja/nein; mindestens ein Meilenstein |
| Kostenprognose | Ja | Betrag in Euro |
| Ist-Kosten | Ja | Betrag in Euro |
| Risiken | Ja | Liste: Beschreibung, Bewertung niedrig / mittel / hoch |
| Effekte | Ja | Betrag in Euro plus Freitext zur Erläuterung |
| Wirtschaftlichkeit | Ja | Betrag in Euro plus Freitext zur Erläuterung |
| Kommentar | Nein (Pflicht, wenn Ist-Kosten über Kostenprognose) | Freitext |

## Regeln

- Wenn ein Pflichtfeld fehlt, dann lässt sich die Meldung nicht einreichen und das fehlende Feld wird benannt.
- Wenn der Fortschritt nicht zwischen 0 und 100 liegt, dann Fehlermeldung, nichts wird gespeichert.
- Wenn die Ist-Kosten über der Kostenprognose liegen, dann Hinweis und der Kommentar wird Pflichtfeld für die Begründung.
- Wenn die Kostenprognose das Budget übersteigt, dann Hinweis „Budget überschritten“ (nur Warnung, Einreichen bleibt möglich).
- Wenn die Laufzeitprognose nach dem geplanten Ende liegt, dann Hinweis „Verzug“ (nur Warnung, Einreichen bleibt möglich).
- Wenn PPM eine Rückfrage stellt, dann wechselt der Status auf „Rückfrage“ und die Rückfrage ist am Projekt sichtbar.
- Wenn PPM freigibt, dann zeigt das Dashboard diese Meldung; vorher bleibt der zuletzt freigegebene Stand sichtbar.
- Frist (organisatorisch, im Prototyp nicht automatisch): Wenn die PL nicht innerhalb einer Woche nach Aufforderung meldet, gilt eine Nachfrist von höchstens 2 Tagen; danach Eskalation über die Bereichsleitung.

## Ansichten

- **Projektanlage (PPM):** Formular für die Stammdaten mit Prüfung von Pflichtfeldern und Formaten; die Projekt-ID muss eindeutig sein.
- **Formular Statusmeldung (PL):** Erfassen und Einreichen mit Prüfung von Pflichtfeldern, Formaten und Plausibilität; offene Rückfragen von PPM sichtbar.
- **Prüfansicht (PPM):** Liste der Meldungen nach Status (offen, eingereicht, Rückfrage, freigegeben); Rückfrage schreiben oder freigeben.
- **Dashboard (Lesende):** freigegebener Stand aller Projekte mit den Spalten Projekt-ID, Projektname, Bereich, Abteilung, Ampel, Fortschritt in %, Laufzeitprognose, Budget, Kostenprognose, Ist-Kosten, Berichtsmonat sowie den Hinweisen „Verzug“ und „Budget überschritten“ als Text; filterbar nach Bereich und Abteilung. Bis zur Freigabe einer neuen Meldung bleibt der zuletzt freigegebene Stand sichtbar. Risiken, Meilensteine, Effekte und Wirtschaftlichkeit stehen nur in der Detailansicht.
- **Detailansicht Projekt:** Stammdaten, aktuelle Meldung und Verlauf der freigegebenen Meldungen.
- **Export:** freigegebene Daten als Datei zur späteren Übernahme in ein PPM-Tool als CSV (Semikolon-getrennt, Umlaute korrekt in Excel).

## Nicht-Ziele

Wir bauen ausdrücklich nicht:

- Kein Projektmanagement-Tool: keine Planung einzelner Arbeitspakete.
- Keine Anmeldung per SSO und keine echte Rechteverwaltung; die drei Rollen werden nur simuliert. Für den Echtbetrieb mit der IT klären.
- Keine Schnittstelle zu Excel, Nooxl oder einem späteren PPM-Tool; höchstens ein Export.
- Keine Berechnung von Effekten oder Wirtschaftlichkeit; das Tool speichert nur die eingetragenen Werte.
- Keine Diagramme oder Trendauswertungen in der ersten Version.
- Kein automatischer Mailversand; Erinnerung und Eskalation laufen nicht automatisch.
- Keine Sonderfälle wie Projektabbruch, Wechsel der Projektleitung oder Änderung der Stammdaten.
- Keine Auswertung, welche Projektleitung wann oder wie pünktlich gemeldet hat.
- Keine zentrale Speicherung und keine Datenbank; die Daten liegen nur im jeweiligen Browser.

## Testdaten

Sechs erfundene Projekte in daten.json, keine echten Namen oder Daten. Drei erfundene Projektleitungen (PL A, PL B, PL C) sind auf die sechs Projekte verteilt, die Projektverantwortung als Platzhalter (z. B. „PV A“). Zusätzlich hat jedes Projekt eine freigegebene Meldung aus dem Vormonat, damit der Verlauf sichtbar ist.

- P-01: vollständig, Status Grün, freigegeben.
- P-02: vollständig, Status Gelb, Laufzeitprognose nach geplantem Ende (Hinweis „Verzug“), eingereicht.
- P-03: Kostenprognose über Budget (Hinweis „Budget überschritten“), Status Rot, Rückfrage.
- P-04: unvollständig, Kostenprognose und Risiken fehlen, offen.
- P-05: unvollständig, Fortschritt leer, offen. Der Wert 120 % wird nicht gespeichert, sondern im Formular getestet (erwartet: Fehlermeldung).
- P-06: Ist-Kosten über Kostenprognose mit Begründung im Kommentar, mit Umlauten und sehr langem Projektnamen, freigegeben.

## Fertig, wenn

- Eine vollständige Meldung lässt sich einreichen und erhält den Status „eingereicht“.
- Eine Meldung mit fehlendem Pflichtfeld lässt sich nicht einreichen; das fehlende Feld wird benannt.
- Fortschritt außerhalb 0–100 erzeugt eine Fehlermeldung und wird nicht gespeichert.
- Die Hinweise „Budget überschritten“ und „Verzug“ erscheinen bei den passenden Testdaten.
- PPM kann eine Rückfrage stellen; sie ist am Projekt sichtbar, der Status ist „Rückfrage“.
- Nach Freigabe zeigt das Dashboard die Meldung; nicht freigegebene Meldungen erscheinen dort nicht.
- Das Dashboard lässt sich nach Bereich und Abteilung filtern.
- Der Export enthält alle freigegebenen Projekte mit Stammdaten und letzter Meldung.
- Nach Neuladen der Seite sind alle Eingaben noch da; „Testdaten zurücksetzen“ stellt den Stand aus daten.json wieder her.
