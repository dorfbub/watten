# Entwurf – Watten-Kern und Schnittstellen (W2)

Stand: 30.11.2026, Paket W2, **von Lukas abgenommen** (F1–F12 wie empfohlen). Noch kein Code; dieses Dokument legt fest, wie W3–W11 den Kern, das
Netz, die Bots und den Tisch auf Watten umstellen. Grundlage: [REGELN.md](REGELN.md) (verbindlich,
Annahmen A1–A21 bestätigt), [ARBEITSPAKETE.md](ARBEITSPAKETE.md) (Grundsatz „nah am Schafkopf
bleiben“, Entscheidungen von Lukas) und der heutige Code (Schafkopf-Stand, beschrieben in
[ARCHITEKTUR.md](ARCHITEKTUR.md)).

Entscheidungen mit echten Alternativen stehen im Text mit Empfehlung und am Ende gesammelt als
[Fragen an Lukas](#13-fragen-an-lukas) (F1–F12). Lukas hat am 30.11.2026 alle Empfehlungen
übernommen; wo im Text „Empfehlung“ steht, ist das jetzt die Entscheidung.

## Inhalt

1. [Leitlinien](#1-leitlinien)
2. [Was aus `packages/core` wird](#2-was-aus-packagescore-wird)
3. [Karten und Blatt](#3-karten-und-blatt)
4. [Regeln als Daten: `RuleSet` und Varianten](#4-regeln-als-daten-ruleset-und-varianten)
5. [Ein Spiel: `HandState`, Phasen, Aktionen](#5-ein-spiel-handstate-phasen-aktionen)
6. [Rückfragen und Bieten jederzeit](#6-rückfragen-und-bieten-jederzeit)
7. [Sichten und Blindwatten](#7-sichten-und-blindwatten)
8. [Tisch, Teams, Partie](#8-tisch-teams-partie)
9. [Folgen für `packages/net`](#9-folgen-für-packagesnet)
10. [Bots und Tutor](#10-bots-und-tutor)
11. [Folgen für `apps/web`](#11-folgen-für-appsweb)
12. [Schnitt der Umsetzung und Risiken](#12-schnitt-der-umsetzung-und-risiken)
13. [Fragen an Lukas](#13-fragen-an-lukas)

## 1. Leitlinien

1. **Ein Kern für beide Varianten.** `RuleSet.variant` plus Optionen; was je Variante anders ist,
   steckt in einer Registry `VARIANTS` (wie `MODES` im Schafkopf), nicht in `if`-Ketten in
   `hand.ts`.
2. **Gleiche Namen an der Naht zum Netz.** `createTable`, `startHand`, `applyTableAction`,
   `tableViewFor`, `handViewFor`, `replay`, `HandLog`, `MAX_LOGS`, `parseRuleOptions`,
   `DEFAULT_RULES`, `isCard`, `isSeed`, `PlayerAction`, `Action`, `TableView`, `HandView`, `Bot`
   behalten Name und Aufrufform. Dann tauscht `packages/net` wirklich fast nur Typen.
3. **Was spielspezifisch im Host steckt, wandert in den Kern** – einmal, hinter vier schmale
   Funktionen ([9.1](#91-die-schmale-spielschnittstelle)). Danach weiß `host.ts` nichts mehr von
   Phasen, Kontra oder Rufen.
4. **Sichten statt Zustand bleibt heilig.** Im Blindwatten ist das wichtiger als im Schafkopf:
   Schlag und Trumpf sind Geheimnis von zwei Sitzen. Alles, was ein blinder Spieler, sein Bot oder
   ein Zuschauer bekommt, kommt aus `handViewFor` – und dort steht es nicht.
5. **Eine Unterbrechung, ein Mechanismus.** Gebot, „die Vier“, Schönere, Schlagtausch und das
   bayerische Behalten beim Abheben sind alle „eine offene Frage an bestimmte Sitze, die alles
   andere anhält“ ([6](#6-rückfragen-und-bieten-jederzeit)).
6. **Upstream-freundlich.** Neuer Watten-Code liegt in **neuen Dateien**; Schafkopf-Dateien werden
   beim Umschalten gelöscht, nicht umgeschrieben. Ändert der Upstream eine gelöschte Datei, ist der
   Konflikt ein `git rm` (Regel aus `CLAUDE.md`). Dateien, die bleiben (`rng.ts`, `packages/net`,
   Hülle von `apps/web`), ändern sich so wenig wie möglich.

## 2. Was aus `packages/core` wird

### 2.1 Parallelbau, dann Umschalten (Empfehlung, F1)

Der Watten-Kern entsteht **neben** dem Schafkopf-Kern in `packages/core/src/watten/` und ist bis
zum Umschalten über einen eigenen Einstieg `@schafkopf/core/watten` erreichbar (Eintrag in
`exports` von `packages/core/package.json`). Tests liegen in `packages/core/test/watten/`. Die App
spielt bis dahin weiter Schafkopf, `npm run check` bleibt grün, und jedes Paket W3–W6 ist für sich
testbar.

Beim **Umschalten** (W7) wird `packages/core/src/index.ts` zu

```ts
export * from './rng';
export * from './watten';
```

und alle Schafkopf-Dateien des Kerns werden gelöscht. Die Watten-Dateien bleiben in `watten/`
liegen – kein Verschieben, also keine Inhaltskonflikte, wenn der Upstream sein `hand.ts` ändert
(das hier dann gelöscht ist). Die Importe in `net` und `web` bleiben `@schafkopf/core`.

**Alternative A – Umbau an Ort und Stelle** (W3 ändert `cards.ts`, W5 ersetzt `hand.ts` …): Schon
W3 bricht den Schafkopf-Kern (der Zehner wandert in der Rangfolge, `POINTS` entfällt, `Rank` bekommt
die `6`), und damit Bots, Tutor und Tisch. Bis W8 hätte `main` keine lauffähige App, oder jedes
Paket müsste Schafkopf-Code notdürftig mitziehen. **Alternative B – eigenes Paket
`@schafkopf/watten`**: sauber getrennt, aber jede Datei in `net`/`web` bekäme neue Importe – genau
der Kosmetik-Diff, der Merges verteuert. Deshalb Parallelbau.

### 2.2 Datei für Datei

| Heute (Schafkopf)                         | Watten                                                    | Was                                                                                                                            |
| ----------------------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `rng.ts`                                  | **bleibt** unverändert                                    | xoshiro128\*\*, `Seed`, `shuffle`; Watten braucht zusätzlich nur abgeleitete Seeds für die Schönere (in `watten/deal.ts`)      |
| `cards.ts`                                | neu: `watten/cards.ts`                                    | Rang `6`, natürliche Reihenfolge `A K O U 10 9 8 7 6`, Blatt je Variante, keine Augen ([3](#3-karten-und-blatt))               |
| `trick.ts`                                | neu: `watten/rank.ts`                                     | Stufen-Rangfolge ([REGELN 3.5](REGELN.md#35-rangfolge-prinzip)), Stichgewinner; `CardOrder` passt nicht (Schläge gleichrangig) |
| `modes.ts`                                | entfällt                                                  | Spielarten gibt es nicht; die „Spielart“ einer Runde ist Schlag + Trumpf                                                       |
| `rules.ts`                                | neu: `watten/rules.ts`                                    | `RuleSet` mit `variant` und den Optionen aus REGELN 6; `parseRuleOptions`, `withRuleOptions` gleich benannt                    |
| `hand.ts`                                 | neu: `watten/hand.ts` + `watten/questions.ts`             | Phasen, `applyAction`, `legalActions`; Rückfragen und Gebote                                                                   |
| –                                         | neu: `watten/variants.ts`, `suedtirol.ts`, `bayerisch.ts` | Registry `VARIANTS`: Blatt, Abheben, Rangfolge, Zugebepflicht, Standardoptionen                                                |
| `allPassed.ts`, `prelude.ts`, `ramsch.ts` | entfallen                                                 | Das Muster „Hook statt Sonderfall“ lebt in `VARIANTS` weiter                                                                   |
| `scoring.ts`                              | neu, klein: Teil von `watten/hand.ts`                     | `HandResult` = Gewinnerteam, Punkte, Grund ([8.3](#83-ergebnis-einer-runde))                                                   |
| `table.ts`                                | neu: `watten/table.ts`                                    | gleiche Funktionen, Partie statt Kontostände ([8](#8-tisch-teams-partie))                                                      |
| `settlement.ts`                           | entfällt, ersetzt durch `watten/match.ts`                 | kein Geld, keine Überweisungen; Strichliste der Partien aus `TableView`                                                        |
| `log.ts`                                  | neu: `watten/log.ts`                                      | gleiches Muster: `HandLog`, `replay`, `summarize`                                                                              |
| `view.ts`                                 | neu: `watten/view.ts`                                     | `handViewFor`, `tableViewFor` mit den Regeln fürs Blindwatten ([7](#7-sichten-und-blindwatten))                                |
| `bot.ts`                                  | neu: `watten/bot.ts`, gleiche Schnittstelle               | `decide(view, rules)`; wird auch außerhalb der Reihe gefragt ([10.1](#101-bot-schnittstelle))                                  |
| –                                         | neu: `watten/game.ts`                                     | die schmale Schnittstelle für den Host ([9.1](#91-die-schmale-spielschnittstelle))                                             |

Was **bleibt** (aus ARBEITSPAKETE W2): `rng` unverändert; vom Tisch-, Sitz- und Abrechnungsgerüst
und von `log` bleibt das **Muster**, nicht der Text: Sitzplätze `0..3`, `PlayerInfo`, Geber wandert,
`settle` als einzige Stelle, an der ein Ergebnis auf den Tisch wirkt, `HandCarry` als Übertrag vom
Tisch ins Spiel, Protokoll aus Regeln + Geber + Seed + Aktionen, Zusammenfassungen ohne Karten.
Die ESLint-Regeln für den Kern (`packages/core/src/**`) gelten für `watten/` ohne Änderung.

## 3. Karten und Blatt

```ts
export const SUITS = ['eichel', 'gras', 'herz', 'schellen'] as const;
/** Natürliche Reihenfolge (hoch → niedrig). Die 6 gibt es nur als Weli (S6). */
export const RANKS = ['A', 'K', 'O', 'U', '10', '9', '8', '7', '6'] as const;
export type Rank = (typeof RANKS)[number];
export type Card = `${SuitCode}${Rank}`; // 'S6' ist die Weli; 'E6' usw. gibt es in keinem Blatt
export const WELI = 'S6' satisfies Card;

export type Variant = 'suedtirol' | 'bayerisch';
export function createDeck(variant: Variant): Card[]; // 33 bzw. 32 Karten
export function isCard(value: unknown): value is Card; // gegen die 33 Karten des Südtiroler Blatts
export function naturalIndex(c: Card): number; // Index in RANKS – für Guate („eins drüber“) und Farbe
```

- Kennungen bleiben Strings wie im Schafkopf (`'EA'`, `'S10'`), also bleiben Kartenbilder,
  Protokoll und Speicherstand lesbar. Neu ist nur `'S6'`.
- **Kein `POINTS`**, keine Augen. Watten zählt Stiche.
- `isCard` kennt alle 33 Karten. Ob eine Karte ins Blatt der Variante gehört, prüft der Kern beim
  Anwenden (eine `S6` im bayerischen Spiel ist nie in einer Hand, also nie erlaubt).
- Die **Weli** ist eine gewöhnliche Karte mit Farbe Schellen und Rang `6`. Ihre Sonderrollen
  (Schlag, kleinster Trumpf, `weliAlwaysTrump`) entscheidet allein `rank.ts` aus Schlag, Trumpf und
  Regeln – nicht das Kartenmodell.
- Kartenbild: Das Salzburger Set hat die Weli schon; die Lobby bietet für Südtiroler Watten nur
  Sets mit `S6` an (W3/W9, W13).

## 4. Regeln als Daten: `RuleSet` und Varianten

### 4.1 `RuleSet`

Flach, Namen wie in der Optionen-Tabelle ([REGELN 6](REGELN.md#6-optionen-im-ruleset)):

```ts
export interface RuleSet {
  variant: Variant;
  targetScore: 11 | 15 | 18;
  blind: boolean; // bayerisch immer false
  bidOnlyOnTurn: boolean;
  allowNichts: boolean; // erst W6, vorher immer false
  schoenere: boolean;
  schlagtausch: boolean;
  dealerSeesStock: boolean;
  zugebenAufGuaten: boolean;
  weliAlwaysTrump: boolean;
  weliGuate: boolean;
  guateZuSchellenAss: 'sieben' | 'weli';
  ersterStichOffen: boolean;
  gestrichenBid: 'aus' | 3 | 4;
  gestrichenMinLead: number;
  gestrichenDeclinePoints: 2 | 3;
  abhebenKritische: boolean;
  trumpfOderKritischOnlyFirstTrick: boolean;
  trumpfOderKritischPartner: 'nurTrumpf' | 'wieGegner';
  maschine: 'aus' | 'aufdecken';
  // aus dem Schafkopf übernommen, nicht spielspezifisch:
  botStrength: BotStrength;
  cardSet: CardSetId;
}
export function defaultRules(variant: Variant): RuleSet; // Standardwerte je Spalte S/B
export const DEFAULT_RULES: RuleSet = defaultRules('suedtirol');
```

- **Flach statt verschachtelt** (`{ variant, suedtirol: {…}, bayerisch: {…} }`): Die Optionen-Tabelle
  ist flach, `parseRuleOptions` und die Lobby werden einfacher, und Optionen, die beide Varianten
  kennen (`schoenere`, `gestrichenBid`), gibt es nur einmal. Optionen der jeweils anderen Variante
  sind wirkungslos; `parseRuleOptions` setzt sie beim Wechsel der Variante auf deren Standard
  zurück, damit ein Tisch nie „bayerisch mit `weliGuate`“ im Speicherstand hat.
- `players` und `deck` entfallen (immer vier Spieler, Blatt aus der Variante). Zu zweit/zu dritt
  (W14) und sechs Spieler (W17) kommen später als neues Feld `players` zurück.
- `RuleOptions` = das ganze `RuleSet`: Der Gastgeber darf jedes Feld stellen, aber nur vor dem
  ersten Spiel (wie heute `setRules`).

### 4.2 `VARIANTS`

```ts
export interface VariantDefinition {
  deck(): Card[];
  /** Erlaubte Schläge (Südtirol mit Weli, bayerisch ohne). */
  schlaege(rules: RuleSet): Rank[];
  /** Stufe einer Karte im Stich (REGELN 3.5); kleinere Zahl = höher. */
  tier(c: Card, ctx: RankContext): Tier;
  /** Erlaubte Karten eines wissenden Spielers (Zugeben bzw. „Trumpf oder Kritisch“). */
  legalCards(hand: Card[], ctx: FollowContext): Card[];
  /** Abheben: Südtirol nur ansehen, bayerisch ggf. Kette des Behaltens. */
  cut: 'ansehen' | 'kritischeBehalten';
}
export const VARIANTS: Record<Variant, VariantDefinition>;
```

`RankContext` = `{ schlag, trumpf, rules }`, `FollowContext` zusätzlich laufender Stich, Stich-Index,
Sitz und dessen Rolle. `hand.ts` ruft nur diese Hooks; die Testtabellen R, Z, B, T aus REGELN 7
laufen direkt gegen `tier`/`trickWinner` und `legalCards` ohne `HandState`.

## 5. Ein Spiel: `HandState`, Phasen, Aktionen

### 5.1 Phasen

```
dealHand ─► [abheben] ─► ansage ─► playing ─► finished
              nur bayerisch,  Schönere/Schlagtausch,   Stiche, Bieten,
              wenn ein Kriti- Schlag, dann Trumpf;     „die Vier“ vor
              scher unten     danach ggf. „die Vier“   der ersten Karte
```

```ts
export type HandPhase = 'abheben' | 'ansage' | 'playing' | 'finished';
```

- **Mischen, Abheben, Geben** passieren in `dealHand`, wenn es nichts zu entscheiden gibt
  (Südtirol immer; bayerisch, wenn unten kein Kritischer liegt oder `abhebenKritische` aus). Die
  Abhebekarte ist die unterste Karte des gemischten Stapels und steht im Zustand (`cutCard`); sie
  kommt nicht ins Spiel. Ein Abheben-Klick wäre eine leere Aktion; die Oberfläche zeigt dem Abheber
  die Karte trotzdem (aus seiner Sicht).
- **`abheben`** nur bayerisch mit Kritischem unten: Rückfrage „behalten?“ an Abheber, dann Geber,
  dann Abheber ([6.1](#61-rückfragen)); danach wird gegeben (abzüglich behaltener Karten).
- **`ansage`**: Schritt `schlag` (Vorhand, nach Schlagtausch der Geber), dann `trumpf`. Vor dem
  Schlag dürfen die Ansager Schönere oder Schlagtausch verlangen (Rückfrage an den anderen Ansager).
  Die blinden Spieler haben in dieser Phase **keine Karten in ihrer Sicht** (REGELN 3.2).
- **`playing`**: Nach dem Trumpf bekommen die anderen beiden ihr Blatt zu sehen. Gehen die Vier
  (bzw. bayerisch die Drei), steht sofort die Rückfrage an den Ansager des gestrichenen Teams offen;
  vorher kann keine Karte fallen. Dann Stiche ab Vorhand, Bieten jederzeit.
- **`finished`**: drei Stiche, „gehen“, abgelehnte Vier oder Maschine. `result` ist gesetzt,
  Schlag und Trumpf sind in allen Sichten aufgedeckt.

Ein eigener Zustand „Geben“ ist nicht nötig: Online passiert es in einem Schritt.

### 5.2 `HandState`

```ts
export type Seat = 0 | 1 | 2 | 3; // heute `number`; bleibt `number`, wenn das Netz sonst Casts braucht
export type Team = 0 | 1; // Team 0 = Sitze 0 und 2, Team 1 = Sitze 1 und 3
export const teamOf = (seat: Seat): Team => (seat % 2) as Team;

export interface HandState {
  rules: RuleSet;
  dealer: Seat;
  seed: Seed; // für die Schönere (neu mischen); verlässt den Host nie
  phase: HandPhase;
  /** Wer im normalen Ablauf handelt (Ansage, Karte). Bleibt während einer Rückfrage stehen. */
  turn: Seat;
  hands: Card[][];
  /** Reststapel, verdeckt; die Abhebekarte ist `stock.at(-1)`. */
  stock: Card[];
  cutCard: Card;
  /** Bayerisch: behaltene Kritische (wer, welche). Dass, ist öffentlich; welche, nicht (A17). */
  kept: { seat: Seat; card: Card }[];
  ansage: AnsageState;
  question: Question | null; // offene Rückfrage, hält alles andere an (6)
  bidding: BiddingState;
  tricks: CompletedTrick[];
  currentTrick: Trick;
  /** Übertrag vom Tisch: Spielstand zu Beginn der Runde (für gestrichen und die Vier). */
  carry: HandCarry;
  result: HandResult | null;
}

export interface AnsageState {
  step: 'schlag' | 'trumpf' | 'done';
  schlag: Rank | null;
  trumpf: Suit | null;
  /** Schlagtausch angenommen: Geber sagt Schlag, Vorhand Trumpf; Vorhand spielt trotzdem aus. */
  swapped: boolean;
  /** Wer in dieser Runde schon Schönere verlangt hat; ob schon getauscht wurde (A7, A8). */
  schoenereBy: Seat[];
  schlagtauschAsked: boolean;
}

export interface HandCarry {
  score: [number, number];
}

export interface Trick {
  leader: Seat;
  cards: Card[];
}
export interface CompletedTrick extends Trick {
  winner: Seat;
}
```

Abgeleitet (Funktionen, nicht gespeichert): `forehand(state)`, `ansager(state)` (Vorhand und
Geber), `isKnowing(state, seat)` (Ansager oder `!rules.blind`), `gestrichen(score, target)`,
`tricksOf(state, team)`, `roundDecided(state)`.

### 5.3 Aktionen

```ts
export type PlayerAction =
  | { type: 'schlag'; rank: Rank }
  | { type: 'trumpf'; suit: Suit }
  | { type: 'schoenere' } // verlangen; Antwort über `respond`
  | { type: 'schlagtausch' } // vorschlagen; Antwort über `respond`
  | { type: 'bieten' } // immer +1 auf den aktuellen Wert
  | { type: 'respond'; accept: boolean; raise?: boolean } // halten/gehen, ja/nein; raise: F4
  | { type: 'play'; card: Card }
  | { type: 'maschine' }; // bayerisch, Option `maschine: 'aufdecken'` (W6)

export type Action = PlayerAction & { seat: Seat };
export function applyAction(state: HandState, action: Action): ActionResult; // wie heute
```

- **Ein `respond` für alle Rückfragen.** Welche Frage gemeint ist, steht in `state.question`;
  `accept: true` heißt halten / zustimmen / behalten. Eine Antwort trägt keine Kennung der Frage:
  Ist die Frage beim Eintreffen schon beantwortet, lehnt der Kern mit `no_question` ab
  ([6.4](#64-reihenfolge-und-gleichzeitigkeit)). Eine eigene Kennung wäre nur nötig, wenn zwei
  Fragen gleicher Art direkt hintereinander an dasselbe Team gehen könnten – das schließt
  „abwechselnd bieten“ aus.
- **Gebote ohne Wert.** `bieten` hat keinen Betrag, weil jedes Gebot genau +1 ist. Das erspart die
  Prüfung „falscher Betrag“, und zwei fast gleichzeitige Gebote können nicht beide „auf 3“ lauten.
- **Fehler** (`RuleError`): `wrong_phase`, `not_your_turn`, `illegal_card`, `illegal_schlag`,
  `illegal_trumpf`, `illegal_bid`, `question_open` (Karte oder Gebot, während eine Frage offen
  ist), `no_question`, `not_asked`, `not_allowed` (Schönere/Schlagtausch/Maschine nicht erlaubt).
  Der Host reicht sie als `HostErrorCode` weiter ([9.2](#92-protokoll)).

### 5.4 Erlaubte Aktionen

```ts
/** Alles, was `seat` jetzt tun darf – auch außerhalb der Reihe (Bieten, Antworten). */
export function legalActions(state: HandState, seat: Seat): PlayerAction[];
```

Eine flache Liste statt der heutigen vier Felder (`legalCards`, `legalCalls`, `legalMoves`,
`canDouble`): Sie ist klein (höchstens 5 Karten + 1 Gebot, 9 Schläge oder 4 Farben), Bots und
Zufallsbot wählen daraus, der Host nimmt sie für den Notfallzug, die Oberfläche filtert nach `type`.
Hilfsfunktionen `legalCards(state, seat)`, `canBid(state, seat)` bleiben für Tests und Bots.

| Lage                       | Wer               | erlaubt                                                                                   |
| -------------------------- | ----------------- | ----------------------------------------------------------------------------------------- |
| Rückfrage offen            | `question.to`     | `respond` (bei Gebot auch `respond` mit `raise`, wenn das Team danach bieten dürfte)      |
| Rückfrage offen            | alle anderen      | nichts                                                                                    |
| `ansage`, Schritt `schlag` | Schlagansager     | `schlag` (je erlaubter Rang), ggf. `schoenere`, `schlagtausch`                            |
| `ansage`, Schritt `schlag` | anderer Ansager   | ggf. `schoenere`, `schlagtausch`                                                          |
| `ansage`, Schritt `trumpf` | Trumpfansager     | `trumpf` (vier Farben)                                                                    |
| `playing`, keine Frage     | `turn`            | `play` (alle Karten; wissende nach `VARIANTS.legalCards`), ggf. `bieten`, ggf. `maschine` |
| `playing`, keine Frage     | jeder andere Sitz | ggf. `bieten`                                                                             |
| `finished`                 | alle              | nichts                                                                                    |

`canBid(state, seat)`: Phase `playing`, keine Frage offen, Runde nicht entschieden, Team von `seat`
nicht gestrichen, Team hat nicht zuletzt geboten, und bei `bidOnlyOnTurn` ist das eigene Team am
Zug. Daraus folgen ohne Sonderfall: Nach gehaltener Vier bietet niemand mehr (A9), bei zwei
gestrichenen Teams niemand (REGELN 4.8).

**Reihenfolge der Liste:** die vorsichtige Wahl zuerst – Schönere/Schlagtausch ablehnen, Gebot
und Vier halten, Behalten verzichten, sonst die erste erlaubte Karte bzw. der erste Schlag. Der
Host nimmt für einen fehlerhaften Bot `legalActions[0]`; `bieten` steht nie vorn.

## 6. Rückfragen und Bieten jederzeit

### 6.1 Rückfragen

```ts
export type Question =
  | { kind: 'gebot'; from: Seat; value: number; to: Seat[] } // to = beide Spieler des anderen Teams
  | { kind: 'vier'; value: 3 | 4; to: [Seat] } // Ansager des gestrichenen Teams
  | { kind: 'schoenere'; from: Seat; to: [Seat] } // der andere Ansager
  | { kind: 'schlagtausch'; from: Seat; to: [Seat] }
  | { kind: 'behalten'; card: Card; to: [Seat] }; // bayerisch Abheben; `card` steht nur in der Sicht von `to`
```

Eine offene Frage **hält alles an**: keine Karte, kein Gebot, keine Ansage, bis jemand aus `to`
antwortet. `turn` bleibt unverändert; nach der Antwort geht es dort weiter, wo unterbrochen wurde
(REGELN 3.7). Die erste gültige Antwort gilt (A3); danach ist `question` wieder `null`.

| Frage          | `accept: true`                                | `accept: false`                                                 |
| -------------- | --------------------------------------------- | --------------------------------------------------------------- |
| `gebot`        | Rundenwert = `value`; weiter                  | Runde endet; bietendes Team bekommt den Wert vor dem Gebot      |
| `vier`         | Rundenwert = `value` (4 bzw. 3); weiter       | Runde endet; anderes Team bekommt `gestrichenDeclinePoints`     |
| `schoenere`    | beide Ansager neu (Seed), Ansage von vorn     | weiter mit der Ansage                                           |
| `schlagtausch` | `swapped = true`, Schlag sagt jetzt der Geber | weiter mit der Ansage                                           |
| `behalten`     | Karte in die Hand, Kette geht weiter          | Kette endet (verzichtet der Abheber, verzichtet auch der Geber) |

### 6.2 Bieten im Zustand

```ts
export interface BiddingState {
  /** Aktueller Rundenwert: 2 + angenommene Gebote (bzw. 4/3 nach gehaltener Vier). */
  value: number;
  /** Team, das zuletzt geboten hat (offen oder angenommen); `null` vor dem ersten Gebot. */
  lastTeam: Team | null;
  /** Öffentlicher Verlauf: wer bot, auf wie viel, wer wie antwortete; Stich und Karte, vor der es geschah. */
  history: BidRecord[];
}
export interface BidRecord {
  seat: Seat | null; // null = automatische Vier/Drei
  value: number;
  answer: { seat: Seat; accept: boolean } | null;
  trick: number;
  cardsInTrick: number;
}
```

- `bieten` von Sitz `s`: prüft `canBid`, setzt `question = { kind: 'gebot', from: s, value:
value + 1, to }` mit `to` = die beiden Sitze des **anderen** Teams, und `lastTeam = teamOf(s)`.
- „**Die Vier gehen**“ ist ein Gebot ohne Bieter: Nach dem Trumpf setzt der Kern `lastTeam` auf das
  zurückliegende Team und stellt die Frage `vier` an den Ansager des gestrichenen Teams. Damit
  folgen das Bietverbot danach (A9) und P10–P20 aus demselben Mechanismus.
- `respond` mit `raise: true` (F4) ist „halten und sofort +1“: atomar, damit zwischen Halten und
  Gegengebot keine Karte fallen kann.

### 6.3 Ohne Sonderweg im Netz

Bieten ist eine gewöhnliche `PlayerAction`. Der Host prüft sie wie jede andere mit
`applyTableAction`; ob sie gerade erlaubt ist, entscheidet allein der Kern (`canBid`). Das Netz
braucht dafür nichts Eigenes, nur die allgemeine Fähigkeit „mehrere Sitze dürfen gleichzeitig
handeln“, die es heute schon für Kontra und Re hat – und die wird in [9.1](#91-die-schmale-spielschnittstelle)
vom Sonderfall zur Regel.

### 6.4 Reihenfolge und Gleichzeitigkeit

Der Host ist ein einzelner JavaScript-Faden; Nachrichten werden **nacheinander** angewendet, jede
gegen den Zustand nach der vorigen. Damit entscheidet die Ankunftsreihenfolge beim Host, ohne
Sperren oder Zeitstempel:

| Fast gleichzeitig                   | Ergebnis                                                                                          |
| ----------------------------------- | ------------------------------------------------------------------------------------------------- |
| Karte von A, Gebot von B            | Wer zuerst ankommt, gilt. Karte zuerst: liegt, dann Frage. Gebot zuerst: Karte → `question_open`. |
| zwei Gebote aus verschiedenen Teams | Das erste gilt; das zweite → `question_open` (danach darf das andere Team ohnehin nur antworten). |
| zwei Gebote aus demselben Team      | Das erste gilt; das zweite → `question_open`.                                                     |
| beide Partner antworten             | Die erste Antwort gilt (A3); die zweite → `no_question`.                                          |
| Bot-Zug geplant, Mensch bietet      | Der geplante Zug verfällt, weil sich der Zustand geändert hat; der Host plant neu.                |

Die Oberfläche behandelt `question_open`, `no_question` und `not_your_turn` als „zu spät“ (kurzer
Hinweis, kein Fehlerton), weil sie bei Mehrspielern normal sind. Die nächste `state`-Nachricht
zeigt ohnehin, was gilt.

## 7. Sichten und Blindwatten

### 7.1 `HandView`

```ts
export interface HandView {
  phase: HandPhase;
  dealer: Seat;
  turn: Seat;
  /** Eigene Karten. Leer für Zuschauer und für blinde Spieler während der Ansage (REGELN 3.2). */
  hand: Card[];
  handSizes: number[];
  /** Eigene Rolle; öffentlich, weil Geber und Vorhand jeder kennt. */
  role: 'vorhand' | 'geber' | 'abheber' | 'partnerGeber' | null;
  /** Kennt dieser Sitz Schlag und Trumpf (Ansager, offenes Watten, nach der Runde)? */
  knows: boolean;
  /** Nur wenn `knows` (bzw. dem Geber der Schlag ab Ansage, A1); sonst `null`. */
  schlag: Rank | null;
  trumpf: Suit | null;
  /** Öffentlich: Ansageschritt, ob Schlag/Trumpf schon angesagt sind, Tausch, Schönere-Verlauf. */
  ansage: {
    step: AnsageState['step'];
    schlagSaid: boolean;
    trumpfSaid: boolean;
    swapped: boolean;
    schoenereBy: Seat[];
  };
  /** Abhebekarte: nur Abheber (und Geber mit `dealerSeesStock`). */
  cutCard: Card | null;
  /** Oberste Karte des Reststapels: nur Geber mit `dealerSeesStock`. */
  stockTop: Card | null;
  /** Bayerisch: wer Karten behalten hat (öffentlich); die eigenen behaltenen Karten stehen in `hand`. */
  keptBy: Seat[];
  question: QuestionView | null; // wie Question, `behalten.card` nur für den Gefragten
  bidding: BiddingState; // vollständig öffentlich
  currentTrick: Trick;
  /** Der gerade fertige Stich, bis die nächste Karte fällt (zum Zeigen am Tisch). */
  lastTrick: CompletedTrick | null;
  /** Blindwatten: der erste Stich, bis der zweite fertig ist (REGELN 4.7, A6). */
  openFirstTrick: CompletedTrick | null;
  /** Alle Stiche – erst nach der Runde (für „So wurde gespielt“), vorher `null`. */
  tricks: CompletedTrick[] | null;
  tricksWon: [number, number]; // je Team
  legalActions: PlayerAction[]; // nur für den eigenen Sitz
  result: HandResult | null;
}
```

### 7.2 Wer sieht was, wann

| Feld                      | Vorhand / Geber (Ansager)         | Abheber (blind)     | Partner des Gebers (blind) | Zuschauer | nach der Runde |
| ------------------------- | --------------------------------- | ------------------- | -------------------------- | --------- | -------------- |
| eigene Karten             | ab Geben                          | ab Ende der Ansage  | ab Ende der Ansage         | –         | wie vorher     |
| Schlag                    | sobald angesagt (A1)              | –                   | –                          | – (F9)    | alle           |
| Trumpf                    | sobald angesagt                   | –                   | –                          | – (F9)    | alle           |
| Abhebekarte               | nur mit `dealerSeesStock` (Geber) | ja                  | –                          | –         | unverändert    |
| oberste Stapelkarte       | nur Geber mit `dealerSeesStock`   | –                   | –                          | –         | unverändert    |
| Fragen, Gebote, Antworten | alle                              | alle                | alle                       | alle      | alle           |
| erster Stich              | bis 2. Stich fertig               | bis 2. Stich fertig | bis 2. Stich fertig        | ebenso    | alle Stiche    |
| übrige Stiche             | nur bis zur nächsten Karte        | ebenso              | ebenso                     | ebenso    | alle Stiche    |

Beim offenen Watten (`blind: false`, bayerisch immer) ist `knows` für alle wahr; Schlag und Trumpf
sehen alle ab Ansage, auch Zuschauer.

**Was nicht in die Sicht eines Blinden darf** (und woran man es im Test prüft): `schlag`,
`trumpf`, Stufen- oder Trumpfmarkierungen an Karten, eine nach Rangfolge sortierte Hand, der
„Führende“ im laufenden Stich und jede eingeschränkte Kartenliste. Der Gewinner eines **fertigen**
Stichs ist öffentlich (er spielt aus) – das ist am Tisch genauso. Ein Test baut für jede Lage alle
vier Sichten und prüft, dass die Sicht eines Blinden für zwei Zustände, die sich nur in Schlag und
Trumpf unterscheiden, gleich ist (bis zur Auflösung).

### 7.3 Zugebepflicht ohne Verrat

- Der Host prüft mit dem vollen Zustand: `applyAction` → `legalActions(state, seat)` →
  `VARIANTS[variant].legalCards` nur, wenn `isKnowing(state, seat)`. Für blinde Spieler sind alle
  Handkarten erlaubt (REGELN 4.4, Z7).
- Die eingeschränkte Liste steht nur in der Sicht des Ansagers selbst, der Schlag und Trumpf
  ohnehin kennt. Eine abgelehnte Karte (`illegal_card`) geht nur an ihn.
- Blinde Spieler können nie `illegal_card` bekommen. Also verrät auch kein Fehler, ob Trumpf
  ausgespielt wurde.
- Ein Bot auf einem blinden Platz (auch eine Vertretung) bekommt dieselbe Sicht und kann nicht
  schummeln. Der Notfallzug des Hosts nimmt `view.legalActions[0]` – ebenfalls aus der Sicht.

### 7.4 `TableView`

```ts
export interface TableView {
  you: Seat | null;
  rules: RuleSet;
  seats: (PlayerInfo | null)[];
  dealer: Seat;
  handNo: number;
  match: MatchView; // laufende Partie
  matches: MatchSummary[]; // fertige Partien des Abends
  hand: HandView | null;
  history: HandSummary[]; // fertige Runden, ohne Karten
}
export interface MatchView {
  no: number;
  score: [number, number];
  gestrichen: [boolean, boolean]; // abgeleitet, für die Anzeige
  winner: Team | null;
}
```

## 8. Tisch, Teams, Partie

### 8.1 Teams

Fest über den Sitz: Team 0 = Sitze 0 und 2, Team 1 = Sitze 1 und 3 (REGELN 3.1). Teamwahl in der
Lobby ist damit Platzwahl – `seat`/`moveSeat` im Netz bleiben, wie sie sind.

### 8.2 `TableState`

```ts
export interface TableState {
  rules: RuleSet;
  seats: (PlayerInfo | null)[];
  dealer: Seat;
  handNo: number;
  hand: HandState | null;
  match: MatchState;
  matches: MatchSummary[];
  logs: HandLog[];
  history: HandSummary[];
}
export interface MatchState {
  no: number;
  score: [number, number];
  winner: Team | null;
}
export interface MatchSummary {
  no: number;
  score: [number, number];
  winner: Team;
  hands: number;
  schneider: boolean;
}
```

- `balances` und `pot` entfallen. Spielstand ist `match.score` je Team.
- **Gestrichen/gespannt** wird nicht gespeichert, sondern aus `score` und `targetScore` abgeleitet
  (`gestrichen(score, target)`); ebenso „die Vier gehen“ (`vierGehen(score, rules)`). `startHand`
  gibt `carry = { score }` an `dealHand`, das daraus die Frage `vier` stellt. So bleibt der Kern
  einer Runde unabhängig vom Tisch, und das Protokoll einer Runde ist für sich nachspielbar.
- `settle(table, result)` bleibt die einzige Stelle, an der ein Ergebnis wirkt: Punkte aufs Team,
  Sieger, wenn das Ziel erreicht ist (Überschuss verfällt, REGELN 3.8), dann `MatchSummary`.
- **Nach der Partie** (F7): `startHand` beginnt eine neue Partie mit 0:0, der Geber wandert
  weiter. `nextHand` im Host bleibt gleich; die Oberfläche zeigt vorher das Partie-Ergebnis.

### 8.3 Ergebnis einer Runde

```ts
export interface HandResult {
  winner: Team;
  points: number;
  reason: 'stiche' | 'gegangen' | 'vierAbgelehnt' | 'maschine';
  schlag: Rank; // aufgedeckt
  trumpf: Suit;
  tricks: [number, number];
  value: number; // Rundenwert am Ende (für die Anzeige „um 4 gespielt“)
}
```

`HandSummary` = `{ handNo, dealer, result }` wie heute. Die Abhebekarte bleibt auch nach der Runde
nur dem Abheber bekannt (REGELN 4.2).

### 8.4 Protokoll

`HandLog` = `{ handNo, rules, dealer, seed, carry, actions }` wie heute, `carry` jetzt der Spielstand.
`replay(log)` spielt `dealHand` + `applyAction`; Schönere mischt mit einem aus `seed` und der Zahl
bisheriger Schönere abgeleiteten Seed, bleibt also nachspielbar. `applyTableAction` speichert die
Aktion bereinigt (nur bekannte Felder) – das übernimmt die neue `parseAction` ([9.1](#91-die-schmale-spielschnittstelle)).

## 9. Folgen für `packages/net`

### 9.1 Die schmale Spielschnittstelle

Heute stecken in `host.ts` drei Stellen Schafkopf: `isWellFormed`/`isWellFormedCall`/`isWellFormedMove`
(Form der Aktionen), der Notfallzug nach Phase (`legalCalls[0]` / `legalMoves[0]` / `legalCards[0]`)
und das Kontra-Fenster (`canDouble`, `doubling` im geplanten Bot-Zug). Dazu treibt `driveBots` nur
`hand.turn` an. Für Watten kommen diese vier Funktionen in den Kern (`watten/game.ts`):

```ts
/** Form einer Aktion aus dem Netz prüfen und als frisches, bereinigtes Objekt liefern. */
export function parseAction(raw: unknown): PlayerAction | null;
/** Sitze, die jetzt handeln müssen, damit es weitergeht: `[turn]` oder `question.to`. */
export function pendingSeats(state: HandState): Seat[];
/** Notfallzug für einen Bot, der etwas Unerlaubtes liefert. */
export function fallbackAction(view: HandView): PlayerAction; // = view.legalActions[0]
/** Darf ein Mensch auf `seat` gerade etwas tun, worauf Bots kurz warten sollen? */
export function holdsBotWindow(state: HandState, seat: Seat): boolean;
```

Der Host ändert sich einmal und danach nicht mehr:

- `handleAction`: `parseAction` statt `isWellFormed`.
- `driveBots`: für jeden Sitz aus `pendingSeats` mit Bot einen Zug planen; vor der Ausführung
  prüfen, ob der Sitz noch in `pendingSeats` steht (heute: `current.turn !== seat`). Jede
  Zustandsänderung macht einen geplanten Zug ungültig und plant neu (heute nur bei Kontra/Re).
- **Menschen vor Bots** (F3): Steht in `pendingSeats` ein verbundener Mensch ohne Vertretung,
  antworten Bots desselben Teams nicht von selbst. Sonst würde bei „Mensch + Bot“ der Bot immer
  zuerst halten oder gehen.
- Kontra-Fenster → `holdsBotWindow` (Schafkopf: `canDouble`; Watten: zunächst immer `false`, F10).
  Die Option `kontraWindowMs` heißt dann allgemein `botWindowMs`; der E2E-Schalter ebenso.

**Empfehlung (F2):** Diese Umstellung zuerst **im Schafkopf-Repo** machen (dort mit den
Schafkopf-Fassungen der vier Funktionen) und herübermergen. Dann ist `host.ts` in beiden Repos
gleich und spätere Merges laufen ohne Konflikt. Geht das nicht, macht W7 sie hier.

### 9.2 Protokoll

- `PROTOCOL_VERSION` → 20 (Watten: neue Aktionen, Sichten, Regeln).
- `HostErrorCode` = Netz-Fehler (`version_mismatch`, `not_seated`, `bad_message`, `no_hand`,
  `seat_taken`, `not_admitted`) **| `RuleError` aus dem Kern** statt der heutigen Aufzählung. Dann
  muss `protocol.ts` bei neuen Regelfehlern nicht mehr angefasst werden (gehört zu F2).
- `ClientMessage`/`HostMessage` bleiben in der Form gleich (`action`, `state` mit `TableView`).
- Validierung: Form im Host über `parseAction`, Regel im Kern (`applyAction`). Neu: Der Kern lehnt
  Antworten nicht gefragter Sitze (`not_asked`) und Fragen-Konflikte ab (6.4).

### 9.3 Speicherstand und Wiederverbinden

- `HOST_SNAPSHOT_VERSION` → 19. `parseHostSnapshot` prüft heute `balances`, `pot`, `doubling`,
  `carry` mit Schafkopf-Wissen. Das wandert als `isPlausibleTable(table): boolean` in den Kern
  (Spielstand: ganze Zahlen ≥ 0, unter dem Ziel, solange die Partie läuft; Sitze; Partie; Form
  von `HandState` gegen ein frisch gegebenes Spiel). Der Rest bleibt: Schlüssel-Vergleich, Nachspielen des letzten Protokolls
  (`replay` muss genau `table.hand` ergeben), Probebau aller Sichten.
- Der Speicherstand enthält Schlag, Trumpf, Abhebekarte und alle Hände – er bleibt wie heute im
  localStorage des Gastgebers.
- **Neuladen mitten im Bieten:** Die offene Frage steht in `HandState.question`, ist also im
  Speicherstand und im Protokoll; nach `restore` ist sie wieder offen, die Gefragten bekommen ihre
  `respond`-Knöpfe. Geplante Bot-Züge werden nicht gespeichert, der Host plant nach `restore` neu.
- **Wiederverbinden:** Die Sicht wird bei jeder `state`-Nachricht aus dem Zustand neu gebaut. Ein
  blinder Spieler, der neu lädt, bekommt nichts, was er nicht schon hatte; der offene erste Stich
  steht in der Sicht, solange er offen ist.
- **Vertretung (N3):** unverändert; eine Vertretung antwortet auch auf Fragen, weil ihr Sitz in
  `pendingSeats` steht. Getrennte Menschen zählen für F3 als Bot.

### 9.4 Was sich in `packages/net` nicht ändert

`client.ts` (nur `act(action)`), `loopback.ts`, `trysteroTransport.ts`, `broadcastTransport.ts`,
`signaling.ts`, Lobby-Befehle, Beitrittsbestätigung, Vertretung, Vermittlung. `setRules` prüft mit
dem neuen `parseRuleOptions`; `resizeSeats` entfällt mit `players` (oder bleibt ungenutzt bis W14).

## 10. Bots und Tutor

### 10.1 Bot-Schnittstelle

```ts
export interface Bot {
  /** Wird gefragt, wenn der eigene Sitz in `pendingSeats` steht: am Zug oder gefragt. */
  decide(view: HandView, rules?: RuleSet): PlayerAction;
}
```

Die Schnittstelle bleibt; neu ist nur, **wann** sie gefragt wird:

| Lage                               | Der Bot liefert                                                       |
| ---------------------------------- | --------------------------------------------------------------------- |
| Ansage, Schlag                     | `schlag` – oder vorher `schoenere`/`schlagtausch`                     |
| Ansage, Trumpf                     | `trumpf`                                                              |
| gefragt (Gebot, Vier, Schönere, …) | `respond` (ggf. mit `raise`)                                          |
| am Zug im Stich                    | `play` – oder `bieten` (dann wird er nach der Antwort erneut gefragt) |

**Bieten außerhalb der eigenen Reihe** fragt der Host Bots nicht ab (wie heute bei Kontra, B3).
Ein Bot bietet, wenn er am Zug ist. Das reicht für W10; ein optionales `offer?(view): PlayerAction
| null`, das der Host nach jeder Karte allen Bots anbietet, ist für W11 vorgemerkt, falls „Stark“
damit messbar besser wird. Spielstärke und Bluff stecken allein im Bot, nicht in der Schnittstelle.

Ein **Zufallsbot** für Watten (`legalActions` zufällig, `bieten` selten) entsteht mit dem
Umschalten (W7), damit Vertretung, Tests und „Allein gegen Bots“ sofort gehen. „Normal“ folgt in
W10, „Stark“ in W11. `createBotOfStrength` bleibt; bis W10/W11 liefern alle drei Stufen den
Zufallsbot bzw. „Normal“.

### 10.2 Schafkopf-Bots

`heuristicBot`, `strongBot`, `ansage`, `ansageTabelle`, `inference`, `hochzeit`, `doubling`,
`probespiel`, `beginnerBot` und ihre Tests hängen am Schafkopf-Kern und brechen beim Umschalten.
**Empfehlung (F5):** beim Umschalten löschen. Sie liegen im Upstream, und W10/W11 schreiben die
Watten-Bots neu (die Bauweise – Gedächtnis, Determinisierung, PIMC mit festen Budgets, Seed,
Uhr von außen – steht in ARCHITEKTUR.md und wird übernommen, der Code nicht).

### 10.3 Tutor abklemmen, nicht löschen

`packages/tutor` importiert `evaluateCards` usw. aus den Schafkopf-Bots und Schafkopf-Typen aus
dem Kern. Beim Umschalten:

- `tsconfig.json`: `exclude` für `packages/tutor` und `apps/web/src/tutor`, `apps/web/src/ui/table/Tutor.tsx`.
- `vitest.config.ts`: dieselben Pfade in `exclude`.
- `eslint.config.*`: dieselben Pfade in `ignores` (die Tutor-Regeln bleiben stehen, für W16).
- `playwright.config.ts`: `e2e/trainer.spec.ts` in `testIgnore`.
- `apps/web`: `Table` und Lobby importieren nichts mehr aus `tutor/`; der Schalter „Trainer“ in der
  Lobby entfällt bis W16.
- Ein Satz in `packages/tutor/README` bzw. im Kopf von `index.ts`: „abgeklemmt seit W7, Umbau W16“.

Die Dateien bleiben unverändert liegen. W16 baut den Tutor auf die Watten-Bots um und nimmt die
Ausschlüsse zurück.

Mit dem Parallelbau (F1) bricht vor dem Umschalten nichts; der Tutor läuft bis W7 am
Schafkopf-Tisch weiter (ursprünglich sollte W3 ihn abklemmen; mit F6 geändert).

## 11. Folgen für `apps/web`

| Teil                                                                                                                                 | Was                                                                                                                                                      |
| ------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `connection.ts`, `StartScreen`, `ConnectStatus`, PWA                                                                                 | bleibt (Hülle)                                                                                                                                           |
| `Lobby`, `JoinRequests`                                                                                                              | bleibt; Plätze als zwei Teams beschriftet (W8)                                                                                                           |
| `LobbySettings`, `RulesSummary`, `RulesDialog`                                                                                       | neu für Watten-Optionen (W9; Variante und Spielziel schon in W8)                                                                                         |
| `cardTheme`, `CardView`, `CardSetPreview`                                                                                            | bleibt; Sets ohne `S6` für Südtirol ausblenden; Kritische/Weli markieren nur für Wissende                                                                |
| `ui/table/Seats`, `layout`, `TrickArea`, `useTrickDisplay`, `OwnSeat`, `TableBar`                                                    | bleiben im Aufbau, Inhalt angepasst (Teams, offener erster Stich, keine Augen)                                                                           |
| `BidDialog`, `PreludeDialog`, `GameSign`, `describeHand`, `RamschResult`, `Breakdown`, `PotNote`, `EveningDialog`, `LastTrickDialog` | entfallen; neu: Ansage-Dialog (Schlag, Trumpf, Schönere, Schlagtausch), Frage-Leiste (halten/gehen, ja/nein), Bieten-Knopf, Strichliste, Partie-Ergebnis |
| `i18n/de.ts`                                                                                                                         | Schafkopf-Texte des Tisches raus, Watten-Texte rein; Hülle unverändert                                                                                   |
| `tutor/`, `ui/table/Tutor.tsx`                                                                                                       | abgeklemmt ([10.3](#103-tutor-abklemmen-nicht-löschen))                                                                                                  |

Zum Tisch gehört: Der **Bieten-Knopf** steht für jeden Sitz bereit, sobald `legalActions` ein
`bieten` enthält – auch wenn man nicht am Zug ist. Eine offene Frage wird für alle angezeigt
(„Team B soll antworten“), die Knöpfe nur bei den Gefragten. Die Hand eines Blinden wird nicht nach
Trumpf sortiert (er kennt ihn nicht), nur nach Farbe und natürlichem Rang; die eines Wissenden
darf nach der Rangfolge sortiert werden (aus seiner eigenen Sicht).

## 12. Schnitt der Umsetzung und Risiken

### 12.1 Neuer Schnitt (F6, entschieden)

Lukas hat den Schnitt übernommen; ARBEITSPAKETE.md ist darauf umgestellt, dazu das Paket W2b
(Host-Funktionen im Schafkopf-Repo, F2). Die Tabelle zeigt die Änderungen gegenüber dem alten
Schnitt.

| Paket                              | Inhalt (Änderung gegenüber heute fett)                                                                                                                                                                                                            | braucht |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| W3 · Kartenmodell und Gerüst       | `watten/cards.ts`, `rules.ts` (alle Optionen mit Standard, `parseRuleOptions`), **Typen aus diesem Entwurf, `dealHand` mit Abhebekarte, `HandLog`/`replay`-Gerüst**, Einstieg `@schafkopf/core/watten`. **Tutor bleibt angeklemmt.**              | W2      |
| W5a · Südtirol: Ansage und Stich   | Rangfolge (R1–R28), Zugeben (Z1–Z22), Ansage blind mit Sichten (7.2), erster Stich offen, Rundenende bei drei Stichen, `HandResult`; Schönere und Schlagtausch                                                                                    | W3      |
| W5b · Südtirol: Bieten und Partie  | **Rückfragen, Bieten jederzeit, gestrichen, die Vier**, Tisch mit Partie (`table.ts`, `match.ts`), P1–P19, ganze Partien per Seed                                                                                                                 | W5a     |
| W7 · Umschalten                    | **Index auf Watten, Schafkopf-Kern und -Bots löschen, Tutor abklemmen, Spielschnittstelle im Host (falls nicht über F2), Zufallsbot, Speicherstand, Protokoll 20, schlichter Prüftisch in `apps/web` (Knöpfe aus `legalActions`), e2e angepasst** | W5b     |
| W8 · Watten-Tisch                  | wie heute, auf dem Prüftisch aufbauend; Variante/Spielziel in der Lobby                                                                                                                                                                           | W7      |
| W6 · Optionen Südtirol             | **nur Südtiroler Optionen** am Tisch und in der Lobby (bisher W6 + W9 gemischt)                                                                                                                                                                   | W7      |
| W4 · Kern bayerisch                | wie heute, **samt bayerischen Optionen** (`abhebenKritische`, `trumpfOderKritisch*`, `maschine`); Rückfrage `behalten`                                                                                                                            | W5b     |
| W9 · Lobby: Variante und Kartenset | wie heute, sobald W4 da ist                                                                                                                                                                                                                       | W4, W8  |
| W10, W11                           | wie heute (Südtirol zuerst)                                                                                                                                                                                                                       | W7      |

Gründe:

- **W5 ist zu groß für ein Paket.** Rangfolge/Zugeben (viele Tabellentests, wenig Zustand) und
  Bieten/Partie (wenig Tabellen, viel Zustand und Gleichzeitigkeit) sind unterschiedliche Arbeit;
  Bieten ist das größte Risiko und verdient eigene Abnahme.
- **W7 als „Umschalten“ hält `main` lauffähig.** Ohne Prüftisch wäre die App zwischen W7 und W8
  kaputt, weil die Oberfläche Schafkopf-Sichten liest. Der Prüftisch ist ein paar Dutzend Zeilen
  und für e2e-Tests bleibend nützlich.
- **W4 nach W8**: Lukas will Südtirol zuerst; bayerisch muss nicht vor dem ersten spielbaren Tisch
  fertig sein. Die Registry `VARIANTS` stellt sicher, dass W4 nur hinzufügt.
- **W6 aufteilen**: Optionen gehören zur Variante, die sie braucht; sonst wartet W6 auf W4.

Modelle: W5a, W5b, W7 Opus; W3 Sonnet geht, weil der Entwurf die Typen festlegt.

### 12.2 Risiken

| Risiko                                                                 | Gegenmaßnahme                                                                                                                    |
| ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Information an Blinde durch Sicht, Fehler, Sortierung oder Bot         | Sichten-Test „gleich bis auf Schlag/Trumpf“ (7.2); blinde Spieler bekommen nie `illegal_card`; Oberfläche sortiert aus der Sicht |
| Gleichzeitige Klicks, verfallene Bot-Züge                              | Host wendet nacheinander an; jede Änderung plant Bots neu; Netz-Test mit Gebot zwischen zwei Karten und Doppelantwort            |
| Bots entscheiden die Antwort, bevor der Mensch im Team kann            | F3: Bots warten, wenn ein Mensch gefragt ist                                                                                     |
| Bots spielen so schnell, dass Menschen kaum zum Bieten kommen          | `botDelayMs` (800 ms); `holdsBotWindow` als Hebel, falls es sich in der Probe schlecht anfühlt (F10)                             |
| Zwei Kerne gleichzeitig verwirren Agents                               | Klare Trennung in `watten/`, Hinweis in `CLAUDE.md` während W3–W7; Umschalten früh (nach W5b)                                    |
| Upstream-Merges in Kern und Bots nach dem Umschalten                   | alles gelöscht → `git rm`; `host.ts` dank F2 gleich in beiden Repos                                                              |
| Speicherstand alter Versionen                                          | Versionssprung verwirft ihn (wie bisher); nichts migrieren                                                                       |
| Schönere zieht Zufall nach dem Geben                                   | abgeleiteter Seed aus `seed` + Zähler; im Protokoll nachspielbar; Test mit `replay`                                              |
| Vier/Drei als Sonderfall im Bieten                                     | als Gebot ohne Bieter modelliert (6.2), dieselben Tests P10–P20                                                                  |
| Spätere Erweiterungen (zu zweit/dritt, sechs Spieler, Kritisch Watten) | `Team`, `teamOf`, `VARIANTS` und `players` als künftiges Feld; nichts davon wird jetzt gebaut                                    |

## 13. Fragen an Lukas

**Lukas hat am 30.11.2026 alle zwölf Empfehlungen übernommen** („Ja, übernehmen“). Die Antworten
unten sind damit verbindlich wie der übrige Entwurf.

1. **F1 – Parallelbau:** Watten-Kern in `packages/core/src/watten/` neben dem Schafkopf-Kern
   bauen und in W7 auf einen Schlag umschalten (App bleibt bis dahin Schafkopf und lauffähig) –
   oder an Ort und Stelle umbauen (App ab W3 kaputt bis W8)? **Entschieden: Parallelbau.**
2. **F2 – Host-Schnittstelle zuerst im Schafkopf:** Die vier Funktionen (`parseAction`,
   `pendingSeats`, `fallbackAction`, `holdsBotWindow`) und `HostErrorCode = … | RuleError` zuerst
   im Schafkopf-Repo einziehen und herübermergen, damit `host.ts` in beiden Repos gleich bleibt?
   **Entschieden: ja**, als kleines eigenes Paket im Schafkopf.
3. **F3 – Menschen vor Bots beim Antworten:** Ist bei einem Gebot ein Mensch im gefragten Team,
   antwortet sein Bot-Partner nicht von selbst (sonst käme der Bot immer zuerst). **Entschieden:
   ja.**
4. **F4 – „Halten und erhöhen“ in einem Zug:** `respond` mit `raise: true`, damit zwischen Halten
   und Gegengebot keine Karte fallen kann. **Entschieden: ja** (in der Oberfläche als dritter Knopf
   „Halten und bieten“).
5. **F5 – Schafkopf-Bots beim Umschalten löschen** (sie liegen im Upstream; der Tutor bleibt
   eingefroren und kompiliert bis W16 nicht mit) – oder zusammen mit dem Tutor einfrieren?
   **Entschieden: löschen.**
6. **F6 – Neuer Schnitt:** W3 Gerüst mit Typen; W5 geteilt in W5a (Ansage, Stich) und W5b
   (Bieten, Partie); W7 als „Umschalten“ samt Prüftisch, Tutor-Abklemmen erst dort; W6 nur
   Südtiroler Optionen, bayerische mit W4; W4 nach W8. **Entschieden: so übernehmen**; dann
   passe ich ARBEITSPAKETE.md an.
7. **F7 – Nach dem Partieende:** Am selben Tisch beginnt automatisch eine neue Partie mit 0:0,
   der Geber wandert weiter, die Partien des Abends stehen in einer Strichliste. **Entschieden:
   ja.** (Geld je Partie gibt es nicht; wäre Backlog.)
8. **F8 – Gespielte Stiche:** Ein fertiger Stich bleibt nur sichtbar, bis die nächste Karte fällt
   (Ausnahme: offener erster Stich im Blindwatten); den Dialog „Letzter Stich“ gibt es nicht mehr
   (REGELN 3.4). Nach der Runde zeigt „So wurde gespielt“ alle Stiche. **Entschieden: ja.**
9. **F9 – Zuschauer im Blindwatten** sehen Schlag und Trumpf nicht (wie blinde Spieler), bis die
   Runde vorbei ist. **Entschieden: ja** (sonst kann ein Zuschauer einem Blinden einsagen).
10. **F10 – Bietfenster für Menschen:** Kein zusätzliches Warten der Bots wie beim Kontra-Fenster;
    `botDelayMs` reicht. Nachschärfen über `holdsBotWindow`, falls es sich in der Probe hektisch
    anfühlt. **Entschieden: zunächst kein Fenster.**
11. **F11 – Schönere und Schlagtausch öffentlich:** Dass ein Ansager Schönere oder Schlagtausch
    verlangt und wie der andere antwortet, sehen alle (am Tisch hört man es auch). **Entschieden:
    ja.**
12. **F12 – Flaches `RuleSet`:** alle Optionen beider Varianten auf einer Ebene (wie in REGELN 6),
    die der anderen Variante wirkungslos und beim Variantenwechsel auf Standard zurückgesetzt –
    statt je Variante ein Unterobjekt. **Entschieden: flach.**
