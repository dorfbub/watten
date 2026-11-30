/**
 * Alle Texte der Oberfläche an einer Stelle. Weitere Sprachen (oder Bairisch)
 * lassen sich später als zweite Datei mit denselben Schlüsseln ergänzen.
 *
 * Seit W7 Watten. Die Texte des Schafkopf-Tisches und des Trainers liegen eingefroren in
 * `schafkopf.ts` (abgeklemmt bis W8 bzw. W16).
 */

import type {
  BotStrength,
  HandResult,
  QuestionView,
  Rank,
  Schlag,
  Suit,
  TargetScore,
  Trumpf,
  Variant,
} from '@schafkopf/core';
import type { HostErrorCode } from '@schafkopf/net';

export const SUIT_NAME: Record<Suit, string> = {
  eichel: 'Eichel',
  gras: 'Gras',
  herz: 'Herz',
  schellen: 'Schellen',
};

export const RANK_NAME: Record<Rank, string> = {
  A: 'Ass',
  K: 'König',
  O: 'Ober',
  U: 'Unter',
  '10': 'Zehner',
  '9': 'Neuner',
  '8': 'Achter',
  '7': 'Siebener',
  '6': 'Sechser',
};

/** Die Weli (Schellen-6) heißt nur Weli. */
export const WELI_NAME = 'Weli';

/** „Nichts“ als Schlag bzw. Trumpf (W6). */
export const NICHTS_NAME = 'nichts';

/** Name eines Schlags in der Ansage: „Ober“, „Weli“, „nichts“. */
export function schlagName(rank: Schlag): string {
  return rank === 'nichts' ? NICHTS_NAME : rank === '6' ? WELI_NAME : RANK_NAME[rank];
}

/** Name eines Trumpfs: „Herz“, „nichts“. */
export function trumpfName(trumpf: Trumpf): string {
  return trumpf === 'nichts' ? NICHTS_NAME : SUIT_NAME[trumpf];
}

export const ERROR_TEXT: Record<HostErrorCode, string> = {
  version_mismatch: 'Deine Version passt nicht zum Tisch. Bitte die Seite neu laden.',
  not_seated: 'Du sitzt nicht am Tisch und schaust nur zu.',
  bad_message: 'Das hat der Tisch nicht verstanden.',
  wrong_phase: 'Das geht gerade nicht.',
  not_your_turn: 'Du bist nicht an der Reihe.',
  illegal_card: 'Diese Karte darfst du nicht spielen.',
  illegal_schlag: 'Diesen Schlag kannst du nicht ansagen.',
  illegal_trumpf: 'Diesen Trumpf kannst du nicht ansagen.',
  illegal_bid: 'Bieten geht jetzt nicht.',
  question_open: 'Erst muss die offene Frage beantwortet werden.',
  no_question: 'Es ist gerade nichts gefragt.',
  not_asked: 'Die Frage geht nicht an dich.',
  not_allowed: 'Das ist hier nicht erlaubt.',
  no_hand: 'Es läuft gerade keine Runde.',
  seat_taken: 'Dieser Platz ist schon besetzt.',
  not_admitted: 'Der Gastgeber hat dich noch nicht an den Tisch gelassen.',
};

/** Verbindungsstatus für Gäste (Paket N1, gestaltet in D4). */
export const CONNECT_TEXT = {
  searching: 'Suche Tisch …',
  searchingHint:
    'Der Tisch wird direkt beim Gastgeber gesucht. Das dauert meist nur ein paar Sekunden; der Gastgeber muss die Seite geöffnet haben.',
  failed: 'Tisch nicht gefunden',
  failedHint:
    'Ist der Tisch-Code richtig und hat der Gastgeber die Seite noch offen? In manchen Firmen- oder Hotelnetzen klappen direkte Verbindungen nicht.',
  retry: 'Erneut versuchen',
  cancel: 'Abbrechen',
  lost: 'Verbindung zum Gastgeber verloren – suche Tisch …',
  lostFailed: 'Gastgeber nicht mehr erreichbar.',
  /** Beitritt muss bestätigt werden (N6). */
  waiting: (host: string) => (host ? `Warte auf Zusage von ${host} …` : 'Warte auf Zusage …'),
  waitingHint:
    'Der Tisch ist gefunden. Der Gastgeber lässt neue Mitspieler erst nach einem Klick an den Tisch.',
  rejected: 'Nicht zugelassen',
  rejectedHint: 'Der Gastgeber hat deine Anfrage abgewiesen.',
  back: 'Zurück zum Start',
};

