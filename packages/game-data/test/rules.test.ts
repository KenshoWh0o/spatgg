import { describe, expect, it } from 'vitest';
import { assetFile, augmentTierOdds, championRecordPaths, curveValues, encounterAssets, encounterCurves, encounterText, encounterWeights, parseAugmentTiers, plannerCodeIn, poolByCost, poolSizes, shopFromFiles } from '../src/rules';

const tiers = [
  {
    Type: 'DataTable',
    Rows: {
      NewRow: { Tiers: [{ TagName: 'Augment.Tier.Silver' }, { TagName: 'Augment.Tier.Gold' }, { TagName: 'Augment.Tier.Gold' }], RollWeight: 3 },
      NewRow_0: { Tiers: [{ TagName: 'Augment.Tier.Silver' }, { TagName: 'Augment.Tier.Silver' }, { TagName: 'Augment.Tier.Prismatic' }], RollWeight: 1 },
      NewRow_1: { Tiers: [{ TagName: 'Augment.Tier.Gold' }, { TagName: 'Augment.Tier.Gold' }, { TagName: 'Augment.Tier.Gold' }], RollWeight: 4 },
      NewRow_2: { Tiers: [{ TagName: 'Augment.Tier.Gold' }, { TagName: 'Augment.Tier.Silver' }, { TagName: 'Augment.Tier.Silver' }], RollWeight: 0 },
    },
  },
];

describe('règles lues dans les fichiers du jeu', () => {
  it('lit les suites de rangs d’augment et ignore celles de poids nul', () => {
    expect(parseAugmentTiers(tiers)).toEqual([
      { tiers: ['silver', 'gold', 'gold'], weight: 3 },
      { tiers: ['silver', 'silver', 'prismatic'], weight: 1 },
      { tiers: ['gold', 'gold', 'gold'], weight: 4 },
    ]);
  });

  it('donne les chances du prochain rang selon ceux déjà vus', () => {
    const rows = parseAugmentTiers(tiers);
    expect(augmentTierOdds(rows, [])).toEqual({ silver: 0.5, gold: 0.5, prismatic: 0 });
    expect(augmentTierOdds(rows, ['silver'])).toEqual({ silver: 0.25, gold: 0.75, prismatic: 0 });
    expect(augmentTierOdds(rows, ['silver', 'silver'])).toEqual({ silver: 0, gold: 0, prismatic: 1 });
    expect(augmentTierOdds(rows, ['prismatic'])).toBeNull();
  });

  it('lit une courbe par niveau, constante entre deux points', () => {
    const curve = [{ Rows: { OneCostOdds: { InterpMode: 'RCIM_Constant', Keys: [{ Time: 1, Value: 1 }, { Time: 3, Value: 0.75 }, { Time: 4, Value: 0.55 }] } } }];
    expect(curveValues(curve, 'OneCostOdds', [1, 2, 3, 4, 5])).toEqual([1, 1, 0.75, 0.55, 0.55]);
  });

  it('interpole une courbe linéaire', () => {
    const curve = [{ Rows: { Streak: { InterpMode: 'RCIM_Linear', Keys: [{ Time: 4, Value: 1 }, { Time: 6, Value: 3 }] } } }];
    expect(curveValues(curve, 'Streak', [4, 5, 6, 9])).toEqual([1, 2, 3, 3]);
  });

  it('rattache à chaque rencontre son poids de tirage', () => {
    const table = [
      {
        Type: 'TFTDataTable',
        Properties: {
          Rows: [
            { Data: { ObjectName: "TFTEncounterData'DA_19_GoldenGala'" }, WeightCalculation: { ObjectName: "TFTDefaultWeightCalculation'T:W_1'" } },
            { Data: { AssetPathName: '/Set_19/E/DA_19_Superstar.DA_19_Superstar' }, WeightCalculation: { ObjectName: "TFTDefaultWeightCalculation'T:W_2'" } },
          ],
        },
      },
      { Type: 'TFTDefaultWeightCalculation', Name: 'W_1', Properties: { Weight: 3 } },
      { Type: 'TFTDefaultWeightCalculation', Name: 'W_2', Properties: { Weight: 1 } },
    ];
    expect(encounterWeights(table)).toEqual({ DA_19_GoldenGala: 0.75, DA_19_Superstar: 0.25 });
  });

  it('lit le code du planificateur dans la fiche d’un champion', () => {
    expect(plannerCodeIn([{ Properties: { TeamPlannerCode: 1097 } }])).toBe(1097);
    expect(plannerCodeIn([{ Properties: {} }])).toBeNull();
  });
});

