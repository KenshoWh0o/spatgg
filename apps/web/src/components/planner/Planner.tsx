'use client';

import { startTransition, useEffect, useEffectEvent, useMemo, useOptimistic, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { CopyCode } from '@/components/comp/CopyCode';
import { Icon } from '@/components/icons/Icon';
import { ShareButtons } from '@/components/players/ShareButtons';
import { Portrait } from '@/components/stage/Portrait';
import controls from '@/components/ui/controls.module.css';
import { numbers } from '@/lib/format';
import {
  askedBoard,
  BOARD_COLS,
  boardCost,
  cellFor,
  closestComp,
  computeTraits,
  exportTeam,
  importTeam,
  levelFor,
  suggest,
  plannerIndex,
  readBoard,
  teamSize,
  writeBoard,
  type Board,
  type BoardUnit,
  type PlannerData,
} from '@/lib/planner';
import { useStored } from '@/lib/remember';
import { Advice } from './Advice';
import { Ghost } from './Ghost';
import { PlanBoard } from './PlanBoard';
import { Pool } from './Pool';
import { Starts } from './Starts';
import { TraitList } from './TraitList';
import { UnitEditor } from './UnitEditor';
import { useDrag } from './use-drag';
import styles from './Planner.module.css';

/** Actions qu'on peut annuler, au plus. */
const HISTORY = 30;
/** Niveau le plus haut du jeu, hors objets du Tacticien. */
const TOP_LEVEL = 10;
/** Champions à partir desquels on nomme une compo : avec deux, trop de compos se ressemblent. */
const ENOUGH = 3;
/** Un texte collé qui ressemble à un code d'équipe du jeu. */
const CODE = /^\s*02[0-9a-f\s]{30,}TFTSet/i;

/** Écran étroit : les champions, ou les compos (départ, puis la plus proche). Ordinateur : les deux, côte à côte. */
const VIEWS = ['pool', 'panel'] as const;

type Grab = { id: string; from: number | null };

/** Comme « J'ai quoi ? » : l'adresse est la mémoire de l'outil. On la partage, on la garde, on y revient. */
export function PlannerFromUrl({ data }: { data: PlannerData }) {
  const params = useSearchParams();
  const index = useMemo(() => plannerIndex(data), [data]);
  const saved = useMemo(() => writeBoard(askedBoard(params, data, index)), [params, data, index]);
  const [text, show] = useOptimistic(saved);
  const change = (next: string) =>
    startTransition(() => {
      show(next);
      window.history.replaceState(null, '', next ? `?b=${next}` : window.location.pathname);
    });
  return <Planner data={data} text={text} onChange={change} />;
}

/** Le plateau et ses traits, ce qu'il lui manque, les champions. `text` : le plateau, écrit comme dans l'adresse. */
export function Planner({ data, text = '', onChange = () => {} }: { data: PlannerData; text?: string; onChange?: (next: string) => void }) {
  const t = useTranslations('planner');
  const n = numbers(useLocale());
  const index = useMemo(() => plannerIndex(data), [data]);
  const board = useMemo(() => readBoard(text, index), [text, index]);
  const [selected, setSelected] = useState<number | null>(null);
  const [trait, setTrait] = useState<string | null>(null);
  const [view, setView] = useState<(typeof VIEWS)[number]>('pool');
  const [past, setPast] = useState<string[]>([]);
  const [said, setSaid] = useState({ text: '', turn: 0 });
  const [last, keep] = useStored('plateau');
  const cells = useRef<(HTMLButtonElement | null)[]>([]);

  const traits = useMemo(() => computeTraits(board, index.units, index.traits, index.emblems), [board, index]);
  const placed = useMemo(() => new Set(board.flatMap((unit) => unit?.id ?? [])), [board]);
  const near = useMemo(() => (placed.size >= ENOUGH ? closestComp(board, data.comps) : null), [board, placed, data]);
  const next = useMemo(() => (placed.size ? suggest(board, near?.comp ?? null, data.champions, index) : []), [board, placed, near, data, index]);
  const gains = useMemo(() => new Map(next.map((x) => [x.id, x.gains])), [next]);
  const team = exportTeam(board, index.units, data.setCore);
  const level = levelFor(board, index.extra);
  const chosen = selected === null ? null : board[selected];

  const nameOf = (id: string) => index.units.get(id)!.name;
  const seat = (cell: number) => ({ row: Math.floor(cell / BOARD_COLS) + 1, col: (cell % BOARD_COLS) + 1 });
  const say = (message: string) => setSaid((now) => ({ text: message, turn: now.turn + 1 }));

  const put = (after: Board, message: string) => {
    const written = writeBoard(after);
    if (written === text) return;
    setPast((before) => [...before.slice(1 - HISTORY), text]);
    if (written) keep(written);
    onChange(written);
    say(message);
  };
  const withCells = (...changes: [number, BoardUnit | null][]) => {
    const after = [...board];
    for (const [cell, unit] of changes) after[cell] = unit;
    return after;
  };

  const add = (id: string, cell = cellFor(board, index.units.get(id)!)) => {
    if (cell < 0) return say(t('said.full'));
    put(withCells([cell, { id, stars: 1 }]), t('said.placed', { name: nameOf(id), ...seat(cell) }));
  };
  const removeAt = (cell: number) => {
    const unit = board[cell];
    if (!unit) return;
    if (selected === cell) setSelected(null);
    put(withCells([cell, null]), t('said.removed', { name: nameOf(unit.id) }));
  };
  const move = (from: number, to: number) => {
    const unit = board[from];
    if (!unit || from === to) return;
    if (selected === from) setSelected(to);
    else if (selected === to) setSelected(from);
    put(withCells([to, unit], [from, board[to]]), t('said.placed', { name: nameOf(unit.id), ...seat(to) }));
  };
  const press = (id: string) => {
    const cell = board.findIndex((unit) => unit?.id === id);
    if (cell < 0) add(id);
    else removeAt(cell);
  };
  const pick = (cell: number) => {
    if (board[cell]) setSelected(selected === cell ? null : cell);
    else if (selected !== null) move(selected, cell);
  };
  const undo = () => {
    const before = past.at(-1);
    if (before === undefined) return;
    setPast(past.slice(0, -1));
    setSelected(null);
    onChange(before);
    say(t('said.undone'));
  };
  const open = (written: string, message: string) => {
    setSelected(null);
    put(readBoard(written, index), message);
  };
  /** Rend ce qui empêche de lire le code, ou null quand l'équipe est posée. */
  const openCode = (code: string): 'bad' | 'set' | null => {
    try {
      setSelected(null);
      put(importTeam(code, data.champions, data.setCore), t('said.code'));
      return null;
    } catch (error) {
      return error instanceof Error && error.message === 'set' ? 'set' : 'bad';
    }
  };

  const { drag, start } = useDrag<Grab>(({ id, from }, over) => {
    const origin = from ?? board.findIndex((unit) => unit?.id === id);
    if (over === null) {
      if (from !== null) removeAt(from);
    } else if (origin >= 0) move(origin, over);
    else add(id, over);
  });

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.target instanceof Element && event.target.closest('input, textarea')) return;
    if ((event.ctrlKey || event.metaKey) && !event.shiftKey && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      undo();
    } else if (event.key === 'Escape' && selected !== null) {
      cells.current[selected]?.focus();
      setSelected(null);
    }
  });
  const onPaste = useEffectEvent((event: ClipboardEvent) => {
    if (event.target instanceof Element && event.target.closest('input, textarea')) return;
    const code = event.clipboardData?.getData('text') ?? '';
    if (!CODE.test(code)) return;
    event.preventDefault();
    const wrong = openCode(code);
    if (wrong) say(t(`codeError.${wrong}`));
  });
  useEffect(() => {
    const key = (event: KeyboardEvent) => onKey(event);
    const paste = (event: ClipboardEvent) => onPaste(event);
    document.addEventListener('keydown', key);
    document.addEventListener('paste', paste);
    return () => {
      document.removeEventListener('keydown', key);
      document.removeEventListener('paste', paste);
    };
  }, []);

  return (
    <div className={styles.planner} data-view={view} data-editing={chosen ? true : undefined}>
      <header className={styles.head}>
        <h1>{t('title')}</h1>
        {text ? (
          <span className={styles.actions}>
            <ShareButtons title={t('title')} />
            <button type="button" className={controls.button} onClick={() => open('', t('said.cleared'))}>
              <Icon name="trash" small />
              <span>{t('clear')}</span>
            </button>
          </span>
        ) : null}
      </header>

      <div className={styles.stage}>
        <div className={styles.bar}>
          {text ? (
            <p className={styles.level}>
              <strong data-over={level > TOP_LEVEL || undefined}>{t('level', { level })}</strong>
              <span>{t('gold', { gold: n.count(boardCost(board, index.units)) })}</span>
            </p>
          ) : (
            <p className={styles.hint}>{t('hint')}</p>
          )}
          {text || past.length ? (
            <button type="button" className={controls.button} disabled={!past.length} onClick={undo}>
              <Icon name="undo" small />
              <span className={styles.wide}>{t('undo')}</span>
            </button>
          ) : null}
          {text ? <CopyCode code={team.code} missing={team.missing} primary short /> : null}
        </div>
        <div className={styles.plateau}>
          <div className={styles.board}>
            <PlanBoard
              board={board}
              index={index}
              selected={selected}
              dragging={drag !== null}
              over={drag?.over ?? null}
              held={drag?.grab.from ?? null}
              cells={cells}
              onPick={pick}
              onGrab={(cell, event) => start({ id: board[cell]!.id, from: cell }, event)}
              onRemove={removeAt}
              onStars={(cell, stars) => put(withCells([cell, { ...board[cell]!, stars }]), t('said.stars', { name: nameOf(board[cell]!.id), stars }))}
            />
          </div>
          <div className={styles.traits}>
            <TraitList traits={traits} shown={trait} onShow={setTrait} />
          </div>
        </div>
        <div className={`${controls.segments} ${styles.views}`} role="group" aria-label={t('viewsLabel')}>
          {VIEWS.map((key) => (
            <button key={key} type="button" className={controls.segment} aria-pressed={view === key} onClick={() => setView(key)}>
              {t(key === 'pool' ? 'views.pool' : text ? 'views.near' : 'views.start')}
            </button>
          ))}
        </div>

        <div className={styles.panel}>
          {level > TOP_LEVEL ? <p className={styles.note}>{t('tooHigh', { size: teamSize(board), top: TOP_LEVEL })}</p> : null}
          {team.overflow.length ? <p className={styles.note}>{t('overflow', { names: team.overflow.join(', '), count: team.overflow.length })}</p> : null}
          {chosen && selected !== null ? (
            <UnitEditor
              key={selected}
              unit={chosen}
              champion={index.units.get(chosen.id)!}
              index={index}
              onChange={(unit) => put(withCells([selected, unit]), t('said.changed', { name: nameOf(unit.id) }))}
              onRemove={() => {
                cells.current[selected]?.focus();
                removeAt(selected);
              }}
              onClose={() => {
                cells.current[selected]?.focus();
                setSelected(null);
              }}
            />
          ) : text ? (
            <Advice comp={near?.comp ?? null} wanted={ENOUGH - placed.size} next={next} index={index} onAdd={add} />
          ) : (
            <Starts data={data} index={index} last={last} onOpen={(written) => open(written, t('said.opened'))} onCode={openCode} />
          )}
        </div>
      </div>

      <Pool
        data={data}
        index={index}
        placed={placed}
        gains={gains}
        trait={trait}
        onTrait={setTrait}
        onPress={press}
        onGrab={(id, event) => start({ id, from: null }, event)}
      />

      {/* Deux annonces identiques de suite doivent être lues deux fois : un espace invisible les distingue. */}
      <p role="status" className="sr-only">
        {said.text}
        {said.turn % 2 ? '\u200b' : null}
      </p>
      {drag ? (
        <Ghost x={drag.x} y={drag.y} finger={drag.finger} leaving={drag.grab.from !== null && drag.over === null}>
          <Portrait unit={index.units.get(drag.grab.id)!} size="lg" named={false} tip={false} />
        </Ghost>
      ) : null}
    </div>
  );
}
