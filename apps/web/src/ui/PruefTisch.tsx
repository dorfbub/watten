import {
  type Card,
  type CompletedTrick,
  type HandView,
  type PlayerAction,
  SEATS,
  type Seat,
  type TableView,
  type Trick,
} from '@schafkopf/core';
import type { AbsentSeatInfo } from '@schafkopf/net';
import { PRUEF_TEXT as T, RULES_TEXT, schlagName, trumpfName } from '../i18n/de';
import { CardThemeContext, cardTheme } from './cardTheme';
import { CardView, cardLabel } from './CardView';
import { Button, Tafel } from './kit';
import { RulesSummary } from './RulesSummary';

interface Props {
  view: TableView;
  onAct: (action: PlayerAction) => void;
  /** Nur der Gastgeber gibt die nächste Runde. */
  onNext: (() => void) | null;
  onLeave: () => void;
  absent: AbsentSeatInfo[];
  onStandInNow: ((seat: Seat) => void) | null;
}

/**
 * Prüftisch (W7): ein schlichter, vollständiger Tisch, damit die App zwischen dem Umschalten auf
 * Watten und dem richtigen Tisch (W8) spielbar bleibt – und für die e2e-Tests. Er zeigt nur, was
 * in der eigenen Sicht steht, und macht jede erlaubte Aktion zu einem Knopf; Regelwissen hat er
 * keins.
 */