/** Beitrittsanfragen beim Gastgeber (N6). */
export const JOIN_TEXT = {
  region: 'Beitrittsanfragen',
  request: (name: string) => `${name} möchte an den Tisch.`,
  admit: 'Zulassen',
  admitLabel: (name: string) => `${name} an den Tisch lassen`,
  reject: 'Abweisen',
  rejectLabel: (name: string) => `${name} abweisen`,
};

/** Offener Tisch nach dem Neuladen des Gastgebers (Paket N2). */
export const RESUME_TEXT = {
  title: 'Dein Tisch ist noch offen',
  online: (room: string) => `Dein Tisch ${room} läuft noch.`,
  local: 'Dein Tisch gegen die Bots läuft noch.',
  progress: (handNo: number, minutes: number) =>
    handNo === 0
      ? `Noch in der Lobby, zuletzt vor ${minutes} min.`
      : `${handNo}. Runde, zuletzt vor ${minutes} min. Spielstand und Karten bleiben erhalten.`,
  resume: 'Tisch fortsetzen',
  discard: 'Verwerfen',
};

/** Startbildschirm (D4). */
export const START_TEXT = {
  brand: 'Watten',
  tagline: 'Südtiroler Watten zu viert, ohne Anmeldung, direkt im Browser. Im Aufbau.',
  name: 'Dein Name',
  namePlaceholder: 'z. B. Lukas',
  nameHint: 'So sehen dich die anderen am Tisch.',
  nameMissing: 'Bitte gib zuerst deinen Namen ein.',
  playFriends: 'Mit Freunden spielen',
  playFriendsHint: 'Du bekommst einen Link zum Einladen.',
  playBots: 'Allein gegen Bots',
  hostHint: 'Dein Gerät mischt und gibt. Freie Plätze übernehmen Bots.',
  joinTitle: 'Einladung bekommen?',
  joinCode: 'Tisch-Code',
  joinPlaceholder: 'z. B. k7mq-x2pd-hn',
  joinCodeInvalid:
    'Dieser Tisch-Code stimmt nicht. Ein Code hat 10 Zeichen, zum Beispiel k7mq-x2pd-hn.',
  inviteOutdated:
    'Dieser Einladungslink ist veraltet oder unvollständig. Tisch-Codes sind seit Kurzem länger – bitte den Gastgeber um einen neuen Link.',
  join: 'Beitreten',
  inviteTitle: 'Du bist eingeladen',
  inviteTo: 'an Tisch',
  inviteHint: 'Gib deinen Namen ein und setz dich dazu.',
  inviteOwn: 'Lieber selbst einen Tisch eröffnen',
};

/** Kurze Hinweise unten am Rand (Fehler des Gastgebers, D4). */
export const NOTICE_TEXT = {
  close: 'Hinweis schließen',
};

/** Hinweis auf eine neue Version der App (U5). */
export const UPDATE_TEXT = {
  message: 'Neue Version verfügbar.',
  reload: 'Neu laden',
};

/** Texte der Grundbausteine (src/ui/kit). */
export const UI_TEXT = {
  seatTurn: 'am Zug',
  seatDealer: 'Geber',
  seatDealerShort: 'G',
  seatDisconnected: 'getrennt',
  seatStandIn: 'Bot vertritt',
};

