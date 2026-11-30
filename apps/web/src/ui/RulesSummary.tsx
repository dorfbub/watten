import type { RuleSet } from '@schafkopf/core';
import { RULES_TEXT as T } from '../i18n/de';
import { cardTheme } from './cardTheme';
import { CardSetPreview } from './CardSetPreview';

/** Die Tischregeln zum Lesen – für Gäste in der Lobby und am Prüftisch. */
export function RulesSummary({ rules }: { rules: RuleSet }) {
  const theme = cardTheme(rules.cardSet);
  return (
    <dl className="regeln">
      <dt>{T.variant}</dt>
      <dd>
        {T.variantName[rules.variant]}, {rules.blind ? T.blind : T.open}
      </dd>
      <dt>{T.targetScore}</dt>
      <dd>{T.targetScoreName(rules.targetScore)}</dd>
      <dt>{T.botStrength}</dt>
      <dd>{T.botStrengthName[rules.botStrength]}</dd>
      <dt>{T.cardSet}</dt>
      <dd className="kartenbild__wahl">
        {theme.label}
        <CardSetPreview theme={theme} />
      </dd>
    </dl>
  );
}
