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

| Stufe  | Ziel                            | Pakete         |
| ------ | ------------------------------- | -------------- |
| 0      | Grundlage                       | W0, W1, W2     |
| 1      | Regeln im Kern                  | W3, W4, W5, W6 |
| 2      | Spielbar mit Freunden           | W7, W8, W9     |
| 3      | Bots                            | W10, W11       |
| 4      | Veröffentlichen und Feinschliff | W12, W13       |
| später | Ausbau (Backlog)                | W14–W17        |

Abhängigkeiten: W0 und W1 parallel; W1 → W2 → W3 → W5 → W4 (Südtiroler zuerst; parallel möglich, berühren aber
dieselbe Rangfolge – besser nacheinander) → W6. W7 braucht W2 und W5. W8 braucht W7. W9 braucht W6.
W10 braucht W4/W5, W11 braucht W10. W12 nach W8.

## Welches Modell für welches Paket

Wie im Schafkopf: **Opus ist der Standard**, Fable nur für den Entwurf mit Wirkung aufs Ganze,
Sonnet für klar beschriebene Umsetzung.

| Modell | Pakete                           |
| ------ | -------------------------------- |
| Fable  | –                                |
| Opus   | W1, W2, W4, W5, W7, W8, W10, W11 |
| Sonnet | W0, W3, W6, W9, W12, W13         |

---

## Stufe 0 – Grundlage

### W0 · Repo herrichten

- **Umfang:** Name und Texte auf Watten umstellen (README, `CLAUDE.md`, PWA-Manifest, Titel,
  Startbildschirm-Texte in `apps/web/src/i18n/de.ts`), Schafkopf-Doku, die nicht mehr gilt
  (Faustregel-PDF samt `docs/faustregeln/`, `entwurf-sonderspiele.md`), entfernen. **Der Tutor
  bleibt** (`packages/tutor`, `docs/STRATEGIEN.md`, Trainer am Tisch): Er wird in W16 auf Watten
  umgebaut. Sobald der Kern auf Watten umgestellt wird (W3), wird er vom Tisch abgeklemmt und aus
  Typprüfung und Tests genommen, aber nicht gelöscht. Deploy nach GitHub Pages vorbereiten: Der Job läuft erst, wenn die
  Repo-Variable `PAGES` auf `true` steht (Pages braucht ein öffentliches Repo oder GitHub Pro).
  Abschnitt „Upstream mergen“ in `CLAUDE.md` mit den Regeln oben.
- **Nicht:** Spiellogik anfassen – der Kern bleibt bis W3 Schafkopf, die App bleibt lauffähig.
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
  Kern-Funktionen für den Host statt Schafkopf-Wissen in `host.ts`; Sichten fürs Blindwatten. Der
  Entwurf schlägt einen anderen Schnitt von W3–W9 vor (dort Abschnitt 12, noch nicht hier
  eingetragen). **Wartet auf Lukas:** Fragen F1–F12 am Ende des Entwurfs.

## Stufe 1 – Regeln im Kern

### W3 · Kartenmodell mit Weli

- **Umfang:** Rang `6` und die Weli (Schellen-6) im Kartenmodell; Blatt je Variante (bayerisch 32,
  Südtiroler 33 Karten). Augenzählung des Schafkopfs entfällt. Den Tutor (`packages/tutor`) vom
  Tisch abklemmen und aus Typprüfung und Tests nehmen, nicht löschen (W16 baut ihn um). Kartenbild: Das Salzburger Set hat
  die Weli schon (U9 im Schafkopf), das bayerische nicht – solange zeigt die Lobby für Südtiroler
  Watten nur Sets mit Weli an (siehe W13).
- **Abnahme:** Tests für Blatt, Kennungen und Mischen beider Varianten.

### W4 · Kern bayerisch

- **Umfang:** nach W1/W2: Kritische (Maxi, Belli, Spitz), Hauptschlag, Blinde (gleichrangig, der
  zuerst gespielte gewinnt), Trumpf, Farbe; keine Bedienpflicht außer „Trumpf oder Kritisch“ beim
  Hauptschlag im ersten Stich; Abheben mit Behalten eines Kritischen; Gehen/Schauen;
  gespannt; Spielziel.
- **Abnahme:** Rangfolge und Zugebepflicht mit Tabellen-Tests aus REGELN.md; ganze Spiele per Seed
  bis zum Spielende ohne Fehler.

### W5 · Kern Südtiroler

- **Umfang:** Guate, Rechter, weitere Schläge, Trumpf, Farbe; Weli (Schlag Weli ohne Rechten und
  Guate; Weli als kleinster Trumpf, Zugeben beim Ausspielen); Zugeben bei Trumpf (nicht auf Rechten
  und Guaten); verdeckte Ansage; erster Stich bleibt offen liegen; Bieten; gestrichen und „es gehen
  die Vier“; Schönere und Schlagtausch.
