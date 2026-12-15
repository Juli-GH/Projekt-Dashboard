# Projekt-Dashboard (Prototyp)

Erste Version nach BESCHREIBUNG.md. Der monatliche Statuszyklus läuft so: Die Projektleitung meldet den Projektstatus, PPM prüft und gibt frei, und das Dashboard zeigt allen Lesenden den freigegebenen Stand.

**Nur erfundene Testdaten.** Es gibt keine Anmeldung, keine Datenbank und keine Schnittstelle. Die Rollen werden nur simuliert.

## Starten

Die Seite lädt `daten.json` und muss deshalb über einen Webserver geöffnet werden. Ein Doppelklick auf index.html reicht nicht. Im Projektordner:

```
python -m http.server 8000
```

Danach im Browser http://localhost:8000 öffnen.

## Bedienung

- Oben die **Rolle** wählen: Lesende, Projektleitung (dazu auswählen, welche PL man ist) oder PPM.
- **Lesende:** Dashboard mit Filter nach Bereich und Abteilung. Ein Klick auf die Projekt-ID öffnet die Detailansicht mit dem Verlauf.
- **Projektleitung:** Unter „Meine Projekte“ wird die Statusmeldung ausgefüllt und eingereicht. Rückfragen von PPM stehen oben im Formular.
- **PPM:**
  - Prüfung: Meldungen anfordern, prüfen, Rückfrage stellen oder freigeben, nächsten Berichtsmonat starten.
  - Projektanlage: neues Projekt mit Stammdaten anlegen.
  - Export: CSV herunterladen.

## Speichern

Eingaben bleiben dauerhaft im Browser gespeichert (localStorage). Andere Personen sehen sie nicht. Unten auf der Seite stellt „Testdaten zurücksetzen“ den Stand aus `daten.json` wieder her.

## Dateien

| Datei | Inhalt |
|---|---|
| index.html | Seitengerüst |
| style.css | Gestaltung (responsive, hell und dunkel) |
| app.js | Ansichten, Prüfregeln, Speichern, Export |
| daten.json | Sechs erfundene Projekte mit je einer Meldung für 11/2026 und 12/2026 (Beträge in Cent) |

Es werden keine externen Pakete, Schriften oder Dienste geladen.

## Annahmen in dieser Version

- Für „Effekte“ und „Wirtschaftlichkeit“ sind Betrag und Erläuterung beide Pflicht.
- Eine neue Statusmeldung startet leer. Nur der Berichtsmonat ist vorbelegt.

## Vor einer Nutzung durch andere

Der Prototyp ist nur für den eigenen Test gedacht. Bevor andere damit arbeiten oder echte Projektdaten eingetragen werden, muss er mit der IT abgestimmt werden. Das betrifft unter anderem:

- zentrale Speicherung
- Anmeldung über Entra ID
- Ablage in Azure DevOps
- Sicherheitsprüfung
