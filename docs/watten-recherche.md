# Watten – Recherche zu den Regeln (Grundlage für W1)

Stand 30.11.2026. Noch **nicht verbindlich** – verbindlich wird `docs/REGELN.md` aus Paket W1. Die
Quellen weichen in Einzelheiten voneinander ab; das ist unten markiert.

**Quellen:**

- [P] pagat.com, Watten: https://www.pagat.com/trumps/watten.html
- [W] Wikipedia (en), Watten: https://en.wikipedia.org/wiki/Watten_(card_game)
- [B] Wikibooks, Kartenspiele: Watten: https://de.wikibooks.org/wiki/Kartenspiele:_Watten
- [S] Watten Südtirol, Spielregeln (PDF, Südtiroler Grundregeln des Blindwattens):
  https://watten-suedtirol.com/content/uploads/full/watten-spielregeln-als-pdf.pdf

## Gemeinsam

- Vier Spieler, zwei Teams, Partner sitzen sich gegenüber. Je fünf Karten, der Rest bleibt liegen
  [P][S].
- Vorhand (links vom Geber) sagt den **Schlag** (einen Rang), der Geber den **Trumpf** (eine Farbe).
  Die Ansager sind Gegner [P][S].
- Gewonnen hat die Runde, wer **drei Stiche** macht; dann ist Schluss [P][S].
- Eine Runde zählt **2 Punkte**. **Bieten**: Ein Team erhöht um 1, das andere hält (weiter um den
  höheren Wert) oder gibt auf (das bietende Team bekommt den bisherigen Wert). Erhöht wird
  abwechselnd [P][S].
- Ohne Schlag und Trumpf im Stich gewinnt die höchste Karte der ausgespielten Farbe.
- Mehrere „weitere Schläge“ im Stich: der zuerst gespielte gewinnt [P][S].

## Bayerisch

- **Blatt:** 32 Karten, bayerisches Blatt [P][B].
- **Kritische** (immer die höchsten, in dieser Folge): Maxi (Herz-König), Belli (Schellen-7), Spitz
  (Eichel-7) [P]. Abweichung: mancherorts Schellen-6 als Belli [W].
- **Rangfolge:** Maxi > Belli > Spitz > Hauptschlag (Schlag in Trumpffarbe, „Haube“) > die drei
  übrigen Schläge („Blinde“, gleichrangig) > Trumpf A K O U 10 9 8 7 > übrige Farben [P][W].
- **Abheben:** Der Abheber darf einen Kritischen, der unten liegt, behalten (der Geber ggf. den
  nächsten) [P]. Geben 3 + 2 [P][B].
- **Bedienen:** keine Pflicht. Ausnahme: Wird im ersten Stich der Hauptschlag ausgespielt, müssen
  die Gegner Trumpf oder Kritisch zugeben [P]; ob das auch für den Partner gilt, ist strittig
  ([P] nur Trumpf, [W] abweichend).
- **Bieten:** „Gehen!“ (2 → 3), Antwort „Schauen!“ (halten) oder aufgeben; weiter „vier“, „fünf“
  [P]. Abweichung: Begriffe und ob jederzeit oder nur beim eigenen Ausspielen [P] vs. [W].
- **Spielziel:** 11 (oft) oder 15 [P][W]. **Gespannt** kurz vor dem Ziel (bei 11: ab 9): Das Team
  darf nicht mehr bieten [P].
- **Varianten:** Schlagwechsel, „Maschine“ (alle drei Kritischen auf einer Hand), Schönere [P][W].

## Südtiroler

- **Blatt:** 33 Karten: 32 plus **Weli** (Schellen-6) [P][S]. Traditionell einfachdeutsches
  (Salzburger/Tiroler) Bild, in Bayern das doppeldeutsche [S].
- **Rangfolge [S]:** **Guate** (Trumpfkarte eine Stufe über dem Rechten; beim Schlag Ass die
  Trumpf-7) > **Rechter** (Schlag in Trumpffarbe) > weitere Schläge (der zuerst gespielte gewinnt) >
  Trumpf > übrige Farben.
- **Weli [S]:** gehört zu Schellen. Als Schlag angesagt ist sie die höchste Karte, ohne Rechten und
  Guate. Wird sie als kleinster Trumpf ausgespielt, müssen die nicht blinden Spieler Trumpf zugeben.
  Regional: Guate der Weli ist die Trumpf-7; oder die Weli ist immer der kleinste Trumpf, egal welche
  Farbe Trumpf ist.
- **Abheben [S]:** Der Abheber sieht die unterste Karte; sie kommt nicht ins Spiel. Regional darf der
  Geber oberste und unterste Karte des Reststapels ansehen.
- **Blindwatten [S]:** Schlag und Trumpf werden einander **verdeckt** gezeigt; die beiden anderen
  spielen „blind“. Der erste Stich bleibt bis zum zweiten offen liegen. Der zweite Stich ist
  üblicherweise „Partnerstich“ (Taktik, keine Regel).
- **Zugeben [S]:** Wird Trumpf ausgespielt, muss Trumpf zugegeben (oder höher gestochen) werden.
  Rechter und Guate unterliegen keinem Zwang. Ob auf den ausgespielten Guaten zugegeben werden muss,
  ist regional; Südtiroler Grundregel: ja.
- **Bieten [S]:** jederzeit, abwechselnd, je um 1. Vor dem ersten Gebot dürfen beide Teams eröffnen.
- **Gestrichen [S]:** zwei Punkte vor dem Ziel; das Team darf nicht mehr bieten, und es „gehen die
  Vier“ (Runde zählt 4), wenn nur ein Team gestrichen ist und das andere mindestens 4 Punkte
  zurückliegt. Das gestrichene Team hält oder lehnt ab; bei Ablehnung bekommt das andere Team 2 oder
  3 Punkte (Hausregel).
- **Spielziel:** 15, regional 11 oder 18 [S][P].
- **Schönere und Schlagtausch [S]:** Ein Ansager kann neu geben lassen (Schönere) bzw. Schlag und
  Trumpf tauschen lassen.
- **Weitere Formen [S]:** Kritisch Watten (zusätzliche feste Kritische), Ladinisch (Schlag und
  Trumpf zufällig aus den Karten der Ansager), offenes Watten (Ansage für alle sichtbar).

## Folgerungen für die Umsetzung

- Varianten sind **Daten im `RuleSet`**, nicht zwei Kerne: Kritische ja/nein, Guate ja/nein, Weli
  ja/nein, Bedienregel, Ansage offen/verdeckt, Spielziel, Bieten-Regeln, gespannt/gestrichen.
- Die verdeckte Ansage betrifft die **Sichten**: Ein blinder Spieler darf Schlag und Trumpf nicht
  in seiner `HandView` haben; der Host muss Zugebepflichten trotzdem prüfen.
- Bieten jederzeit heißt: Eine offene Bietfrage unterbricht den Stich.
- Kartenbilder: Salzburger Set hat die Weli (Schafkopf U9), bayerisches nicht (Paket W13).
