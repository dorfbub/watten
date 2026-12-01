# Arbeitspakete – Watten

Online-Watten für Freundesrunden, wählbar **bayerisch** oder **Südtiroler**. Das Repo ist eine
Abspaltung von [dorfbub/schafkopf](https://github.com/dorfbub/schafkopf) (Stand 30.11.2026, Commit
9692781). Netz, Lobby, Gestaltung, Kartenbilder, Bot-Schnittstelle und Deployment werden übernommen;
die Spielregeln (`packages/core`), Bots und Oberfläche des Tisches werden für Watten neu gebaut.

Jedes Paket ist so geschnitten, dass ein Agent es eigenständig erledigen kann. Vor dem Start
[`CLAUDE.md`](../CLAUDE.md) und [watten-recherche.md](watten-recherche.md) lesen; ab W1 ist
[REGELN.md](REGELN.md) verbindlich.

**Für alle Pakete gilt als Abnahme zusätzlich:** `npm run check` und `npm run build` laufen sauber
durch, neue Logik hat Tests, betroffene Doku ist angepasst.

## Grundsatz: Abspaltung, aber nah am Schafkopf bleiben

Das Schafkopf-Repo hängt als Remote `upstream` an (Push dorthin ist gesperrt). Verbesserungen an
Netz, Lobby, Gestaltung und Kartenbildern kommen per `git merge upstream/main` herüber. Damit das
dauerhaft geht:

- `packages/net` und die Hülle von `apps/web` (Start, Lobby, Verbindung, PWA) **so wenig wie möglich
  ändern**. Spielspezifisches hinter eine schmale Schnittstelle ziehen, statt es quer zu verteilen.
- Schafkopf-Code nicht umbenennen oder umformatieren, solange er noch gebraucht wird – jeder
  Kosmetik-Diff macht spätere Merges teurer.
- Was aus dem Schafkopf wegfällt (Spielarten, Faustregel-PDF), wird gelöscht, nicht
  auskommentiert.

Bewusste Abweichung vom Backlog des Schafkopf-Repos: Dort war „integrieren statt forken“ empfohlen.
Lukas hat sich am 30.11.2026 für die Abspaltung entschieden; der Preis ist, dass Netz-Verbesserungen
gemergt statt geteilt werden.

## Reihenfolge

Schnitt seit dem W2-Entwurf (Entscheidung F6, siehe [entwurf-kern.md](entwurf-kern.md), Abschnitt
12): Der Watten-Kern entsteht **parallel** in `packages/core/src/watten/`, die App bleibt bis zum
Umschalten (W7) Schafkopf und lauffähig. Südtiroler Watten zuerst, bayerisch nach dem ersten
spielbaren Tisch.

| Stufe  | Ziel                             | Pakete          |
| ------ | -------------------------------- | --------------- |
| 0      | Grundlage                        | W0, W1, W2, W2b |
| 1      | Südtiroler Kern (parallel)       | W3, W5a, W5b    |
| 2      | Spielbar mit Freunden (Südtirol) | W7, W8, W6      |
| 3      | Veröffentlichen (vorgezogen)     | W12             |
| 4      | Bots und Trainer (Südtirol)      | W10, W11, W16   |
| 5      | Bayerisch                        | W4, W9          |
| 6      | Feinschliff                      | W13             |
| später | Ausbau (Backlog)                 | W14–W17         |

Abhängigkeiten: W0 und W1 parallel; W1 → W2 → W3 → W5a → W5b → W7 → W8. W2b läuft im
Schafkopf-Repo parallel zu W3–W5b und wird vor W7 hereingemergt (fehlt es dann, macht W7 die
Host-Umstellung selbst). W6 braucht W7 (besser nach W8, beide berühren die Lobby). W4 braucht W5b
und kommt nach W8. W9 braucht W4 und W8. W10 braucht W7 (Südtirol zuerst, bayerisch nach W4), W11
braucht W10. W12 nach W8. W16 braucht W11.

**Neue Reihenfolge (Lukas, 30.11.2026):** Nach W6 erst veröffentlichen (W12), dann Bots und
Trainer für Südtirol (W10 → W11 → W16); bayerisches Watten (W4, W9) und W13 danach. Die
Abschnitte unten stehen noch in der alten Reihenfolge.

## Welches Modell für welches Paket

Wie im Schafkopf: **Opus ist der Standard**, Fable nur für den Entwurf mit Wirkung aufs Ganze,
Sonnet für klar beschriebene Umsetzung. W2 lief auf Lukas' Wunsch mit Opus.

| Modell | Pakete                                 |
| ------ | -------------------------------------- |
| Fable  | –                                      |
| Opus   | W1, W2, W4, W5a, W5b, W7, W8, W10, W11 |
| Sonnet | W0, W2b, W3, W6, W9, W12, W13          |

