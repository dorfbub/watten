import type { TableView } from '@schafkopf/core';
import type { AbsentSeatInfo, ClientSession, HostSession } from '@schafkopf/net';
import { PruefTisch } from './PruefTisch';

interface Props {
  view: TableView;
  client: ClientSession;
  host: HostSession | null;
  absent: AbsentSeatInfo[];
  onLeave: () => void;
}

/**
 * Verbindet den Spieltisch mit der Sitzung. Seit W7 ist das der Prüftisch; der Schafkopf-Tisch
 * unter `ui/table/` ist abgeklemmt und wird in W8 zum Watten-Tisch umgebaut. Der Trainer (T2)
 * kommt in W16 zurück.
 */
export function Table({ view, client, host, absent, onLeave }: Props) {
  return (
    <PruefTisch
      view={view}
      onAct={(action) => client.act(action)}
      onNext={host ? () => host.nextHand() : null}
      onLeave={onLeave}
      absent={absent}
      onStandInNow={host ? (seat) => host.standInNow(seat) : null}
    />
  );
}
