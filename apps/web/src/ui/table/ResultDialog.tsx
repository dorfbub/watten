import { type HandView, type TableView, teamOf } from '@schafkopf/core';
import { TABLE_TEXT, schlagName, trumpfName } from '../../i18n/de';
import { Button, Dialog } from '../kit';
import { GameHistory } from './GameHistory';
import type { SeatInfo } from './layout';

interface Props {
  view: TableView;
  hand: HandView;
  seats: SeatInfo;
  onNext: (() => void) | null;
}

/**
 * Ergebnis einer Runde: wer wie viele Punkte bekommt und warum, Schlag und Trumpf (jetzt für alle
 * aufgedeckt), der Spielstand – und, wenn die Partie damit entschieden ist, der Sieger.
 */
export function ResultDialog({ view, hand, seats, onNext }: Props) {
  const result = hand.result!;
  const mine = view.you !== null && teamOf(view.you) === result.winner;
  const team = TABLE_TEXT.team(result.winner);
  const reason =
    result.reason === 'stiche'
      ? TABLE_TEXT.resultReason.stiche(result.tricks[result.winner])
      : TABLE_TEXT.resultReason[result.reason]();
  const matchOver = view.match.winner !== null;
  const [a, b] = view.match.score;
  const schneider = matchOver && view.match.score[1 - view.match.winner!] === 0;

  return (
    <Dialog
      className={`ergebnis${mine ? ' ergebnis--gewonnen' : ''}`}
      title={TABLE_TEXT.resultTitle(team, result.points, mine)}
      hint={reason}
      actions={
        onNext ? (
          <Button onClick={onNext}>{matchOver ? TABLE_TEXT.nextMatch : TABLE_TEXT.nextHand}</Button>
        ) : (
          <p className="ergebnis__warten">{TABLE_TEXT.hostDeals}</p>
        )
      }
    >
      <p className="ergebnis__spiel">
        {TABLE_TEXT.revealed(schlagName(result.schlag), trumpfName(result.trumpf))}
      </p>
      <table className="ergebnis__tabelle">
        <thead>
          <tr>
            <th scope="col">{TABLE_TEXT.colTeam}</th>
            <th scope="col">{TABLE_TEXT.colTricks}</th>
            <th scope="col">{TABLE_TEXT.colScore}</th>
          </tr>
        </thead>
        <tbody>
          {([0, 1] as const).map((t) => (
            <tr
              key={t}
              className={view.you !== null && teamOf(view.you) === t ? 'ist-du' : undefined}
            >
              <th scope="row">
                {TABLE_TEXT.team(t)}
                <span className="ergebnis__du">
                  {' '}
                  ({seats.nameOf(t)}, {seats.nameOf(t + 2)})
                </span>
              </th>
              <td>{TABLE_TEXT.tricks(result.tricks[t])}</td>
              <td>
                <strong>{view.match.score[t]}</strong>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {matchOver && (
        <p className="ergebnis__partie" role="status">
          <strong>{TABLE_TEXT.matchWon(TABLE_TEXT.team(view.match.winner!), a, b)}</strong>
          {schneider && <> {TABLE_TEXT.matchWonSchneider}</>}
        </p>
      )}
      {hand.tricks && hand.tricks.length > 0 && <GameHistory tricks={hand.tricks} seats={seats} />}
    </Dialog>
  );
}
