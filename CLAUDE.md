# Watten – Hinweise für Agents

Online-Watten (bayerisch oder Südtiroler) als Web-App, Peer-to-Peer ohne Server. Sprache des
Projekts ist Deutsch: Doku, Kommentare, Texte der Oberfläche und Testnamen. Bezeichner im Code sind
englisch, Fachbegriffe bleiben deutsch (`schlag`, `trumpf`, `weli`, `bieten`).

**Stand: im Umbau.** Das Repo ist eine Abspaltung von
[dorfbub/schafkopf](https://github.com/dorfbub/schafkopf). Spiellogik, Bots, Spieltisch und Trainer
sind noch Schafkopf (mit Begriffen wie `sauspiel`, `wenz`, `laufende`), die App heißt schon Watten.
Umgebaut wird nach `docs/ARBEITSPAKETE.md`, Südtiroler Watten zuerst.

## Zwei Kerne bis W7

| Kern      | Ort                         | Einstieg                 | Tests                        |
| --------- | --------------------------- | ------------------------ | ---------------------------- |
| Schafkopf | `packages/core/src/*.ts`    | `@schafkopf/core`        | `packages/core/test/*.ts`    |
| Watten    | `packages/core/src/watten/` | `@schafkopf/core/watten` | `packages/core/test/watten/` |

- Neuer Watten-Code kommt nur nach `watten/`. Gleiche Namen (`Card`, `RuleSet`, `HandState`,
  `dealHand` …) gibt es in beiden Kernen: Auf den Importpfad achten.
- `watten/` importiert aus dem Schafkopf-Kern nichts außer `../rng`.
- App, Netz, Bots und Tutor nutzen weiter den Schafkopf-Kern und bleiben bis W7 unverändert. W7
  stellt `packages/core/src/index.ts` um und löscht die Schafkopf-Dateien
  ([entwurf-kern.md](docs/entwurf-kern.md), Abschnitt 2).

## Zuerst lesen

- `docs/ARBEITSPAKETE.md` – die Pakete mit Abnahmekriterien und der Grundsatz „nah am Schafkopf“
- `docs/entwurf-kern.md` – abgenommener Entwurf des Watten-Kerns und seiner Schnittstellen
- `docs/REGELN.md` – verbindliche Spielregeln, Referenz für Tests (Watten ab Paket W1; die Regeln
  zum noch vorhandenen Schafkopf-Code: `git show upstream/main:docs/REGELN.md`)
- `docs/watten-recherche.md` – Regel-Recherche mit Quellen, Grundlage für W1, nicht verbindlich
- `docs/ARCHITEKTUR.md` – Aufbau, Schnittstellen, Erweiterungspunkte (beschreibt den Schafkopf-Stand,
  bis die Pakete ihn ersetzen)
- `docs/BACKLOG.md` – langfristige Themen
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
  gelöscht. W3 klemmt ihn ab, W16 baut ihn auf Watten um.

## Alte Namen, die vorerst bleiben

- **Importnamen `@schafkopf/*`** (Paketnamen in `packages/*` und `apps/web`): Umbenennen würde fast
  jede Datei ändern und jeden Merge aus dem Schafkopf teuer machen. Neue Pakete oder Importe folgen
  demselben Schema.
- **Interne Kennungen** mit `schafkopf`: Schlüssel im localStorage und sessionStorage, Web Lock,
  Cache-Name des Service Workers, `BroadcastChannel`-Präfix und die Trystero-App-Kennung. **Vor der
  Veröffentlichung (W12) umstellen:** `dorfbub.github.io/schafkopf` und `…/watten` liegen auf
  demselben Ursprung, Speicher und Caches beider Apps kämen sich sonst in die Quere.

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
