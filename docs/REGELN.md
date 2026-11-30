# Regeln – Watten

Dieses Dokument beschreibt, was der Kern (`packages/core`) für Watten umsetzen soll. Es ist die
**verbindliche Referenz für Tests** (Pakete W4, W5, W6). Wer eine Regel ändert, ändert zuerst dieses
Dokument, dann Test und Code. Unklares steht unter [Annahmen](#9-annahmen) und wird nicht geraten; die Annahmen A1–A21 hat
Lukas bestätigt.

Stand: 30.11.2026 (Paket W1). Grundlage: [watten-recherche.md](watten-recherche.md) und die Quellen
unten. Die Schafkopf-Regeln liegen weiter im Schafkopf-Repo.

**Reihenfolge der Varianten** (Entscheidung von Lukas): Südtiroler Watten zuerst und als Standard,
dort **blind**. Bayerisches Watten folgt. Beide Varianten sind **Daten im `RuleSet`**
(`variant` plus Optionen), nicht zwei Kerne.

## Inhalt

1. [Quellen](#1-quellen)
2. [Begriffe und Schreibweise](#2-begriffe-und-schreibweise)
3. [Gemeinsamer Teil](#3-gemeinsamer-teil)
4. [Südtiroler Watten](#4-südtiroler-watten)
5. [Bayerisches Watten](#5-bayerisches-watten)
6. [Optionen im `RuleSet`](#6-optionen-im-ruleset)
7. [Beispiele als Testtabellen](#7-beispiele-als-testtabellen)
8. [Ausblick (nicht Teil von W4/W5)](#8-ausblick-nicht-teil-von-w4w5)
9. [Annahmen](#9-annahmen)

## 1. Quellen

Kürzel, auf die die Abschnitte verweisen:

| Kürzel | Quelle                                                                                                                                                                                                                                                                                                                   | Bemerkung                                                                     |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| [S]    | M. Raffl, _Watten Spielregeln als PDF_ (Südtiroler Grundregeln des Blindwattens), [watten-suedtirol.com](https://watten-suedtirol.com/content/uploads/full/watten-spielregeln-als-pdf.pdf)                                                                                                                               | Hauptquelle für Südtirol                                                      |
| [SW]   | Webseiten von watten-suedtirol.com: [Grundregeln](https://watten-suedtirol.com/grundregeln-watten/), [Blindwatten](https://watten-suedtirol.com/varianten/blindwatten/), [Punkte zählen](https://watten-suedtirol.com/watten-punkte-zaehlen), [Kritisch Watten](https://watten-suedtirol.com/varianten/kritisch-watten/) | gleicher Autor wie [S], teils ausführlicher                                   |
| [WO]   | Hilfe der Plattform [watten.org](https://www.watten.org/hilfe), Abschnitt „Spielregeln“                                                                                                                                                                                                                                  | Wirtshauswatten mit einstellbaren „mancherorts“-Regeln                        |
| [T]    | _Regeln – Watterturnier_ (Turnier Olympia Golf Igls, Tirol, 2022), [golf.at](https://golf.at/_img/tournamentdocs/717/2024-231/Watterturnier_REGELN.pdf)                                                                                                                                                                  | echte Turnierregeln, kurz                                                     |
| [P]    | pagat.com, [Watten](https://www.pagat.com/trumps/watten.html)                                                                                                                                                                                                                                                            | bayerisch, Tirol, Blindwatten, Kritisch                                       |
| [WDe]  | Wikipedia (de), [Watten](<https://de.wikipedia.org/wiki/Watten_(Kartenspiel)>)                                                                                                                                                                                                                                           | Stand 13.04.2026                                                              |
| [WEn]  | Wikipedia (en), [Watten (card game)](<https://en.wikipedia.org/wiki/Watten_(card_game)>)                                                                                                                                                                                                                                 |                                                                               |
| [B]    | Wikibooks, [Kartenspiele: Watten](https://de.wikibooks.org/wiki/Kartenspiele:_Watten)                                                                                                                                                                                                                                    | sehr knapp                                                                    |
| [R]    | E. Rohrmayer, _Lerne Watten_ (Amberg 2014), [Leseprobe](https://files.battenberg-gietl.de/public/leseproben/leseprobe-lerne-watten.pdf)                                                                                                                                                                                  | bayerisches Lehrbuch; die Leseprobe reicht nur bis zum Abheben, Rest über [P] |

Nicht erreichbar oder nicht lesbar waren: wattturnier.de (TLS-Fehler), mascht.com (Zertifikat),
wattn.com (Domain geparkt), eine Südtiroler „Turnierordnung 2022“ als Google-Dokument (Export
enthält nur einen Verweis). Eine Turnierordnung eines Südtiroler Watterverbands oder eines
bayerischen Watt-Vereins war online nicht zu finden; der „Südtiroler Wattkönig“ (Landesturnier)
verweist auf watten.org. Die Lücken sind deshalb unter [Annahmen](#9-annahmen) gesammelt.

## 2. Begriffe und Schreibweise

**Karten** schreiben wir wie im Code: Farbkürzel + Rang, z. B. `HA` (Herz-Ass), `S10`
(Schellen-Zehn), `GU` (Gras-Unter). Die **Weli** ist `S6`.

| Kürzel | Farbe                    | Kennung    |
| ------ | ------------------------ | ---------- |
| `E`    | Eichel                   | `eichel`   |
| `G`    | Gras (Südtirol: Laub)    | `gras`     |
| `H`    | Herz                     | `herz`     |
| `S`    | Schellen (Südt.: Schell) | `schellen` |

**Ränge in der natürlichen Reihenfolge** (hoch → niedrig): `A K O U 10 9 8 7`, im Südtiroler Blatt
zusätzlich `6` (nur die Weli). **Achtung, anders als im Schafkopf:** Der Zehner steht unter dem
Unter, nicht unter dem Ass [P][S]. Augen gibt es nicht; gezählt werden nur Stiche.

| Begriff                 | Bedeutung                                                                                                        |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Geber                   | mischt und gibt; im Viererspiel zugleich **Trumpfansager**                                                       |
| Vorhand                 | links vom Geber; **Schlagansager**, spielt den ersten Stich aus                                                  |
| Abheber                 | rechts vom Geber; Partner der Vorhand                                                                            |
| Ansager                 | Vorhand und Geber. Sie sitzen nebeneinander und sind **Gegner**                                                  |
| Schlag                  | ein angesagter Rang (z. B. „Zehn“)                                                                               |
| Trumpf                  | eine angesagte Farbe                                                                                             |
| Rechter                 | die Karte mit Schlagrang **und** Trumpffarbe (bayerisch: **Hauptschlag**, „Haube“)                               |
| weitere Schläge         | die übrigen Karten des Schlagrangs (bayerisch: **Blinde**, tirolerisch auch „Linke“)                             |
| Guate                   | Südtirol: die Trumpfkarte einen Rang über dem Rechten (auch „Guter“, „Guete“)                                    |
| Kritische               | bayerisch: Maxi (`HK`), Belli (`S7`), Spitz (`E7`), immer die höchsten Karten                                    |
| blinde Spieler          | Südtirol, Blindwatten: die beiden Nicht-Ansager; sie kennen Schlag und Trumpf nicht                              |
| Runde                   | ein Geben bis zur Entscheidung (drei Stiche oder Aufgabe); bringt 2 oder mehr Punkte                             |
| Partie                  | Runden, bis ein Team das Spielziel erreicht                                                                      |
| bieten / halten / gehen | Rundenwert um 1 erhöhen / Gebot annehmen / Gebot ablehnen und die Runde abgeben (bayerisch: „gehen“ / „schauen“) |
| gestrichen / gespannt   | ein Team steht zwei Punkte oder weniger vor dem Ziel (Südtirol: „gestrichen“, Bayern: „gespannt“)                |

Wortfalle: „Blinde“ heißen im bayerischen Watten die **weiteren Schläge**, im Südtiroler
Blindwatten die **Spieler ohne Ansage**. In diesem Dokument heißt es deshalb immer „weitere
Schläge“ bzw. „blinde Spieler“.

## 3. Gemeinsamer Teil

### 3.1 Spieler, Teams, Sitzordnung

- Vier Spieler in zwei Teams; Partner sitzen sich gegenüber [P][S][WDe]. Sitze 0–3 im
  Uhrzeigersinn; Team A = Sitze 0 und 2, Team B = Sitze 1 und 3.
- Gespielt, gegeben und ausgespielt wird im **Uhrzeigersinn** [P][S]. (In Kurtatsch und Tramin
  gegen den Uhrzeigersinn [WDe] – nicht umgesetzt.)
- Der **erste Geber** wird über den Seed bestimmt (am Tisch: Ziehen oder „der Jüngste gibt“
  [P][R]). Danach wandert der Geber nach jeder Runde einen Platz weiter im Uhrzeigersinn; Vorhand
  und damit beide Ansager wandern mit [S].
- Zu zweit, zu dritt und zu sechst: später (W14, W17).

Quellen: [P][S][WDe][R].

### 3.2 Mischen, Abheben, Geben

- Der Geber mischt (Seed). Der **Abheber** (rechts vom Geber) hebt ab. Was er dabei sehen und
  behalten darf, regelt die Variante (Südtirol [4.2](#42-abheben-und-geben), bayerisch
  [5.3](#53-abheben-mit-behalten-eines-kritischen)).
- Jeder bekommt **fünf Karten**, im Uhrzeigersinn ab Vorhand, **erst drei, dann zwei** [P][WDe].
  Wo am Tisch anders gegeben wird (Südtirol auch 2 + 3 oder einzeln [WEn][WDe]), ändert das online
  nichts.
- Die übrigen Karten (Südtirol 13, bayerisch 12) bleiben verdeckt liegen und kommen in dieser
  Runde **nicht ins Spiel** – kein Nachziehen [S][P].
- **Wer wann seine Karten sieht:** Bis die Ansage abgeschlossen ist, sehen nur die beiden Ansager
  ihre Karten; die anderen beiden sehen ihr Blatt erst danach [S][P]. Für die Sicht heißt das:
  In der Ansagephase enthält die `HandView` der Nicht-Ansager ihre Karten noch nicht.

### 3.3 Ansage von Schlag und Trumpf

1. Die **Vorhand** sagt den **Schlag** an (einen Rang). Erlaubt sind `A K O U 10 9 8 7`, im
   Südtiroler Spiel zusätzlich die **Weli** [S][P].
2. Danach sagt der **Geber** den **Trumpf** an (eine der vier Farben) [S][P].
3. Ob die Ansage **offen** (alle hören sie) oder **verdeckt** (nur die Ansager kennen sie) ist,
   regelt die Variante: Südtirol Standard blind ([4.4](#44-verdeckte-ansage-blindwatten)),
   bayerisch offen.
4. Die Vorhand spielt den ersten Stich aus [S][P].

Vor der Ansage sind je nach Variante **Schönere** und **Schlagtausch** möglich
([4.9](#49-schönere-und-schlagtausch), [5.8](#58-schönere-schlagwechsel-maschine)). „Nichts
ansagen“ (kein Schlag und/oder kein Trumpf) ist eine Hausregel [S][SW][WO], Option
`allowNichts`, Standard **aus**. Was dann sticht und wer zugeben muss, regeln
[A22–A26](#9-annahmen) (Lukas, 30.11.2026); Beispiele in [7.6](#76-südtirol-nichts-angesagt).

### 3.4 Stich

- Wer am Zug ist, legt eine Karte; nach vier Karten ist der Stich vorbei. Der **Stichgewinner
  spielt den nächsten Stich aus** [S][P].
- **Keine Bedienpflicht** im allgemeinen: Man darf jede Karte spielen [P][WDe]. Ausnahmen regelt
  die Variante (Südtirol: Zugeben bei Trumpf, [4.6](#46-zugeben-bei-trumpf); bayerisch: „Trumpf
  oder Kritisch“, [5.6](#56-bedienregel-trumpf-oder-kritisch)).
- Eine gespielte Karte kann nicht zurückgenommen werden [T].
- Abgelegte Stiche sind verdeckt; nur die Zahl der Stiche je Team ist für alle sichtbar. Ausnahme:
  der erste Stich im Blindwatten ([4.7](#47-erster-stich-bleibt-offen)).

### 3.5 Rangfolge-Prinzip

Jede Karte gehört in einem Stich zu genau einer **Stufe**. Die höhere Stufe schlägt jede niedrigere;
innerhalb einer Stufe entscheidet die Regel in der rechten Spalte.

| Stufe | Südtirol                           | bayerisch                      | innerhalb der Stufe                            |
| ----- | ---------------------------------- | ------------------------------ | ---------------------------------------------- |
| 1     | –                                  | Kritische                      | fest: Maxi > Belli > Spitz                     |
| 2     | Guate                              | –                              | (nur eine Karte)                               |
| 3     | Rechter                            | Hauptschlag                    | (nur eine Karte)                               |
| 4     | weitere Schläge                    | weitere Schläge („Blinde“)     | **gleichrangig: die zuerst gespielte gewinnt** |
| 5     | übrige Trümpfe                     | übrige Trümpfe                 | natürliche Reihenfolge `A K O U 10 9 8 7 (6)`  |
| 6     | Karten der **ausgespielten** Farbe | Karten der ausgespielten Farbe | natürliche Reihenfolge                         |
| 7     | alle übrigen Karten                | alle übrigen Karten            | können nicht gewinnen                          |

- Die **ausgespielte Farbe** ist die Farbe der ersten Karte des Stichs. Ist die erste Karte ein
  Schlag oder ein Kritischer, ist trotzdem ihre aufgedruckte Farbe die ausgespielte Farbe (spielt
  für den Gewinner keine Rolle, weil Stufe 1–4 ohnehin höher ist).
- Ohne Schlag und Trumpf im Stich gewinnt die höchste Karte der ausgespielten Farbe [S][P].
- Eine Karte gehört immer nur in die **höchste** passende Stufe (der Rechte ist auch Trumpf,
  zählt aber als Stufe 3).

Quellen: [S] („Rangordnung“, Praxisbeispiele), [P], [WO], [WDe].

### 3.6 Runde zu Ende

- Ein Team, das **drei Stiche** hat, gewinnt die Runde; die restlichen Karten werden nicht mehr
  gespielt [S][P]. (Bei fünf Stichen hat immer genau ein Team drei.)
- Eine Runde endet auch, wenn ein Team auf ein Gebot **geht** ([3.7](#37-bieten)) oder – je nach
  Variante – die „Vier“ bzw. „Drei“ ablehnt ([4.8](#48-gestrichen-und-es-gehen-die-vier),
  [5.7](#57-gespannt)).
- Nach der Runde sind Schlag und Trumpf für **alle** sichtbar (Auflösung). Die Karten der Hände
  werden nicht aufgedeckt.

### 3.7 Bieten

Grundwert einer Runde: **2 Punkte** [S][P][WO]. Bieten erhöht den Wert.

- **Wer:** Jeder Spieler bietet für sein Team. Es gibt keinen „Bietführer“ im Team.
- **Wann:** ab dem Ende der Ansage (Schlag und Trumpf stehen fest) bis zur Entscheidung der Runde
  – **jederzeit**, auch vor der ersten Karte, mitten im Stich und **auch wenn man nicht am Zug
  ist** (Entscheidung von Lukas; so auch [S][T][P]). Abweichung: Mancherorts nur, wenn der eigene
  Spieler am Zug ist [SW] bzw. „beim Ausspielen“ [WEn] → Option `bidOnlyOnTurn`, Standard **aus**.
- **Wie viel:** immer genau **+1** auf den aktuellen Rundenwert [S][SW]: aus 2 wird 3, aus 3 wird 4
  usw. Eine Obergrenze gibt es nicht (siehe [Annahme A10](#9-annahmen)).
- **Abwechselnd:** Solange in der Runde noch nicht geboten wurde, dürfen **beide** Teams eröffnen.
  Danach darf nur das Team bieten, das **nicht** zuletzt geboten hat [S][SW][WO][P]. Kein Team
  bietet zweimal hintereinander.
- **Antwort:** Ein Gebot **unterbricht** die Runde. Bis das andere Team antwortet, darf niemand eine
  Karte spielen und niemand sonst bieten. Antworten kann jeder der beiden Spieler des gefragten
  Teams; die erste Antwort gilt ([Annahme A3](#9-annahmen)).
  - **Halten** (bayerisch „schauen“): Der Rundenwert wird der gebotene Wert; weiter geht's, wo
    unterbrochen wurde. Das haltende Team darf später selbst um +1 erhöhen.
  - **Gehen** (aufgeben): Die Runde endet sofort. Das **bietende** Team bekommt den Wert **vor**
    dem Gebot (Gebot 3 abgelehnt → 2 Punkte; Gebot 4 abgelehnt → 3 Punkte) [S][P][WO][WDe].
  - Online gibt es kein „stillschweigendes Schauen“ durch Weiterspielen [P]; die Antwort ist
    ausdrücklich.
- **Gestrichene bzw. gespannte Teams dürfen nicht bieten** (nur antworten) [S][P]. Einzelheiten je
  Variante in [4.8](#48-gestrichen-und-es-gehen-die-vier) und [5.7](#57-gespannt).
- Strafen für falsches Bieten (Tisch: 2 oder 3 Strafpunkte [SW][WDe]) entfallen: Der Host lässt
  unerlaubte Gebote gar nicht zu.

Quellen: [S] („Bieten“), [SW] („Punkte zählen“), [WO], [P], [T].

### 3.8 Spielstand und Spielende

- Das Team, das die Runde gewinnt, bekommt den **Rundenwert** (2 + angenommene Gebote, bzw. die
  Werte aus [3.7](#37-bieten), [4.8](#48-gestrichen-und-es-gehen-die-vier), [5.7](#57-gespannt)).
  Das andere Team bekommt nichts.
- **Spielziel** in beiden Varianten wählbar: **11, 15 oder 18**, Standard **15** (Entscheidung von
  Lukas; Südtirol 15, auch 11/18 [S][SW]; Bayern 11 oder 15 [P][R]). Option `targetScore`.
- Wer das Spielziel **erreicht oder überschreitet**, hat die Partie gewonnen; sie endet sofort.
  Überschüssige Punkte verfallen.
- **Gestrichen/gespannt** ist ein Team mit **Ziel − 2** oder mehr Punkten (bei 15: 13 oder 14; bei
  11: 9 oder 10; bei 18: 16 oder 17) [S][SW][P][T]. Abweichung: Bei 15 sagen manche schon ab 12
  [P] – nicht umgesetzt.
- **Schneider** (Partie gewonnen, Gegner hat 0 Punkte) wird angezeigt; ob er doppelt zählt, betrifft
  nur eine Wertung über mehrere Partien [P][T] und ist nicht Teil des Kerns.

## 4. Südtiroler Watten

Standardform: **Blindwatten** nach den Südtiroler Grundregeln [S]. Offenes Watten ist eine Option
für später ([8](#8-ausblick-nicht-teil-von-w4w5)).

### 4.1 Blatt

- **33 Karten:** je Farbe `A K O U 10 9 8 7` (32 Karten) plus die **Weli** `S6` [S][P][WO].
- Die Weli gehört zur Farbe **Schellen** und ist deren kleinste Karte (unter `S7`) [S]. Ihre
  Sonderrollen stehen in [4.5](#45-die-weli).
- Kartenbild traditionell einfachdeutsch (Salzburger/Tiroler), aber das ändert nichts an den
  Regeln [S].

### 4.2 Abheben und Geben

- Der Abheber sieht die **unterste Karte** des Stapels. Diese Karte kommt in dieser Runde
  **sicher nicht ins Spiel** und wird nicht ausgeteilt [S][SW][P]. Nur der Abheber kennt sie.
  Er darf sie **nicht** behalten.
  Umsetzung: Nach dem Mischen ist die unterste Karte des Stapels die Abhebekarte; sie steht nur in
  der `HandView` des Abhebers, bis die Runde vorbei ist.
- Geben 3 + 2, je fünf Karten; 13 Karten bleiben liegen (darunter die Abhebekarte).
- Regional darf der Geber nach dem Geben die **oberste und unterste Karte des Reststapels**
  ansehen [S][WO]. Option `dealerSeesStock`, Standard **aus**. (Die unterste ist dieselbe
  Abhebekarte, neu ist nur die oberste.)

### 4.3 Rangfolge

Bei Schlag _r_ und Trumpf _t_ (alle Beispiele in [7.1](#71-südtirol-rangfolge)):

1. **Guate** – die Karte der Trumpffarbe **einen Rang über dem Schlag** in der natürlichen
   Reihenfolge. Beispiel Schlag König, Trumpf Herz → Guate `HA` [S].
   - Schlag **Ass** → Guate ist die **Trumpf-7** („rundherum“) [S][P][WO][WDe].
   - Schlag **7** → Guate ist die Trumpf-8.
   - Trumpf Schellen, Schlag Ass → Guate ist `S7`; mancherorts die Weli [WO] → Option
     `guateZuSchellenAss` (`'sieben'` | `'weli'`), Standard **`'sieben'`**.
   - Schlag **Weli** → **kein Guate** [S][P][T]; mancherorts ist dann die Trumpf-7 der Guate
     [S][WO] → Option `weliGuate`, Standard **aus**.
2. **Rechter** – Schlagrang in Trumpffarbe [S][P].
3. **Weitere Schläge** – die übrigen drei Karten des Schlagrangs; gleichrangig, **die zuerst
   gespielte gewinnt** [S][P]. Sie sind **keine Trümpfe**, stechen aber jeden Trumpf außer Guate und
   Rechtem.
4. **Übrige Trümpfe** – natürliche Reihenfolge `A K O U 10 9 8 7`; die Weli ist der kleinste
   Trumpf, wenn sie Trumpf ist ([4.5](#45-die-weli)).
5. **Ausgespielte Farbe**, natürliche Reihenfolge (die Weli ist kleinste Schellen).
6. Alle übrigen Karten.

Guate und Rechter sind **Trümpfe** (Trumpffarbe); das zählt beim Zugeben ([4.6](#46-zugeben-bei-trumpf)).

Superguate und Schlechter (Grödner Tal [SW][WDe]) gehören nicht zur Standardform
([8](#8-ausblick-nicht-teil-von-w4w5)).

Quellen: [S] („Trumpf & Schlag“, Praxisbeispiel Herz/Zehn), [SW], [P] („Der Gute“), [WO], [WDe].
**Fehler in [S]:** Das vierte Praxisbeispiel (Herz Trumpf, Schlag Zehn; gespielt `H10`, `E9`, `HA`,
`G10`) nennt „Herz Unter (Guate)“ als Gewinner, obwohl `HU` gar nicht gespielt wurde. Richtig
gewinnt der Rechte `H10` (Testfall R4).

### 4.4 Verdeckte Ansage (Blindwatten)

- Schlag und Trumpf werden einander **verdeckt gezeigt**; die beiden anderen Spieler sehen sie
  nicht [S][SW][P]. Die Vorhand sagt den Schlag zuerst, der Geber kennt ihn, wenn er den Trumpf
  wählt ([Annahme A1](#9-annahmen)).
- Die Ansage ist **frei**: Der Ansager muss keine Karte des angesagten Rangs bzw. der angesagten
  Farbe in der Hand halten ([Annahme A2](#9-annahmen)).
- **Wer weiß was:**

  | Wissen                          | Vorhand (Schlagansager) | Geber (Trumpfansager)          | Abheber (blind) | Partner des Gebers (blind) |
  | ------------------------------- | ----------------------- | ------------------------------ | --------------- | -------------------------- |
  | Schlag                          | ja                      | ja                             | nein            | nein                       |
  | Trumpf                          | ja                      | ja                             | nein            | nein                       |
  | Abhebekarte                     | nein                    | nein (außer `dealerSeesStock`) | ja              | nein                       |
  | oberste Karte des Reststapels   | nein                    | nur mit `dealerSeesStock`      | nein            | nein                       |
  | erster Stich (alle vier Karten) | ja                      | ja                             | ja              | ja                         |

  Jedes Team hat also genau einen Wissenden und einen blinden Spieler; die blinden Spieler sitzen in
  verschiedenen Teams [SW].

- Nach der Runde (auch nach „gehen“) werden Schlag und Trumpf für alle aufgedeckt.
- Absprechen und Deuten sind im Blindwatten **verboten** [SW][WDe][WEn][T]. Online gibt es dafür
  keinen Kanal; der Kern muss nichts tun.
- **Folge für die Zugebepflicht:** Wer Schlag und Trumpf nicht kennt, kann nicht wissen, ob Trumpf
  ausgespielt wurde. Deshalb gilt die Zugebepflicht **nur für die beiden Ansager**; die blinden
  Spieler sind frei [SW][P][WDe] (Einzelheiten in [4.6](#46-zugeben-bei-trumpf)). Der Host prüft
  die Pflicht der Ansager mit seinem vollen Zustand; in der `HandView` eines blinden Spielers stehen
  Schlag und Trumpf nicht, und seine erlaubten Karten sind immer alle Handkarten.
- Beim **offenen** Watten (`blind: false`, später) kennen alle Schlag und Trumpf, und **alle**
  müssen zugeben [SW][S].

### 4.5 Die Weli

Die Weli (`S6`) hat je nach Ansage eine von drei Rollen:

| Lage                                            | Rolle der Weli                                                                                                                                  | Quelle        |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| Schlag ist **Weli**                             | einziger Schlag; zugleich der Rechte und **höchste Karte** der Runde. Kein Guate (Option `weliGuate`: Trumpf-7 darüber), keine weiteren Schläge | [S][P][WO][T] |
| Trumpf ist **Schellen**, Schlag ist nicht Weli  | **kleinster Trumpf** (unter `S7`)                                                                                                               | [S][P]        |
| Trumpf ist eine andere Farbe, Schlag nicht Weli | kleinste **Schellen**-Karte, kein Trumpf                                                                                                        | [S]           |

- Option `weliAlwaysTrump`, Standard **aus**: Die Weli ist **immer der kleinste Trumpf**, egal
  welche Farbe Trumpf ist [S][P][T]. Dann gehört sie nicht mehr zu Schellen (sie zählt nicht als
  ausgespielte Schellen und nicht als Schellen-Karte). Der Turnierbrauch [T] spielt so; die
  Südtiroler Grundregel [S] nicht.
- Schlag ist ein anderer Rang (auch 7): Die Weli ist **kein** Schlag; es gibt keine anderen Sechsen.
- **Zugeben beim Ausspielen der Weli:** Ist die Weli Trumpf (zweite Zeile oder `weliAlwaysTrump`)
  und wird sie als erste Karte ausgespielt, ist das ein Trumpf-Ausspiel: Die Ansager müssen Trumpf
  zugeben [S]. Ist sie nur Schellen, gibt es keine Pflicht.
- Wird die Weli als Schlag ausgespielt, ist das Ausspielen des Rechten (Trumpf-Ausspiel, siehe
  [4.6](#46-zugeben-bei-trumpf)).
- In der Rolle als Schlag ist die Weli als **Rechter vom Zugebezwang ausgenommen**.
- Gute des Schellen-Ass: siehe Option `guateZuSchellenAss` in [4.3](#43-rangfolge).

### 4.6 Zugeben bei Trumpf

Sonst gilt keine Bedienpflicht. Nur wenn die **erste Karte eines Stichs ein Trumpf** ist, gilt der
Trumpfzwang [S][SW][P][WO][WDe]:

1. **Auslöser:** erste Karte des Stichs ist eine Karte der Trumpffarbe – also auch der **Rechte**
   [P], die **Weli als Trumpf** [S] und der **Guate**, Letzterer nur mit Option
   `zugebenAufGuaten` (Standard **an**: „nach den Südtiroler Grundregeln ist das Zugeben auf den
   Gueten vorgesehen“ [S]; regional nein [S][SW][WO]). Ein ausgespielter **weiterer Schlag** ist kein
   Trumpf und löst nichts aus.
2. **Wer muss:** im Blindwatten **nur die Ansager**, die nach dem Ausspieler an der Reihe sind; die
   blinden Spieler nie [SW][P][WDe]. Beim offenen Watten alle nach dem Ausspieler [SW].
3. **Was:** Wer einen Trumpf hat, der weder Rechter noch Guate ist, muss **einen Trumpf** spielen
   [S]. Übertrumpfen ist nicht nötig [P]. Statt Trumpf darf er auch einen **weiteren Schlag**
   spielen („mit einem Schlag stechen“) [S][WO][P] – siehe [Annahme A4](#9-annahmen).
   Rechter und Guate darf er dabei als Trumpf spielen; sie erfüllen die Pflicht.
4. **Ausnahme Rechter und Guate:** Sie unterliegen **keinem Zwang** [S][SW][WDe]. Wer als Trümpfe
   **nur** den Rechten und/oder den Guaten hat, muss nicht zugeben und darf jede Karte spielen.
   (Die Weli als kleinster Trumpf ist ein gewöhnlicher Trumpf und muss zugegeben werden.)
5. Wer keinen Trumpf hat (oder nur Rechten/Guaten), darf jede Karte spielen – auch einen Schlag;
   ein Schlag ist dann erlaubt, aber nie Pflicht.
6. Die Pflicht gilt für **jeden Stich** mit Trumpf-Ausspiel (nicht nur den ersten) und für den
   ganzen Stich, auch wenn ein Schlag schon vorne liegt ([Annahme A5](#9-annahmen)).

Beispiele in [7.2](#72-südtirol-zugeben). Verleugnen („Trumpf verleugnen“, am Turnier mit Punkten
für den Gegner bestraft [T]) ist online nicht möglich: Der Host lässt nur erlaubte Karten zu.

Abweichung: Böhmisch Watten kennt strengen Farbzwang [S] – andere Spielform, nicht umgesetzt.

### 4.7 Erster Stich bleibt offen

Im Blindwatten bleiben die vier Karten des **ersten Stichs** offen liegen, damit vor allem die
blinden Spieler auf Schlag und Trumpf schließen können [S][SW][P][T]. Sie werden umgedreht, sobald
der **zweite Stich vollständig** ist ([Annahme A6](#9-annahmen)). Alle anderen Stiche werden sofort
verdeckt. Option `ersterStichOffen`, Standard **an** (nur bei `blind: true` sinnvoll).

Der „Partnerstich“ im zweiten Stich ist Taktik, keine Regel [S].

### 4.8 Gestrichen und „es gehen die Vier“

Ein Team ist **gestrichen**, wenn es Ziel − 2 oder mehr Punkte hat ([3.8](#38-spielstand-und-spielende))
[S][SW][WO].

- Ein gestrichenes Team **darf nicht bieten** [S][SW][P].
- **Es gehen die Vier**, wenn zu Beginn der Runde **genau ein** Team gestrichen ist **und** das
  andere Team **mindestens 4 Punkte** zurückliegt [S][SW][WO]. Dann gilt die Runde von Anfang an als
  auf **4** geboten – das Gebot zählt als Gebot des zurückliegenden Teams.
  - Nach der Ansage, vor der ersten Karte, entscheidet der **Ansager des gestrichenen Teams**
    [WO][SW]: **halten** → die Runde wird um 4 gespielt; **ablehnen** → die Runde endet, das andere
    Team bekommt **2** Punkte (Hausregel 3) [S][SW][WO]. Option `gestrichenDeclinePoints` (2 | 3),
    Standard **2**.
  - Weitere Gebote gibt es in dieser Runde nicht: Das zurückliegende Team hat zuletzt „geboten“,
    das gestrichene darf nicht ([Annahme A9](#9-annahmen)).
- Ist der Abstand **kleiner als 4**, wird normal um 2 gespielt: Das gestrichene Team darf nicht
  bieten, das andere schon (das gestrichene antwortet mit halten oder gehen).
- Sind **beide** Teams gestrichen, wird um 2 gespielt und **niemand** darf bieten.
- Beispiel [S]: Ziel 15 → gestrichen ab 13; die Vier gehen, solange das andere Team höchstens 9
  Punkte hat. Beispiel [WO]: Ziel 18, Stand 17:15 → normal; 17:13 → die Vier gehen.
- Option `gestrichenBid` (aus | 3 | 4) mit `gestrichenMinLead` (Mindestabstand): Südtirol Standard
  **4** und **4**. Abweichung: Das Turnier [T] spielt ohne automatisches Gebot (`gestrichenBid:
'aus'`); pagat beschreibt für Tirol eine Entscheidung „3 spielen oder 2 abgeben“ ohne
  Mindestabstand [P] und eine „Sofort-Vier“ des Zurückliegenden als Gebot vor dem ersten Ausspiel
  [P]. Beide Quellen von watten-suedtirol.com [S][SW] und [WO] stimmen in der Standardregel überein.

### 4.9 Schönere und Schlagtausch

Beide nur **in der Ansagephase, bevor der Schlag angesagt ist**, und nur von einem **Ansager**
[S][SW][WO][WDe]:

- **Schönere:** Ein Ansager ist mit seinen Karten unzufrieden und verlangt neue. Der **andere
  Ansager** stimmt zu oder lehnt ab [WO][WDe][P]. Bei Zustimmung legen **beide Ansager** ihre fünf
  Karten zurück; diese zehn Karten werden mit dem Reststapel neu gemischt (Seed), und beide Ansager
  bekommen fünf neue Karten [S][SW][WO]. Die blinden Spieler behalten ihre Karten. Danach geht die
  Ansage von vorn los. Jeder Ansager darf in einer Runde höchstens **einmal** Schönere verlangen;
  die Abhebekarte bleibt draußen ([Annahme A7](#9-annahmen)). Option `schoenere`, Standard **an**.
- **Schlagtausch:** Ein Ansager schlägt vor, die Rollen zu tauschen; der andere stimmt zu oder lehnt
  ab [WDe][WEn]. Bei Zustimmung sagt der **Geber den Schlag** und die **Vorhand den Trumpf**; die
  **Vorhand spielt trotzdem aus** [WO][WDe]. In der nächsten Runde gilt wieder die normale
  Verteilung [S]. Höchstens ein Tausch je Runde ([Annahme A8](#9-annahmen)). Option `schlagtausch`,
  Standard **an**.
- „Schönere während des Spiels“ (Runde wird bei Zustimmung ohne Punkte neu begonnen [WO]) wird
  nicht umgesetzt.

### 4.10 Ablauf einer Runde (Südtirol, blind)

1. Geber mischt; Abheber sieht die Abhebekarte (4.2).
2. Geben 3 + 2; nur die Ansager sehen ihre Karten.
3. Ansagephase: ggf. Schönere/Schlagtausch (4.9); Schlag, dann Trumpf, verdeckt (4.4).
4. Die anderen beiden sehen ihre Karten. Falls die Vier gehen: Entscheidung des gestrichenen Teams
   (4.8).
5. Stiche ab Vorhand; Bieten jederzeit (3.7); Zugeben bei Trumpf (4.6); erster Stich offen (4.7).
6. Bei drei Stichen oder „gehen“: Punkte, Auflösung von Schlag und Trumpf (3.6, 3.8).

## 5. Bayerisches Watten

### 5.1 Blatt

32 Karten, bayerisches Blatt, **ohne Weli** [P][R][WDe]. Abweichung: In Österreich ist mancherorts
die Schellen-6 (Weli) der zweite Kritische [WEn][WDe] – andere Spielform, nicht umgesetzt.

### 5.2 Kritische, Hauptschlag, weitere Schläge

- **Kritische**, immer die drei höchsten Karten, unabhängig von der Ansage [P][R][WDe][WEn]:
  1. **Maxi** `HK` (auch Max, Maxl)
  2. **Belli** `S7` (auch Belle, Weli, Welle)
  3. **Spitz** `E7` (auch Spitzer, Soacher)
- **Hauptschlag** („Haube“, Rechter): Schlagrang in Trumpffarbe [P][WDe]. Ist diese Karte ein
  Kritischer (Schlag König + Trumpf Herz, Schlag 7 + Trumpf Schellen, Schlag 7 + Trumpf Eichel),
  **gibt es keinen Hauptschlag**; die Karte bleibt Kritischer [P].
- **Weitere Schläge** („Blinde“): die übrigen Karten des Schlagrangs, **ohne Kritische** [P].
  Gleichrangig, die zuerst gespielte gewinnt [P][WDe]. Beispiel Schlag 7, Trumpf Herz: Hauptschlag
  `H7`, weiterer Schlag nur `G7` (`S7` und `E7` sind Kritische).
- **Übrige Trümpfe**: Trumpffarbe ohne Kritische und Schlagkarte, `A K O U 10 9 8 7` [P].
- Rangfolge also: Maxi > Belli > Spitz > Hauptschlag > weitere Schläge > übrige Trümpfe >
  ausgespielte Farbe > Rest [P][WEn]. Einen Guaten gibt es nicht [SW].
- Kritische sind keine Trümpfe einer Farbe; sie können in jeden Stich gespielt werden.

Hinweis zu [P]: Im Beispiel „Schlag 7, Trumpf Eichel“ steht „only one Blinde“, aufgezählt werden
aber zwei (Herz-7 und Gras-7). Richtig sind zwei weitere Schläge: `S7` ist Belli, `E7` ist Spitz
(kein Hauptschlag), also bleiben `H7` und `G7` (Testfall B6).

### 5.3 Abheben mit Behalten eines Kritischen

- Der Abheber sieht die unterste Karte. Ist sie ein **Kritischer**, darf er sie **behalten**
  („schlecken“) [P][WDe][WEn][R]. Dann sieht der **Geber** die nächste Karte; ist auch sie ein
  Kritischer, darf er sie behalten. Ist die dritte wieder ein Kritischer, darf sie der Abheber
  nehmen [P][WDe].
- Die Kette endet bei der ersten Karte, die kein Kritischer ist, oder wenn einer verzichtet;
  **verzichtet der Abheber, verzichtet auch der Geber** [WDe][WEn].
- Eine gesehene, nicht behaltene Karte kommt nicht ins Spiel (wie in Südtirol); sie kennt nur, wer
  sie gesehen hat.
- Wer Karten behalten hat, bekommt beim Geben entsprechend weniger, damit alle fünf haben
  [P][WEn]. Dass jemand eine Karte behalten hat, sehen alle; welche, nur er
  ([Annahme A17](#9-annahmen)).
- Am Tisch darf der Abheber auch eine Nicht-Kritische zum Bluff behalten (Strafe 2 Punkte, wenn er
  dann keinen Kritischen spielt) [WDe][WEn][SW]. **Online nicht umgesetzt** – behalten geht nur mit
  echtem Kritischen.
- Option `abhebenKritische`, Standard **an**. Aus: Abheben wie in Südtirol (sehen, nicht behalten).
- Nur [B] kennt, dass der Geber die drei obersten Karten ansehen darf – nicht umgesetzt.

### 5.4 Geben

3 + 2 im Uhrzeigersinn ab Vorhand, abzüglich behaltener Kritischer [P][WEn]. 12 Karten bleiben
liegen.

### 5.5 Ansage

**Offen:** Die Vorhand sagt den Schlag (`A K O U 10 9 8 7`), danach der Geber den Trumpf; alle
hören beides [P][R][B]. Erst danach sehen die anderen beiden ihre Karten [P]. Deuten (verabredete
Zeichen) ist im bayerischen Spiel nach der Ansage erlaubt [P][WDe][SW] – online gibt es dafür keinen
Kanal.

### 5.6 Bedienregel „Trumpf oder Kritisch“

Sonst **keine** Bedien- oder Stichpflicht [P][WDe][WEn]. Einzige Ausnahme:

- **Auslöser:** Im **ersten Stich** wird der **Hauptschlag** als erste Karte ausgespielt [P][WEn].
  Gibt es keinen Hauptschlag (siehe 5.2), gibt es die Regel in dieser Runde nicht. Am Tisch „darf“
  der Ausspieler „Trumpf oder Kritisch!“ rufen [P]; online gilt die Regel automatisch
  ([Annahme A13](#9-annahmen)).
- **Gegner:** müssen einen **Kritischen oder einen Trumpf** spielen, wenn sie einen haben. Weitere
  Schläge zählen nicht [P][WEn].
- **Partner des Ausspielers:** muss nur **Trumpf** spielen; einen Kritischen muss er nicht opfern
  (hat er keinen Trumpf, ist er frei) [P nach R][WEn]. [WDe] spricht nur von „allen Spielern“.
  Option `trumpfOderKritischPartner` (`'nurTrumpf'` | `'wieGegner'`), Standard **`'nurTrumpf'`**
  ([Annahme A12](#9-annahmen)).
- **Ende:** Sobald ein Kritischer den Hauptschlag übersticht, sind die folgenden Spieler frei
  [P][WDe][WEn].
- Wer weder Kritischen noch Trumpf hat, ist frei [P].
- Abweichung: [SW] nennt die Regel für die Haube als erste Karte **jedes** Stichs. Option
  `trumpfOderKritischOnlyFirstTrick`, Standard **an** [P][WEn].
- Weitere regionale Formen („Trumpf oder Narrisch“, fränkisches Ansagen [WDe][WEn]) werden nicht
  umgesetzt.

Beispiele in [7.4](#74-bayerisch-trumpf-oder-kritisch).

### 5.7 Gespannt

- Ein Team mit Ziel − 2 oder mehr Punkten ist **gespannt** und **darf nicht bieten** („ausschaffen“),
  wohl aber halten oder gehen [P][WDe][WEn][SW].
- Ist **genau ein** Team gespannt, geht die Runde automatisch um **3**; das gespannte Team darf nach
  der Ansage, vor der ersten Karte, **gehen** – dann bekommt das andere Team **2** [WDe][WEn][SW].
  Gleicher Mechanismus wie die Südtiroler Vier, mit `gestrichenBid: 3` und `gestrichenMinLead: 0`.
  Danach darf das zurückliegende Team nicht weiter bieten (es hat „zuletzt geboten“).
  Widerspruch: [P] kennt für Bayern nur das Bietverbot, ohne automatische Drei; Variante [WEn]: die
  Zurückliegenden dürfen auf 4 erhöhen. → [Annahme A14](#9-annahmen).
- Sind beide gespannt: um 2, niemand bietet.

### 5.8 Schönere, Schlagwechsel, Maschine

- **Schönere** und **Schlagwechsel** (= Schlagtausch) gibt es auch in Bayern, aber nur „manche
  spielen“ [P][WDe][WEn]. Regeln wie in [4.9](#49-schönere-und-schlagtausch); Standard für
  bayerisch **aus** ([Annahme A15](#9-annahmen)).
- **Maschine:** Wer alle drei Kritischen hält, gewinnt sicher. Mancherorts deckt er auf und gewinnt
  sofort 2 Punkte [P][WDe][SW]; anderswo wählt er zwischen Aufdecken (3) und Ausspielen um 4
  [WEn]. Option `maschine` (`'aus'` | `'aufdecken'`), Standard **`'aus'`**: Es wird normal
  gespielt ([Annahme A16](#9-annahmen)). Bei `'aufdecken'` darf der Spieler nach der Ansage, vor
  der ersten Karte, aufdecken; sein Team bekommt den aktuellen Rundenwert.

### 5.9 Ablauf einer Runde (bayerisch)

1. Geber mischt; Abheben mit Behalten von Kritischen (5.3).
2. Geben 3 + 2 (5.4); nur die Ansager sehen ihre Karten.
3. Ggf. Schönere/Schlagwechsel; Schlag, dann Trumpf, offen (5.5).
4. Falls genau ein Team gespannt: Entscheidung 3 spielen oder gehen (5.7).
5. Stiche ab Vorhand; Bieten jederzeit; „Trumpf oder Kritisch“ im ersten Stich (5.6).
6. Bei drei Stichen oder „gehen“: Punkte (3.8).

## 6. Optionen im `RuleSet`

Namen sind Vorschläge für W2/W6 (englische Struktur, deutsche Fachbegriffe wie im Code üblich).
„S“ = Südtirol, „B“ = bayerisch, „–“ = gilt dort nicht.

| Option (Vorschlag)                 | Werte                         | Standard S                     | Standard B      | Bedeutung, Abschnitt                                                |
| ---------------------------------- | ----------------------------- | ------------------------------ | --------------- | ------------------------------------------------------------------- |
| `variant`                          | `'suedtirol'` / `'bayerisch'` | `'suedtirol'` (Tisch-Standard) |                 | Variante; bestimmt Blatt (33/32), Kritische/Guate/Weli              |
| `targetScore`                      | 11 / 15 / 18                  | 15                             | 15              | Spielziel (3.8)                                                     |
| `blind`                            | ja / nein                     | ja                             | – (immer offen) | verdeckte Ansage (4.4); offen in Südtirol ab W15                    |
| `bidOnlyOnTurn`                    | ja / nein                     | nein                           | nein            | bieten nur, wenn das eigene Team am Zug ist (3.7)                   |
| `allowNichts`                      | ja / nein                     | nein                           | –               | „nichts“ ansagen (3.3)                                              |
| `schoenere`                        | ja / nein                     | ja                             | nein            | Schönere (4.9, 5.8)                                                 |
| `schlagtausch`                     | ja / nein                     | ja                             | nein            | Schlagtausch/Schlagwechsel (4.9, 5.8)                               |
| `dealerSeesStock`                  | ja / nein                     | nein                           | –               | Geber sieht oberste und unterste Karte des Reststapels (4.2)        |
| `zugebenAufGuaten`                 | ja / nein                     | ja                             | –               | ausgespielter Guate löst Trumpfzwang aus (4.6)                      |
| `weliAlwaysTrump`                  | ja / nein                     | nein                           | –               | Weli immer kleinster Trumpf (4.5)                                   |
| `weliGuate`                        | ja / nein                     | nein                           | –               | bei Schlag Weli ist die Trumpf-7 Guate (4.3)                        |
| `guateZuSchellenAss`               | `'sieben'` / `'weli'`         | `'sieben'`                     | –               | Guate bei Schlag Ass und Trumpf Schellen (4.3)                      |
| `ersterStichOffen`                 | ja / nein                     | ja                             | –               | erster Stich bleibt bis nach dem zweiten offen (4.7)                |
| `gestrichenBid`                    | `'aus'` / 3 / 4               | 4                              | 3               | automatisches Gebot, wenn genau ein Team gestrichen ist (4.8, 5.7)  |
| `gestrichenMinLead`                | Zahl ≥ 0                      | 4                              | 0               | Mindestabstand dafür (4.8, 5.7)                                     |
| `gestrichenDeclinePoints`          | 2 / 3                         | 2                              | 2               | Punkte für das andere Team, wenn das gestrichene ablehnt (4.8, 5.7) |
| `abhebenKritische`                 | ja / nein                     | –                              | ja              | Kritische beim Abheben behalten (5.3)                               |
| `trumpfOderKritischOnlyFirstTrick` | ja / nein                     | –                              | ja              | Bedienregel nur im ersten Stich (5.6)                               |
| `trumpfOderKritischPartner`        | `'nurTrumpf'` / `'wieGegner'` | –                              | `'nurTrumpf'`   | Pflicht des Partners (5.6)                                          |
| `maschine`                         | `'aus'` / `'aufdecken'`       | –                              | `'aus'`         | alle drei Kritischen (5.8)                                          |

Fest (keine Option): Grundwert 2, Gebote je +1 abwechselnd, gestrichen ab Ziel − 2, drei Stiche
gewinnen, Zugeben nur für Wissende, Kritische Maxi/Belli/Spitz in dieser Reihenfolge.

Später (W15, nicht in W6): Kritische im Südtiroler Spiel, offenes Watten als eigene Form, Ladinisch,
Superguate/Schlechter.

## 7. Beispiele als Testtabellen

Spielfolge in den Tabellen: Die erste Karte ist das Ausspiel, die weiteren folgen im
Uhrzeigersinn. Wenn nicht anders angegeben, gelten die Standardwerte aus [6](#6-optionen-im-ruleset).

### 7.1 Südtirol: Rangfolge

| Nr. | Schlag | Trumpf   | Option                       | gespielt (in Reihenfolge) | Gewinner | Grund                                                  |
| --- | ------ | -------- | ---------------------------- | ------------------------- | -------- | ------------------------------------------------------ |
| R1  | 10     | Herz     |                              | `H7 HU SA S9`             | `HU`     | Guate [S]                                              |
| R2  | 10     | Herz     |                              | `S7 S10 E9 EA`            | `S10`    | Schlag schlägt Farbe [S]                               |
| R3  | 10     | Herz     |                              | `S10 E10 HA S6`           | `S10`    | zuerst gespielter Schlag schlägt Schlag und Trumpf [S] |
| R4  | 10     | Herz     |                              | `H10 E9 HA G10`           | `H10`    | Rechter (Fehler in [S], siehe 4.3)                     |
| R5  | 10     | Herz     |                              | `H10 HU E10 HA`           | `HU`     | Guate schlägt Rechten                                  |
| R6  | 10     | Herz     |                              | `EA E7 H7 EK`             | `H7`     | kleinster Trumpf schlägt Farbe                         |
| R7  | 10     | Herz     |                              | `EK GA SA EA`             | `EA`     | höchste der ausgespielten Farbe                        |
| R8  | 10     | Herz     |                              | `E7 GA SA E8`             | `E8`     | nur ausgespielte Farbe zählt                           |
| R9  | 10     | Herz     |                              | `HA HK E10 HO`            | `E10`    | weiterer Schlag schlägt Trumpf-Ass                     |
| R10 | A      | Gras     |                              | `EA G7 GA GK`             | `G7`     | Schlag Ass → Guate ist Trumpf-7                        |
| R11 | A      | Gras     |                              | `GK EA SA G8`             | `EA`     | erster Schlag über Trumpf                              |
| R12 | A      | Gras     |                              | `GA EA G7 HA`             | `G7`     | Guate über Rechtem                                     |
| R13 | 7      | Eichel   |                              | `H7 E8 E7 G7`             | `E8`     | Schlag 7 → Guate ist Trumpf-8                          |
| R14 | 7      | Eichel   |                              | `H7 G7 EA S7`             | `H7`     | erster Schlag                                          |
| R15 | U      | Gras     |                              | `GK GA GO GU`             | `GO`     | Guate eins über Unter ist der Ober                     |
| R16 | Weli   | Eichel   |                              | `EA S6 EU E7`             | `S6`     | Weli als Schlag ist höchste Karte, kein Guate          |
| R17 | Weli   | Eichel   | `weliGuate`                  | `EA S6 E7 EK`             | `E7`     | Trumpf-7 als Guate der Weli                            |
| R18 | Weli   | Schellen |                              | `S7 SA S6 EA`             | `S6`     | Weli auch bei Trumpf Schellen nur Schlag               |
| R19 | 9      | Schellen |                              | `S6 S8 EA HK`             | `S8`     | Weli kleinster Trumpf                                  |
| R20 | 9      | Schellen |                              | `S6 EA HK GA`             | `S6`     | Weli als Trumpf schlägt Farbe                          |
| R21 | 9      | Herz     |                              | `SK S6 S7 EA`             | `SK`     | Weli ist nur kleinste Schellen                         |
| R22 | 9      | Herz     |                              | `S6 S7 EA GA`             | `S7`     | Weli ausgespielt, höhere Schellen gewinnt              |
| R23 | 9      | Herz     | `weliAlwaysTrump`            | `SK S6 S7 EA`             | `S6`     | Weli immer Trumpf                                      |
| R24 | 9      | Herz     | `weliAlwaysTrump`            | `S6 H7 EA GA`             | `H7`     | Weli kleinster Trumpf                                  |
| R25 | A      | Schellen |                              | `SA S6 S7 SK`             | `S7`     | Guate des Schellen-Ass ist `S7`                        |
| R26 | A      | Schellen | `guateZuSchellenAss: 'weli'` | `SA S6 S7 SK`             | `S6`     | Guate ist die Weli                                     |
| R27 | A      | Schellen | `guateZuSchellenAss: 'weli'` | `S7 SK EA GA`             | `EA`     | `S7` ist dann gewöhnlicher Trumpf, Schlag sticht       |
| R28 | K      | Herz     |                              | `HO HK HA EK`             | `HA`     | Schlag König → Guate `HA`                              |

### 7.2 Südtirol: Zugeben

Schlag 10, Trumpf Herz, wenn nicht anders angegeben (Guate `HU`, Rechter `H10`, weitere Schläge
`E10 G10 S10`). „Ansager“ ist der wissende Spieler, der als nächster legt; „frei“ = alle Handkarten
erlaubt.

| Nr. | Lage / Option                  | bisher im Stich | Spieler                | Hand        | erlaubte Karten                                   |
| --- | ------------------------------ | --------------- | ---------------------- | ----------- | ------------------------------------------------- |
| Z1  |                                | `H7`            | Ansager                | `HA E9 S8`  | `HA`                                              |
| Z2  |                                | `H7`            | Ansager                | `HA E10 S8` | `HA E10`                                          |
| Z3  |                                | `H7`            | Ansager                | `H10 E9 S8` | frei                                              |
| Z4  |                                | `H7`            | Ansager                | `HU H10 E9` | frei                                              |
| Z5  |                                | `H7`            | Ansager                | `HU H8 E9`  | `HU H8`                                           |
| Z6  |                                | `H7`            | Ansager                | `H10 H8 E9` | `H10 H8`                                          |
| Z7  |                                | `H7`            | blind                  | `HA E9 S8`  | frei                                              |
| Z8  |                                | `H7`            | Ansager                | `E10 S8 GA` | frei (kein Trumpf; Schlag erlaubt, nicht Pflicht) |
| Z9  |                                | `HU`            | Ansager                | `H8 E9 S8`  | `H8`                                              |
| Z10 | `zugebenAufGuaten: false`      | `HU`            | Ansager                | `H8 E9 S8`  | frei                                              |
| Z11 |                                | `H10`           | Ansager                | `H8 E9 S8`  | `H8`                                              |
| Z12 |                                | `E10`           | Ansager                | `H8 E9 S8`  | frei (Schlag ist kein Trumpf)                     |
| Z13 |                                | `EA`            | Ansager                | `H8 E9 S8`  | frei                                              |
| Z14 |                                | `H7 S10`        | Ansager                | `H8 E9 GA`  | `H8` (Pflicht bleibt, A5)                         |
| Z15 | Schlag 10, Trumpf Schellen     | `S6`            | Ansager                | `S9 H8 E7`  | `S9`                                              |
| Z16 | Schlag 10, Trumpf Schellen     | `S7`            | Ansager                | `S6 H8 E7`  | `S6`                                              |
| Z17 | Trumpf Herz, Weli nicht Trumpf | `S6`            | Ansager                | `H9 E8 S7`  | frei                                              |
| Z18 | `weliAlwaysTrump`              | `S6`            | Ansager                | `H9 E8 S7`  | `H9`                                              |
| Z19 | Schlag Weli, Trumpf Herz       | `S6`            | Ansager                | `H9 E8 S7`  | `H9` (Rechter ausgespielt)                        |
| Z20 | Schlag Weli, Trumpf Herz       | `H7`            | Ansager                | `S6 E8 G7`  | frei (Weli ist Rechter)                           |
| Z21 | offen (`blind: false`, später) | `H7`            | Partner eines Ansagers | `HA E9 S8`  | `HA`                                              |
| Z22 | Ausspieler ist selbst Ansager  | –               | Ausspieler             | `H7 E9 S8`  | frei (Ausspiel ist nie gebunden)                  |

### 7.3 Bayerisch: Rangfolge

| Nr. | Schlag | Trumpf | gespielt (in Reihenfolge) | Gewinner | Grund                                                     |
| --- | ------ | ------ | ------------------------- | -------- | --------------------------------------------------------- |
| B1  | 10     | Herz   | `H10 S7 HA E10`           | `S7`     | Belli schlägt Hauptschlag                                 |
| B2  | 10     | Herz   | `E10 G10 HA S10`          | `E10`    | erster weiterer Schlag schlägt Trumpf                     |
| B3  | 10     | Herz   | `HA E10 HK E7`            | `HK`     | Maxi höchste Karte                                        |
| B4  | 10     | Herz   | `E7 S7 HK H10`            | `HK`     | Kritische untereinander: Maxi > Belli > Spitz             |
| B5  | 10     | Herz   | `GA G9 H7 GK`             | `H7`     | Trumpf schlägt Farbe                                      |
| B6  | 7      | Eichel | `G7 H7 EA E7`             | `E7`     | kein Hauptschlag (E7 = Spitz); Spitz gewinnt              |
| B7  | 7      | Eichel | `G7 H7 EA EK`             | `G7`     | zwei weitere Schläge: der erste gewinnt                   |
| B8  | K      | Herz   | `SK HA GK H7`             | `SK`     | kein Hauptschlag (HK = Maxi); erster Schlag               |
| B9  | K      | Herz   | `EK HK GK HA`             | `HK`     | Maxi                                                      |
| B10 | U      | Gras   | `EU GU GA SU`             | `GU`     | Hauptschlag schlägt weitere Schläge                       |
| B11 | U      | Gras   | `SA S7 SK GA`             | `S7`     | Belli in jedem Stich höchste (außer Maxi)                 |
| B12 | U      | Gras   | `SA SK EA HA`             | `SA`     | Farbe                                                     |
| B13 | 7      | Herz   | `G7 H7 HA E7`             | `E7`     | Hauptschlag `H7`, weiterer Schlag nur `G7`; Spitz gewinnt |

### 7.4 Bayerisch: Trumpf oder Kritisch

Schlag 9, Trumpf Gras (Hauptschlag `G9`, weitere Schläge `E9 H9 S9`). Stich 1, Vorhand spielt
`G9` aus, wenn nicht anders angegeben.

| Nr. | Lage / Option                                      | bisher im Stich | Spieler | Hand        | erlaubte Karten              |
| --- | -------------------------------------------------- | --------------- | ------- | ----------- | ---------------------------- |
| T1  |                                                    | `G9`            | Gegner  | `GA E9 S8`  | `GA`                         |
| T2  |                                                    | `G9`            | Gegner  | `HK E9 S8`  | `HK`                         |
| T3  |                                                    | `G9`            | Gegner  | `GA E7 H8`  | `GA E7`                      |
| T4  |                                                    | `G9`            | Gegner  | `E9 H9 S8`  | frei                         |
| T5  |                                                    | `G9 E8`         | Partner | `GA HK S8`  | `GA`                         |
| T6  | `trumpfOderKritischPartner: 'wieGegner'`           | `G9 E8`         | Partner | `GA HK S8`  | `GA HK`                      |
| T7  |                                                    | `G9 E8`         | Partner | `HK E10 S8` | frei                         |
| T8  | `trumpfOderKritischPartner: 'wieGegner'`           | `G9 E8`         | Partner | `HK E10 S8` | `HK`                         |
| T9  |                                                    | `G9 S7`         | Partner | `GA E8 S8`  | frei (Belli hat überstochen) |
| T10 |                                                    | `G9 S7 GK`      | Gegner  | `GA E8 S8`  | frei                         |
| T11 | Stich 2                                            | `G9`            | Gegner  | `GA E8 S8`  | frei                         |
| T12 | Stich 2, `trumpfOderKritischOnlyFirstTrick: false` | `G9`            | Gegner  | `GA E8 S8`  | `GA`                         |
| T13 | Stich 1, `GA` ausgespielt                          | `GA`            | Gegner  | `G8 E8 S8`  | frei                         |
| T14 | Schlag K, Trumpf Herz (kein Hauptschlag), Stich 1  | `HA`            | Gegner  | `H8 E8 S8`  | frei                         |

### 7.5 Bieten, Punkte, Spielende

Teams A und B. „A3“ = Team A bietet 3.

| Nr. | Stand vorher (Ziel)                        | Verlauf                                       | Ergebnis                           |
| --- | ------------------------------------------ | --------------------------------------------- | ---------------------------------- |
| P1  | 0:0 (15)                                   | kein Gebot, A macht 3 Stiche                  | A +2                               |
| P2  | 0:0 (15)                                   | A3, B hält, B macht 3 Stiche                  | B +3                               |
| P3  | 0:0 (15)                                   | A3, B geht                                    | A +2, Runde vorbei                 |
| P4  | 0:0 (15)                                   | A3, B hält, B4, A geht                        | B +3                               |
| P5  | 0:0 (15)                                   | A3, B hält, B4, A hält, A5, B hält, A gewinnt | A +5                               |
| P6  | 0:0 (15)                                   | A3, B hält, danach will A 4 bieten            | nicht erlaubt (A bot zuletzt)      |
| P7  | 0:0 (15)                                   | A3 offen, ein Spieler will eine Karte legen   | nicht erlaubt, bis B antwortet     |
| P8  | 0:0 (15)                                   | Spieler von B bietet 3, obwohl A am Zug ist   | erlaubt (`bidOnlyOnTurn` aus)      |
| P9  | 0:0 (15)                                   | wie P8, `bidOnlyOnTurn` an                    | nicht erlaubt                      |
| P10 | 13:7 (15), S                               | die Vier gehen; Ansager von A hält; B gewinnt | B +4 → 13:11                       |
| P11 | 13:7 (15), S                               | die Vier gehen; Ansager von A lehnt ab        | B +2 → 13:9                        |
| P12 | 13:7 (15), S, `gestrichenDeclinePoints: 3` | Ansager von A lehnt ab                        | B +3 → 13:10                       |
| P13 | 13:9 (15), S                               | Abstand 4 → die Vier gehen                    | Entscheidung wie P10/P11           |
| P14 | 13:10 (15), S                              | Abstand 3 → normal um 2; A will bieten        | nicht erlaubt (gestrichen)         |
| P15 | 13:10 (15), S                              | B3, A hält, A gewinnt                         | A +3 → 16:10, A gewinnt Partie     |
| P16 | 13:14 (15), S                              | beide gestrichen                              | um 2, niemand darf bieten          |
| P17 | 13:7 (15), S                               | Vier gehalten; B will 5 bieten                | nicht erlaubt (A9)                 |
| P18 | 9:4 (11), S                                | gestrichen ab 9, Abstand 5 → die Vier gehen   | wie P10/P11                        |
| P19 | 16:12 (18), S                              | gestrichen ab 16, Abstand 4 → die Vier gehen  | wie P10/P11                        |
| P20 | 13:12 (15), B                              | A gespannt, `gestrichenBid: 3`, Abstand egal  | Runde um 3; A darf gehen → B +2    |
| P21 | 14:0 (15), `gestrichenBid: 'aus'`          | A gewinnt Runde um 2                          | 16:0, A gewinnt Partie (Schneider) |
| P22 | 12:12 (15)                                 | A3, B hält, A gewinnt                         | 15:12, A gewinnt Partie            |

### 7.6 Südtirol: „nichts“ angesagt

Mit `allowNichts` ([A22–A26](#9-annahmen)). Spalten wie in 7.1 und 7.2; „–“ heißt „nichts“.

| Nr. | Schlag | Trumpf | Option            | Karten im Stich  | gewinnt / erlaubt                                         |
| --- | ------ | ------ | ----------------- | ---------------- | --------------------------------------------------------- |
| N1  | –      | Herz   |                   | `E10 H7 HA EA`   | `HA` (Trümpfe nach natürlicher Reihenfolge)               |
| N2  | –      | Herz   |                   | `HU HK EA E10`   | `HK` (kein Guate, kein Rechter)                           |
| N3  | –      | Herz   |                   | `S6 EA H7 SA`    | `H7` (Weli ist kleinste Schellen)                         |
| N4  | –      | Herz   | `weliAlwaysTrump` | `SA S6 EA GA`    | `S6` (Weli ist kleinster Trumpf, sticht Nicht-Trümpfe)    |
| N5  | 10     | –      |                   | `HA E10 H10 GA`  | `E10` (alle Zehner gleichrangig, der erste gewinnt)       |
| N6  | 10     | –      |                   | `HU HK EA H8`    | `HK` (kein Guate, kein Trumpf: ausgespielte Farbe)        |
| N7  | Weli   | –      |                   | `EA E10 S6 SA`   | `S6` (Weli ist die höchste Karte)                         |
| N8  | –      | –      |                   | `G9 GA HA E10`   | `GA` (höchste Karte der ausgespielten Farbe)              |
| N9  | –      | –      |                   | `S7 S6 EA HA`    | `S7` (Weli ist kleinste Schellen)                         |
| N10 | –      | Herz   | Ausspiel `H7`     | Hand `HU E9 S8`  | `HU` (Zugeben: jeder Trumpf zählt, es gibt keinen Guaten) |
| N11 | 10     | –      | Ausspiel `H7`     | Hand `HA E10 S8` | frei (ohne Trumpf kein Zugeben)                           |
| N12 | –      | –      | Ausspiel `E7`     | Hand `EA H9 S8`  | frei                                                      |

## 8. Ausblick (nicht Teil von W4/W5)

- **Offenes Watten** (Südtirol, W15): Ansage für alle hörbar, alle müssen zugeben, erster Stich muss
  nicht offen bleiben [SW][S]. Die Regeln oben decken es über `blind: false` schon ab.
- **Kritisch Watten** in Südtirol/Tirol (W15): feste Kritische über Guate und Rechtem; welche, ist
  regional verschieden (z. B. Maxi, Weli, Spitz; oder zusätzlich Schellen-Unter in Kärnten)
  [P][SW][WDe].
- **Ladinisch** (W15): Trumpf = Farbe der untersten Handkarte des Gebers, Schlag = Rang der
  untersten Handkarte der Vorhand [SW][WEn]; sonst wie Blindwatten. [WDe] verwechselt das teils mit
  dem Blindwatten.
- **Superguate** (eine Stufe über dem Guaten) und **Schlechter** (eine Stufe unter dem Rechten,
  sticht nur den Guaten) aus dem Grödner Tal [SW][WDe].
- Tiroler Bietregel für den letzten Stich und „Farbe!“-Antwort auf Bluff [P]; „Sofort-Vier“ [P];
  Steirisches „Gespannt-Luft“ [P].
- Zu zweit/zu dritt (W14), sechs Spieler (W17), 36-Karten-Watten (Toblach) [P].

## 9. Annahmen

Was die Quellen nicht oder widersprüchlich regeln. **Lukas hat am 30.11.2026 alle Vorschläge
angenommen** (A1–A21 mit W1, A22–A26 zu „nichts“ mit W6); die Spalte „Entscheidung“ ist damit verbindlich wie der übrige Text. Neue offene
Fragen kommen als weitere Zeilen dazu, zunächst als Vorschlag gekennzeichnet.

| Nr. | Frage                                                                                                                                            | Entscheidung                                                                                                                                                                                                                   | Begründung / Quellen                                                                                                                                  |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| A1  | Blindwatten: Wird nacheinander angesagt (Geber kennt den Schlag, wenn er Trumpf wählt) oder gleichzeitig?                                        | nacheinander, Schlag zuerst                                                                                                                                                                                                    | [S][P][WO] beschreiben die Folge Schlag → Trumpf; nur [SW]/[WDe] sprechen von „gleichzeitig“                                                          |
| A2  | Muss ein Ansager eine Karte des angesagten Rangs/der Farbe halten (weil er sie verdeckt „zeigt“)?                                                | nein, freie Ansage                                                                                                                                                                                                             | [S] „wählt jene Karte … am sinnvollsten“, offenes Watten ist ohnehin frei; [P] „shows a card“ legt Besitz nahe                                        |
| A3  | Wer im Team bietet und antwortet?                                                                                                                | jeder Spieler; beim Antworten gilt die erste Antwort                                                                                                                                                                           | keine Quelle regelt das; am Tisch antwortet meist der Gefragte. Wichtig für Bieten, wenn nicht am Zug                                                 |
| A4  | Darf ein Ansager bei Trumpf-Ausspiel statt Trumpf **immer** einen weiteren Schlag spielen, oder nur, wenn der Schlag den Stich gerade übernimmt? | immer                                                                                                                                                                                                                          | [P]: Pflicht ist mit einer „Linken“ erfüllt; [S][WO] „oder mit einem Schlag stechen“ – nach Guate/Rechtem kann ein Schlag nicht stechen               |
| A5  | Gilt der Trumpfzwang weiter, wenn schon ein Schlag im Stich vorne liegt?                                                                         | ja, für den ganzen Stich                                                                                                                                                                                                       | keine Quelle hebt ihn auf (anders als bayerisch beim Überstechen mit Kritischem)                                                                      |
| A6  | Wann wird der offene erste Stich umgedreht: zu Beginn oder nach Ende des zweiten Stichs?                                                         | nach Ende des zweiten Stichs                                                                                                                                                                                                   | [S] sagt beides („bis zum Beginn des zweiten Stiches“ und „nach dem zweiten Stich umgedreht“); [WEn]: bis nach dem nächsten Stich                     |
| A7  | Schönere: Zustimmung nötig? Wie oft? Kommt die Abhebekarte wieder ins Spiel? Auch nach dem Schlag?                                               | Zustimmung des anderen Ansagers; einmal je Ansager und Runde; Abhebekarte bleibt draußen; nur vor dem Schlag                                                                                                                   | [WO][WDe][P] Zustimmung; Rest offen in allen Quellen                                                                                                  |
| A8  | Schlagtausch: Zustimmung nötig? Wer spielt aus? Wie oft?                                                                                         | Zustimmung nötig; Vorhand spielt aus; einmal je Runde                                                                                                                                                                          | [WO][WDe]; [S] sagt nur „kann verlangen“                                                                                                              |
| A9  | Darf nach gehaltener Vier das zurückliegende Team weiter bieten (5, 6 …)?                                                                        | nein                                                                                                                                                                                                                           | [SW] nennt keine Möglichkeit; folgt aus „abwechselnd“, weil die Vier als Gebot des Zurückliegenden zählt. [T] (ohne automatische Vier) erlaubt 4, 5 … |
| A10 | Gibt es eine Obergrenze für Gebote (z. B. nicht über das hinaus, was der Gegner zum Sieg braucht)?                                               | keine Obergrenze                                                                                                                                                                                                               | [P]: man reizt „bis zur nötigen Punktzahl“ – Gewohnheit, kein Verbot                                                                                  |
| A11 | Strafen (Verleugnen, falsche Kartenzahl, falsches Bieten, Abheben-Bluff, Deuten)?                                                                | entfallen; der Host lässt Verstöße gar nicht zu; Abheben-Bluff wird nicht angeboten                                                                                                                                            | online nicht nötig                                                                                                                                    |
| A12 | Bayerisch „Trumpf oder Kritisch“: Muss der Partner auch einen Kritischen spielen?                                                                | nein, nur Trumpf (`'nurTrumpf'`)                                                                                                                                                                                               | [P] nach Rohrmayer [R], [WEn]; [WDe] unklar                                                                                                           |
| A13 | Bayerisch: Gilt „Trumpf oder Kritisch“ nur, wenn der Ausspieler es ruft?                                                                         | gilt automatisch                                                                                                                                                                                                               | [P] „darf rufen“; online gäbe ein Ruf-Knopf nur einen Fallstrick                                                                                      |
| A14 | Bayerisch gespannt: automatisch um 3 (gespanntes Team darf gehen → 2) oder nur Bietverbot?                                                       | automatisch um 3 (`gestrichenBid: 3`, `gestrichenMinLead: 0`)                                                                                                                                                                  | [WDe][WEn][SW] für 3; [P] nur Bietverbot                                                                                                              |
| A15 | Bayerisch: Schönere und Schlagwechsel standardmäßig an?                                                                                          | aus                                                                                                                                                                                                                            | [P] „some play“; in Südtirol fester Teil [S]                                                                                                          |
| A16 | Bayerisch Maschine: aufdecken und sofort gewinnen?                                                                                               | Standard aus (normal spielen); Option `'aufdecken'` mit aktuellem Rundenwert                                                                                                                                                   | [P][WDe][SW] 2 Punkte, [WEn] Wahl 3/4                                                                                                                 |
| A17 | Bayerisch Abheben: Sehen die anderen, dass/welche Kritischen behalten wurden?                                                                    | dass ja (Kartenzahl), welche nur der Behaltende                                                                                                                                                                                | am Tisch sichtbar, dass jemand nimmt; die Karte bleibt verdeckt                                                                                       |
| A18 | Spielziel 21 (selten in Südtirol [WDe]) oder Ziel frei wählbar?                                                                                  | nur 11 / 15 / 18                                                                                                                                                                                                               | Lukas' Vorgabe; 21 selten                                                                                                                             |
| A19 | Gestrichen bei 15 schon ab 12 (manche Bayern [P])?                                                                                               | nein, fest Ziel − 2                                                                                                                                                                                                            | alle anderen Quellen                                                                                                                                  |
| A20 | Darf ein Team ohne Gebot aufgeben (Gegner bekommt den aktuellen Wert) [WO]?                                                                      | nein                                                                                                                                                                                                                           | nur [WO]; bringt nichts außer Zeit                                                                                                                    |
| A21 | Darf noch geboten werden, wenn die Runde praktisch entschieden ist (z. B. Stand 2:0 Stiche)?                                                     | ja, bis zum dritten Stich; danach endet die Runde sofort                                                                                                                                                                       | [S]: „Sobald dieses Ziel erreicht ist, endet die Runde“                                                                                               |
| A22 | „Nichts“ (W6): Wer darf es sagen, und wofür?                                                                                                     | Der Schlag-Ansager statt eines Schlags, der Trumpf-Ansager statt einer Farbe, unabhängig voneinander (auch beide). Beim Blindwatten erfahren die Blinden nicht, dass „nichts“ gesagt wurde                                     | [SW][WO]: „einer der Ansager oder auch beide“; keine Quelle regelt mehr                                                                               |
| A23 | „Nichts“ als Schlag, Trumpf angesagt                                                                                                             | Kein Rechter, kein Guate, keine weiteren Schläge. Es stechen Trümpfe in natürlicher Reihenfolge (Ass hoch), sonst die ausgespielte Farbe. Die Weli ist die kleinste Schellen (mit `weliAlwaysTrump` der kleinste Trumpf)       | Rechter und Guate hängen am Schlag; [SW]: „das Spiel läuft ansonsten ganz normal weiter“                                                              |
| A24 | Schlag angesagt, „nichts“ als Trumpf                                                                                                             | Kein Rechter und kein Guate (beide hängen an der Trumpffarbe). Alle vier Karten des Schlags sind gleichrangige Schläge, der zuerst gespielte sticht; sonst die ausgespielte Farbe. Schlag Weli: die Weli ist die höchste Karte | wie A23                                                                                                                                               |
| A25 | Beides „nichts“                                                                                                                                  | Es sticht die höchste Karte der ausgespielten Farbe (natürliche Reihenfolge); die Weli ist die kleinste Schellen                                                                                                               | [S][P]: „Ohne Schlag und Trumpf … höchste Karte der ausgespielten Farbe“ (3.4)                                                                        |
| A26 | Zugeben bei „nichts“                                                                                                                             | Ohne Trumpf gibt es keinen Trumpfzwang. Ohne Schlag gilt er für jeden Trumpf (Rechten und Guate gibt es ja nicht)                                                                                                              | folgt aus 4.6                                                                                                                                         |
