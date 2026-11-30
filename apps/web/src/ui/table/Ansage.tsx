import {
  type HandView,
  type PlayerAction,
  type Schlag,
  SUITS,
  type Suit,
  type TableView,
  WELI,
} from '@schafkopf/core';
import { useEffect, useRef } from 'react';
import { SUIT_NAME, TABLE_TEXT, schlagName, teamName } from '../../i18n/de';
import { useCardTheme } from '../cardTheme';
import { useTutor } from '../../tutor/context';
import { Button, CardView, Dialog } from '../kit';
import type { SeatInfo } from './layout';
import { ansagerOf } from './Seats';

interface Props {
  view: TableView;
  hand: HandView;
  seats: SeatInfo;
  onAct: (action: PlayerAction) => void;
}

/** Anker für den Fokus: Beim Erscheinen springt er in den Dialog, aber nicht auf einen Knopf. */
function FocusAnchor() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return <div ref={ref} tabIndex={-1} className="ansage__anker" />;
}

/** Eine Beispielkarte zum Schlag, damit man den Rang sofort sieht (Weli als eigene Karte). */
function RankFace({ rank }: { rank: Schlag }) {
  if (rank === 'nichts')
    return (
      <span className="wahl__karte wahl__karte--nichts" aria-hidden="true">
        –
      </span>
    );
  return (
    <span className="wahl__karte" aria-hidden="true">
      <CardView card={rank === '6' ? WELI : (`H${rank}` as const)} />
    </span>
  );
}

function SuitFace({ suit }: { suit: Suit }) {
  const theme = useCardTheme();
  return (
    <span className="wahl__zeichen" aria-hidden="true">
      {theme.suit(suit)}
    </span>
  );
}

/**
 * Ansage von Schlag bzw. Trumpf für den Ansager, der dran ist (Entwurf 5.4). Angeboten wird nur,
 * was `legalActions` enthält – dazu Schönere und Schlagtausch, solange sie gehen. Beim
 * Blindwatten sagt der Hinweis, dass nur der andere Ansager davon erfährt.
 */
export function AnsageDialog({ view, hand, seats, onAct }: Props) {
  const tip = useTutor()?.snap.tip ?? null;
  const tipClass = (on: boolean) => (on ? 'wahl wahl--tipp' : 'wahl');
  const actions = hand.legalActions;
  const ranks = actions.flatMap((a) => (a.type === 'schlag' ? [a.rank] : []));
  const suits = actions.flatMap((a) => (a.type === 'trumpf' ? [a.suit] : []));
  const extra = actions.filter((a) => a.type === 'schoenere' || a.type === 'schlagtausch');
  const me = view.you!;
  const { schlag, trumpf } = ansagerOf(hand);
  const partner = seats.nameOf(me === schlag ? trumpf : schlag);
  const schlagStep = ranks.length > 0;
  return (
    <Dialog
      className="ansage"
      title={schlagStep ? TABLE_TEXT.schlagTitle : TABLE_TEXT.trumpfTitle}
      hint={
        schlagStep
          ? view.rules.blind
            ? TABLE_TEXT.schlagHint(partner)
            : TABLE_TEXT.schlagHintOpen
          : hand.schlag && TABLE_TEXT.trumpfHint(schlagName(hand.schlag))
      }
      actions={
        extra.length > 0 && (
          <>
            {extra.map((a) => (
              <Button key={a.type} variant="secondary" onClick={() => onAct(a)}>
                {a.type === 'schoenere' ? TABLE_TEXT.schoenere : TABLE_TEXT.schlagtausch}
              </Button>
            ))}
          </>
        )
      }
    >
      <FocusAnchor />
      {schlagStep ? (
        <fieldset className="ansage__gruppe">
          <legend className="ansage__label">{TABLE_TEXT.schlagLegend}</legend>
          <div className="ansage__wahl ansage__wahl--schlag">
            {ranks.map((rank) => (
              <button
                key={rank}
                type="button"
                className={tipClass(tip?.type === 'schlag' && tip.rank === rank)}
                onClick={() => onAct({ type: 'schlag', rank })}
              >
                <RankFace rank={rank} />
                {schlagName(rank)}
              </button>
            ))}
          </div>
        </fieldset>
      ) : (
        <fieldset className="ansage__gruppe">
          <legend className="ansage__label">{TABLE_TEXT.trumpfLegend}</legend>
          <div className="ansage__wahl">
            {SUITS.filter((s) => suits.includes(s)).map((suit) => (
              <button
                key={suit}
                type="button"
                className={tipClass(tip?.type === 'trumpf' && tip.suit === suit)}
                onClick={() => onAct({ type: 'trumpf', suit })}
              >
                <SuitFace suit={suit} />
                {SUIT_NAME[suit]}
              </button>
            ))}
            {suits.includes('nichts') && (
              <button
                type="button"
                className={`${tipClass(tip?.type === 'trumpf' && tip.suit === 'nichts')} wahl--nichts`}
                onClick={() => onAct({ type: 'trumpf', suit: 'nichts' })}
              >
                {TABLE_TEXT.nichts}
              </button>
            )}
          </div>
        </fieldset>
      )}
      {(ranks.includes('nichts') || suits.includes('nichts')) && (
        <p className="ansage__text">
          {schlagStep ? TABLE_TEXT.nichtsSchlagHint : TABLE_TEXT.nichtsTrumpfHint}
        </p>
      )}
      {extra.some((a) => a.type === 'schoenere') && (
        <p className="ansage__text">{TABLE_TEXT.schoenereHint}</p>
      )}
      {extra.some((a) => a.type === 'schlagtausch') && (
        <p className="ansage__text">{TABLE_TEXT.schlagtauschHint}</p>
      )}
    </Dialog>
  );
}