- **Abnahme:** wie W4.

### W6 · Optionen am Tisch

- **Umfang:** alle Optionen aus W1 im `RuleSet`, vom Host geprüft, in Lobby-Sicht und Regel-Tafel:
  Spielziel, offen/blind, Schönere, Schlagtausch/Schlagwechsel, Guate auf Weli, Weli immer kleinster
  Trumpf, Ablehnen der Vier (2 oder 3 Punkte), Maschine, Kritische im Südtiroler Spiel.
- **Abnahme:** jede Option mit Test; Protokollversion erhöht.

## Stufe 2 – Spielbar mit Freunden

### W7 · Netz auf Watten umstellen

- **Umfang:** `packages/net` auf die neuen Sichten und Aktionen (Ansage, Bieten, Halten/Gehen,
  Karte); Host prüft alles; Speicherstand und Wiederverbinden; Vertreten durch Bots.
- **Abnahme:** Netz-Tests mit `createLoopbackPair`; Bieten während eines laufenden Stichs; Neuladen
  des Gastgebers mitten im Bieten.

### W8 · Watten-Tisch

- **Umfang:** Oberfläche für vier Spieler in zwei Teams: Ansage von Schlag und Trumpf (verdeckt beim
  Blindwatten), Bieten-Knopf jederzeit, Halten/Gehen-Abfrage, offener erster Stich, Strichliste mit
  Spielstand und „gespannt/gestrichen“. Kritische und Weli erkennbar machen, ohne die Karte zu
  verändern. Gestaltung aus dem Schafkopf (Filz, Messing) übernehmen.
- **Abnahme:** in zwei Tabs eine Runde bis zum Spielende spielbar; Handy hoch und quer; `e2e`
  angepasst.

### W9 · Lobby: Variante und Kartenset

- **Umfang:** Beim Eröffnen Variante wählen (bayerisch / Südtiroler); Kartenset vorbelegt
  (bayerisch → bayerisches Blatt, Südtiroler → Salzburger), aber änderbar, soweit das Set alle
  nötigen Karten hat. Optionen aus W6 in der Lobby.
- **Abnahme:** Wahl reist mit Sicht, Protokoll und Speicherstand.

## Stufe 3 – Bots

### W10 · Bot „Normal“

- **Umfang:** Ansage (Schlag nach mehrfach gehaltenem Rang, Trumpf nach Länge und Stärke), Bieten
  und Halten nach Stärke und Spielstand, Kartenspiel nach Rangfolge, Partner unterstützen. Seed statt
  `Math.random`, wie im Schafkopf.
- **Abnahme:** gewinnt gepaart deutlich gegen Zufall; nie eine verbotene Aktion (1000 Spiele je
  Variante).

### W11 · Bot „Stark“

- **Umfang:** Suche über mögliche Verteilungen wie „Stark“ im Schafkopf (PIMC); Bieten mit Bluff in
  Maßen; Gewichtung nach Ansage und Bieten.
- **Abnahme:** gepaart signifikant besser als „Normal“; Entscheidung im Browser unter 300 ms.

## Stufe 4 – Veröffentlichen und Feinschliff

### W12 · Veröffentlichung

- **Umfang:** Repo öffentlich stellen (nur nach Lukas' OK), Pages einschalten, PWA-Name und Icon,
  Lizenzen der Kartenbilder prüfen.
- **Abnahme:** Live-Adresse erreichbar, installierbar.

### W13 · Weli im bayerischen Blatt

- **Umfang:** Schellen-6 im Stil des bayerischen Sets zeichnen, damit Südtiroler Watten auch mit
  bayerischem Blatt geht.
- **Abnahme:** Set vollständig für beide Varianten; Vorschau in der Lobby.

## Später (Backlog)

- **W14 · Zu zweit und zu dritt** (beide Varianten kennen es).
- **W15 · Weitere Südtiroler Formen:** Kritisch Watten, Ladinisch, offenes Watten als eigene Form.
- **W16 · Trainer:** den vorhandenen Tutor (`packages/tutor`, Max) auf Watten umbauen und wieder an
  den Tisch hängen (erst wenn W11 steht).
- **W17 · Sechs Spieler in zwei Dreierteams** (Südtirol).

## Entscheidungen von Lukas (30.11.2026)

1. **Südtiroler zuerst.** W5 kommt vor W4; W7–W11 bauen zuerst auf Südtiroler Watten, bayerisch
   folgt.
2. **Südtiroler Standard: blind.** Offenes Watten kommt später (W15).
3. **Spielziel wählbar, Standard 15** – in beiden Varianten (Auswahl z. B. 11/15/18).
4. **Bieten jederzeit**, nicht nur wenn man am Zug ist.
5. **Kritische im Südtiroler Spiel erst später** (W15).
6. **Repo öffentlich**, sobald es spielbar ist (W12).