---

## Stufe 0 – Grundlage

### W0 · Repo herrichten

- **Umfang:** Name und Texte auf Watten umstellen (README, `CLAUDE.md`, PWA-Manifest, Titel,
  Startbildschirm-Texte in `apps/web/src/i18n/de.ts`), Schafkopf-Doku, die nicht mehr gilt
  (Faustregel-PDF samt `docs/faustregeln/`, `entwurf-sonderspiele.md`), entfernen. **Der Tutor
  bleibt** (`packages/tutor`, `docs/STRATEGIEN.md`, Trainer am Tisch): Er wird in W16 auf Watten
  umgebaut. Sobald der Kern auf Watten umgeschaltet wird (W7), wird er vom Tisch abgeklemmt und aus
  Typprüfung und Tests genommen, aber nicht gelöscht. Deploy nach GitHub Pages vorbereiten: Der Job
  läuft erst, wenn die Repo-Variable `PAGES` auf `true` steht (Pages braucht ein öffentliches Repo
  oder GitHub Pro). Abschnitt „Upstream mergen“ in `CLAUDE.md` mit den Regeln oben.
- **Nicht:** Spiellogik anfassen – der Kern bleibt Schafkopf, die App bleibt lauffähig.
- **Abnahme:** App startet als „Watten“ (noch mit Schafkopf-Tisch), `check`, `build`, `e2e` grün;
  `git merge upstream/main` einer Probeänderung in `packages/net` geht ohne Konflikt.

### W1 · Regelwerk beider Varianten

- **Umfang:** `docs/REGELN.md` neu für Watten. Gemeinsamer Teil (Blatt, Teams, Geben, Ansage,
  Stich, Bieten, Punkte) und je ein Abschnitt **bayerisch** und **Südtiroler**. Grundlage ist
  [watten-recherche.md](watten-recherche.md); Lücken mit weiteren Quellen schließen (Vereine,
  Turnierordnungen, z. B. Südtiroler Watterturniere, bayerische Watt-Vereine). Jede Regel, die
  regional schwankt, wird **Option im `RuleSet`** mit einem Standardwert; Unklares kommt unter
  „Annahmen“ und geht als Frage an Lukas (siehe unten).
- **Abnahme:** Regeln vollständig genug, dass W4/W5 ohne Raten Tests schreiben können; Liste der
  Optionen mit Standardwerten; Lukas hat die offenen Fragen beantwortet.
- **Stand (30.11.2026):** [REGELN.md](REGELN.md) neu geschrieben: gemeinsamer Teil, Südtirol
  (blind) ausführlich, bayerisch, 20 Optionen mit Standardwerten, Testtabellen (Rangfolge,
  Zugeben, Trumpf oder Kritisch, Bieten/Punkte). Lukas hat alle Annahmen A1–A21 wie vorgeschlagen
  angenommen. **Abgeschlossen.**

### W2 · Entwurf der Watten-Schnittstellen

- **Umfang:** Entwurf (`docs/entwurf-kern.md`), noch kein Code:
  - Was aus `packages/core` bleibt (`cards`, `rng`, Tisch-, Sitz- und Abrechnungsgerüst, `log`) und
    was neu wird (`HandState` mit Phasen Abheben → Geben → Ansage → Stiche → Abrechnung).
  - **Bieten als Unterbrechung:** Geboten werden darf jederzeit, die Antwort (halten/gehen) hält den
    Stich an. Wie bilden Zustand, erlaubte Aktionen und Bots das ab, ohne dass das Netz Sonderwege
    braucht?
  - **Verdeckte Ansage (Blindwatten):** Schlag und Trumpf kennen nur die Ansager. Was steht in
    welcher Sicht (`HandView` je Sitz), wann wird es für alle sichtbar?
  - Teams statt Einzelspieler, Spielstand bis 11/15/18, gespannt/gestrichen.
  - Varianten als Daten (`RuleSet.variante` plus Optionen), nicht als zwei Kerne.
  - Folgen für `packages/net` (Protokoll, Validierung, Speicherstand) – möglichst nur Typen tauschen.
- **Abnahme:** Lukas hat den Entwurf abgenommen.
- **Stand (30.11.2026):** Entwurf in [entwurf-kern.md](entwurf-kern.md): Watten-Kern parallel in
  `packages/core/src/watten/`, Umschalten auf einen Schlag; ein Mechanismus „Rückfrage“ für Gebot,
  Vier, Schönere, Schlagtausch und Behalten; `legalActions` je Sitz auch außerhalb der Reihe; vier
  Kern-Funktionen für den Host statt Schafkopf-Wissen in `host.ts`; Sichten fürs Blindwatten.
  Lukas hat alle Empfehlungen F1–F12 übernommen, der neue Schnitt (F6) steht in diesem Dokument.
  **Abgeschlossen.**