describe('réserve de champions', () => {
  it('lit le nombre d’exemplaires de départ de chaque champion', () => {
    const table = [
      {
        Type: 'TFTDataTable',
        Properties: {
          Rows: [
            { Data: { AssetPathName: '/Set_19/C/DA_Jinx19.DA_Jinx19' }, WeightCalculation: { ObjectName: "X'T:P_0'" } },
            { Data: { AssetPathName: '/Set_19/C/DA_Elise19.DA_Elise19' }, WeightCalculation: { ObjectName: "X'T:P_1'" } },
          ],
        },
      },
      { Name: 'P_0', Properties: { StartingPoolCount: 10 } },
      { Name: 'P_1', Properties: { StartingPoolCount: 30 } },
    ];
    expect(poolSizes(table)).toEqual({ DA_Jinx19: 10, DA_Elise19: 30 });
  });

  it('résume la boutique : chances par niveau, XP et réserve par coût', () => {
    const odds = [
      {
        Rows: {
          OneCostOdds: { InterpMode: 'RCIM_Constant', Keys: [{ Time: 1, Value: 1 }, { Time: 3, Value: 0.75 }] },
          TwoCostOdds: { InterpMode: 'RCIM_Constant', Keys: [{ Time: 1, Value: 0 }, { Time: 3, Value: 0.25 }] },
          ThreeCostOdds: { InterpMode: 'RCIM_Constant', Keys: [{ Time: 1, Value: 0 }] },
          FourCostOdds: { InterpMode: 'RCIM_Constant', Keys: [{ Time: 1, Value: 0 }] },
          FiveCostOdds: { InterpMode: 'RCIM_Constant', Keys: [{ Time: 1, Value: 0 }] },
        },
      },
    ];
    const xp = [{ Rows: { ExpBreakpoints: { InterpMode: 'RCIM_Constant', Keys: [{ Time: 1, Value: 2 }, { Time: 3, Value: 6 }, { Time: 10, Value: 0 }] } } }];
    const shop = shopFromFiles({ odds, xp, pool: { A: 30, B: 30, C: 9 }, costs: { A: 1, B: 1, C: 7 } });
    expect(shop.levels[1]).toEqual({ level: 2, odds: [100, 0, 0, 0, 0] });
    expect(shop.levels[2]).toEqual({ level: 3, odds: [75, 25, 0, 0, 0] });
    expect(shop.levels).toHaveLength(10);
    expect(shop.xpToNext['2']).toBe(2);
    expect(shop.xpToNext['3']).toBe(6);
    expect(shop.xpToNext['10']).toBeUndefined();
    expect(shop.copiesPerChampion).toEqual({ '1': 30, '7': 9 });
  });

  it('refuse une réserve différente pour deux champions de même coût', () => {
    expect(() => poolByCost({ A: 30, B: 25 }, { A: 1, B: 1 })).toThrow(/coût 1/);
  });
});

describe('fiches des champions', () => {
  it('cherche la fiche dans le dossier de l’illustration, puis un cran plus bas', () => {
    const icon = 'tft/plugins/gamefeatures/set_19/content/champions/sona/champion/icon/t_sona19_square.png';
    expect(championRecordPaths(icon, ['DA_Sona19'])).toEqual([
      'tft/plugins/gamefeatures/set_19/content/champions/sona/da_sona19.json',
      'tft/plugins/gamefeatures/set_19/content/champions/sona/champion/da_sona19.json',
      'tft/plugins/gamefeatures/set_19/content/champions/sona/sona/da_sona19.json',
    ]);
    expect(championRecordPaths('ailleurs/image.png', ['DA_Sona19'])).toEqual([]);
  });
});

describe('textes des rencontres', () => {
  const record = [
    {
      Type: 'TFTEncounterData',
      Properties: {
        AnnouncementText: { Key: 'A1', SourceString: 'Mel changes the first augment.' },
        PostSpawnText: { Key: 'P1', SourceString: 'On Stage <TFTCurveTable row="stage"/>-<TFTCurveTable row="round"/>, gain gold.' },
      },
    },
    { Type: 'TFTRichTextCurveTableDataComponent', Properties: { CurveTable: { AssetPathName: '/Set_Shared/Encounters/X/CT_X.CT_X' } } },
  ];
  const curves = [
    { Rows: { stage: { InterpMode: 'RCIM_Constant', Keys: [{ Time: 0, Value: 4 }] }, round: { InterpMode: 'RCIM_Constant', Keys: [{ Time: 0, Value: 7 }] } } },
  ];

  it('retrouve le fichier d’une ressource du jeu', () => {
    expect(assetFile('/Set_19/Encounters/ItemForge/DA_19_ItemForge.DA_19_ItemForge')).toBe(
      'tft/plugins/gamefeatures/set_19/content/encounters/itemforge/da_19_itemforge.json',
    );
    expect(encounterCurves(record)).toBe('/Set_Shared/Encounters/X/CT_X.CT_X');
  });

  it('prend la traduction du jeu et y écrit les valeurs', () => {
    const fr = { P1: 'Au stage <TFTCurveTable row="stage"/>-<TFTCurveTable row="round"/>, gagnez des PO.', A1: 'Mel change le premier augment.' };
    expect(encounterText(record, curves, fr, 'PostSpawnText')).toBe('Au stage 4-7, gagnez des PO.');
    expect(encounterText(record, curves, {}, 'PostSpawnText')).toBe('On Stage 4-7, gain gold.');
    expect(encounterText(record, null, fr, 'AnnouncementText')).toBe('Mel change le premier augment.');
    expect(encounterText([], null, fr, 'PostSpawnText')).toBeNull();
  });

  it('liste les fiches à lire', () => {
    const table = [{ Type: 'TFTDataTable', Properties: { Rows: [{ Data: { AssetPathName: '/Set_19/E/DA_19_A.DA_19_A' }, WeightCalculation: {} }] } }];
    expect(encounterAssets(table)).toEqual({ DA_19_A: '/Set_19/E/DA_19_A.DA_19_A' });
  });
});