export const LOBBY_TEXT = {
  title: (room: string) => `Tisch ${room}`,
  titleLocal: 'Tisch gegen die Bots',
  leave: 'Tisch verlassen',
  invite: 'Freunde einladen',
  inviteCode: 'Tisch-Code',
  inviteHint: 'Schick den Link an deine Mitspieler oder sag ihnen den Code.',
  inviteLink: 'Einladungslink',
  copy: 'Link kopieren',
  copied: 'Kopiert',
  copyFailed: 'Kopieren ging nicht – markier den Link und kopier ihn selbst.',
  seats: 'Plätze am Tisch',
  seatLabel: (seat: number) => `Platz ${seat + 1}`,
  free: 'frei',
  you: 'du',
  sitHere: 'Hier sitzen',
  sitHereLabel: (seat: number) => `Platz ${seat + 1} ist frei – hier sitzen`,
  freeCount: (n: number) =>
    n === 0 ? 'Alle Plätze besetzt' : n === 1 ? 'Noch 1 Platz frei' : `Noch ${n} Plätze frei`,
  botsFill: (n: number) =>
    n === 1 ? 'Den freien Platz übernimmt ein Bot.' : `Die ${n} freien Plätze übernehmen Bots.`,
  start: 'Partie starten',
  watch: 'Nur zuschauen',
  watchers: 'Zuschauer',
  watching: 'Du schaust zu. Such dir einen freien Platz, wenn du mitspielen willst.',
  noFreeSeat: 'Alle Plätze sind besetzt.',
  rename: 'Dein Name',
  renameButton: 'Ändern',
  moveCw: (name: string) => `${name} einen Platz im Uhrzeigersinn weiter`,
  moveCcw: (name: string) => `${name} einen Platz gegen den Uhrzeigersinn weiter`,
  unseat: (name: string) => `${name} vom Platz nehmen`,
  settings: 'Einstellungen',
  spectators: 'Zuschauer zulassen',
  spectatorsHint:
    'Hält den Tisch auch bei voller Besetzung und im laufenden Spiel für neue Zuschauer offen. Das kostet etwas mehr Verbindungsverkehr über die öffentlichen Relays.',
  spectatorsHintLocal: 'Nur bei einem Tisch mit Einladungslink möglich.',
  approval: 'Neue Mitspieler bestätigen',
  approvalHint:
    'Wer zum ersten Mal an den Tisch will, wartet auf deinen Klick. Wer schon da war, kommt ohne Rückfrage zurück.',
  guestWaits: 'Der Gastgeber startet die Partie.',
} as const;

/** Tischregeln (K2): Einstellungen in der Lobby und Regelübersicht am Tisch. */
/** Namen der Kartenbilder (U9) in der Lobby; die Sätze selbst stehen in `ui/cardTheme.tsx`. */
export const CARD_SET_NAME = {
  bayerisch: 'Bayerisch',
  salzburger: 'Salzburger',
};

