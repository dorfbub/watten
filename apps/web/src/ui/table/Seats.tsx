import { type HandView, type Seat, type TableView, forehand, teamOf } from '@schafkopf/core';
import type { AbsentSeatInfo } from '@schafkopf/net';
import { useEffect, useState } from 'react';
import { TABLE_TEXT } from '../../i18n/de';
import { Button, CardBack, PlayerSeat } from '../kit';
import type { SeatInfo } from './layout';

/** Gastgeber-Befehle für getrennte Mitspieler; fehlt bei Gästen. */
export interface AbsentActions {
  standInNow: (seat: Seat) => void;
  /** Fragt nach, bevor ein Spieler dauerhaft vom Platz genommen wird. */
  askRemove: (seat: Seat) => void;
}

/** Höchstens so viele verdeckte Karten am Platz zeigen. */
const MAX_BACKS = 5;

interface SeatProps {
  view: TableView;
  hand: HandView;
  seats: SeatInfo;
  absent: AbsentSeatInfo[];
  hostActions: AbsentActions | null;
}

/** Aktuelle Uhrzeit, sekündlich erneuert, solange `active` gilt (für Restzeiten). */
function useNow(active: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [active]);
  return now;
}

/** Sekunden bis zur Vertretung, aufgerundet, nie negativ. */
function secondsLeft(info: AbsentSeatInfo, now: number): number {
  return Math.max(0, Math.ceil(((info.standInAt ?? now) - now) / 1000));
}

/** Team und gewonnene Stiche eines Sitzes, z. B. „Team B · 1 Stich“ (Stiche zählen fürs Team). */
export function SeatStats({ hand, seat }: { hand: HandView; seat: Seat }) {
  const team = teamOf(seat);
  return (
    <>
      <span>{TABLE_TEXT.team(team)}</span>
      <span>{TABLE_TEXT.tricks(hand.tricksWon[team])}</span>
    </>
  );
}

/** Die beiden Ansager einer Runde: Vorhand und Geber; nach dem Schlagtausch umgekehrt. */
export function ansagerOf(hand: HandView): { schlag: Seat; trumpf: Seat } {
  const vorhand = forehand(hand);
  return hand.ansage.swapped
    ? { schlag: hand.dealer, trumpf: vorhand }
    : { schlag: vorhand, trumpf: hand.dealer };
}

/** Wer gerade handeln muss: die Gefragten oder wer am Zug ist. */
export function pendingOf(hand: HandView): Seat[] {
  if (hand.phase === 'finished') return [];
  return hand.question ? hand.question.to : [hand.turn];
}

/** Sprechblase am Platz: offenes Gebot bzw. Rückfrage dieses Sitzes. */
export function seatBubble(hand: HandView, seat: Seat): string | null {
  const q = hand.question;
  if (q?.kind === 'gebot' && q.from === seat) return TABLE_TEXT.bidSaid(q.value);
  if (q?.kind === 'schoenere' && q.from === seat) return TABLE_TEXT.schoenere;
  if (q?.kind === 'schlagtausch' && q.from === seat) return TABLE_TEXT.schlagtausch;
  return null;
}

/** Marke „Ansager“ während der Ansage. */
export function AnsagerMark({ hand, seat }: { hand: HandView; seat: Seat }) {
  if (hand.phase !== 'ansage') return null;
  const { schlag, trumpf } = ansagerOf(hand);
  if (seat !== schlag && seat !== trumpf) return null;
  return <span className="marke marke--paper">{TABLE_TEXT.markAnsager}</span>;
}

/** Die Plätze der anderen am Tisch (für Zuschauer alle vier). */
export function Seats({ view, hand, seats, absent, hostActions }: SeatProps) {
  const now = useNow(absent.some((a) => a.standInAt !== null));
  return (
    <>
      {view.seats.map((player, seat) => {
        if (seat === view.you) return null;
        const turn = pendingOf(hand).includes(seat);
        const bubble = seatBubble(hand, seat);
        const size = hand.handSizes[seat]!;
        const away = absent.find((a) => a.seat === seat);
        const name = seats.nameOf(seat);
        return (
          <PlayerSeat
            key={seat}
            className={`tisch-platz tisch-platz--${seats.position(seat)}`}
            name={name}
            info={<SeatStats hand={hand} seat={seat} />}
            turn={turn}
            dealer={seat === hand.dealer}
            disconnected={player !== null && !player.connected}
            standIn={away?.standIn}
            disconnectedLabel={
              away && !away.standIn ? TABLE_TEXT.absentCountdown(secondsLeft(away, now)) : undefined
            }
            actions={
              away &&
              hostActions && (
                <>
                  {!away.standIn && (
                    <Button
                      variant="secondary"
                      size="small"
                      aria-label={TABLE_TEXT.absentStandInNowLabel(name)}
                      onClick={() => hostActions.standInNow(seat)}
                    >
                      {TABLE_TEXT.absentStandInNow}
                    </Button>
                  )}
                  <Button
                    variant="secondary"
                    size="small"
                    aria-label={TABLE_TEXT.absentRemoveLabel(name)}
                    onClick={() => hostActions.askRemove(seat)}
                  >
                    {TABLE_TEXT.absentRemove}
                  </Button>
                </>
              )
            }
            party={view.you !== null && teamOf(seat) === teamOf(view.you)}
            marks={<AnsagerMark hand={hand} seat={seat} />}
            bubble={bubble}
            cards={
              size > 0 &&
              Array.from({ length: Math.min(size, MAX_BACKS) }, (_, i) => <CardBack key={i} />)
            }
          />
        );
      })}
    </>
  );
}
