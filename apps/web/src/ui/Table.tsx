import type { PlayerAction, TableView } from '@schafkopf/core';
import type { AbsentSeatInfo, ClientSession, HostSession } from '@schafkopf/net';
import type { TutorOption } from '@schafkopf/tutor';
import { useSyncExternalStore } from 'react';
import { TutorProvider, useTutorSession } from '../tutor/context';
import { tutorSettings } from '../tutor/settings';
import { PruefTisch } from './PruefTisch';
import { TableBoard } from './table/TableBoard';

interface Props {
  view: TableView;
  client: ClientSession;
  host: HostSession | null;
  absent: AbsentSeatInfo[];
  onLeave: () => void;
  /** Allein gegen Bots (eigener Tisch ohne Einladungslink): nur dann gibt es den Trainer. */
  solo?: boolean;
}

/**
 * Den schlichten Prüftisch aus W7 gibt es weiter mit `?pruef` in der Adresse – für e2e-Tests und
 * zum Nachsehen, was genau in der eigenen Sicht steht.
 */
const PRUEF = typeof location !== 'undefined' && new URLSearchParams(location.search).has('pruef');

/** Ein Zug, wie der Trainer ihn bewertet; `null` für Züge, über die er nicht spricht. */
function tutorMove(action: PlayerAction): TutorOption | null {
  switch (action.type) {
    case 'play':
      return { type: 'card', card: action.card };
    case 'schlag':
      return { type: 'schlag', rank: action.rank };
    case 'trumpf':
      return { type: 'trumpf', suit: action.suit };
    case 'respond':
      return action.raise
        ? { type: 'respond', accept: action.accept, raise: true }
        : { type: 'respond', accept: action.accept };
    case 'bieten':
      return { type: 'bieten', bid: true };
    default:
      return null;
  }
}

/**
 * Verbindet den Spieltisch mit der Sitzung; Aufbau und Stile unter `ui/table/`. Allein gegen Bots
 * sitzt auf Wunsch Max Weber als Trainer mit am Tisch (W16) – er rechnet im eigenen Browser,
 * nichts davon geht über das Netz.
 */
export function Table({ view, client, host, absent, onLeave, solo = false }: Props) {
  const { on } = useSyncExternalStore(tutorSettings.subscribe, tutorSettings.getSnapshot);
  const tutor = useTutorSession(solo && on && view.you !== null && !PRUEF, view);
  const onAct = (action: PlayerAction) => {
    const move = tutorMove(action);
    if (move) tutor?.noteMove(move);
    client.act(action);
  };
  const common = {
    view,
    onAct,
    onNext: host ? () => host.nextHand() : null,
    onLeave,
    absent,
    onStandInNow: host ? (seat: number) => host.standInNow(seat) : null,
  };
  if (PRUEF) return <PruefTisch {...common} />;
  return (
    <TutorProvider session={tutor}>
      <TableBoard
        {...common}
        onReplaceWithBot={host ? (seat) => host.replaceWithBot(seat) : null}
      />
    </TutorProvider>
  );
}