### W2b · Host-Funktionen im Schafkopf-Repo

- **Umfang:** Im Repo `dorfbub/schafkopf` (nicht hier; Entscheidung F2): Das Spielspezifische aus
  `packages/net/src/host.ts` hinter vier Kern-Funktionen ziehen – `parseAction` (Form einer Aktion,
  ersetzt `isWellFormed*` und die Bereinigung in `cleanAction`), `pendingSeats` (heute `[turn]`),
  `fallbackAction` (Notfallzug, heute nach Phase) und `holdsBotWindow` (heute `canDouble`).
  `driveBots` plant für jeden Sitz aus `pendingSeats`, jede Zustandsänderung plant neu; sind
  mehrere Sitze gefragt und ist ein Mensch darunter, warten Bots (F3, im Schafkopf noch ohne
  Wirkung). `kontraWindowMs` heißt allgemein `botWindowMs` (auch der E2E-Schalter).
  `HostErrorCode` = Netz-Fehler | `RuleError` aus dem Kern. Siehe Entwurf, Abschnitte 9.1 und 9.2.
- **Nicht:** Verhalten des Schafkopfs ändern; Protokoll bleibt (nur Typen).
- **Abnahme:** im Schafkopf `check`, `build`, `e2e` grün, Netz-Tests unverändert; danach hier
  `git merge upstream/main` ohne Konflikt in `packages/net`. W7 ersetzt die Schafkopf-Fassungen der
  vier Funktionen durch die Watten-Fassungen gleichen Namens (`watten/game.ts`, aus W5b).

## Stufe 1 – Südtiroler Kern (parallel)

Alles in `packages/core/src/watten/`, erreichbar über `@schafkopf/core/watten`, Tests in
`packages/core/test/watten/`. Schafkopf-Kern, Bots, Tutor und App bleiben bis W7 unverändert.

### W3 · Kartenmodell und Gerüst

- **Umfang:** nach dem Entwurf (Abschnitte 2–5): Karten mit Rang `6` und der Weli (`S6`),
  natürliche Reihenfolge `A K O U 10 9 8 7 6`, Blatt je Variante (bayerisch 32, Südtiroler 33
  Karten), keine Augen. `RuleSet` flach mit `variant` und allen Optionen aus REGELN 6 samt
  Standardwerten je Variante (`defaultRules`), `parseRuleOptions`, `withRuleOptions`. Die Typen aus
  dem Entwurf (`HandState`, `PlayerAction`, `Question`, `HandView`, `TableState` …), `dealHand` mit
  Abhebekarte und Geben 3 + 2, Gerüst für `HandLog`/`replay`. Eintrag `./watten` in `exports` von
  `packages/core/package.json`. In `CLAUDE.md` ein Hinweis auf die zwei Kerne bis W7.
- **Nicht:** Tutor abklemmen (erst W7), Schafkopf-Code ändern.
- **Abnahme:** Tests für Blatt, Kennungen, Mischen, Geben und Abhebekarte beider Varianten;
  `parseRuleOptions` mit gültigen und kaputten Eingaben.
- **Stand (30.11.2026):** umgesetzt. `watten/` mit `cards`, `rules`, `hand` (Typen), `questions`,
  `deal`, `log`, `table`, `view`, `bot` (die letzten drei nur Typen); Tests in
  `packages/core/test/watten/`, `check` und `build` grün. **Offen für die Folgepakete:**
  - W5a: `applyAction` ist ein Platzhalter und lehnt jede Aktion ab. `VARIANTS` samt Typen
    (`variants.ts`) und die abgeleiteten Funktionen außer `forehand` und `teamOf` fehlen noch.
  - W4: `dealHand` gibt auch bayerisch immer vollständig; Phase `abheben` und das Behalten fehlen.
  - W6: `parseRuleOptions` lehnt `allowNichts: true` in Südtirol ab, bis der Kern es kennt.
  - W8: Standard-Kartenbild für Südtirol ist `salzburger`; dort heißt das Bild der Karte `S6`
    heute noch `weli` (`extra` in `cardTheme.tsx`) und muss zugeordnet werden.

### W5a · Südtirol: Ansage und Stich

- **Umfang:** Rangfolge mit Guate, Rechtem, weiteren Schlägen, Trumpf, Farbe; Weli in allen
  Rollen (Schlag, kleinster Trumpf, Schellen); Zugeben bei Trumpf nur für Wissende (nicht auf
  Rechten und Guaten); verdeckte Ansage mit den Sichten nach Entwurf 7 (Schlag und Trumpf nur bei
  den Ansagern, Abhebekarte nur beim Abheber, Hände der Blinden erst nach der Ansage); erster Stich
  bleibt offen; Schönere und Schlagtausch als Rückfrage; Rundenende bei drei Stichen,
  `HandResult`. Registry `VARIANTS` mit dem Eintrag `suedtirol`.