export const RULES_TEXT = {
  title: 'Regeln',
  info: 'Regeln',
  close: 'Schließen',
  variant: 'Spielart',
  variantName: {
    suedtirol: 'Südtiroler Watten',
    bayerisch: 'Bayerisches Watten',
  } satisfies Record<Variant, string>,
  variantLater: 'Bayerisches Watten folgt.',
  blind: 'Blind angesagt',
  blindHint: 'Schlag und Trumpf kennen nur die beiden Ansager.',
  open: 'Offen angesagt',
  targetScore: 'Spielziel',
  targetScoreName: (n: TargetScore) => `auf ${n} Punkte`,
  targetScoreHint: 'Wer zuerst so viele Punkte hat, gewinnt die Partie.',
  botStrength: 'Spielstärke der Bots',
  botStrengthName: {
    anfaenger: 'Anfänger',
    normal: 'Normal',
    stark: 'Stark',
  } satisfies Record<BotStrength, string>,
  botStrengthHint: {
    anfaenger: 'Spielt zufällig, was erlaubt ist – gut zum Kennenlernen.',
    normal:
      'Spielt nach Faustregeln: sagt an, was er hat, sticht billig, bietet mit sicherer Runde.',
    stark:
      'Rechnet vor jedem Zug mögliche Kartenverteilungen durch und bietet nach der Gewinnchance.',
  } satisfies Record<BotStrength, string>,
  cardSet: 'Kartenbild',
  cardSetHint: 'Gilt für alle am Tisch. Zum Watten braucht es ein Blatt mit Weli.',
  cardSetDraft: (own: number, total: number) =>
    `Entwurf: ${own} von ${total} Karten im neuen Bild, die übrigen bayerisch.`,
  cardSetPreview: (name: string) => `Vorschau ${name}: Herz-Ober, Eichel-Ass, Rücken`,
  guestHint: 'So wird an diesem Tisch gespielt. Der Gastgeber kann das vor dem Start ändern.',
  // Südtiroler Optionen (W6, REGELN 6)
  suedtirolTitle: 'Südtiroler Regeln',
  ansageGroup: 'Ansage',
  bietenGroup: 'Bieten',
  rangGroup: 'Guate und Weli',
  gestrichenGroup: 'Gestrichen',
  options: {
    schoenere: ['Schönere', 'Ein Ansager darf neue Karten für beide Ansager verlangen.'],
    schlagtausch: ['Schlagtausch', 'Die Vorhand darf den Geber den Schlag ansagen lassen.'],
    dealerSeesStock: [
      'Geber sieht den Stapel',
      'Der Geber sieht oberste und unterste Karte des Reststapels.',
    ],
    allowNichts: [
      '„Nichts“ ansagen',
      'Kein Schlag oder kein Trumpf – folgt, sobald die Regel geklärt ist.',
    ],
    ersterStichOffen: [
      'Erster Stich bleibt offen',
      'Bis der zweite Stich fertig ist, darf jeder nachsehen.',
    ],
    bidOnlyOnTurn: [
      'Bieten nur, wenn das eigene Team dran ist',
      'Sonst darf jederzeit geboten werden.',
    ],
    zugebenAufGuaten: [
      'Guate zwingt zum Zugeben',
      'Wird der Guate ausgespielt, müssen die Wissenden Trumpf geben.',
    ],
    weliAlwaysTrump: [
      'Weli ist immer Trumpf',
      'Die Weli zählt als kleinster Trumpf statt als kleinste Schellen.',
    ],
    weliGuate: ['Guate bei Schlag Weli', 'Bei Schlag Weli ist die Trumpf-Sieben der Guate.'],
  } as const,
  guateZuSchellenAss: 'Guate bei Schlag Ass, Trumpf Schellen',
  guateZuSchellenAssName: { sieben: 'Schellen-Sieben', weli: 'Weli' } as const,
  gestrichenBid: 'Wenn ein Team gestrichen ist',
  gestrichenBidName: (v: 'aus' | 3 | 4) =>
    v === 'aus' ? 'nichts Besonderes' : `es gehen die ${v === 4 ? 'Vier' : 'Drei'}`,
  gestrichenMinLead: 'ab Vorsprung',
  gestrichenMinLeadHint: (n: number) =>
    n === 0
      ? 'immer, sobald genau ein Team gestrichen ist'
      : `erst, wenn das andere Team ${n} Punkte zurückliegt`,
  gestrichenDeclinePoints: 'Lehnt das gestrichene Team ab, bekommt das andere',
  pointsName: (n: number) => (n === 1 ? '1 Punkt' : `${n} Punkte`),
  invalidLead: 'Bitte eine ganze Zahl von 0 bis 14 eingeben.',
  yes: 'ja',
  no: 'nein',
} as const;

const TEAM_LETTER = ['A', 'B'] as const;

/** Name eines Teams: Plätze 1 und 3 sind Team A, Plätze 2 und 4 Team B. */
export const teamName = (team: number) => `Team ${TEAM_LETTER[team] ?? '?'}`;

/**
 * Prüftisch (W7): schlicht und vollständig, bis der Watten-Tisch (W8) kommt. Jede erlaubte Aktion
 * wird ein Knopf.
 */
