import {
  BOT_STRENGTHS,
  GESTRICHEN_BIDS,
  GESTRICHEN_DECLINE_POINTS,
  GUATE_ZU_SCHELLEN_ASS,
  TARGET_SCORES,
  type RuleOptions,
  type TableView,
} from '@schafkopf/core';
import type { HostSession } from '@schafkopf/net';
import { type ReactNode, useId, useState } from 'react';
import { RULES_TEXT as T } from '../i18n/de';
import { cardTheme, cardThemesFor, ownFaceCount } from './cardTheme';
import { CardSetPreview } from './CardSetPreview';

interface Props {
  view: TableView;
  host: HostSession;
}

/**
 * Tischregeln des Gastgebers in der Lobby; jede gültige Änderung gilt sofort für alle. Seit W7
 * Watten: Spielart (vorerst nur Südtirol, zur Ansicht), Spielziel, die Südtiroler Regeln (W6),
 * Kartenbild und Spielstärke. Bayerisch kommt mit W4/W9.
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

      {current.variant === 'suedtirol' && <SuedtirolOptions current={current} change={change} />}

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
        <p className="hint">{T.botStrengthHint[current.botStrength]}</p>
      </fieldset>
    </div>
  );
}

type Toggle = keyof typeof T.options;
type Change = (patch: Partial<RuleOptions>) => void;

/** Ein Schalter mit Hinweis darunter; `disabled` für Optionen, die der Kern noch nicht kann. */
function OptionCheck({
  name,
  current,
  change,
  disabled = false,
}: {
  name: Toggle;
  current: RuleOptions;
  change: Change;
  disabled?: boolean;
}) {
  const hintId = useId();
  const [label, hint] = T.options[name];
  return (
    <>
      <label className="check">
        <input
          type="checkbox"
          checked={current[name]}
          disabled={disabled}
          aria-describedby={hintId}
          onChange={(e) => change({ [name]: e.target.checked })}
        />
        {label}
      </label>
      <p id={hintId} className="hint">
        {hint}
      </p>
    </>
  );
}

function Radios<V extends string | number>({
  legend,
  values,
  value,
  label,
  onChange,
  hint,
}: {
  legend: string;
  values: readonly V[];
  value: V;
  label: (v: V) => string;
  onChange: (v: V) => void;
  hint?: ReactNode;
}) {
  const group = useId();
  return (
    <div className="regeln-einstellung__teil">
      <p className="regeln-einstellung__frage">{legend}</p>
      <div className="row">
        {values.map((v) => (
          <label key={String(v)} className="check">
            <input
              type="radio"
              name={group}
              value={String(v)}
              checked={value === v}
              onChange={() => onChange(v)}
            />
            {label(v)}
          </label>
        ))}
      </div>
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}

/** Die Südtiroler Optionen aus REGELN 6 (W6), gruppiert wie am Tisch: Ansage, Bieten, Rang, gestrichen. */
function SuedtirolOptions({ current, change }: { current: RuleOptions; change: Change }) {
  return (
    <>
      <fieldset className="regeln-einstellung__gruppe">
        <legend>{T.ansageGroup}</legend>
        <OptionCheck name="schoenere" current={current} change={change} />
        <OptionCheck name="schlagtausch" current={current} change={change} />
        <OptionCheck name="dealerSeesStock" current={current} change={change} />
        <OptionCheck name="ersterStichOffen" current={current} change={change} />
        <OptionCheck name="allowNichts" current={current} change={change} />
      </fieldset>

      <fieldset className="regeln-einstellung__gruppe">
        <legend>{T.rangGroup}</legend>
        <OptionCheck name="zugebenAufGuaten" current={current} change={change} />
        <OptionCheck name="weliAlwaysTrump" current={current} change={change} />
        <OptionCheck name="weliGuate" current={current} change={change} />
        <Radios
          legend={T.guateZuSchellenAss}
          values={GUATE_ZU_SCHELLEN_ASS}
          value={current.guateZuSchellenAss}
          label={(v) => T.guateZuSchellenAssName[v]}
          onChange={(v) => change({ guateZuSchellenAss: v })}
        />
      </fieldset>

      <fieldset className="regeln-einstellung__gruppe">
        <legend>{T.bietenGroup}</legend>
        <OptionCheck name="bidOnlyOnTurn" current={current} change={change} />
      </fieldset>

      <fieldset className="regeln-einstellung__gruppe">
        <legend>{T.gestrichenGroup}</legend>
        <Radios
          legend={T.gestrichenBid}
          values={GESTRICHEN_BIDS}
          value={current.gestrichenBid}
          label={T.gestrichenBidName}
          onChange={(v) => change({ gestrichenBid: v })}
        />
        {current.gestrichenBid !== 'aus' && (
          <>
            <NumberField
              label={T.gestrichenMinLead}
              value={current.gestrichenMinLead}
              min={0}
              max={14}
              error={T.invalidLead}
              hint={T.gestrichenMinLeadHint(current.gestrichenMinLead)}
              onValid={(n) => change({ gestrichenMinLead: n })}
            />
            <Radios
              legend={T.gestrichenDeclinePoints}
              values={GESTRICHEN_DECLINE_POINTS}
              value={current.gestrichenDeclinePoints}
              label={T.pointsName}
              onChange={(v) => change({ gestrichenDeclinePoints: v })}
            />
          </>
        )}
      </fieldset>
    </>
  );
}

/** Zahlenfeld, das nur gültige Werte weitergibt (Tippfehler bleiben stehen, bis sie passen). */
function NumberField({
  label,
  value,
  min,
  max,
  error,
  hint,
  onValid,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  error: string;
  hint: string;
  onValid: (n: number) => void;
}) {
  const [text, setText] = useState(String(value));
  const n = Number(text);
  const valid = text.trim() !== '' && Number.isInteger(n) && n >= min && n <= max;
  return (
    <label className="regeln-einstellung__zahl">
      {label}
      <input
        className="field__input"
        type="text"
        inputMode="numeric"
        value={text}
        aria-invalid={!valid}
        onChange={(e) => {
          setText(e.target.value);
          const m = Number(e.target.value);
          if (e.target.value.trim() !== '' && Number.isInteger(m) && m >= min && m <= max) {
            onValid(m);
          }
        }}
      />
      <span className="hint">{valid ? hint : error}</span>
    </label>
  );
}