- **Abnahme:** Tabellen-Tests R1–R28 und Z1–Z22 aus REGELN 7; Test „Sicht eines Blinden gleich bis
  auf Schlag und Trumpf“; Runden per Seed bis zum Ende ohne Fehler (noch ohne Bieten).
- **Stand (30.11.2026, erledigt auf Branch `w5a-ansage-stich`):** `watten/variants.ts`
  (`VARIANTS.suedtirol`: Rangfolge `tier`/`trickWinner`, Guate, Rechter, Weli, Zugeben
  `legalCards`), `hand.ts` (Ansage, Schönere und Schlagtausch als Rückfrage, Stiche, Rundenende,
  `legalActions`, `legalCards`, `isKnowing`), `view.ts` (`handViewFor` nach Entwurf 7.2). Tests:
  `test/watten/suedtirol-tabellen.test.ts` (R1–R28, Z1–Z20 ohne Z7), `suedtirol-runde.test.ts`
  (Z7, Z21, Z22, Ansage, Rückfragen, Sichten samt Blind-Gleichheit, erster Stich offen, 300 Runden
  per Seed mit `replay`). Entscheidungen im Sinne von REGELN/Entwurf: Ein angenommener Schlagtausch
  bleibt nach einer späteren Schönere bestehen; die Schönere mischt mit einem aus dem Seed
  abgeleiteten Seed (je Schönere ein anderer); `bieten` wird bis W5b mit `illegal_bid` abgelehnt;
  `VARIANTS` ist bis W4 nur teilweise belegt (`variantOf` wirft für `bayerisch`).

### W5b · Südtirol: Bieten und Partie

- **Umfang:** Rückfragen nach Entwurf 6: Bieten jederzeit, halten/gehen (erste Antwort im Team
  gilt), „halten und erhöhen“ als ein Zug (F4), `bidOnlyOnTurn`; gestrichen und „es gehen die
  Vier“ als Gebot ohne Bieter (`gestrichenBid`, `gestrichenMinLead`, `gestrichenDeclinePoints`).
  Tisch mit Partie (`table.ts`, `match.ts`): Spielstand je Team bis zum Spielziel, neue Partie mit
  0:0 nach dem Partieende (F7), `HandLog`/`replay`, Zusammenfassungen. Spielschnittstelle
  `watten/game.ts` mit allen fünf Funktionen, die `host.ts` seit W2b nutzt (`parseAction`,
  `pendingSeats`, `fallbackAction`, `holdsBotWindow`, `changeRules`).
- **Abnahme:** Tabellen-Tests P1–P19, P21, P22; Gleichzeitigkeit im Kern (Karte bei offener Frage,
  zweite Antwort, zweites Gebot); ganze Partien per Seed mit zufälligen erlaubten Aktionen samt
  Bieten, `replay` ergibt denselben Zustand.
- **Stand (30.11.2026, erledigt auf Branch `w5b-bieten-partie`):** `hand.ts` (Gebot jederzeit als
  Rückfrage, halten/gehen, „halten und erhöhen“ als ein Zug, `canBid`, „die Vier“ nach dem Trumpf
  als Gebot ohne Bieter), `match.ts` (`gestrichen`, `vierGehen`), `table.ts` (`createTable`,
  `startHand` mit erstem Geber aus dem Seed und neuer Partie nach dem Partieende, `settle`,
  `applyTableAction`; `MatchState.hands` neu), `game.ts` (die fünf Host-Funktionen samt
  `changeRules`, das bayerisch bis W4 ablehnt), `view.ts` (`tableViewFor`). Tests:
  `test/watten/suedtirol-bieten.test.ts` (P1–P19, P21, P22, Gleichzeitigkeit, Tisch, Partie,
  Host-Funktionen, 80 ganze Partien mit `replay`). REGELN P21 präzisiert: Bei 14:0 gingen mit den
  Südtiroler Standardwerten die Vier, deshalb gilt der Fall mit `gestrichenBid: 'aus'`. Offen für
  W7: `isPlausibleTable` für den Speicherstand (Entwurf 9.3).

## Stufe 2 – Spielbar mit Freunden (Südtirol)

### W7 · Umschalten auf Watten

