'use client';

import { startTransition, useEffectEvent, useLayoutEffect, useMemo, useOptimistic, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { LightProvider, useLight } from '@/components/comp/Light';
import { usePageSearch } from '@/components/search/use-page-search';
import { Portrait } from '@/components/stage/Portrait';
import { ToolTop } from '@/components/tools/ToolTop';
import controls from '@/components/ui/controls.module.css';
import { say } from '@/components/ui/Said';
import { useKeys } from '@/lib/keys';
import { askedBoard, plannerIndex, teamSize, writeBoard, type PlannerData } from '@/lib/planner';
import { findRows, searchKeys } from '@/lib/search';
import { Advice } from './Advice';
import { Commands, TOP_LEVEL, useCode } from './Commands';
import { Ghost } from './Ghost';
import { PlanBoard } from './PlanBoard';
import { Pool } from './Pool';
import { StartCode, StartComps, Resume } from './Starts';
import { TraitList } from './TraitList';
import { UnitEditor } from './UnitEditor';
import { useDrag } from './use-drag';
import { usePlan } from './use-plan';
import styles from './Planner.module.css';

/** Un texte collé qui ressemble à un code d'équipe du jeu. */
const CODE = /^\s*02[0-9a-f\s]{30,}TFTSet/i;
/** Téléphone : sous le plateau, les champions, ou les compos (départ, puis la plus proche). Ordinateur : tout à la fois. */
const VIEWS = ['pool', 'panel'] as const;

type Grab = { id: string; from: number | null };
type Props = { data: PlannerData; text?: string; onChange?: (next: string) => void };

/** L'adresse est la mémoire de l'outil : on la partage, on la garde, on y revient. */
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

/** Planificateur : un plateau, ses traits, ce qu'il lui manque, et les champions. `text` : le plateau, écrit comme dans l'adresse. */
export function Planner(props: Props) {
  return (
    <LightProvider>
      <Plateau {...props} />
    </LightProvider>
  );
}

function Plateau({ data, text = '', onChange = () => {} }: Props) {
  const t = useTranslations('planner');
  const tt = useTranslations('tools.planner');
  const plan = usePlan({ data, text, onChange });
  const { index, board, traits, placed, next, selected, team, level, said } = plan;
  const code = useCode(team);
  const { on, kept, toggle } = useLight();
  const [view, setView] = useState<(typeof VIEWS)[number]>('pool');
  const cells = useRef<(HTMLButtonElement | null)[]>([]);
  const input = useRef<HTMLInputElement>(null);
  const plateau = useRef<HTMLDivElement>(null);
  const bank = useRef<HTMLDivElement>(null);
  const search = usePageSearch(input);

  const only = kept?.kind === 'trait' ? (index.traits.get(kept.key) ?? null) : null;
  // Un trait gardé dont le dernier champion est parti n'éteint pas le plateau.
  const lit = on?.kind === 'trait' && traits.some((x) => x.trait.id === on.key) ? on.key : null;
  const gains = useMemo(() => new Map(next.map((x) => [x.id, x.gains])), [next]);

  const pool = useMemo(
    () =>
      data.champions.map((c) => {
        const own = [...c.traits, ...c.forms].flatMap((id) => index.traits.get(id) ?? []);
        return { ...c, keys: searchKeys([c.name, ...own.flatMap((trait) => [trait.name, trait.alias ?? ''])]) };
      }),
    [data, index],
  );
  const { rows: found, beyond } = findRows(pool, search.query, (c) => !only || c.traits.includes(only.id) || c.forms.includes(only.id));
  // Entrée pose le premier champion trouvé : on tape un nom, on valide, on continue.
  const first = search.query.trim() ? found.find((c) => !placed.has(c.id)) : undefined;

  // La liste vient de raccourcir : ses champions reviennent sous l'en-tête, ou sous le plateau au téléphone.
  const chosen = only?.id;
  useLayoutEffect(() => {
    if (!chosen || !plateau.current || !bank.current) return;
    const header = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
    // Collé, le plateau peut être repoussé un instant par la fin de la page : on compte la place qu'il va reprendre.
    const stuck = getComputedStyle(plateau.current).position === 'sticky' ? plateau.current.offsetHeight : 0;
    const above = bank.current.getBoundingClientRect().top - header - stuck;
    if (above < 0) window.scrollBy({ top: above });
  }, [chosen]);

  const add = (id: string, cell?: number) => plan.add(id, cell) || say(t('said.full'));
  const press = (id: string) => (placed.has(id) ? plan.removeAt(plan.cellOf(id)) : add(id));
  const { drag, start } = useDrag<Grab>(({ id, from }, over) => {
    const origin = from ?? plan.cellOf(id);
    if (over === null) {
      if (from !== null) plan.removeAt(from);
    } else if (origin >= 0) plan.move(origin, over);
    else add(id, over);
  });
  /** Ferme l'équipement du champion choisi, et rend le clavier à sa case. */
  const leave = () => {
    if (selected !== null) cells.current[selected]?.focus({ preventScroll: true });
    plan.select(null);
  };

  useKeys((event) => {
    if (event.defaultPrevented || (event.target instanceof Element && event.target.closest('input, textarea'))) return;
    if ((event.ctrlKey || event.metaKey) && !event.shiftKey && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      plan.undo();
    } else if (event.key === 'Escape' && selected !== null) leave();
  });
  const onPaste = useEffectEvent((event: ClipboardEvent) => {
    if (event.target instanceof Element && event.target.closest('input, textarea')) return;
    const pasted = event.clipboardData?.getData('text') ?? '';
    if (!CODE.test(pasted)) return;
    event.preventDefault();
    const wrong = plan.openCode(pasted);
    if (wrong) say(t(`codeError.${wrong}`), true);
  });
  useLayoutEffect(() => {
    const paste = (event: ClipboardEvent) => onPaste(event);
    document.addEventListener('paste', paste);
    return () => document.removeEventListener('paste', paste);
  }, []);

  const notes = [
    level > TOP_LEVEL ? t('tooHigh', { size: teamSize(board), top: TOP_LEVEL }) : null,
    team.overflow.length ? t('overflow', { names: team.overflow.join(', '), count: team.overflow.length }) : null,
  ].filter((note) => note !== null);

  return (
    <div>
      <ToolTop
        current="planner"
        note={tt('note')}
        short={tt('short')}
        field={{
          search,
          input,
          label: t('searchLabel'),
          placeholder: t('placeholder'),
          onEnter: () => {
            if (!first) return;
            add(first.id);
            search.setQuery('');
          },
        }}
      >
        <Commands plan={plan} code={code} />
      </ToolTop>
      <div className={styles.planner} data-view={view} data-empty={text ? undefined : ''} data-editing={selected !== null || undefined}>
        <div className={styles.side}>
          <div className={styles.stage}>
            <div ref={plateau} className={styles.plateau}>
              <div className={styles.board}>
                <PlanBoard
                  plan={plan}
                  lit={lit}
                  dragging={drag !== null}
                  over={drag?.over ?? null}
                  held={drag?.grab.from ?? null}
                  cells={cells}
                  onGrab={(cell, event) => start({ id: board[cell]!.id, from: cell }, event)}
                />
              </div>
              <div className={styles.traits}>
                <TraitList traits={traits} />
              </div>
            </div>
            <Commands plan={plan} code={code} phone />
            {notes.length ? (
              <div className={styles.notes}>
                {notes.map((note) => (
                  <p key={note}>{note}</p>
                ))}
              </div>
            ) : null}
            <div className={`${controls.segments} ${styles.views}`} role="group" aria-label={t('viewsLabel')}>
              {VIEWS.map((key) => (
                <button key={key} type="button" className={controls.segment} aria-pressed={view === key} onClick={() => setView(key)}>
                  {t(key === 'pool' ? 'views.pool' : text ? 'views.near' : 'views.start')}
                </button>
              ))}
            </div>
            {text ? (
              <div className={styles.under}>
                <Advice plan={plan} onAdd={add} />
              </div>
            ) : (
              <>
                <div className={styles.comps}>
                  <StartComps plan={plan} data={data} />
                </div>
                <div className={styles.under}>
                  <div className={styles.resume}>
                    <Resume plan={plan} />
                  </div>
                  <StartCode plan={plan} />
                </div>
              </>
            )}
            {selected !== null ? (
              <div className={styles.editor}>
                <UnitEditor
                  key={selected}
                  unit={board[selected]!}
                  index={index}
                  onChange={(unit) => plan.change(selected, unit)}
                  onRemove={() => {
                    leave();
                    plan.removeAt(selected);
                  }}
                  onClose={leave}
                />
              </div>
            ) : null}
          </div>
        </div>
        <div ref={bank} className={styles.pool}>
          <Pool
            found={found}
            beyond={beyond}
            first={first}
            placed={placed}
            gains={gains}
            index={index}
            lit={lit}
            only={only}
            onAll={() => only && toggle({ kind: 'trait', key: only.id })}
            onPress={press}
            onGrab={(id, event) => start({ id, from: null }, event)}
          />
        </div>
      </div>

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
