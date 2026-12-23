# Taschenrechner

Ein minimalistischer Taschenrechner als Web-App, für Handy und Laptop. Der Entwurf stammt aus einem Schulprojekt. Gratis, Open Source, ohne Tracking.

**[Rechner öffnen](https://oberortm.github.io/taschenrechner/)**

<p>
  <img src="docs/rechner.png" width="200" alt="Einfacher Rechner">
  <img src="docs/wissenschaftlich.png" width="200" alt="Wissenschaftlicher Rechner">
  <img src="docs/umrechnen.png" width="200" alt="Umrechnen von Euro in US-Dollar">
  <img src="docs/notizblock.png" width="200" alt="Notizblock mit Ergebnissen neben jeder Zeile">
</p>

## Was er kann

- **Rechner** mit Klammern, Cursor in der Eingabe und Ergebnis schon beim Tippen
- **Wissenschaftlich** mit Winkelfunktionen, Logarithmen, Wurzeln, Fakultät und Speicher
- **Umrechnen** von Währungen, Länge, Fläche, Volumen, Gewicht, Temperatur, Geschwindigkeit, Zeit, Datenmenge und Energie
- **Notizblock**, der jede Zeile ausrechnet: `price = $8 * 5`, `fee = 8%`, `fee on price in EUR`
- **Verlauf** ohne feste Grenze
- Zahlenformat, Rundung, Haptik, Startseite und drei Farbschemata
- Läuft offline und lässt sich am Handy auf den Home-Bildschirm legen

## Starten

Es gibt keinen Build und keine Abhängigkeiten. Ein kleiner Webserver genügt:

```sh
python3 -m http.server 8000
```

Dann <http://localhost:8000> öffnen. Tests laufen mit `npm test` (Node 20 oder neuer).

## Aufbau

| Datei | Aufgabe |
|---|---|
| `js/engine.js` | Parser und Rechenregeln |
| `js/calculator.js` | Eingabe, Cursor, Taste „=“ |
| `js/notes.js` | Notizblock |
| `js/units.js` | Einheiten und Währungen |
| `js/format.js` | Zahlenformat und Rundung |
| `js/app.js` | Ansichten und Navigation |
| `js/config.js` | Links zu Feedback und zu den Apps Wetter und Radio |
| `data/kurse.json` | Wechselkurse der EZB, neu holen mit `npm run kurse` |

## Veröffentlichen

Jede Änderung auf `main` geht nach bestandenen Tests automatisch auf GitHub Pages online. Werktags läuft derselbe Ablauf zusätzlich, um die Wechselkurse zu erneuern.

In einer eigenen Kopie dieses Repos: **Settings → Pages → Source** auf „GitHub Actions“ stellen und unter **Settings → Secrets and variables → Actions → Variables** die Variable `PAGES_AKTIV` mit dem Wert `true` anlegen.

## Datenschutz

Alles bleibt im Browser. Einzelheiten stehen in [DATENSCHUTZ.md](DATENSCHUTZ.md).

## Lizenz

Code: [MIT](LICENSE). Die Schriften Open Runde, Inter und JetBrains Mono stehen unter der [SIL Open Font License 1.1](fonts/). Sie sind auf die benötigten Zeichen gekürzt. Wechselkurse: Europäische Zentralbank. Alle Ergebnisse ohne Gewähr.