- **Umfang:** nach dem Entwurf (Abschnitte 2.1, 9, 10, 12.1): `packages/core/src/index.ts` auf
  `rng` und `watten` umstellen; Schafkopf-Kern löschen; **Schafkopf-Bots löschen** (F5; sie liegen
  im Upstream) und einen Watten-Zufallsbot schreiben, den alle drei Stärken liefern, bis W10/W11
  da sind. **Tutor abklemmen**, nicht löschen: `packages/tutor`, `apps/web/src/tutor` und
  `ui/table/Tutor.tsx` aus Typprüfung, Tests und Lint nehmen, `e2e/trainer.spec.ts` ignorieren,
  der Tisch importiert nichts mehr daraus. `packages/net`: Watten-Fassungen der Host-Funktionen
  (aus W2b; fehlt W2b, die Umstellung hier), `PROTOCOL_VERSION` 20, `HOST_SNAPSHOT_VERSION` 19 mit
  `isPlausibleTable` aus dem Kern. In `apps/web` ein schlichter **Prüftisch** (Knöpfe aus
  `legalActions`, Hand, Stich, Spielstand), damit die App bis W8 spielbar bleibt.
- **Abnahme:** Netz-Tests mit `createLoopbackPair`: Bieten während eines laufenden Stichs, Gebot
  zwischen zwei Karten, Doppelantwort, Bot-Partner wartet auf den Menschen, Vertretung antwortet,
  Neuladen des Gastgebers mitten im Bieten; „Allein gegen Bots“ am Prüftisch bis zum Partieende;
  `check`, `build`, `e2e` grün.

- **Stand (30.11.2026, erledigt auf Branch `w7-umschalten`):** `@schafkopf/core` exportiert nur
  noch `rng` und `watten/`; Schafkopf-Kern, -Bots, -Netz-Tests und die e2e-Tests der Schafkopf-Spiele
  gelöscht. `watten/plausible.ts` mit `isPlausibleTable` (Form, Partie, Runde gegen ein frisch
  gegebenes Spiel, Protokoll zur laufenden Runde); `snapshot.ts` prüft damit, spielt das letzte
  Protokoll nach und baut alle Sichten probeweise. `PROTOCOL_VERSION` 20, `HOST_SNAPSHOT_VERSION`
  19; `host.ts` unverändert (W2b). Zufallsbot (`bieten`, Erhöhen, Schönere, Schlagtausch selten,
  ein Gebot meist halten) für alle drei Stärken. Abgeklemmt (siehe `CLAUDE.md`): Tutor, Schafkopf-
  Tisch (`ui/table/`, `Tischprobe`, Texte in `i18n/schafkopf.ts`), e2e-Tests des Tisches
  (`e2e/abgeklemmt/`). Neu in `apps/web`: `PruefTisch.tsx`, Lobby mit Spielziel, Kartenbild (für
  Südtirol nur Sätze mit Weli) und Spielstärke, `de.ts` auf Watten. Tests: `net/test/bieten.test.ts`
  (Bieten im laufenden Stich, Gebot zwischen zwei Karten, Doppelantwort, nicht gefragt, Gehen,
  Bot-Partner wartet, Gegner-Bot wartet, Vertretung antwortet, Vertretung wartet auf den Menschen,
  Neuladen mitten im Bieten), `core/test/watten/plausible.test.ts`, `bots/test/randomBot.test.ts`,
  e2e `pruef.spec.ts` (allein gegen Bots bis zum Partieende, zu zweit, Blindwatten). Im Browser
  geprüft: eine Partie allein gegen Bots bis 13 : 16, neue Partie, Neuladen.

### W8 · Watten-Tisch

- **Grundsatz (Lukas, 30.11.2026):** Der Schafkopf-Tisch wird **übernommen, nicht neu gebaut**:
  Sitzordnung, Hand, Stichmitte, Karten-Animationen, Kopfzeile, Hinweise, Abrechnungs- und
  Ergebnis-Dialoge, Layout für Handy hoch/quer und Desktop. Neu sind nur die Watten-Teile, z. B.
  Animationen fürs Abheben (Abhebekarte zeigen) und dafür, dass die Ansager ihre Karten zuerst
  sehen, während die anderen noch verdeckt halten. Was der Schafkopf-Tisch an Spielarten-Wissen
  enthält (Ansage-Dialoge, Kontra, Laufende), wird ersetzt, nicht daneben gestellt.
- **Umfang:** auf dem Prüftisch aufbauend: Oberfläche für vier Spieler in zwei Teams: Ansage von
  Schlag und Trumpf (verdeckt beim Blindwatten), Schönere/Schlagtausch, Bieten-Knopf jederzeit,
  Frage-Leiste (halten/gehen, halten und bieten, ja/nein), offener erster Stich, kein Dialog
  „Letzter Stich“ (F8), Strichliste mit Spielstand, „gestrichen“ und den Partien des Abends.
  Kritische und Weli erkennbar machen, ohne die Karte zu verändern – nur für Wissende. Lobby:
  Spielziel; Variante zunächst nur Südtirol; für Südtirol nur Kartensets mit Weli (das Salzburger
  Set hat sie, das bayerische nicht, siehe W13). Gestaltung aus dem Schafkopf (Filz, Messing)
  übernehmen.
