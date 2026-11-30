import { describe, expect, it } from 'vitest';
import {
  DEFAULT_RULES,
  type RuleSet,
  defaultRules,
  parseRuleOptions,
  withRuleOptions,
} from '../../src/watten';

const SUEDTIROL = defaultRules('suedtirol');
const BAYERISCH = defaultRules('bayerisch');

describe('Standardregeln', () => {
  // Zeile für Zeile wie die Tabelle in REGELN 6; Optionen mit „–“ stehen auf ihrem Standard.
  it('entsprechen für Südtirol der Spalte „Standard S“', () => {
    expect(SUEDTIROL).toEqual<RuleSet>({
      variant: 'suedtirol',
      targetScore: 15,
      blind: true,
      bidOnlyOnTurn: false,
      allowNichts: false,
      schoenere: true,
      schlagtausch: true,
      dealerSeesStock: false,
      zugebenAufGuaten: true,
      weliAlwaysTrump: false,
      weliGuate: false,
      guateZuSchellenAss: 'sieben',
      ersterStichOffen: true,
      gestrichenBid: 4,
      gestrichenMinLead: 4,
      gestrichenDeclinePoints: 2,
      abhebenKritische: true,
      trumpfOderKritischOnlyFirstTrick: true,
      trumpfOderKritischPartner: 'nurTrumpf',
      maschine: 'aus',
      botStrength: 'normal',
      cardSet: 'salzburger',
    });
  });

  it('entsprechen für bayerisch der Spalte „Standard B“', () => {
    expect(BAYERISCH).toEqual<RuleSet>({
      variant: 'bayerisch',
      targetScore: 15,
      blind: false,
      bidOnlyOnTurn: false,
      allowNichts: false,
      schoenere: false,
      schlagtausch: false,
      dealerSeesStock: false,
      zugebenAufGuaten: true,
      weliAlwaysTrump: false,
      weliGuate: false,
      guateZuSchellenAss: 'sieben',
      ersterStichOffen: true,
      gestrichenBid: 3,
      gestrichenMinLead: 0,
      gestrichenDeclinePoints: 2,
      abhebenKritische: true,
      trumpfOderKritischOnlyFirstTrick: true,
      trumpfOderKritischPartner: 'nurTrumpf',
      maschine: 'aus',
      botStrength: 'normal',
      cardSet: 'bayerisch',
    });
  });

  it('beginnen einen neuen Tisch mit Südtiroler Watten', () => {
    expect(DEFAULT_RULES).toEqual(SUEDTIROL);
  });

  it('sind jedes Mal ein neues Objekt', () => {
    const rules = defaultRules('suedtirol');
    rules.targetScore = 11;
    expect(defaultRules('suedtirol').targetScore).toBe(15);
    expect(DEFAULT_RULES.targetScore).toBe(15);
  });
});

describe('parseRuleOptions: gültige Eingaben', () => {
  it.each([SUEDTIROL, BAYERISCH])('nimmt die Standardregeln an ($variant)', (rules) => {
    const parsed = parseRuleOptions(JSON.parse(JSON.stringify(rules)));
    expect(parsed).toEqual(rules);
    expect(parsed).not.toBe(rules);
  });

  const suedtirolChanges: Partial<RuleSet>[] = [
    { targetScore: 11 },
    { targetScore: 18 },
    { blind: false },
    { bidOnlyOnTurn: true },
    { schoenere: false },
    { schlagtausch: false },
    { dealerSeesStock: true },
    { zugebenAufGuaten: false },
    { weliAlwaysTrump: true },
    { weliGuate: true },
    { guateZuSchellenAss: 'weli' },
    { ersterStichOffen: false },
    { gestrichenBid: 'aus' },
    { gestrichenBid: 3 },
    { gestrichenMinLead: 0 },
    { gestrichenMinLead: 7 },
    { gestrichenDeclinePoints: 3 },
    { botStrength: 'anfaenger' },
    { botStrength: 'stark' },
    { cardSet: 'tiroler-2' },
  ];
  it.each(suedtirolChanges)('übernimmt in Südtirol %j', (change) => {
    const input = { ...SUEDTIROL, ...change };
    expect(parseRuleOptions(input)).toEqual(input);
  });

  const bayerischChanges: Partial<RuleSet>[] = [
    { targetScore: 11 },
    { bidOnlyOnTurn: true },
    { schoenere: true },
    { schlagtausch: true },
    { gestrichenBid: 'aus' },
    { gestrichenMinLead: 4 },
    { abhebenKritische: false },
    { trumpfOderKritischOnlyFirstTrick: false },
    { trumpfOderKritischPartner: 'wieGegner' },
    { maschine: 'aufdecken' },
  ];
  it.each(bayerischChanges)('übernimmt bayerisch %j', (change) => {
    const input = { ...BAYERISCH, ...change };
    expect(parseRuleOptions(input)).toEqual(input);
  });

  it('lässt unbekannte Felder weg', () => {
    expect(parseRuleOptions({ ...SUEDTIROL, players: 4, tariff: {} })).toEqual(SUEDTIROL);
  });

  it('setzt bayerisch die Südtiroler Optionen auf ihren Standard zurück', () => {
    const parsed = parseRuleOptions({
      ...BAYERISCH,
      blind: true,
      allowNichts: true,
      dealerSeesStock: true,
      zugebenAufGuaten: false,
      weliAlwaysTrump: true,
      weliGuate: true,
      guateZuSchellenAss: 'weli',
      ersterStichOffen: false,
    });
    expect(parsed).toEqual(BAYERISCH);
  });

  it('setzt in Südtirol die bayerischen Optionen auf ihren Standard zurück', () => {
    const parsed = parseRuleOptions({
      ...SUEDTIROL,
      abhebenKritische: false,
      trumpfOderKritischOnlyFirstTrick: false,
      trumpfOderKritischPartner: 'wieGegner',
      maschine: 'aufdecken',
    });
    expect(parsed).toEqual(SUEDTIROL);
  });
});