export const PRUEF_TEXT = {
  region: 'Prüftisch',
  notice: 'Prüftisch – der richtige Watten-Tisch kommt bald.',
  leave: 'Tisch verlassen',
  rules: 'Regeln',
  score: 'Spielstand',
  scoreLine: (a: number, b: number, target: number) => `${a} : ${b} (auf ${target})`,
  gestrichen: 'gestrichen',
  match: (no: number) => `${no}. Partie`,
  hand: (no: number) => `${no}. Runde`,
  value: (n: number) => `Die Runde zählt ${n}`,
  seat: (seat: number) => `Platz ${seat + 1}`,
  you: 'du',
  dealer: 'Geber',
  turn: 'am Zug',
  team: teamName,
  teamOf: (seat: number) => teamName(seat % 2),
  cards: (n: number) => (n === 1 ? '1 Karte' : `${n} Karten`),
  tricks: (n: number) => (n === 1 ? '1 Stich' : `${n} Stiche`),
  yourHand: 'Deine Karten',
  handHidden: 'Deine Karten liegen noch verdeckt, bis die Ansage fertig ist.',
  ansage: 'Ansage',
  schlag: 'Schlag',
  trumpf: 'Trumpf',
  secret: 'geheim',
  notSaid: 'noch nicht angesagt',
  schlagSaid: 'Schlag ist angesagt',
  trumpfSaid: 'Trumpf ist angesagt',
  swapped: 'Schlag getauscht',
  waitsFor: (seats: string) => `Wartet auf ${seats}`,
  currentTrick: 'Im Stich',
  lastTrick: 'Letzter Stich',
  openFirstTrick: 'Erster Stich (offen)',
  emptyTrick: 'noch keine Karte',
  actions: 'Deine Möglichkeiten',
  noActions: 'Gerade ist nichts von dir gefragt.',
  sayschlag: (rank: Schlag) => `Schlag: ${schlagName(rank)}`,
  saytrumpf: (suit: Trumpf) => `Trumpf: ${trumpfName(suit)}`,
  schoenere: 'Schönere verlangen',
  schlagtausch: 'Schlagtausch anbieten',
  bieten: 'Bieten',
  maschine: 'Maschine',
  accept: 'Halten',
  decline: 'Gehen',
  raise: 'Halten und bieten',
  yes: 'Ja',
  no: 'Nein',
  question: (q: QuestionView, who: string) => {
    switch (q.kind) {
      case 'gebot':
        return `Gebot auf ${q.value} – ${who} hält oder geht`;
      case 'vier':
        return `Es gehen die ${q.value === 4 ? 'Vier' : 'Drei'} – ${who} hält oder lehnt ab`;
      case 'schoenere':
        return `Schönere verlangt – ${who} sagt ja oder nein`;
      case 'schlagtausch':
        return `Schlagtausch angeboten – ${who} sagt ja oder nein`;
      case 'behalten':
        return `${who} darf eine Karte behalten`;
    }
  },
  result: (r: HandResult) => {
    const how = {
      stiche: `mit ${r.tricks[r.winner]} Stichen`,
      gegangen: 'weil die anderen gegangen sind',
      vierAbgelehnt: 'weil die anderen abgelehnt haben',
      maschine: 'mit der Maschine',
    }[r.reason];
    return `${teamName(r.winner)} gewinnt ${r.points} ${r.points === 1 ? 'Punkt' : 'Punkte'} ${how}.`;
  },
  revealed: (schlag: Schlag, trumpf: Trumpf) =>
    `Schlag war ${schlagName(schlag)}, Trumpf ${trumpfName(trumpf)}.`,
  matchWon: (team: number, a: number, b: number) =>
    `${teamName(team)} gewinnt die Partie ${a} : ${b}.`,
  next: 'Nächste Runde',
  nextMatch: 'Neue Partie',
  waitHost: 'Der Gastgeber gibt die nächste Runde.',
  absent: (name: string) => `${name} ist getrennt`,
  standIn: 'Bot vertritt',
  standInNow: 'Bot sofort vertreten lassen',
  history: 'Partien des Abends',
  historyLine: (no: number, a: number, b: number, hands: number) =>
    `${no}. Partie: ${a} : ${b} in ${hands} Runden`,
};