- **Abnahme:** in zwei Tabs eine Partie bis zum Ende spielbar; Handy hoch und quer; `e2e`
  angepasst.

- **Stand (30.11.2026, erledigt auf Branch `w8-watten-tisch`):** Der Schafkopf-Tisch
  (`ui/table/`) ist übernommen und wieder im Prüfumfang: Sitzordnung (Partner gegenüber), Hand,
  Stichmitte mit Wegräumen, Kopfzeile, Hinweise für getrennte Spieler, Ergebnis-Dialog mit
  Verlauf, Regeln. Ersetzt statt daneben gestellt: Ansage-Dialog (Schlag mit Weli, Trumpf,
  Schönere, Schlagtausch), Frage-Leiste (alle sehen die Frage, nur die Gefragten haben Knöpfe),
  Bieten-Knopf jederzeit (Platz bleibt reserviert, damit der Tisch nicht springt), Spielstand
  mit „gestrichen“ in der Kopfzeile, Strichliste mit den Runden der Partie und den Partien des
  Abends, offener erster Stich am Rand, Abhebekarte für den Abheber (dreht sich um), verdeckte
  Hand bis zur Ansage (dreht sich danach um), Markierung Guate/Rechter/Schlag nur für Wissende,
  Sortierung der Hand aus der eigenen Sicht (blind nur nach Farbe). Gelöscht: Ansage-, Hochzeits-
  und Letzter-Stich-Dialog, Spielschild, Ramsch, Aufschlüsselung, Pott (F8). Lobby: Plätze mit
  Team, Spielart Südtirol zur Ansicht, Spielziel. Lange Namen bleiben in ihrem Platz
  (`components.css`). Prüftisch weiter mit `?pruef`. Abgeklemmt bleibt nur der Trainer (W16).
  e2e: `tisch.spec.ts` (Partie in zwei Tabs bis zum Ende, Bieten mit Frage an die Gastgeberin,
  Blindwatten, Neuladen, Vertretung, Lobby mit Teams), `layout.spec.ts` (Tischfläche und
  Kopfzeile bleiben gleich; Handy hoch, quer, Desktop). Im Browser geprüft: Desktop, 390×844,
  844×390.

### W6 · Optionen Südtirol am Tisch

- **Umfang:** die Südtiroler Optionen aus REGELN 6 im `RuleSet`, vom Host geprüft, in Lobby und
  Regel-Tafel: `bidOnlyOnTurn`, `schoenere`, `schlagtausch`, `dealerSeesStock`, `zugebenAufGuaten`,
  `weliAlwaysTrump`, `weliGuate`, `guateZuSchellenAss`, `ersterStichOffen`, `gestrichenBid`,
  `gestrichenMinLead`, `gestrichenDeclinePoints`, `allowNichts` (samt Kern-Logik). Offenes Watten
  und Kritische im Südtiroler Spiel kommen erst mit W15; die bayerischen Optionen mit W4.
- **Abnahme:** jede Option mit Test im Kern und in der Lobby; Protokollversion erhöht.

- **Stand (30.11.2026, erledigt auf Branch `w6-optionen-suedtirol`):** Alle Südtiroler
  Optionen sind in der Lobby einstellbar (Ansage, Guate und Weli, Bieten, gestrichen samt
  Zahlenfeld) und stehen in der Regel-Übersicht; der Host prüft sie mit `parseRuleOptions`. Neu im
  Kern: **„nichts“ ansagen** nach den von Lukas angenommenen Annahmen A22–A26 (`NICHTS`, Typen
  `Schlag`/`Trumpf`, Rangfolge und Zugeben ohne Schlag bzw. Trumpf, Testtabelle REGELN 7.6 mit
  N1–N12, 40 ganze Partien mit „nichts“ samt `replay`); Ansage-Dialog mit Knopf „Nichts“.
  `PROTOCOL_VERSION` 21. Tests: `suedtirol-nichts.test.ts`, `gestrichenMinLead` in
  `suedtirol-bieten.test.ts`, e2e `optionen.spec.ts` (jede Option umstellen, Gast sieht es;
  „nichts“ am Tisch). **Abgeschlossen.**

## Stufe 3 – Bayerisch

### W4 · Kern bayerisch

