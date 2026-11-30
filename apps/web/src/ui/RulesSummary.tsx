import type { RuleSet } from '@schafkopf/core';
import { Fragment } from 'react';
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
      {rules.variant === 'suedtirol' && <SuedtirolRules rules={rules} />}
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

const TOGGLES = [
  'schoenere',
  'schlagtausch',
  'dealerSeesStock',
  'ersterStichOffen',
  'allowNichts',
  'bidOnlyOnTurn',
  'zugebenAufGuaten',
  'weliAlwaysTrump',
  'weliGuate',
] as const;

/** Die Südtiroler Optionen (W6) zum Lesen. */
function SuedtirolRules({ rules }: { rules: RuleSet }) {
  const yesNo = (b: boolean) => (b ? T.yes : T.no);
  return (
    <>
      {TOGGLES.map((key) => (
        <Fragment key={key}>
          <dt>{T.options[key][0]}</dt>
          <dd>{yesNo(rules[key])}</dd>
        </Fragment>
      ))}
      <dt>{T.guateZuSchellenAss}</dt>
      <dd>{T.guateZuSchellenAssName[rules.guateZuSchellenAss]}</dd>
      <dt>{T.gestrichenBid}</dt>
      <dd>
        {T.gestrichenBidName(rules.gestrichenBid)}
        {rules.gestrichenBid !== 'aus' &&
          ` (${T.gestrichenMinLeadHint(rules.gestrichenMinLead)}; abgelehnt: ${T.pointsName(
            rules.gestrichenDeclinePoints,
          )})`}
      </dd>
    </>
  );
}
