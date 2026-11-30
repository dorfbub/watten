import type { Card, HandView, PlayerAction, Seat, TableView } from '@schafkopf/core';
import type { AbsentSeatInfo } from '@schafkopf/net';
import { useCallback, useState } from 'react';
import { TABLE_TEXT } from '../../i18n/de';
import { CardThemeContext, cardTheme } from '../cardTheme';
import { Button, CardView, Dialog } from '../kit';
import { AnsageDialog, QuestionBar } from './Ansage';
import { EveningDialog } from './EveningDialog';
import { seatInfo } from './layout';
import { OwnSeat } from './OwnSeat';
import { ResultDialog } from './ResultDialog';
import { type AbsentActions, Seats } from './Seats';
import { RulesDialog } from './RulesDialog';
import { TableBar } from './TableBar';
import { OpenFirstTrick, TrickArea } from './TrickArea';
import { TutorCorner } from './Tutor';
import { useTrickDisplay } from './useTrickDisplay';

export interface TableBoardProps {
  view: TableView;
  /** Jede Aktion aus `legalActions` (Ansage, Antwort, Bieten, Karte). */
  onAct: (action: PlayerAction) => void;
  /** Nur der Gastgeber gibt die nächste Runde. */
  onNext: (() => void) | null;
  onLeave: () => void;
  /** Getrennte Mitspieler (N3). */
  absent?: AbsentSeatInfo[];
  /** Nur der Gastgeber: Bot sofort übernehmen lassen bzw. Spieler dauerhaft ersetzen. */
  onStandInNow?: ((seat: Seat) => void) | null;
  onReplaceWithBot?: ((seat: Seat) => void) | null;
}

/**
 * Abhebekarte bzw. oberste Karte des Stapels: nur wer sie sehen darf (Abheber; Geber mit
 * `dealerSeesStock`), nur während der Ansage. Sie dreht sich beim Erscheinen um.
 */
function StockPeek({ hand }: { hand: HandView }) {
  if (hand.phase !== 'ansage') return null;
  const shown: [string, Card][] = [];
  if (hand.cutCard) shown.push([TABLE_TEXT.cutCard, hand.cutCard]);
  if (hand.stockTop) shown.push([TABLE_TEXT.stockTop, hand.stockTop]);
  if (shown.length === 0) return null;
  return (
    <aside className="abheben" aria-label={TABLE_TEXT.cutCard} title={TABLE_TEXT.cutCardHint}>
      {shown.map(([label, card]) => (
        <figure key={label} className="abheben__karte">
          <CardView card={card} />
          <figcaption>{label}</figcaption>
        </figure>
      ))}
    </aside>
  );
}

/**
 * Der Spieltisch: Leiste, Filz mit den Plätzen der anderen und dem Stich, darunter der eigene
 * Platz mit der Hand. Arbeitet nur auf der `TableView`; Aktionen gehen über `onAct`.
 */
export function TableBoard({
  view,
  onAct,
  onNext,
  onLeave,
  absent = [],
  onStandInNow = null,
  onReplaceWithBot = null,
}: TableBoardProps) {
  const hand = view.hand!;
  const seats = seatInfo(view);
  const shown = useTrickDisplay(hand, view.handNo);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [evening, setEvening] = useState<'show' | 'leave' | null>(null);
  const closeEvening = useCallback(() => setEvening(null), []);
  const closeRules = useCallback(() => setRulesOpen(false), []);
  const [removing, setRemoving] = useState<Seat | null>(null);
  const hostActions: AbsentActions | null =
    onStandInNow && onReplaceWithBot
      ? { standInNow: onStandInNow, askRemove: (seat) => setRemoving(seat) }
      : null;
  // Kommt der Spieler zurück, während die Rückfrage offen ist, erübrigt sie sich.
  const removingSeat =
    removing !== null && absent.some((a) => a.seat === removing) ? removing : null;

  const ansageMine = hand.legalActions.some((a) => a.type === 'schlag' || a.type === 'trumpf');
  const showResult = hand.phase === 'finished' && shown.completed === null && evening === null;
  // Der offene erste Stich liegt erst am Rand, wenn er aus der Mitte geräumt ist.
  const firstTrick = shown.completed === null ? hand.openFirstTrick : null;

  const play = (card: Card) => {
    shown.release();
    onAct({ type: 'play', card });
  };

  const theme = cardTheme(view.rules.cardSet);
  return (
    <CardThemeContext value={theme}>
      <main className={`tisch tisch--${hand.phase}`} data-kartenbild={theme.id}>
        <TableBar
          view={view}
          hand={hand}
          seats={seats}
          rulesOpen={rulesOpen}
          onRules={() => setRulesOpen((open) => !open)}
          onEvening={() => setEvening((open) => (open === 'show' ? null : 'show'))}
          // Mit gespielten Runden erst die Strichliste zeigen.
          onLeave={() => (view.history.length > 0 ? setEvening('leave') : onLeave())}
        />
        <div className="tisch__raum">
          <div className="tisch__platte" aria-hidden="true" />
          <Seats view={view} hand={hand} seats={seats} absent={absent} hostActions={hostActions} />
          <TrickArea
            trick={shown.trick}
            completed={shown.completed}
            sweeping={shown.sweeping}
            seats={seats}
          />
          {firstTrick && <OpenFirstTrick trick={firstTrick} seats={seats} />}
          <StockPeek hand={hand} />
          {/* Trainer (nur allein gegen Bots): liegt über dem Filz und verschiebt nichts. */}
          <TutorCorner hand={hand} seats={seats} settled={shown.completed === null} />
          {hand.phase === 'ansage' && ansageMine && !hand.question && (
            <AnsageDialog
              key={`${view.handNo}-${hand.ansage.step}-${hand.ansage.swapped}`}
              view={view}
              hand={hand}
              seats={seats}
              onAct={onAct}
            />
          )}
          {hand.question && hand.phase !== 'finished' && (
            <QuestionBar
              key={`${view.handNo}-${hand.bidding.history.length}-${hand.question.kind}`}
              view={view}
              hand={hand}
              seats={seats}
              onAct={onAct}
            />
          )}
          {showResult && <ResultDialog view={view} hand={hand} seats={seats} onNext={onNext} />}
          {evening !== null && (
            <EveningDialog
              view={view}
              seats={seats}
              leaving={evening === 'leave'}
              onClose={closeEvening}
              onLeave={onLeave}
            />
          )}
          {rulesOpen && <RulesDialog rules={view.rules} onClose={closeRules} />}
          {removingSeat !== null && onReplaceWithBot && (
            <Dialog
              title={TABLE_TEXT.absentRemoveTitle(seats.nameOf(removingSeat))}
              hint={TABLE_TEXT.absentRemoveHint(seats.nameOf(removingSeat))}
              actions={
                <>
                  <Button variant="secondary" onClick={() => setRemoving(null)}>
                    {TABLE_TEXT.absentRemoveCancel}
                  </Button>
                  <Button
                    onClick={() => {
                      onReplaceWithBot(removingSeat);
                      setRemoving(null);
                    }}
                  >
                    {TABLE_TEXT.absentRemoveConfirm}
                  </Button>
                </>
              }
            />
          )}
        </div>
        <OwnSeat
          view={view}
          hand={hand}
          seats={seats}
          onPlay={play}
          onBieten={() => onAct({ type: 'bieten' })}
        />
      </main>
    </CardThemeContext>
  );
}
