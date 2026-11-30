import type { HandSummary, TableView } from '@schafkopf/core';
import { useEffect, useRef } from 'react';
import { TABLE_TEXT as T } from '../../i18n/de';
import { Button, Dialog } from '../kit';
import type { SeatInfo } from './layout';

interface Props {
  view: TableView;
  seats: SeatInfo;
  /** Beim Verlassen: „Zurück zum Tisch“ und „Tisch verlassen“ statt nur „Schließen“. */
  leaving: boolean;
  onClose: () => void;
  onLeave: () => void;
}

export interface StrichRow {
  summary: HandSummary;
  /** Stand der Partie nach der Runde. */
  score: [number, number];
}

/**
 * Die Runden der laufenden Partie mit dem Stand danach. Der Verlauf kennt keine Partien; sie
 * ergeben sich aus dem Spielziel: Wer es erreicht, gewinnt, danach beginnt es bei 0 : 0.
 */
export function currentMatchRows(history: readonly HandSummary[], target: number): StrichRow[] {
  let rows: StrichRow[] = [];
  let score: [number, number] = [0, 0];
  for (const summary of history) {
    if (score[0] >= target || score[1] >= target) {
      rows = [];
      score = [0, 0];
    }
    score = [score[0], score[1]];
    score[summary.result.winner] += summary.result.points;
    rows.push({ summary, score });
  }
  // Ist die letzte Partie entschieden, zeigt die Liste sie noch, bis die nächste Runde läuft.
  return rows;
}

function how(summary: HandSummary): string {
  const r = summary.result;
  if (r.reason === 'gegangen') return T.howGegangen(r.value);
  if (r.reason === 'vierAbgelehnt') return T.howVier;
  return T.howStiche(r.value);
}

/** Striche: je Punkt ein Strich, in Fünferbündeln wie auf dem Bierdeckel. */
function Striche({ n }: { n: number }) {
  return (
    <span className="striche" aria-hidden="true">
      {Array.from({ length: Math.floor(n / 5) }, (_, i) => (
        <span key={i} className="striche__fuenf">
          ||||
        </span>
      ))}
      {'|'.repeat(n % 5)}
    </span>
  );
}

/**
 * Strichliste: die Runden der laufenden Partie mit Punkten je Team und Stand, darunter die
 * fertigen Partien des Abends. Alles aus der öffentlichen `TableView`.
 */
export function EveningDialog({ view, seats, leaving, onClose, onLeave }: Props) {
  const rows = currentMatchRows(view.history, view.rules.targetScore);
  const backRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    backRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      before?.focus();
    };
  }, [onClose]);

  const mine = view.you === null ? null : view.you % 2;
  const teamHead = (t: 0 | 1) => (
    <th scope="col" className={mine === t ? 'ist-du' : undefined}>
      {T.team(t)}
      <span className="abend__wer">
        {seats.nameOf(t)}, {seats.nameOf(t + 2)}
      </span>
    </th>
  );
  return (
    <Dialog
      className="abend strichliste"
      title={leaving ? T.leaveTitle : `${T.eveningTitle} · ${T.matchNo(view.match.no)}`}
      actions={
        leaving ? (
          <>
            <Button ref={backRef} variant="secondary" onClick={onClose}>
              {T.leaveBack}
            </Button>
            <Button onClick={onLeave}>{T.leaveConfirm}</Button>
          </>
        ) : (
          <Button ref={backRef} variant="secondary" onClick={onClose}>
            {T.close}
          </Button>
        )
      }
    >
      {rows.length === 0 ? (
        <p className="abend__leer">{T.eveningEmpty}</p>
      ) : (
        <div className="abend__rolle" tabIndex={0} role="region" aria-label={T.eveningTableLabel}>
          <table className="abend__tabelle">
            <thead>
              <tr>
                <th scope="col" className="abend__nr">
                  {T.colNo}
                </th>
                <th scope="col">{T.colHow}</th>
                {teamHead(0)}
                {teamHead(1)}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ summary, score }) => (
                <tr key={summary.handNo}>
                  <th scope="row" className="abend__nr">
                    {summary.handNo}
                  </th>
                  <td className="abend__spiel">{how(summary)}</td>
                  {([0, 1] as const).map((t) => (
                    <td key={t} className={mine === t ? 'ist-du' : undefined}>
                      {summary.result.winner === t ? `+${summary.result.points}` : ''}
                      <span className="abend__stand">{score[t]}</span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row" colSpan={2}>
                  {T.scoreShort(view.match.score[0], view.match.score[1])}
                </th>
                {([0, 1] as const).map((t) => (
                  <td key={t} className={mine === t ? 'ist-du' : undefined}>
                    <Striche n={view.match.score[t]} />
                    {view.match.gestrichen[t] && view.match.winner === null && (
                      <span className="marke marke--brass">{T.gestrichen}</span>
                    )}
                  </td>
                ))}
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      {view.matches.length > 0 && (
        <section className="abrechnung" aria-labelledby="partien-titel">
          <h3 id="partien-titel" className="abrechnung__titel">
            {T.matchesTitle}
          </h3>
          <ul className="abrechnung__liste">
            {view.matches.map((m) => (
              <li key={m.no} className={mine === m.winner ? 'ist-du' : undefined}>
                <span>{T.matchLine(m.no, m.score[0], m.score[1], T.team(m.winner), m.hands)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Dialog>
  );
}
