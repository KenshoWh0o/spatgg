'use client';

import { useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import { useTranslations } from 'next-intl';
import { Icon } from '@/components/icons/Icon';
import { useEarlyInput } from '@/lib/early-input';
import {
  BOARD_COLS,
  BOARD_ROWS,
  computeTraits,
  emptyBoard,
  exportTeam,
  firstFreeCell,
  importTeam,
  teamSize,
  type Board,
  type BoardUnit,
  type PlannerChampion,
  type PlannerTrait,
} from '@/lib/planner';
import styles from './Planner.module.css';

type Props = {
  champions: PlannerChampion[];
  traits: PlannerTrait[];
  set: number;
  setCoreName: string;
  /** Traits de première ligne : leurs champions se posent devant. */
  frontlineTraits: string[];
};

const COSTS = [0, 1, 2, 3, 4, 5, 7];

export function Planner({ champions, traits, set, setCoreName, frontlineTraits }: Props) {
  const t = useTranslations('planner');
  const championMap = useMemo(() => new Map(champions.map((c) => [c.id, c])), [champions]);
  const traitMap = useMemo(() => new Map(traits.map((x) => [x.id, x])), [traits]);
  const front = useMemo(() => new Set(frontlineTraits), [frontlineTraits]);
  const isFrontline = (c: PlannerChampion) => c.traits.some((x) => front.has(x));

  const [board, setBoard] = useState<Board>(emptyBoard);
  const [selected, setSelected] = useState<number | null>(null);
  const [cost, setCost] = useState(0);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [importText, setImportText] = useState('');
  const codeRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const importRef = useRef<HTMLInputElement>(null);
  useEarlyInput(searchRef, query, setQuery);
  useEarlyInput(importRef, importText, setImportText);

  // Équipe partagée par lien (?team=<code du jeu>).
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get('team');
    if (!code) return;
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- lecture unique de l'adresse au chargement
      setBoard(importTeam(code, champions, setCoreName, isFrontline));
    } catch {
      setStatus(t('importError', { set }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const states = useMemo(() => computeTraits(board, championMap, traitMap), [board, championMap, traitMap]);
  const activeCount = states.filter((s) => s.active >= 0).length;
  const size = teamSize(board);
  const placed = new Set(board.filter(Boolean).map((u) => u!.id));
  const exported = exportTeam(board, championMap, setCoreName);

  const traitNames = (c: PlannerChampion) => c.traits.map((x) => traitMap.get(x)?.name ?? '').join(' ');
  const q = query.trim().toLocaleLowerCase();
  const pool = champions.filter(
    (c) =>
      (!cost || c.cost === cost) &&
      (!q || c.name.toLocaleLowerCase().includes(q) || traitNames(c).toLocaleLowerCase().includes(q)),
  );

  const update = (next: Board) => {
    setBoard(next);
    setStatus('');
  };

  const add = (c: PlannerChampion, cell?: number) => {
    const target = cell ?? firstFreeCell(board, isFrontline(c));
    if (target < 0 || board[target]) return;
    update(board.map((u, i) => (i === target ? { id: c.id, stars: 1 } : u)));
  };

  const move = (from: number, to: number) => {
    if (from === to) return;
    const next = board.slice();
    [next[from], next[to]] = [next[to], next[from]];
    update(next);
    setSelected(null);
  };

  const patchUnit = (index: number, change: Partial<BoardUnit>) =>
    update(board.map((u, i) => (i === index && u ? { ...u, ...change } : u)));

  const remove = (index: number) => {
    update(board.map((u, i) => (i === index ? null : u)));
    setSelected(null);
  };

  const onCell = (index: number) => {
    const unit = board[index];
    if (selected !== null && !unit) return move(selected, index);
    setSelected(unit ? (selected === index ? null : index) : null);
  };

  const copy = async (text: string, done: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setStatus(done);
    } catch {
      codeRef.current?.select();
      setStatus(t('copyFailed'));
    }
  };

  const onImport = () => {
    try {
      update(importTeam(importText, champions, setCoreName, isFrontline));
      setImportText('');
      setSelected(null);
      setStatus(t('imported'));
    } catch {
      setStatus(t('importError', { set }));
    }
  };

  const onDrop = (event: DragEvent, to: number) => {
    event.preventDefault();
    const data = event.dataTransfer.getData('text/plain');
    if (data.startsWith('cell:')) {
      // Déposer sur une case occupée échange les deux unités.
      move(Number(data.slice(5)), to);
    } else if (data.startsWith('add:')) {
      const c = championMap.get(data.slice(4));
      if (c && !board[to]) add(c, to);
    }
  };

  const selectedUnit = selected !== null ? board[selected] : null;
  const selectedChampion = selectedUnit ? championMap.get(selectedUnit.id) : undefined;

  return (
    <div className={styles.layout}>
      <div className={styles.main}>
        <section className={styles.panel} aria-label={t('board')}>
          <div className={styles.panelHead}>
            <span className={styles.size}>{t('units', { count: board.filter(Boolean).length })}</span>
            <span className={styles.level}>{t('level', { level: Math.max(1, size) })}</span>
            <span className={styles.actions}>
              <button
                type="button"
                className={styles.round}
                onClick={() => {
                  update(emptyBoard());
                  setSelected(null);
                }}
                aria-label={t('clear')}
                title={t('clear')}
              >
                <Icon name="trash" />
              </button>
              <button
                type="button"
                className={styles.round}
                disabled={!exported.code}
                onClick={() => {
                  const url = new URL(window.location.href);
                  url.searchParams.set('team', exported.code!);
                  copy(url.toString(), t('linkCopied'));
                }}
                aria-label={t('share')}
                title={t('share')}
              >
                <Icon name="share" />
              </button>
            </span>
          </div>

          <div className={styles.board}>
            {Array.from({ length: BOARD_ROWS }, (_, r) => (
              <div key={r} className={`${styles.row} ${r % 2 ? styles.offset : ''}`}>
                {Array.from({ length: BOARD_COLS }, (_, c) => {
                  const index = r * BOARD_COLS + c;
                  const unit = board[index];
                  const champion = unit ? championMap.get(unit.id) : undefined;
                  const isSelected = selected === index;
                  return (
                    <button
                      key={c}
                      type="button"
                      className={`${styles.hex} ${isSelected ? styles.selected : ''} ${
                        selected !== null && !unit ? styles.target : ''
                      }`}
                      data-cost={champion?.cost}
                      aria-pressed={unit ? isSelected : undefined}
                      aria-label={
                        champion
                          ? t('cell', { name: champion.name, stars: unit!.stars })
                          : selected !== null
                            ? t('moveHere')
                            : t('emptyCell')
                      }
                      draggable={Boolean(unit)}
                      onDragStart={(e) => e.dataTransfer.setData('text/plain', `cell:${index}`)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => onDrop(e, index)}
                      onClick={() => onCell(index)}
                    >
                      {champion ? (
                        <>
                          <img src={champion.icon} alt="" className={styles.hexFace} draggable={false} />
                          {unit!.stars > 1 ? (
                            <span className={styles.stars} aria-hidden="true">
                              {'★'.repeat(unit!.stars)}
                            </span>
                          ) : null}
                        </>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>

          {selectedUnit && selectedChampion ? (
            <div className={styles.sheet} role="group" aria-label={t('selectedTitle')}>
              <div className={styles.sheetHead}>
                <img src={selectedChampion.icon} alt="" className={styles.sheetFace} data-cost={selectedChampion.cost} />
                <span className={styles.sheetTitle}>
                  <span className={styles.sheetName}>{selectedChampion.name}</span>
                  <span className={styles.sheetTraits}>
                    {selectedChampion.traits
                      .filter((x) => !selectedChampion.forms.includes(x))
                      .map((x) => traitMap.get(x)?.name)
                      .filter(Boolean)
                      .join(', ')}
                  </span>
                </span>
                <button
                  type="button"
                  className={styles.round}
                  onClick={() => remove(selected!)}
                  aria-label={t('remove')}
                  title={t('remove')}
                >
                  <Icon name="trash" />
                </button>
                <button
                  type="button"
                  className={styles.round}
                  onClick={() => setSelected(null)}
                  aria-label={t('close')}
                  title={t('close')}
                >
                  <Icon name="close" />
                </button>
              </div>
              <span className={styles.segments} role="radiogroup" aria-label={t('stars')}>
                {([1, 2, 3] as const).map((n) => (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={selectedUnit.stars === n}
                    aria-label={t('starsValue', { count: n })}
                    className={styles.segment}
                    onClick={() => patchUnit(selected!, { stars: n })}
                  >
                    {'★'.repeat(n)}
                  </button>
                ))}
              </span>
              {selectedChampion.forms.length ? (
                <span className={styles.segments} role="radiogroup" aria-label={t('form')}>
                  {selectedChampion.forms.map((form) => (
                    <button
                      key={form}
                      type="button"
                      role="radio"
                      aria-checked={(selectedUnit.form ?? selectedChampion.forms[0]) === form}
                      className={styles.segment}
                      onClick={() => patchUnit(selected!, { form })}
                    >
                      {traitMap.get(form)?.name ?? form}
                    </button>
                  ))}
                </span>
              ) : null}
              <span className={styles.hint}>{t('moveHint')}</span>
            </div>
          ) : null}
        </section>

        <section className={styles.section} aria-labelledby="traits-title">
          <div className={styles.sectionHead}>
            <h2 id="traits-title" className={styles.heading}>
              {t('traitsTitle')}
            </h2>
            <span className={styles.meta}>{t('traitsActive', { count: activeCount })}</span>
          </div>
          {states.length ? (
            <ul className={styles.traits}>
              {states.map((s) => (
                <li
                  key={s.trait.id}
                  className={`${styles.trait} ${s.active >= 0 ? styles.on : ''}`}
                  data-style={s.style}
                  data-tip={`trait:${s.trait.id}`}
                >
                  <span className={styles.traitIcon}>
                    <img src={s.trait.icon} alt="" />
                  </span>
                  <span className={styles.traitCount}>{s.count}</span>
                  <span className={styles.traitName}>
                    {s.trait.name}
                    {s.trait.countsStars ? <span className={styles.traitNote}> ({t('starsCount')})</span> : null}
                  </span>
                  <span className={styles.steps}>
                    {s.trait.tiers.map((tier, i) => (
                      <span key={i} className={i === s.active ? styles.stepOn : styles.step}>
                        {tier.exact ? tier.minUnits : `${tier.range[0]}–${tier.range[1]}`}
                      </span>
                    ))}
                    {s.trait.tierTotal && s.trait.tierTotal > s.trait.tiers.length && !s.trait.unique ? (
                      <span className={styles.step}>{t('unknownTier')}</span>
                    ) : null}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.empty}>{t('traitsEmpty')}</p>
          )}
        </section>

      </div>

      <section className={styles.poolSection} aria-labelledby="pool-title">
        <div className={styles.sectionHead}>
          <h2 id="pool-title" className={styles.heading}>
            {t('championsTitle')}
          </h2>
          <span className={styles.meta}>{t('setLabel', { set })}</span>
        </div>
        <div className={styles.filters} role="group" aria-label={t('costFilter')}>
          {COSTS.map((value) => (
            <button
              key={value}
              type="button"
              className={styles.chip}
              aria-pressed={cost === value}
              data-cost={value || undefined}
              onClick={() => setCost(value)}
            >
              {value ? <span className={styles.dot} aria-hidden="true" /> : null}
              {value ? t('costValue', { cost: value }) : t('costAll')}
            </button>
          ))}
        </div>
        <label htmlFor="pool-search" className="sr-only">
          {t('search')}
        </label>
        <div className={styles.searchBox}>
          <Icon name="search" />
          <input
            ref={searchRef}
            id="pool-search"
            type="search"
            className={styles.searchInput}
            placeholder={t('search')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoComplete="off"
          />
        </div>
        {pool.length ? (
          <ul className={styles.pool}>
            {pool.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  className={`${styles.poolItem} ${placed.has(c.id) ? styles.placed : ''}`}
                  data-cost={c.cost}
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData('text/plain', `add:${c.id}`)}
                  onClick={() => add(c)}
                  aria-label={`${t('add', { name: c.name })}${placed.has(c.id) ? `, ${t('onBoard')}` : ''}`}
                  data-tip={`unit:${c.id}`}
                >
                  <img src={c.icon} alt="" className={styles.poolFace} loading="lazy" decoding="async" />
                  <span className={styles.poolName}>{c.name}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.empty}>{t('noResult')}</p>
        )}
      </section>

        <section className={`${styles.section} ${styles.exportSection}`} aria-label={t('copyCode')}>
          <button
            type="button"
            className={styles.wide}
            disabled={!exported.code}
            onClick={() => exported.code && copy(exported.code, t('copied'))}
          >
            <Icon name="copy" />
            {t('copyCode')}
          </button>
          {exported.code ? (
            <input
              ref={codeRef}
              className={styles.code}
              value={exported.code}
              readOnly
              aria-label={t('copyCode')}
              onFocus={(e) => e.currentTarget.select()}
            />
          ) : (
            <p className={styles.empty}>{t('emptyExport')}</p>
          )}
          {exported.missing.length ? (
            <p className={styles.warn}>{t('missingCode', { names: exported.missing.join(', ') })}</p>
          ) : null}
          {exported.overflow.length ? (
            <p className={styles.warn}>{t('overflow', { names: exported.overflow.join(', ') })}</p>
          ) : null}
          <p className={styles.status} role="status" aria-live="polite">
            {status}
          </p>
          <form
            className={styles.import}
            onSubmit={(e) => {
              e.preventDefault();
              onImport();
            }}
          >
            <label htmlFor="team-import" className="sr-only">
              {t('importLabel')}
            </label>
            <input
              ref={importRef}
              id="team-import"
              className={styles.importInput}
              placeholder={t('importLabel')}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              autoComplete="off"
              spellCheck={false}
            />
            <button type="submit" className={styles.pill} disabled={!importText.trim()}>
              {t('importButton')}
            </button>
          </form>
        </section>
    </div>
  );
}
