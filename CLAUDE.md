# Watten – Hinweise für Agents

Online-Watten (bayerisch oder Südtiroler) als Web-App, Peer-to-Peer ohne Server. Sprache des
Projekts ist Deutsch: Doku, Kommentare, Texte der Oberfläche und Testnamen. Bezeichner im Code sind
englisch, Fachbegriffe bleiben deutsch (`schlag`, `trumpf`, `weli`, `bieten`).

**Stand: im Umbau.** Das Repo ist eine Abspaltung von
[dorfbub/schafkopf](https://github.com/dorfbub/schafkopf). Seit W7 spielt die App Südtiroler Watten:
Der Kern liegt in `packages/core/src/watten/` (über `@schafkopf/core`), die Bots spielen
nach Faustregeln („Normal“, W10). Seit W8 steht der Watten-Tisch (`apps/web/src/ui/table/`, vom Schafkopf-Tisch
übernommen); den schlichten **Prüftisch** (`ui/PruefTisch.tsx`) gibt es mit `?pruef` weiter.
Umgebaut wird nach `docs/ARBEITSPAKETE.md`.

## Abgeklemmt seit W7

Nicht gelöscht, aber aus Typprüfung, Lint, Tests und e2e genommen (`tsconfig.json`,
`eslint.config.js`, `vitest.config.ts`, `playwright.config.ts`):

| Was     | Ort                                                                                                                                                      | Kommt zurück mit |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| Trainer | `packages/tutor`, `apps/web/src/tutor`, `ui/table/Tutor.tsx`, `i18n/schafkopf.ts` (Texte), `muster/Tischprobe.tsx` (Schafkopf-Szenen), `e2e/abgeklemmt/` | W16              |

- Nichts im Prüfumfang darf aus diesen Orten importieren, sonst prüft `tsc` sie doch mit.
- Schafkopf-Kern und Schafkopf-Bots sind gelöscht; sie liegen im Upstream.

## Zuerst lesen

- `docs/ARBEITSPAKETE.md` – die Pakete mit Abnahmekriterien und der Grundsatz „nah am Schafkopf“
- `docs/entwurf-kern.md` – abgenommener Entwurf des Watten-Kerns und seiner Schnittstellen
- `docs/REGELN.md` – verbindliche Spielregeln, Referenz für Tests (die Schafkopf-Regeln zum
  abgeklemmten Code: `git show upstream/main:docs/REGELN.md`)
- `docs/watten-recherche.md` – Regel-Recherche mit Quellen, Grundlage für W1, nicht verbindlich
- `docs/ARCHITEKTUR.md` – Aufbau, Schnittstellen, Erweiterungspunkte (beschreibt den Schafkopf-Stand,
  bis die Pakete ihn ersetzen)
- `docs/BACKLOG.md` – langfristige Themen
- `docs/STRATEGIEN-WATTEN.md` – Faustregeln für Bot „Normal“ und später den Trainer (Südtirol)
- `docs/STRATEGIEN.md` – Faustregeln und Didaktik des Trainers (`packages/tutor`, noch Schafkopf)

## Befehle

```bash
npm run dev         # Entwicklungsserver, http://localhost:5180
npm run check       # Typprüfung + Lint + Tests – muss vor jedem Commit sauber sein
npm run test:watch  # Tests im Beobachtungsmodus
npm run build       # Produktions-Build
npm run e2e         # Ende-zu-Ende-Tests (E2E_PORT=… bei mehreren Arbeitskopien)
npm run format      # Prettier
```

Einzelne Testdatei: `npx vitest run packages/core/test/hand.test.ts`

## Regeln für die Arbeit

- **Abhängigkeitsrichtung einhalten:** `web → net → core`, `web → bots → core`,
  `web → tutor → bots → core`. `core` importiert nichts aus anderen Paketen und nutzt weder DOM,
  Netz, Zeit noch `Math.random` (ESLint prüft das). Bots und Tutor nutzen Zufall nur über den Seed
  und Zeit nur über eine übergebene Uhr.
- **Kern bleibt rein:** Zustand nie verändern, immer kopieren. Zufall nur über den übergebenen Seed.
- **Sichten statt Zustand:** Über das Netz und an Oberfläche/Bots gehen nur `TableView`/`HandView`.
  Nie `TableState` oder `HandState` verschicken.
- **Nachrichten aus dem Netz prüfen:** Alles, was ein Mitspieler schickt, validiert der Host.
- **Regeländerung = Doku + Test + Code**, in dieser Reihenfolge. Unklare Regel: nicht raten,
  sondern in `docs/REGELN.md` unter „Annahmen“ eintragen und nachfragen.
- **Einstellbares gehört in `RuleSet`**, nicht als Konstante in die Logik.
- **Texte der Oberfläche** stehen in `apps/web/src/i18n/de.ts`.
- **Protokolländerungen** erhöhen `PROTOCOL_VERSION` in `packages/net/src/protocol.ts`.
- Pakete sind reine Quelltext-Pakete (kein eigener Build); Importe über `@schafkopf/core` usw.
- Tests liegen in `packages/*/test`. Netz-Tests nutzen `createLoopbackPair` und eine synchrone
  `schedule`-Funktion – kein echtes WebRTC, keine echten Timer.
- Keine neuen Abhängigkeiten ohne Grund; wenn doch, im Commit begründen.
- **Trainer erhalten:** `packages/tutor`, `docs/STRATEGIEN.md` und der Trainer am Tisch werden nicht
  gelöscht. Seit W7 abgeklemmt, W16 baut ihn auf Watten um.

## Alte Namen, die vorerst bleiben

- **Importnamen `@schafkopf/*`** (Paketnamen in `packages/*` und `apps/web`): Umbenennen würde fast
  jede Datei ändern und jeden Merge aus dem Schafkopf teuer machen. Neue Pakete oder Importe folgen
  demselben Schema.
- **Interne Kennungen heißen `watten`** (seit W12): Schlüssel im localStorage und sessionStorage,
  Web Lock, Cache-Name des Service Workers, `BroadcastChannel`-Präfix und die Trystero-App-Kennung.
  `dorfbub.github.io/schafkopf` und `…/watten` liegen auf demselben Ursprung; kämen beim Upstream-
  Merge wieder `schafkopf`-Kennungen herein, behält die Watten-Fassung recht.

## Upstream mergen

Das Schafkopf-Repo hängt als Remote `upstream` an. Verbesserungen an Netz, Lobby, Gestaltung und
Kartenbildern kommen per Merge herüber:

```bash
git fetch upstream && git merge upstream/main
```

- **Nie nach `upstream` pushen.** Der Push ist gesperrt (Push-Adresse `no-push`) und bleibt es.
- `packages/net` und die Hülle von `apps/web` (Start, Lobby, Verbindung, PWA) **so wenig wie möglich
  ändern**. Spielspezifisches hinter eine schmale Schnittstelle ziehen, statt es quer zu verteilen.
- Schafkopf-Code nicht umbenennen oder umformatieren, solange er noch gebraucht wird – jeder
  Kosmetik-Diff macht spätere Merges teurer.
- Was aus dem Schafkopf wegfällt (Spielarten, Faustregel-PDF), wird gelöscht, nicht auskommentiert.
- **Konflikte:** In `README.md`, `CLAUDE.md`, `docs/REGELN.md`, `docs/ARBEITSPAKETE.md` und
  `docs/BACKLOG.md` gilt die Watten-Fassung. Hat der Upstream eine hier gelöschte Datei geändert,
  bleibt sie gelöscht (`git rm`). Der Name „Watten“ (Titel, Manifest, `brand` in `de.ts`) bleibt.
- Nach dem Merge: `npm run check`, `npm run build`, `npm run e2e`.

## Im Browser prüfen

Zwei Tabs: im ersten „Mit Freunden spielen“, den Einladungslink im zweiten öffnen. Jeder Tab ist
ein eigener Spieler (`clientId` liegt im sessionStorage). Der Verbindungsaufbau über die
öffentlichen Relays kann dauern; für schnelle Proben „Allein gegen Bots“ nutzen.
