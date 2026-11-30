import type { TableView } from '@schafkopf/core';
import type { AbsentSeatInfo, ClientSession, HostSession } from '@schafkopf/net';
import { PruefTisch } from './PruefTisch';
import { TableBoard } from './table/TableBoard';

interface Props {
  view: TableView;
  client: ClientSession;
  host: HostSession | null;
  absent: AbsentSeatInfo[];
  onLeave: () => void;
}

/**
 * Den schlichten Prüftisch aus W7 gibt es weiter mit `?pruef` in der Adresse – für e2e-Tests und
 * zum Nachsehen, was genau in der eigenen Sicht steht.
 */
const PRUEF = typeof location !== 'undefined' && new URLSearchParams(location.search).has('pruef');

/**
 * Verbindet den Spieltisch mit der Sitzung; Aufbau und Stile unter `ui/table/`. Der Trainer (T2)
 * kommt mit W16 für Watten zurück.
 */
export function Table({ view, client, host, absent, onLeave }: Props) {
  const common = {
    view,
    onAct: client.act.bind(client),
    onNext: host ? () => host.nextHand() : null,
    onLeave,
    absent,
    onStandInNow: host ? (seat: number) => host.standInNow(seat) : null,
  };
  if (PRUEF) return <PruefTisch {...common} />;
  return (
    <TableBoard {...common} onReplaceWithBot={host ? (seat) => host.replaceWithBot(seat) : null} />
  );
}