describe('parseRuleOptions: kaputte Eingaben', () => {
  it.each([undefined, null, 0, 'suedtirol', true, [], [SUEDTIROL], {}])('lehnt %j ab', (raw) => {
    expect(parseRuleOptions(raw)).toBeNull();
  });

  const fields = Object.keys(SUEDTIROL) as (keyof RuleSet)[];

  it.each(fields)('braucht das Feld %s', (field) => {
    const input: Record<string, unknown> = { ...SUEDTIROL };
    delete input[field];
    expect(parseRuleOptions(input)).toBeNull();
  });

  // Auch Felder, die in der Variante wirkungslos sind, müssen die richtige Form haben.
  it.each(fields)('prüft die Form von %s in beiden Varianten', (field) => {
    for (const rules of [SUEDTIROL, BAYERISCH]) {
      for (const bad of [null, {}, [], -1, 'Quatsch!']) {
        expect(parseRuleOptions({ ...rules, [field]: bad }), JSON.stringify(bad)).toBeNull();
      }
    }
  });

  it.each([
    ['variant', 'tirol'],
    ['targetScore', 21],
    ['targetScore', 12],
    ['targetScore', '15'],
    ['blind', 1],
    ['bidOnlyOnTurn', 'false'],
    ['gestrichenBid', 2],
    ['gestrichenBid', 5],
    ['gestrichenBid', '4'],
    ['gestrichenMinLead', 1.5],
    ['gestrichenMinLead', '4'],
    ['gestrichenMinLead', Number.NaN],
    ['gestrichenMinLead', Number.POSITIVE_INFINITY],
    ['gestrichenDeclinePoints', 4],
    ['guateZuSchellenAss', '7'],
    ['trumpfOderKritischPartner', 'frei'],
    ['maschine', true],
    ['botStrength', 'profi'],
    ['cardSet', ''],
    ['cardSet', 'Bayerisch'],
    ['cardSet', '../karten'],
    ['cardSet', 'a'.repeat(33)],
  ])('lehnt %s = %j ab', (field, value) => {
    expect(parseRuleOptions({ ...SUEDTIROL, [field]: value })).toBeNull();
  });

  it('nimmt „nichts ansagen“ in Südtirol an (seit W6), lehnt Unsinn ab', () => {
    expect(parseRuleOptions({ ...SUEDTIROL, allowNichts: true })?.allowNichts).toBe(true);
    expect(parseRuleOptions({ ...SUEDTIROL, allowNichts: 'ja' })).toBeNull();
  });
});

describe('withRuleOptions', () => {
  it('übernimmt geprüfte Einstellungen, ohne die alten zu ändern', () => {
    const before = defaultRules('suedtirol');
    const after = withRuleOptions(before, { ...BAYERISCH, targetScore: 11 });
    expect(after).toEqual({ ...BAYERISCH, targetScore: 11 });
    expect(before).toEqual(SUEDTIROL);
  });
});
