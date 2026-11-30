/**
 * Speicherstand des Hosts: alles, was `HostSession` braucht, um nach einem
 * Neuladen des Gastgebers weiterzumachen. Enthält den vollen Tischzustand samt
 * aller Hände – bleibt deshalb auf dem Gerät des Gastgebers und wird nie
 * verschickt (siehe `docs/ARCHITEKTUR.md`, „Tisch übersteht Neuladen“).
 *
 * Gelesen wird ein Speicherstand nur über `parseHostSnapshot`: Er kann
 * beschädigt sein oder von einer älteren Version der App stammen. Was nicht
 * eindeutig passt, wird verworfen – lieber ein neuer Tisch als ein kaputter.
 */

import {
  type HandLog,
  SEATS,
  type Seat,
  type TableState,
  handViewFor,
  isPlausibleTable,
  replay,
  tableViewFor,
} from '@schafkopf/core';

/** Erhöhen, sobald sich `HostSnapshot`, `TableState`, `HandState` oder `RuleSet` ändern. */
/** 2: zweistufige Ansage (K1) hat `HandState` verändert. */
/** 3: Lobby-Funktionen (N4): `watching`, `spectatorsWelcome`. */
/** 4: Tischregeln erweitert (K2): `RuleSet.laufende`, `sie`, `davonlaufen`. */
/** 5: Spielprotokoll (K7): `TableState.logs`, `history`. */
/**
 * 6: Umbau für Sonderspiele (K3a): `TableState.pot`, `HandState.carry`, `HandLog.carry`,
 * `HandResult` in Stufen.
 */
/** 7: Ramsch (K3b): `RuleSet.allPassed` einstellbar, `tariff.ramsch`, `ramsch`. */
/** 8: Stock (K3c): `tariff.stock`; `TableState.pot` kann jetzt gefüllt sein. */
/** 9: Muss (K3d): `Auction.forced` in `HandState`. */
/** 10: Kontra und Re (K4): `RuleSet.kontra`, `HandState.doubling`. */
/**
 * 11: Hochzeit (K5): `HandState.prelude`, Phase `prelude`, `Auction.yielded`/`failed`,
 * `RuleSet.laufende.hochzeit`.
 */
/** 12: Eisenbahner (H1): `RuleSet.laufende.eisenbahner`. */
/** 13: Arabische Hochzeit (H3): `RuleSet.laufende.arabischeHochzeit`. */
/** 14: Hawaii-Habicht (H2): `Contract.suit2`, `RuleSet.laufende.hawaii`. */
/** 15: Kurze Karte und Dreier (K6): `RuleSet.players`/`deck` einstellbar, Tische mit drei Plätzen. */
/** 16: Spielstärken (B2): `RuleSet.botStrength`. */
/** 17: Neue Mitspieler bestätigen (N6): `requireApproval`, `known`. */
/** 18: Mehrere Kartensets (U9): `RuleSet.cardSet`. */
/**
 * 19: Watten (W7): `TableState` mit Partie (`match`, `matches`) statt Kontoständen, Watten-
 * `HandState` und -`RuleSet`. Die Form prüft der Kern (`isPlausibleTable`).
 */
export const HOST_SNAPSHOT_VERSION = 19;

export interface HostSnapshot {
  v: number;
  /** Raum-Code, unter dem die Gäste den Tisch wiederfinden; null bei einem lokalen Tisch. */
  roomId: string | null;
  table: TableState;
  /** Platz-Zuordnung `clientId` → Sitz. */
  seatByClient: [clientId: string, seat: Seat][];
  /** Plätze, die ein Bot spielt; die Bots selbst werden beim Laden neu erzeugt. */
  botSeats: Seat[];
  /** `clientId`s, die ausdrücklich zuschauen wollen (bekommen keinen Platz zugeteilt). */
  watching: string[];
  /** Tisch bleibt für Zuschauer offen. */
  spectatorsWelcome: boolean;
  /** Neue Mitspieler bestätigen (N6). */
  requireApproval: boolean;
  /** `clientId`s, die schon am Tisch waren und ohne Rückfrage zurückkommen (N6). */
  known: string[];
}

type Obj = Record<string, unknown>;

function isObj(value: unknown): value is Obj {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isInt(value: unknown, min: number, max = Number.MAX_SAFE_INTEGER): value is number {
  return Number.isInteger(value) && (value as number) >= min && (value as number) <= max;
}

/**
 * Prüft einen gelesenen Speicherstand. Gibt ihn typisiert zurück oder `null`,
 * wenn er beschädigt, unvollständig oder von einer anderen Version ist.
 */
export function parseHostSnapshot(raw: unknown): HostSnapshot | null {
  try {
    return check(raw);
  } catch {
    return null; // was beim Probelesen wirft, ist kein brauchbarer Stand
  }
}

function check(raw: unknown): HostSnapshot | null {
  if (!isObj(raw) || raw.v !== HOST_SNAPSHOT_VERSION) return null;
  const {
    roomId,
    table,
    seatByClient,
    botSeats,
    watching,
    spectatorsWelcome,
    requireApproval,
    known,
  } = raw;
  if (roomId !== null && (typeof roomId !== 'string' || !/^[a-z0-9]{1,32}$/.test(roomId))) {
    return null;
  }
  // Form und Widerspruchsfreiheit des Tisches prüft der Kern (Regeln, Sitze, Partie, Runde).
  if (!isPlausibleTable(table)) return null;
  if (!replaysToHand(table)) return null;
  const { seats } = table;
  const last = SEATS - 1;

  if (!Array.isArray(seatByClient)) return null;
  const clients = new Set<string>();
  for (const entry of seatByClient) {
    if (!Array.isArray(entry) || entry.length !== 2) return null;
    const [clientId, seat] = entry as unknown[];
    if (typeof clientId !== 'string' || clientId.length === 0 || clients.has(clientId)) return null;
    if (!isInt(seat, 0, last)) return null;
    const player = seats[seat];
    if (player && player.kind !== 'human') return null;
    clients.add(clientId);
  }

  if (!Array.isArray(botSeats)) return null;
  for (const seat of botSeats) {
    if (!isInt(seat, 0, last) || seats[seat]?.kind !== 'bot') return null;
  }
  if (seats.some((s, i) => s?.kind === 'bot' && !botSeats.includes(i))) {
    return null;
  }

  if (!Array.isArray(watching) || !watching.every((id) => typeof id === 'string')) return null;
  if (typeof spectatorsWelcome !== 'boolean') return null;
  if (typeof requireApproval !== 'boolean') return null;
  if (!Array.isArray(known) || !known.every((id) => typeof id === 'string' && id.length > 0)) {
    return null;
  }

  const snapshot = raw as unknown as HostSnapshot;
  // Probelesen: jede Sicht muss sich bauen lassen, sonst scheitert es erst mitten im Spiel.
  for (let seat = 0; seat < SEATS; seat++) {
    tableViewFor(snapshot.table, seat);
    if (snapshot.table.hand) handViewFor(snapshot.table.hand, seat);
  }
  return snapshot;
}

/** Das letzte Protokoll muss genau zur laufenden Runde führen – sonst ist der Stand widersprüchlich. */
function replaysToHand(table: TableState): boolean {
  if (table.hand === null) return true;
  const last: HandLog | undefined = table.logs.at(-1);
  if (!last || last.handNo !== table.handNo) return false;
  try {
    return JSON.stringify(replay(last)) === JSON.stringify(table.hand);
  } catch {
    return false;
  }
}
