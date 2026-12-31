import type { CSSProperties, ReactNode } from 'react';
import { Icon } from '@/components/icons/Icon';
import { HeroImage } from '@/components/stage/HeroImage';
import { Lit } from '@/components/stage/Lit';
import controls from '@/components/ui/controls.module.css';
import { Link } from '@/i18n/navigation';
import type { Focus } from '@/lib/art';
import styles from './SheetHero.module.css';

export type HeroArt = { id: string; art: string; focus: Focus };
/**
 * Où mène le retour. `to` se lit sur ordinateur, `before` + `to` partout ailleurs : « Retour à la » « Méta ». `kept` : la
 * page d'en face reprend elle-même la place où on l'a laissée (voir lib/come-back.ts), Next n'a pas à remonter en haut.
 */
export type Back = { href: string; before: string; to: string; kept?: boolean };

/**
 * Haut d'une fiche. Ordinateur : une ligne, avec jusqu'à trois visages à droite, et jamais de texte dessus. Téléphone :
 * une illustration jusqu'au bord de l'écran, les commandes posées dessus dans des ronds sombres, le nom là où elle
 * s'est déjà éteinte. `tools` : ce qui va à côté du retour. `children` : les chiffres, puis les actions.
 */
export function SheetHero({
  arts,
  back,
  tools,
  mark,
  title,
  sub,
  children,
}: {
  arts: HeroArt[];
  back: Back;
  tools?: ReactNode;
  mark?: ReactNode;
  title: ReactNode;
  sub?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className={styles.hero}>
      <Lit className={styles.art} data-n={arts.length} style={focus(arts[0])} aria-hidden="true">
        {arts.map((art, i) => (
          <HeroImage key={art.id} src={art.art} size={512} priority={i === 0} wide={i > 0} style={focus(art)} />
        ))}
      </Lit>
      <div className={styles.top}>
        <div className={styles.crumb}>
          <Link href={back.href} scroll={back.kept ? false : undefined} className={`${controls.knob} ${styles.back}`}>
            <Icon name="back" />
            <span className={styles.before}>{back.before} </span>
            <span className={styles.to}>{back.to}</span>
          </Link>
          {tools}
        </div>
        <div className={styles.idn}>
          {mark}
          <div className={styles.who}>
            <h1>{title}</h1>
            {sub ? <div className={styles.sub}>{sub}</div> : null}
          </div>
        </div>
      </div>
      {children}
    </header>
  );
}

const focus = (art: HeroArt | undefined) => (art ? ({ '--fx': art.focus[0], '--fy': art.focus[1] } as CSSProperties) : undefined);
