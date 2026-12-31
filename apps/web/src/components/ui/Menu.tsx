import { Icon } from '@/components/icons/Icon';
import styles from './Menu.module.css';

/**
 * Un choix qui tient en un mot : ce qui est choisi, une flèche, et la liste de l'appareil posée dessus, invisible. Le
 * même geste partout, et le clavier du navigateur sans rien réécrire.
 */
export function Menu<T extends string>({
  label,
  value,
  options,
  onPick,
  className,
}: {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onPick: (value: T) => void;
  className?: string;
}) {
  return (
    <span className={className ? `${styles.menu} ${className}` : styles.menu}>
      <span aria-hidden="true">{options.find((option) => option.value === value)?.label}</span>
      <Icon name="down" small />
      <select aria-label={label} value={value} onChange={(event) => onPick(event.target.value as T)}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </span>
  );
}
