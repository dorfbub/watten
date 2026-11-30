import { type Card, type HandView, type TableView, teamOf } from '@schafkopf/core';
import { type CSSProperties, type KeyboardEvent, useEffect, useState } from 'react';
import { TABLE_TEXT, UI_TEXT } from '../../i18n/de';
import { TUTOR_TEXT } from '../../i18n/de';
import { useTutor } from '../../tutor/context';
import { Button, CardBack, CardView } from '../kit';
import { type CardMark, type SeatInfo, cardMark, sortHand } from './layout';
import { AnsagerMark, SeatStats, ansagerOf, pendingOf } from './Seats';
import { TutorFigure } from './Tutor';

interface Props {
  view: TableView;
  hand: HandView;
  seats: SeatInfo;
  onPlay: (card: Card) => void;
  /** Jederzeit bieten (solange `legalActions` es enthält). */
  onBieten: () => void;
}

/** Pfeiltasten wandern durch die spielbaren Karten der Hand. */
function moveFocus(e: KeyboardEvent<HTMLDivElement>) {
  const step = { ArrowLeft: -1, ArrowRight: 1, Home: -Infinity, End: Infinity }[e.key];
  if (step === undefined) return;
  const buttons = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('button')];
  if (buttons.length === 0) return;
  const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
  const next = Math.max(0, Math.min(buttons.length - 1, (at < 0 ? 0 : at) + step));
  buttons[next]!.focus();
  e.preventDefault();
}

const MARK_TEXT: Record<Exclude<CardMark, null>, string> = {
  guate: TABLE_TEXT.markGuate,
  rechter: TABLE_TEXT.markRechter,
  schlag: TABLE_TEXT.markSchlag,
};

/**
 * Knopf „Bieten“ – für jeden Sitz, sobald der Kern es erlaubt, auch außerhalb der Reihe. Nach dem
 * Klick ist er kurz gesperrt, damit kein Doppelklick ankommt; die nächste Sicht nimmt ihn weg.
 */
function BietenButton({
  value,
  onBieten,
  off,
  tip = false,
}: {
  value: number;
  onBieten: () => void;
  /** Gerade nicht erlaubt: Der Knopf behält seinen Platz, ist aber unsichtbar. */
  off: boolean;
  /** Max empfiehlt zu bieten. */
  tip?: boolean;
}) {
  const [sent, setSent] = useState(false);
  useEffect(() => {
    if (!sent) return;
    const id = setTimeout(() => setSent(false), 2000);
    return () => clearTimeout(id);
  }, [sent]);
  return (
    <span
      className={`eigen__kontra eigen__bieten${off ? ' eigen__bieten--aus' : ''}${tip ? ' eigen__kontra--tipp' : ''}`}
    >
      <Button
        size="small"
        disabled={sent || off}
        tabIndex={off ? -1 : undefined}
        aria-hidden={off || undefined}
        aria-label={TABLE_TEXT.bietenLabel(value + 1)}
        onClick={() => {
          setSent(true);
          onBieten();
        }}
      >
        {TABLE_TEXT.bieten}
      </Button>
      <span className="eigen__kontra-hinweis">{TABLE_TEXT.bietenHint}</span>
    </span>
  );
}