export function PruefTisch({ view, onAct, onNext, onLeave, absent, onStandInNow }: Props) {
  const hand = view.hand!;
  const theme = cardTheme(view.rules.cardSet);
  const finished = hand.phase === 'finished';
  const name = (seat: Seat) => view.seats[seat]?.name ?? T.seat(seat);
  const plays = new Set(
    hand.legalActions.filter((a) => a.type === 'play').map((a) => (a as { card: Card }).card),
  );
  const others = hand.legalActions.filter((a) => a.type !== 'play');
  const [a, b] = view.match.score;

  return (
    <CardThemeContext.Provider value={theme}>
      <main className="pruef surface-felt" aria-label={T.region}>
        <header className="pruef__bar">
          <p className="pruef__notice">{T.notice}</p>
          <Button variant="secondary" size="small" onClick={onLeave}>
            {T.leave}
          </Button>
        </header>

        <Tafel tone="felt" aria-labelledby="pruef-stand">
          <h2 id="pruef-stand" className="tafel__title tafel__title--small">
            {T.score}
          </h2>
          <p className="pruef__score" data-testid="spielstand">
            {T.team(0)} {T.scoreLine(a, b, view.rules.targetScore)} {T.team(1)}
          </p>
          <p className="tafel__text">
            {T.match(view.match.no)} · {T.hand(view.handNo)} · {T.value(hand.bidding.value)}
            {view.match.gestrichen.map((g, team) =>
              g ? (
                <span
                  key={team}
                  className="marke marke--brass"
                >{`${T.team(team)} ${T.gestrichen}`}</span>
              ) : null,
            )}
          </p>
        </Tafel>

        <Tafel tone="felt" aria-label={T.region}>
          <ul className="pruef__seats">
            {Array.from({ length: SEATS }, (_, seat) => {
              const away = absent.find((x) => x.seat === seat);
              return (
                <li
                  key={seat}
                  className={seat === view.you ? 'pruef__seat pruef__seat--me' : 'pruef__seat'}
                >
                  <strong>{name(seat)}</strong>
                  {seat === view.you && <span className="marke marke--brass">{T.you}</span>}{' '}
                  <span className="text-muted">
                    {T.teamOf(seat)} · {T.cards(hand.handSizes[seat] ?? 0)}
                  </span>
                  {seat === hand.dealer && <span className="marke marke--paper">{T.dealer}</span>}
                  {!finished && pendingOf(hand).includes(seat) && (
                    <span className="marke marke--brass">{T.turn}</span>
                  )}
                  {away && (
                    <span className="marke marke--paper">
                      {away.standIn ? T.standIn : T.absent(name(seat))}
                    </span>
                  )}
                  {away && !away.standIn && onStandInNow && (
                    <Button variant="secondary" size="small" onClick={() => onStandInNow(seat)}>
                      {T.standInNow}
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
          <p className="tafel__text">
            {T.team(0)}: {T.tricks(hand.tricksWon[0])} · {T.team(1)}: {T.tricks(hand.tricksWon[1])}
          </p>
        </Tafel>

        <Tafel tone="felt" aria-labelledby="pruef-ansage">
          <h2 id="pruef-ansage" className="tafel__title tafel__title--small">
            {T.ansage}
          </h2>
          <dl className="regeln">
            <dt>{T.schlag}</dt>
            <dd data-testid="schlag">
              {hand.schlag
                ? schlagName(hand.schlag)
                : hand.ansage.schlagSaid
                  ? T.secret
                  : T.notSaid}
            </dd>
            <dt>{T.trumpf}</dt>
            <dd data-testid="trumpf">
              {hand.trumpf
                ? trumpfName(hand.trumpf)
                : hand.ansage.trumpfSaid
                  ? T.secret
                  : T.notSaid}
            </dd>
          </dl>
          {hand.ansage.swapped && <p className="tafel__text">{T.swapped}</p>}
          {hand.question && (
            <p className="pruef__question" role="status">
              {T.question(hand.question, hand.question.to.map(name).join(' / '))}
            </p>
          )}
        </Tafel>

        <Tafel tone="felt" aria-labelledby="pruef-stich">
          <h2 id="pruef-stich" className="tafel__title tafel__title--small">
            {T.currentTrick}
          </h2>
          <TrickRow trick={hand.currentTrick} name={name} />
          {hand.lastTrick && (
            <>
              <h3 className="pruef__sub">{T.lastTrick}</h3>
              <TrickRow trick={hand.lastTrick} name={name} />
            </>
          )}
          {hand.openFirstTrick && hand.openFirstTrick !== hand.lastTrick && (
            <>
              <h3 className="pruef__sub">{T.openFirstTrick}</h3>
              <TrickRow trick={hand.openFirstTrick} name={name} />
            </>
          )}
        </Tafel>

        {view.you !== null && (
          <Tafel tone="felt" aria-labelledby="pruef-hand">
            <h2 id="pruef-hand" className="tafel__title tafel__title--small">
              {T.yourHand}
            </h2>
            {hand.hand.length === 0 && !finished && <p className="tafel__text">{T.handHidden}</p>}
            <div className="pruef__cards" role="group" aria-label={T.yourHand}>
              {hand.hand.map((card) =>
                plays.has(card) ? (
                  <CardView key={card} card={card} onPlay={() => onAct({ type: 'play', card })} />
                ) : (
                  <CardView key={card} card={card} state={plays.size > 0 ? 'locked' : 'open'} />
                ),
              )}
            </div>
            <h3 className="pruef__sub">{T.actions}</h3>
            <div className="pruef__actions" role="group" aria-label={T.actions}>
              {others.length === 0 && plays.size === 0 && (
                <p className="tafel__text text-muted">{T.noActions}</p>
              )}
              {others.map((action, i) => (
                <Button
                  key={i}
                  variant={i === 0 ? 'primary' : 'secondary'}
                  size="small"
                  onClick={() => onAct(action)}
                >
                  {actionLabel(action, hand)}
                </Button>
              ))}
            </div>
          </Tafel>
        )}

        {finished && hand.result && (
          <Tafel aria-labelledby="pruef-ergebnis" aria-live="polite">
            <h2 id="pruef-ergebnis" className="tafel__title tafel__title--small">
              {T.result(hand.result)}
            </h2>
            <p className="tafel__text">{T.revealed(hand.result.schlag, hand.result.trumpf)}</p>
            {view.match.winner !== null && (
              <p className="tafel__text">
                <strong>{T.matchWon(view.match.winner, a, b)}</strong>
              </p>
            )}
            {onNext ? (
              <Button onClick={onNext}>{view.match.winner !== null ? T.nextMatch : T.next}</Button>
            ) : (
              <p className="tafel__text text-muted">{T.waitHost}</p>
            )}
          </Tafel>
        )}

        {view.matches.length > 0 && (
          <Tafel tone="felt" aria-labelledby="pruef-abend">
            <h2 id="pruef-abend" className="tafel__title tafel__title--small">
              {T.history}
            </h2>
            <ul>
              {view.matches.map((m) => (
                <li key={m.no}>{T.historyLine(m.no, m.score[0], m.score[1], m.hands)}</li>
              ))}
            </ul>
          </Tafel>
        )}

        <details className="pruef__rules">
          <summary>{RULES_TEXT.title}</summary>
          <RulesSummary rules={view.rules} />
        </details>
      </main>
    </CardThemeContext.Provider>
  );
}

/** Wer gerade handeln muss: die Gefragten oder wer am Zug ist (wie `pendingSeats` im Kern). */
function pendingOf(hand: HandView): Seat[] {
  return hand.question ? hand.question.to : [hand.turn];
}

function TrickRow({ trick, name }: { trick: Trick | CompletedTrick; name: (s: Seat) => string }) {
  if (trick.cards.length === 0) return <p className="tafel__text text-muted">{T.emptyTrick}</p>;
  const winner = 'winner' in trick ? trick.winner : null;
  return (
    <ol className="pruef__trick">
      {trick.cards.map((card, i) => {
        const seat = (trick.leader + i) % SEATS;
        return (
          <li key={card} aria-label={`${name(seat)}: ${cardLabel(card)}`}>
            <CardView card={card} state={winner === seat ? 'won' : 'open'} />
            <span className="pruef__trick-name">{name(seat)}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** Beschriftung eines Knopfs aus einer erlaubten Aktion. */
function actionLabel(action: PlayerAction, hand: HandView): string {
  switch (action.type) {
    case 'schlag':
      return T.sayschlag(action.rank);
    case 'trumpf':
      return T.saytrumpf(action.suit);
    case 'schoenere':
      return T.schoenere;
    case 'schlagtausch':
      return T.schlagtausch;
    case 'bieten':
      return T.bieten;
    case 'maschine':
      return T.maschine;
    case 'play':
      return cardLabel(action.card);
    case 'respond': {
      const kind = hand.question?.kind;
      if (kind === 'gebot' || kind === 'vier') {
        if (!action.accept) return T.decline;
        return action.raise ? T.raise : T.accept;
      }
      return action.accept ? T.yes : T.no;
    }
  }
}