/** Beschriftung einer Antwort aus `legalActions`. */
function answerLabel(action: PlayerAction, hand: HandView): string {
  if (action.type !== 'respond') return '';
  const kind = hand.question?.kind;
  if (kind === 'gebot')
    return action.accept ? (action.raise ? TABLE_TEXT.holdRaise : TABLE_TEXT.hold) : TABLE_TEXT.go;
  if (kind === 'vier') return action.accept ? TABLE_TEXT.hold : TABLE_TEXT.declineVier;
  return action.accept ? TABLE_TEXT.yes : TABLE_TEXT.no;
}

/**
 * Frage-Leiste: Eine offene Rückfrage (Gebot, die Vier, Schönere, Schlagtausch) sehen alle; die
 * Knöpfe zum Antworten nur die Gefragten. Die erste Antwort aus dem Team gilt.
 */
export function QuestionBar({ view, hand, seats, onAct }: Props) {
  const tip = useTutor()?.snap.tip ?? null;
  const q = hand.question!;
  const answers = hand.legalActions.filter((a) => a.type === 'respond');
  const asked = view.you !== null && q.to.includes(view.you);
  const title =
    q.kind === 'gebot'
      ? TABLE_TEXT.questionGebot(seats.nameOf(q.from), q.value)
      : q.kind === 'vier'
        ? TABLE_TEXT.questionVier(teamName(q.to[0] % 2), q.value)
        : q.kind === 'schoenere'
          ? TABLE_TEXT.questionSchoenere(seats.nameOf(q.from))
          : q.kind === 'schlagtausch'
            ? TABLE_TEXT.questionSchlagtausch(seats.nameOf(q.from))
            : TABLE_TEXT.questionBehalten;
  const others = q.to.filter((s) => s !== view.you).map(seats.nameOf);
  return (
    <Dialog
      className={`frage${asked ? ' frage--gefragt' : ''}`}
      title={title}
      hint={
        asked
          ? others.length > 0
            ? TABLE_TEXT.askedWith(others.join(', '))
            : undefined
          : TABLE_TEXT.waitingFor(q.to.map(seats.nameOf).join(' oder '))
      }
      actions={
        answers.length > 0 && (
          <>
            {/* Der Kern liefert die naheliegende Antwort zuerst; sie steht als Hauptaktion rechts. */}
            {[...answers].reverse().map((a, i, all) => (
              <Button
                key={i}
                variant={i === all.length - 1 ? 'primary' : 'secondary'}
                className={
                  tip?.type === 'respond' &&
                  a.type === 'respond' &&
                  tip.accept === a.accept &&
                  !!tip.raise === !!a.raise
                    ? 'btn--tipp'
                    : undefined
                }
                onClick={() => onAct(a)}
              >
                {answerLabel(a, hand)}
              </Button>
            ))}
          </>
        )
      }
    />
  );
}