- **Umfang:** als Eintrag `bayerisch` in `VARIANTS`, ohne den Südtiroler Code umzubauen:
  Kritische (Maxi, Belli, Spitz), Hauptschlag, weitere Schläge (gleichrangig, der zuerst gespielte
  gewinnt), Trumpf, Farbe; keine Bedienpflicht außer „Trumpf oder Kritisch“ beim Hauptschlag im
  ersten Stich; Abheben mit Behalten eines Kritischen (Rückfrage `behalten`); Gehen/Schauen;
  gespannt mit automatischer Drei. Dazu die bayerischen Optionen im `RuleSet`, in Lobby und
  Regel-Tafel: `abhebenKritische`, `trumpfOderKritischOnlyFirstTrick`,
  `trumpfOderKritischPartner`, `maschine`; Schönere und Schlagwechsel mit Standard aus.
- **Abnahme:** Tabellen-Tests B1–B13, T1–T14, P20 aus REGELN 7; ganze Partien per Seed bis zum
  Ende ohne Fehler; jede bayerische Option mit Test.

### W9 · Lobby: Variante und Kartenset

- **Umfang:** Beim Eröffnen Variante wählen (bayerisch / Südtiroler); Kartenset vorbelegt
  (bayerisch → bayerisches Blatt, Südtiroler → Salzburger), aber änderbar, soweit das Set alle
  nötigen Karten hat. Die Optionen der gewählten Variante (W6, W4) in der Lobby; beim Wechsel der
  Variante gehen die Optionen der anderen auf ihren Standard zurück.
- **Abnahme:** Wahl reist mit Sicht, Protokoll und Speicherstand.

## Stufe 4 – Bots

### W10 · Bot „Normal“

- **Umfang:** Ansage (Schlag nach mehrfach gehaltenem Rang, Trumpf nach Länge und Stärke), Bieten
  und Halten nach Stärke und Spielstand, Kartenspiel nach Rangfolge, Partner unterstützen. Seed statt
  `Math.random`, wie im Schafkopf.
- **Abnahme:** gewinnt gepaart deutlich gegen Zufall; nie eine verbotene Aktion (1000 Spiele je
  Variante).
- **Stand (30.11.2026, erledigt auf Branch `w10-bot-normal`, Südtirol):** Faustregeln hergeleitet
  und in [STRATEGIEN-WATTEN.md](STRATEGIEN-WATTEN.md) beschrieben (Quellen dazu sind dünn, gemessen
  wird mit W11/W16). `normalBot.ts` setzt sie um: Schlag nach den meisten Karten (Weli doppelt),
  Trumpf nach eigenem Rechten/Guaten, Schönere nur bei schwachem Blatt, Halten ab
  1/(2·Wert), Vier nach Ablehnungspunkten, Bieten bei fast sicherer Runde (höchstens bis 5),
  billig stechen, Partner vorn → schwach, Trumpf ziehen mit Guatem/Rechtem, Partnerstich; Blinde
  spielen hoch bzw. klein nach dem Partner und vermuten den Schlag aus dem offenen ersten Stich.
  „Anfänger“ = Zufallsbot, „Normal“ und vorerst „Stark“ = Faustregeln. Messung: 500 Partienpaare
  gegen den Zufall, 98 % der Partien, +2,0 Punkte je Runde; 4 × 1000 Runden in verschiedenen
  Regelvarianten ohne verbotene Aktion. Bayerisch folgt nach W4.

### W11 · Bot „Stark“

- **Umfang:** Suche über mögliche Verteilungen wie „Stark“ im Schafkopf (PIMC); Bieten mit Bluff in
  Maßen; Gewichtung nach Ansage und Bieten.
- **Abnahme:** gepaart signifikant besser als „Normal“; Entscheidung im Browser unter 300 ms.
- **Stand (30.11.2026, erledigt auf Branch `w11-bot-stark`, Südtirol):** `strongBot.ts` mit Suche
  über Verteilungen (Blinde ziehen auch Schlag und Trumpf, passend zu gesehenen Stichen),
  `playout.ts` zum schnellen Durchspielen, Ziel = Gewinnchance der Runde; Bieten nach gerechneter
  Chance (ab 60 % selbst bieten, Bluff 3 %). Messung: gegen „Normal“ 70,5 % der Partien (100
  Partienpaare), +0,73 Punkte je Runde; Entscheidung im Schnitt wenige ms, Zeitbudget im Browser
  200 ms. Dabei behoben: Das Kartengedächtnis von „Normal“ setzte sich nur zurück, wenn der Bot zu
  Rundenbeginn gefragt wurde; jetzt erkennt es die neue Runde am Geberwechsel. Gewichtete
  Verteilungen (wie B5) stehen aus.

## Stufe 5 – Veröffentlichen und Feinschliff

### W12 · Veröffentlichung

