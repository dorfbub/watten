# Strategien und Faustregeln – Südtiroler Watten

Grundlage für den Bot „Normal“ (W10) und später für den Trainer (W16). Hier steht, was ein
ordentlicher Spieler im **Südtiroler Blindwatten** in welcher Lage tut und warum. Die Kennungen
(`ansage-schlag-meiste` …) stehen genauso im Code (`packages/bots/src/normalBot.ts`); W16 übernimmt
sie in den Trainer und ersetzt damit das Schafkopf-Dokument `STRATEGIEN.md`.

Stand: W10, 30.11.2026. Die Regeln sind hergeleitet, nicht gemessen. Messen (welche Regel wie viel
bringt) gehört zu W11/W16, wie beim Schafkopf (T4).

## Quellen und Lage

Schriftliche Strategie zum Südtiroler Watten gibt es kaum. Gefunden wurden nur einzelne Hinweise:

- Der **erste Stich bleibt offen** und verrät den Blinden etwas über Schlag und Trumpf; der
  **zweite Stich** gilt als „Partnerstich“ – die Ansager halten sich dort oft zurück, damit ihr
  blinder Partner sticht ([Wikipedia: Watten](<https://de.wikipedia.org/wiki/Watten_(Kartenspiel)>),
  [ultra-watten.com](https://www.ultra-watten.com/watten-regeln/blind-watten)).
- **Bluffen** und das Bieten gehören zum Spiel; Deuten ist in Südtirol verboten
  ([watten-suedtirol.com](https://watten-suedtirol.com/watten-glossar/), [pagat.com](https://www.pagat.com/trumps/watten.html)).

Alles Weitere folgt aus den Regeln ([REGELN.md](REGELN.md)) und ist hier begründet.

**Wer was weiß.** Die Ansager sind **Vorhand und Geber – sie sitzen in verschiedenen Teams.** Jeder
Ansager weiß also Schlag und Trumpf, sein Partner nicht. In jedem Team gibt es genau einen
Wissenden und einen Blinden. Der Blinde darf jede Karte legen; nur die Wissenden müssen zugeben.

## Der Katalog

### Ansage

- **`ansage-schlag-meiste`** – _Schlag ist der Rang, von dem man am meisten hat._ Jede Karte des
  Schlags ist ein Rechter oder weiterer Schlag und schlägt alle gewöhnlichen Trümpfe. Bei
  Gleichstand der Rang, dessen Karten in langen Farben stecken (eine davon könnte der Rechte werden)
  und der höher ist (weniger Gefahr durch den Guaten darüber). Die **Weli** zählt doppelt: Als
  Schlag ist sie sicher der Rechte.
- **`ansage-trumpf-rechter`** – _Trumpf ist die Farbe, in der man selbst den Rechten hält._ Der
  Trumpf-Ansager kennt den Schlag. Hält er eine Karte des Schlags, macht er ihre Farbe zum Trumpf:
  So hat er den Rechten und nicht der Gegner. Sonst die Farbe, in der er den Guaten hält; sonst die
  längste und stärkste Farbe.
- **`ansage-schoenere`** – _Schönere nur mit ganz schwachem Blatt verlangen._ Sie mischt beide
  Ansager neu; der Gegner stimmt nur zu, wenn sein Blatt auch schwach ist. Ein Blatt ist schwach,
  wenn kein Rang doppelt vorkommt und keine hohe Karte (Ass, König) da ist.
- **`ansage-schlagtausch`** – _Schlagtausch annehmen, wenn man selbst einen Rang doppelt hat._ Dann
  kann man selbst einen guten Schlag ansagen. Anbieten tut „Normal“ ihn nie.

### Bieten

- **`bieten-halten-schwelle`** – _Halten, wenn die Gewinnchance über 1 / (2 · neuer Wert) liegt._
  Wer geht, gibt den alten Wert ab; wer hält, gewinnt oder verliert den neuen. Bei einem Gebot von
  2 auf 3 lohnt das Halten schon ab etwa einer Chance von 1 : 5 – gehen nur, wenn die Runde
  praktisch verloren ist (etwa 0 : 2 Stiche ohne sicheren Stecher).
- **`bieten-vier`** – _Die Vier halten, wenn die Chance über (Wert − Ablehnung) / (2 · Wert) liegt._
  Mit den Standardwerten (Vier, Ablehnung 2) ab einer Chance von 1 : 4.
- **`bieten-sicher`** – _Bieten, wenn die Runde fast sicher gewonnen ist._ Dann bringt jeder Punkt
  mehr; der Gegner geht oder zahlt drauf. Fast sicher heißt: Chance ab 80 %, etwa zwei eigene
  Stiche und ein sicherer Stecher in der Hand.

**Gewinnchance.** Aus dem Stichstand und den sicheren Stechern in der eigenen Hand: Jeder eigene
Stich mehr als der Gegner hebt die Chance, jeder sichere Stecher (eine Karte, die keine noch nicht
gesehene Karte mehr schlägt) zählt fast wie ein Stich. Blinde kennen keine sicheren Stecher und
schätzen nur nach dem Stichstand und ihren Assen.

### Kartenspiel des Wissenden

- **`karte-partner-vorn`** – _Liegt der Partner vorn, die schwächste Karte legen._ Stärke spart man
  für einen Stich, den man sonst verlöre.
- **`karte-billig-stechen`** – _Wenn man stechen kann, mit der schwächsten Karte, die sticht._ Liegt
  man nicht als Letzter, nur mit einer Karte, die keine ungesehene Karte schlägt, oder wenn der
  Stich die Runde entscheidet.
- **`karte-abwerfen`** – _Kann man nicht stechen, die schwächste Karte abwerfen._
- **`karte-heimholen`** – _Mit zwei Stichen den sicheren Stecher ausspielen._ Er holt den dritten.
- **`karte-trumpf-ziehen`** – _Mit Guatem oder Rechtem Trumpf ausspielen._ Wird Trumpf
  ausgespielt, muss der wissende Gegner zugeben und verliert seine Trümpfe; die Blinden legen
  ohnehin, was sie wollen.
- **`karte-partnerstich`** – _Im zweiten Stich dem blinden Partner den Vortritt lassen._ Ist der
  Partner noch nicht dran gewesen und der Stich nicht entscheidend, legt der Wissende als
  Ausspieler eine schwache Karte; der Blinde hat aus dem offenen ersten Stich gelernt.

### Kartenspiel des Blinden

- **`blind-partner-gelegt`** – _Hat der wissende Partner schon gelegt, klein bleiben._ Er weiß, ob
  sein Stich steht.
- **`blind-hoch`** – _Sonst die höchste Karte legen._ Ohne Wissen ist eine hohe Karte (Ass, König)
  die beste Wette; Karten des Rangs, der im offenen ersten Stich gewonnen hat, sind vermutlich
  Schläge und damit stärker.

## Grenzen

- Der Bot merkt sich nur, was er selbst sieht: den laufenden, den letzten und den offenen ersten
  Stich. Was dazwischen fiel, kennt er nicht ganz, und seine „sicheren Stecher“ sind deshalb
  vorsichtig gezählt.
- Er blufft nicht und deutet nicht. Bluff und gewichtete Verteilungen sind Sache von „Stark“ (W11).
