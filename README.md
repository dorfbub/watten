# Watten

Online-Watten für Freundesrunden – direkt von Browser zu Browser, ohne gemieteten Server.

**Spielen: [dorfbub.github.io/watten](https://dorfbub.github.io/watten/)**

> **Im Aufbau.** Südtiroler Watten ist spielbar, die Bots spielen aber noch zufällig, und bayerisches
> Watten fehlt. Der Umbau läuft in [Arbeitspaketen](docs/ARBEITSPAKETE.md).

## Ziel

- **Zu viert in zwei Teams**, wählbar Südtiroler (kommt zuerst, blind als Standard) oder bayerisch.
- **Läuft im Browser**, ohne Anmeldung: Ein Spieler eröffnet einen Tisch und verschickt einen Link.
- **Peer-to-Peer** über WebRTC. Das Gerät des Gastgebers mischt, gibt und prüft die Regeln.
- **Bots** besetzen freie Plätze.

## Stand

| Bereich                                                   | Stand                                              |
| --------------------------------------------------------- | -------------------------------------------------- |
| Netz, Lobby, Gestaltung, Kartenbilder, installierbare App | vom Schafkopf übernommen                           |
| Spielregeln                                               | Südtiroler Watten fertig, bayerisch folgt (W4)     |
| Spieltisch                                                | Watten-Tisch (W8) mit Südtiroler Optionen (W6)     |
| Bots                                                      | Zufallsbot; „Normal“ und „Stark“ folgen (W10, W11) |
| Trainer                                                   | noch Schafkopf, ruht seit W7, Umbau in W16         |
| Veröffentlichung                                          | live auf GitHub Pages (W12)                        |

Grundlage der Regeln ist die [Recherche](docs/watten-recherche.md); verbindlich wird
[docs/REGELN.md](docs/REGELN.md).

## Entwickeln

Voraussetzung: Node.js ab Version 22.

```bash
npm install
npm run dev      # Entwicklungsserver auf http://localhost:5180
npm run check    # Typprüfung, Lint und Tests
npm run build    # Produktions-Build nach apps/web/dist
npm run e2e      # Ende-zu-Ende-Tests mit Playwright (vorher einmalig: npx playwright install chromium)
```

Zum Ausprobieren zu zweit auf einem Rechner: zwei Browser-Tabs öffnen, im ersten „Mit Freunden
spielen“ wählen und den Einladungslink im zweiten Tab öffnen. Für schnelle Proben ohne Relays
reicht „Allein gegen Bots“.

## Aufbau

```
packages/core   Spielregeln als reine Funktionen (kein Netz, kein DOM, kein Zufall)
packages/net    Host, Mitspieler, Protokoll und Transporte (Loopback, WebRTC)
packages/bots   Computer-Gegner (vorerst ein Zufallsbot)
packages/tutor  Trainer-Kern, noch Schafkopf und abgeklemmt bis W16
apps/web        Oberfläche (React + Vite), PWA
e2e             Ende-zu-Ende-Tests (Playwright)
docs            Architektur, Regeln, Arbeitspakete
```

Mehr dazu in [docs/ARCHITEKTUR.md](docs/ARCHITEKTUR.md). Die Importnamen heißen noch
`@schafkopf/*`, siehe [CLAUDE.md](CLAUDE.md).

## Herkunft

Abgespalten von [dorfbub/schafkopf](https://github.com/dorfbub/schafkopf). Verbesserungen an Netz,
Lobby, Gestaltung und Kartenbildern werden von dort gemergt.

## Veröffentlichen

Der Workflow in `.github/workflows/ci.yml` prüft jeden Push auf `main` und jeden Pull Request
(Typen, Lint, Tests, Build und Ende-zu-Ende-Tests). Nach GitHub Pages veröffentlicht er `main` erst,
wenn die Repo-Variable `PAGES` auf `true` steht und unter **Settings → Pages → Source** „GitHub
Actions“ gewählt ist. Pages braucht ein öffentliches Repo oder GitHub Pro.

## Lizenz

MIT, siehe [LICENSE](LICENSE). Forken, selbst betreiben und verändern ist ausdrücklich erlaubt.
Die selbst gezeichneten Karten stehen ebenfalls unter MIT; Schriften (SIL OFL) und eingebundene
fremde Bilder behalten ihre eigene Lizenz, siehe
[apps/web/src/assets/LIZENZEN.md](apps/web/src/assets/LIZENZEN.md).