- **Umfang:** Repo öffentlich stellen (nur nach Lukas' OK), Pages einschalten, PWA-Name und Icon,
  Lizenzen der Kartenbilder prüfen.
- **Abnahme:** Live-Adresse erreichbar, installierbar.
- **Stand (30.11.2026):** Auf Lukas' Wunsch vor W4 vorgezogen („wie beim Schafkopf“). Interne
  Kennungen auf `watten` umgestellt (Speicher, Web Lock, Service-Worker-Cache, `BroadcastChannel`,
  Trystero-App-Kennung), eigenes App-Symbol mit der Weli (Salzburger Bild, eigene Zeichnung).
  Repo öffentlich, Pages über GitHub Actions, Repo-Variable `PAGES=true`. Live:
  https://dorfbub.github.io/watten/

### W13 · Weli im bayerischen Blatt

- **Umfang:** Schellen-6 im Stil des bayerischen Sets zeichnen, damit Südtiroler Watten auch mit
  bayerischem Blatt geht.
- **Abnahme:** Set vollständig für beide Varianten; Vorschau in der Lobby.

## Später (Backlog)

- **W14 · Zu zweit und zu dritt** (beide Varianten kennen es).
- **W15 · Weitere Südtiroler Formen:** Kritisch Watten, Ladinisch, offenes Watten als eigene Form.
- **W16 · Trainer:** den vorhandenen Tutor (`packages/tutor`, Max) auf Watten umbauen und wieder an
  den Tisch hängen (erst wenn W11 steht). Seit dem 30.11.2026 in Stufe 4 vorgezogen, vor
  Bayerisch.
  - **Stand (30.11.2026, erledigt auf Branch `w16-trainer`, Südtirol):** Kern neu für Watten
    (`packages/tutor`: Fragen zu Schlag, Trumpf, Karte, Halten/Gehen, Vier, Schönere,
    Schlagtausch, Bieten; Werte in erwarteten Punkten und Gewinnchance aus `bots/evaluate.ts`;
    Faustregeln = Kennungen aus STRATEGIEN-WATTEN.md). Oberfläche vom Schafkopf übernommen: Figur,
    Sprechblase in drei Stufen, Automatikmodus, Bewertung der eigenen Züge, Empfehlung am Tisch
    hervorgehoben (Karte, Ansage-Knopf, Antwort, Bieten), Schalter in der Lobby. Nichts ist mehr
    abgeklemmt; Schafkopf-Texte und -Tischprobe gelöscht. Tests: Kern (Kennungen, erlaubte
    Empfehlungen, nur eigene Sicht, Faustregel ohne Stiche, Bewertung, Laufzeit), Session, Texte,
    e2e `trainer.spec.ts` (drei Stufen in drei Größen, nicht mit Freunden, ausgeschaltet).
    Offen: Rückblick-Markierungen in „So wurde gespielt“ (die Session sammelt sie schon).
- **W17 · Sechs Spieler in zwei Dreierteams** (Südtirol).
- **W18 · Faustregeln messen** (wie T4 im Schafkopf).
  - **Stand (01.12.2026, erledigt auf Branch `w18-faustregeln-messen`):** Messskript
    `packages/tutor/scripts/messen.ts` (hinter `TUTOR_MESSEN=1`, nicht in CI), Rohdaten in
    `packages/tutor/messungen/`, Tabelle und Verfahren in `STRATEGIEN-WATTEN.md`. 13 von 15 Regeln
    gemessen; `karte-partnerstich` und `blind-hoch` schaden, Schönere und Schlagtausch nicht
    messbar. Offen (wie T4/T5): Max nach Wert ordnen lassen und die schädlichen Regeln überarbeiten.

## Entscheidungen von Lukas (30.11.2026)

1. **Südtiroler zuerst.** W5 kommt vor W4; W7–W11 bauen zuerst auf Südtiroler Watten, bayerisch
   folgt.
2. **Südtiroler Standard: blind.** Offenes Watten kommt später (W15).
3. **Spielziel wählbar, Standard 15** – in beiden Varianten (Auswahl z. B. 11/15/18).
4. **Bieten jederzeit**, nicht nur wenn man am Zug ist.
5. **Kritische im Südtiroler Spiel erst später** (W15).
6. **Repo öffentlich**, sobald es spielbar ist (W12).
7. **Neue Reihenfolge:** nach W6 veröffentlichen, dann Bots und Trainer (W10, W11, W16), Bayerisch
   danach (30.11.2026).
8. **W2-Entwurf abgenommen:** alle Empfehlungen F1–F12 aus [entwurf-kern.md](entwurf-kern.md)
   übernommen, darunter der neue Schnitt (W2b, W5a/W5b, W7 als Umschalten, W4 nach W8).
