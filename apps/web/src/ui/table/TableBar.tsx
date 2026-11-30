import { type HandView, type TableView, teamOf } from '@schafkopf/core';
import { RULES_TEXT, TABLE_TEXT, schlagName, trumpfName } from '../../i18n/de';
import { Button } from '../kit';
import type { SeatInfo } from './layout';
import { ansagerOf } from './Seats';

interface Props {
  view: TableView;
  hand: HandView;
  seats: SeatInfo;
  rulesOpen: boolean;
  onRules: () => void;
  onEvening: () => void;
  onLeave: () => void;
}

/** Spielstand der Partie: „A 7 : 4 B“, ein gestrichenes Team mit Marke, das eigene hervorgehoben. */
function Score({ view }: { view: TableView }) {
  const mine = view.you === null ? null : teamOf(view.you);
  const team = (t: 0 | 1) => (
    <span className={`spielstand__team${mine === t ? ' spielstand__team--du' : ''}`}>
      <span className="spielstand__name">{TABLE_TEXT.team(t)}</span>
      <span className="spielstand__punkte">{view.match.score[t]}</span>
      {view.match.gestrichen[t] && (
        <span className="marke marke--brass spielstand__gestrichen">{TABLE_TEXT.gestrichen}</span>
      )}
    </span>
  );
  return (
    <span className="spielstand" data-testid="spielstand-leiste">
      {team(0)}
      <span className="spielstand__trenner" aria-hidden="true">
        :
      </span>
      {team(1)}
      <span className="spielstand__ziel">/{view.rules.targetScore}</span>
    </span>
  );
}

/**
 * Leiste über dem Tisch: Spielstand, Runde und Stich, was angesagt ist (soweit man es wissen darf)
 * und was die Runde zählt; rechts Regeln, Strichliste, Verlassen.
 */
export function TableBar({ view, hand, seats, rulesOpen, onRules, onEvening, onLeave }: Props) {
  const tricksDone = hand.tricksWon[0] + hand.tricksWon[1];
  const phase =
    hand.phase === 'ansage' || hand.phase === 'abheben'
      ? TABLE_TEXT.phaseAnsage
      : hand.phase === 'finished'
        ? TABLE_TEXT.phaseFinished
        : TABLE_TEXT.phaseTrick(tricksDone + 1);

  let status;
  if (hand.phase === 'ansage') {
    const { schlag, trumpf } = ansagerOf(hand);
    status = hand.ansage.schlagSaid
      ? TABLE_TEXT.ansageTrumpfBy(seats.nameOf(trumpf))
      : TABLE_TEXT.ansageSchlagBy(seats.nameOf(schlag));
  } else if (hand.schlag && hand.trumpf) {
    status = (
      <b className="tisch-leiste__spiel">
        {TABLE_TEXT.schlagTrumpf(schlagName(hand.schlag), trumpfName(hand.trumpf))}
      </b>
    );
  } else {
    status = TABLE_TEXT.blindSecret;
  }

  return (
    <header className="tisch-leiste">
      <div className="tisch-leiste__links">
        <span className="tisch-leiste__marke">{TABLE_TEXT.brand}</span>
        <Score view={view} />
        <span className="tisch-leiste__phase">
          <span className="tisch-leiste__nr">{TABLE_TEXT.handNo(view.handNo)}</span>
          <span className="tisch-leiste__trenner"> · </span>
          <span className="tisch-leiste__stich">
            {phase} · {TABLE_TEXT.value(hand.bidding.value)}
          </span>
        </span>
      </div>
      <p className="tisch-leiste__status" aria-live="polite">
        {status}
      </p>
      <div className="tisch-leiste__knoepfe">
        <Button variant="secondary" size="small" aria-expanded={rulesOpen} onClick={onRules}>
          {RULES_TEXT.info}
        </Button>
        <Button variant="secondary" size="small" onClick={onEvening}>
          {TABLE_TEXT.evening}
        </Button>
        <Button variant="secondary" size="small" onClick={onLeave}>
          {TABLE_TEXT.leave}
        </Button>
      </div>
    </header>
  );
}
