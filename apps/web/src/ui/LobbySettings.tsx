import { BOT_STRENGTHS, TARGET_SCORES, type RuleOptions, type TableView } from '@schafkopf/core';
import type { HostSession } from '@schafkopf/net';
import { useId } from 'react';
import { RULES_TEXT as T } from '../i18n/de';
import { cardTheme, cardThemesFor, ownFaceCount } from './cardTheme';
import { CardSetPreview } from './CardSetPreview';

interface Props {
  view: TableView;
  host: HostSession;
}

/**
 * Tischregeln des Gastgebers in der Lobby; jede gültige Änderung gilt sofort für alle. Seit W7
 * Watten: Spielart (vorerst nur Südtirol, zur Ansicht), Spielziel, Kartenbild und Spielstärke.
 * Bayerisch kommt mit W4/W9, die Südtiroler Optionen mit W6.
 */
export function LobbySettings({ view, host }: Props) {
  const current: RuleOptions = view.rules;
  const targetGroup = useId();
  const strengthGroup = useId();
  const cardSetGroup = useId();
  const theme = cardTheme(current.cardSet);
  const change = (patch: Partial<RuleOptions>) => host.setRules({ ...current, ...patch });

  return (
    <div className="regeln-einstellung">
      <fieldset className="regeln-einstellung__gruppe">
        <legend>{T.variant}</legend>
        <p className="hint">
          {T.variantName[current.variant]}, {current.blind ? T.blind : T.open}. {T.variantLater}
        </p>
      </fieldset>

      <fieldset className="regeln-einstellung__gruppe">
        <legend>{T.targetScore}</legend>
        <div className="row">
          {TARGET_SCORES.map((n) => (
            <label key={n} className="check">
              <input
                type="radio"
                name={targetGroup}
                value={n}
                checked={current.targetScore === n}
                onChange={() => change({ targetScore: n })}
              />
              {T.targetScoreName(n)}
            </label>
          ))}
        </div>
        <p className="hint">{T.targetScoreHint}</p>
      </fieldset>

      <fieldset className="regeln-einstellung__gruppe">
        <legend>{T.cardSet}</legend>
        <div className="kartenbild">
          {cardThemesFor(current.variant).map((t) => (
            <label key={t.id} className="check kartenbild__wahl">
              <span>
                <input
                  type="radio"
                  name={cardSetGroup}
                  value={t.id}
                  checked={theme.id === t.id}
                  onChange={() => change({ cardSet: t.id })}
                />
                {t.label}
              </span>
              <CardSetPreview theme={t} />
            </label>
          ))}
        </div>
        <p className="hint">
          {T.cardSetHint}
          {theme.draft && ` ${T.cardSetDraft(ownFaceCount(theme), 32)}`}
          {theme.credits.map((c) => ` ${c}.`)}
        </p>
      </fieldset>

      <fieldset className="regeln-einstellung__gruppe">
        <legend>{T.botStrength}</legend>
        <div className="row">
          {BOT_STRENGTHS.map((strength) => (
            <label key={strength} className="check">
              <input
                type="radio"
                name={strengthGroup}
                value={strength}
                checked={current.botStrength === strength}
                onChange={() => change({ botStrength: strength })}
              />
              {T.botStrengthName[strength]}
            </label>
          ))}
        </div>
        <p className="hint">{T.botStrengthHint}</p>
      </fieldset>
    </div>
  );
}
