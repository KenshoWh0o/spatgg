import type { Metadata } from "next";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { AmbientArt } from "@/components/page/AmbientArt";
import { DataNotes } from "@/components/page/DataNotes";
import { JumpNav } from "@/components/page/JumpNav";
import { PageIntro } from "@/components/page/PageIntro";
import {
  RerollCalculator,
  type ShopData,
} from "@/components/reroll/RerollCalculator";
import { championById, game, tr } from "@/lib/game";
import styles from "./page.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("tools.reroll");
  return { title: t("title") };
}

const COSTS = [1, 2, 3, 4, 5] as const;

/** En-tête de colonne d'un coût : pastille de la couleur du coût, puis « 3 PO ». */
function CostHead({ cost, label }: { cost: number; label: string }) {
  return (
    <span className={styles.costHead} data-cost={cost}>
      <span className={styles.dot} aria-hidden="true" />
      {label}
    </span>
  );
}

export default async function Page() {
  const t = await getTranslations("tools");
  const tx = await getTranslations("reroll");
  const locale = await getLocale();
  const format = await getFormatter();
  const { shop } = game;

  // Champions présents dans la boutique dès le début : les champions à débloquer en sont exclus
  // (ils n'apparaissent qu'une fois débloqués, dans la case la plus à droite).
  const unlockable = new Set(game.unlocks.map((u) => u.champion));
  const championsInPool: Record<number, number> = {};
  for (const cost of COSTS) {
    championsInPool[cost] = game.champions.filter(
      (c) => c.cost === cost && !unlockable.has(c.id),
    ).length;
  }
  const unlockableByCost = COSTS.map(
    (cost) =>
      game.champions.filter((c) => c.cost === cost && unlockable.has(c.id))
        .length,
  );

  const poolRows = [
    {
      label: tx("copiesColumn"),
      values: COSTS.map((cost) => shop.copiesPerChampion[cost]),
    },
    {
      label: tx("championsColumn"),
      values: COSTS.map((cost) => championsInPool[cost]),
    },
    {
      label: tx("totalColumn"),
      values: COSTS.map(
        (cost) => shop.copiesPerChampion[cost] * championsInPool[cost],
      ),
    },
    { label: tx("unlockableColumn"), values: unlockableByCost },
  ];

  const data: ShopData = {
    odds: shop.levels.map((l) => [...l.odds]),
    copiesPerChampion: shop.copiesPerChampion,
    championsInPool,
  };

  // XP cumulée pour atteindre chaque niveau depuis le niveau 1.
  const steps = Object.entries(shop.xpToNext)
    .map(([level, xp]) => ({ level: Number(level), xp }))
    .sort((a, b) => a.level - b.level);
  const xpRows = steps.map((row, i) => ({
    ...row,
    total: steps.slice(0, i + 1).reduce((sum, s) => sum + s.xp, 0),
  }));

  const art =
    championById.get("DA_19_Ahri")?.art ??
    championById.get("DA_Jinx19")?.art ??
    game.champions[0].splash;

  return (
    <>
      <AmbientArt src={art} />
      <PageIntro
        title={t("reroll.title")}
        intro={t("reroll.intro")}
        back={{ href: "/", label: t("back") }}
      >
        <JumpNav
          label={tx("jumpLabel")}
          links={[
            { href: "#calculator", label: tx("jumpCalculator") },
            { href: "#odds", label: tx("oddsTitle") },
            { href: "#pool", label: tx("poolTitle") },
            { href: "#xp", label: tx("xpTitle") },
          ]}
        />
      </PageIntro>

      <section
        id="calculator"
        className={styles.section}
        aria-labelledby="calculator-title"
      >
        <h2 id="calculator-title" className={styles.heading}>
          {tx("calculatorTitle")}
        </h2>
        <p className={styles.lead}>{tx("calculatorIntro")}</p>
        <RerollCalculator shop={data} />
      </section>

      <div className={styles.reference}>
        <section
          id="odds"
          className={`${styles.section} ${styles.odds}`}
          aria-labelledby="odds-title"
        >
          <h2 id="odds-title" className={styles.heading}>
            {tx("oddsTitle")}
          </h2>
          <p className={styles.lead}>{tx("oddsIntro")}</p>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <caption className="sr-only">{tx("oddsCaption")}</caption>
              <thead>
                <tr>
                  <th scope="col">{tx("levelColumn")}</th>
                  {COSTS.map((cost) => (
                    <th key={cost} scope="col" className={styles.num}>
                      <CostHead cost={cost} label={tx("costValue", { cost })} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {shop.levels
                  .filter((l) => l.level >= 3)
                  .map((l) => (
                    <tr key={l.level}>
                      <th scope="row">{l.level}</th>
                      {l.odds.map((odds, i) => (
                        <td
                          key={i}
                          className={styles.num}
                          data-zero={odds === 0 || undefined}
                        >
                          {odds === 0
                            ? "—"
                            : format.number(odds / 100, { style: "percent" })}
                        </td>
                      ))}
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </section>

        <section
          id="pool"
          className={styles.section}
          aria-labelledby="pool-title"
        >
          <h2 id="pool-title" className={styles.heading}>
            {tx("poolTitle")}
          </h2>
          <p className={styles.lead}>{tx("poolIntro")}</p>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <caption className="sr-only">{tx("poolCaption")}</caption>
              <thead>
                <tr>
                  <td />
                  {COSTS.map((cost) => (
                    <th key={cost} scope="col" className={styles.num}>
                      <CostHead cost={cost} label={tx("costValue", { cost })} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {poolRows.map((row) => (
                  <tr key={row.label}>
                    <th scope="row" className={styles.rowHead}>
                      {row.label}
                    </th>
                    {row.values.map((value, i) => (
                      <td
                        key={COSTS[i]}
                        className={styles.num}
                        data-zero={value === 0 || undefined}
                      >
                        {value}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section id="xp" className={styles.section} aria-labelledby="xp-title">
          <h2 id="xp-title" className={styles.heading}>
            {tx("xpTitle")}
          </h2>
          <p className={styles.lead}>{tx("xpIntro")}</p>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <caption className="sr-only">{tx("xpCaption")}</caption>
              <thead>
                <tr>
                  <th scope="col">{tx("stepColumn")}</th>
                  <th scope="col" className={styles.num}>
                    {tx("xpColumn")}
                  </th>
                  <th scope="col" className={styles.num}>
                    {tx("buysColumn")}
                  </th>
                  <th scope="col" className={styles.num}>
                    {tx("totalXpColumn")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {xpRows.map((row) => (
                  <tr key={row.level}>
                    <th scope="row">
                      {tx("stepValue", { from: row.level, to: row.level + 1 })}
                    </th>
                    <td className={styles.num}>{row.xp}</td>
                    <td className={styles.num}>{Math.ceil(row.xp / 4)}</td>
                    <td className={styles.num}>{row.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <DataNotes
        title={tx("dataTitle")}
        notes={[
          ...shop.notes.map((note) => tr(note, locale)),
          tx("dataModel"),
          tx("dataUnlockables"),
          tx("dataLimits"),
          tx("dataBuys"),
          tx("dataSources", {
            sources: shop.sources.map((s) => s.label).join(", "),
          }),
        ]}
      />
    </>
  );
}