/** Ein Wert mit „Punkt“ oder „Punkte“. */
const points = (n: number) => (n === 1 ? '1 Punkt' : `${n} Punkte`);

/** Der Watten-Tisch (W8), übernommen vom Schafkopf-Tisch. */
export const TABLE_TEXT = {
  brand: 'Watten',
  leave: 'Verlassen',
  close: 'Schließen',
  handNo: (n: number) => `Runde ${n}`,
  matchNo: (n: number) => `${n}. Partie`,
  seatFallback: (seat: number) => `Platz ${seat + 1}`,
  you: 'du',
  spectating: 'Du schaust zu',
  team: teamName,
  teamOf: (seat: number) => teamName(seat % 2),
  yourTeam: 'dein Team',
  tricks: (n: number) => (n === 1 ? '1 Stich' : `${n} Stiche`),
  trick: 'Stich',
  hand: 'Deine Karten',
  handHidden: 'Deine Karten, noch verdeckt',
  wonBy: (name: string) => `${name} sticht`,
  // Leiste
  phaseAnsage: 'Ansage',
  phaseTrick: (n: number) => `Stich ${n}`,
  phaseFinished: 'vorbei',
  value: (n: number) => `zählt ${n}`,
  ansageWait: (schlag: string, trumpf: string) =>
    `${schlag} sagt den Schlag an, ${trumpf} den Trumpf`,
  ansageSchlagBy: (name: string) => `${name} sagt den Schlag an`,
  ansageTrumpfBy: (name: string) => `${name} sagt den Trumpf an`,
  schlagTrumpf: (schlag: string, trumpf: string) => `Schlag ${schlag}, Trumpf ${trumpf}`,
  blindSecret: 'Schlag und Trumpf sind geheim',
  scoreShort: (a: number, b: number) => `${a} : ${b}`,
  gestrichen: 'gestrichen',
  // Eigener Platz
  yourTurnSchlag: 'Sag den Schlag an',
  yourTurnTrumpf: 'Sag den Trumpf an',
  yourTurnPlay: 'Du bist dran',
  yourTurnAsked: 'Du bist gefragt',
  bieten: 'Bieten',
  bietenLabel: (value: number) => `Bieten: die Runde zählt dann ${value}`,
  bietenHint: 'jederzeit',
  markRechter: 'Rechter',
  markGuate: 'Guate',
  markSchlag: 'Schlag',
  markAnsager: 'Ansager',
  cutCard: 'Abhebekarte',
  cutCardHint: 'Die unterste Karte – sie kommt nicht ins Spiel.',
  stockTop: 'Oben im Stapel',
  // Ansage-Dialog
  schlagTitle: 'Schlag ansagen',
  schlagHint: (partner: string) => `Nur ${partner} erfährt ihn.`,
  schlagHintOpen: 'Alle sehen den Schlag.',
  trumpfTitle: 'Trumpf ansagen',
  trumpfHint: (schlag: string) => `Der Schlag ist ${schlag}.`,
  schlagLegend: 'Schlag',
  trumpfLegend: 'Trumpf',
  schoenere: 'Schönere verlangen',
  schoenereHint: 'Ihr beide bekommt neue Karten, wenn der andere zustimmt.',
  schlagtausch: 'Schlagtausch anbieten',
  schlagtauschHint: 'Dann sagt der Geber den Schlag an und du den Trumpf.',
  nichts: 'Nichts',
  nichtsSchlagHint: 'Kein Schlag: kein Rechter, kein Guate, keine Schläge – nur Trümpfe stechen.',
  nichtsTrumpfHint: 'Kein Trumpf: kein Rechter, kein Guate – nur Schläge stechen, sonst die Farbe.',
  // Fragen
  questionGebot: (who: string, value: number) => `${who} bietet: die Runde zählt jetzt ${value}`,
  questionVier: (team: string, value: number) =>
    `Es gehen die ${value === 4 ? 'Vier' : 'Drei'} – ${team} ist gestrichen`,
  questionSchoenere: (who: string) => `${who} verlangt die Schönere`,
  questionSchlagtausch: (who: string) => `${who} bietet Schlagtausch an`,
  questionBehalten: 'Karte behalten?',
  waitingFor: (names: string) => `Wartet auf ${names}`,
  askedWith: (names: string) => `Gefragt sind du und ${names} – die erste Antwort gilt.`,
  hold: 'Halten',
  holdRaise: 'Halten und bieten',
  go: 'Gehen',
  declineVier: 'Ablehnen',
  yes: 'Ja',
  no: 'Nein',
  bidSaid: (value: number) => `bietet ${value}`,
  // Erster Stich
  firstTrickOpen: 'Erster Stich',
  firstTrickOpenHint: 'Bleibt liegen, bis der zweite Stich fertig ist.',
  // Ergebnis
  resultTitle: (team: string, n: number, mine: boolean) =>
    mine ? `Gewonnen: ${team} bekommt ${points(n)}` : `${team} bekommt ${points(n)}`,
  resultReason: {
    stiche: (tricks: number) => `mit ${tricks} Stichen`,
    gegangen: () => 'die anderen sind gegangen',
    vierAbgelehnt: () => 'die anderen haben abgelehnt',
    maschine: () => 'mit der Maschine',
  },
  revealed: (schlag: string, trumpf: string) => `Schlag war ${schlag}, Trumpf ${trumpf}.`,
  matchWon: (team: string, a: number, b: number) => `${team} gewinnt die Partie ${a} : ${b}!`,
  matchWonSchneider: 'Schneider – die anderen haben keinen Punkt.',
  nextHand: 'Nächste Runde',
  nextMatch: 'Neue Partie',
  hostDeals: 'Der Gastgeber gibt die nächste Runde.',
  historyTitle: 'So wurde gespielt',
  colTeam: 'Team',
  colTricks: 'Stiche',
  colScore: 'Stand',
  historyTrick: (n: number, leader: string, winner: string) =>
    `Stich ${n}: ${leader} spielt aus, ${winner} sticht`,
  // Strichliste
  evening: 'Strichliste',
  eveningTitle: 'Strichliste',
  eveningEmpty: 'Noch keine Runde gespielt.',
  eveningTableLabel: 'Alle Runden der Partie',
  colNo: 'Nr.',
  colHow: 'Wie',
  matchesTitle: 'Partien des Abends',
  matchLine: (no: number, a: number, b: number, winner: string, hands: number) =>
    `${no}. Partie: ${a} : ${b} für ${winner}, ${hands} Runden`,
  howStiche: (value: number) => `um ${value}`,
  howGegangen: (value: number) => `gegangen bei ${value}`,
  howVier: 'Vier abgelehnt',
  leaveTitle: 'Tisch verlassen?',
  leaveBack: 'Zurück zum Tisch',
  leaveConfirm: 'Tisch verlassen',
  // Getrennte Mitspieler
  absentCountdown: (seconds: number) => `getrennt · Bot in ${seconds} s`,
  absentStandInNow: 'Bot übernehmen lassen',
  absentStandInNowLabel: (name: string) => `Für ${name} sofort einen Bot spielen lassen`,
  absentRemove: 'Vom Platz nehmen',
  absentRemoveLabel: (name: string) => `${name} dauerhaft vom Platz nehmen`,
  absentRemoveTitle: (name: string) => `${name} vom Platz nehmen?`,
  absentRemoveHint: (name: string) =>
    `Ein Bot spielt dann dauerhaft auf diesem Platz weiter. Kommt ${name} zurück, bleibt nur das Zuschauen.`,
  absentRemoveConfirm: 'Vom Platz nehmen',
  absentRemoveCancel: 'Abbrechen',
};