/** Eigener Platz unten: Name, Team, Hinweis „Du bist dran“, Bieten und die Hand als Fächer. */
export function OwnSeat({ view, hand, seats, onPlay, onBieten }: Props) {
  const tutor = useTutor();
  const tip = tutor?.snap.tip ?? null;
  if (view.you === null) {
    return (
      <footer className="eigen">
        <p className="eigen__info">{TABLE_TEXT.spectating}</p>
      </footer>
    );
  }
  const me = view.you;
  const asked = hand.question?.to.includes(me) ?? false;
  const myTurn = pendingOf(hand).includes(me);
  const ansager = ansagerOf(hand);
  const turnText = asked
    ? TABLE_TEXT.yourTurnAsked
    : hand.phase === 'ansage'
      ? me === ansager.schlag && !hand.ansage.schlagSaid
        ? TABLE_TEXT.yourTurnSchlag
        : TABLE_TEXT.yourTurnTrumpf
      : TABLE_TEXT.yourTurnPlay;
  const legal = new Set(hand.legalActions.flatMap((a) => (a.type === 'play' ? [a.card] : [])));
  const canBid = hand.legalActions.some((a) => a.type === 'bieten');
  // Bis die Ansage fertig ist, halten die anderen ihre Karten verdeckt (REGELN 3.2).
  const hidden = hand.hand.length === 0 && hand.handSizes[me]! > 0;
  const cards = sortHand(hand.hand, hand, view.rules);
  const n = hidden ? hand.handSizes[me]! : cards.length;

  return (
    <footer
      className={`eigen${myTurn ? ' eigen--dran' : ''}${teamOf(me) === 0 ? ' eigen--team-a' : ' eigen--team-b'}${tutor ? ' eigen--trainer' : ''}`}
    >
      <TutorFigure place="eigen" />
      <div className="eigen__info">
        <span className="eigen__avatar" aria-hidden="true">
          {seats.nameOf(me).slice(0, 1).toUpperCase()}
          {hand.dealer === me && (
            <span className="eigen__geber" title={UI_TEXT.seatDealer}>
              {UI_TEXT.seatDealerShort}
            </span>
          )}
        </span>
        <span className="eigen__name">{seats.nameOf(me)}</span>
        {hand.dealer === me && <span className="visually-hidden">{UI_TEXT.seatDealer}</span>}
        <span className="eigen__stand">
          <SeatStats hand={hand} seat={me} />
        </span>
        <span className="eigen__marken">
          <AnsagerMark hand={hand} seat={me} />
        </span>
        {/* Steht immer da (unsichtbar, wenn andere dran sind), damit der Tisch nicht springt. */}
        <strong className={`eigen__dran${myTurn ? '' : ' eigen__dran--aus'}`}>{turnText}</strong>
        {/* Steht immer da (unsichtbar, solange Bieten nicht geht), damit der Tisch nicht springt. */}
        <BietenButton
          key={`${view.handNo}-${hand.bidding.value}-${hand.bidding.history.length}`}
          value={hand.bidding.value}
          onBieten={onBieten}
          off={!canBid}
          tip={tip?.type === 'bieten' && tip.bid}
        />
      </div>
      {/* Die Handzeile behält ihre Höhe auch ohne Karten – sonst wächst der Tisch nach. */}
      <div
        className={`hand${hidden ? ' hand--verdeckt' : ' hand--offen'}`}
        role="group"
        aria-label={hidden ? TABLE_TEXT.handHidden : TABLE_TEXT.hand}
        aria-hidden={n === 0 || undefined}
        style={{ '--n': Math.max(n, 1) } as CSSProperties}
        onKeyDown={moveFocus}
      >
        {hidden
          ? Array.from({ length: n }, (_, i) => (
              <span
                key={i}
                className="hand__platz"
                style={{ '--d': i - (n - 1) / 2, '--i': i } as CSSProperties}
              >
                <CardBack />
              </span>
            ))
          : cards.map((card, i) => {
              const playable = legal.has(card);
              const locked = hand.phase === 'playing' && myTurn && !asked && !playable;
              const mark = hand.knows ? cardMark(card, hand, view.rules) : null;
              const tipped = tip?.type === 'card' && tip.card === card && playable;
              return (
                <span
                  key={card}
                  className={`hand__platz${mark ? ` hand__platz--${mark}` : ''}${tipped ? ' hand__platz--tipp' : ''}`}
                  style={{ '--d': i - (n - 1) / 2, '--i': i } as CSSProperties}
                  title={tipped ? TUTOR_TEXT.tipLabel : undefined}
                >
                  <CardView
                    card={card}
                    state={locked ? 'locked' : undefined}
                    onPlay={playable ? () => onPlay(card) : undefined}
                  />
                  {mark && <span className="hand__marke">{MARK_TEXT[mark]}</span>}
                </span>
              );
            })}
      </div>
    </footer>
  );
}
