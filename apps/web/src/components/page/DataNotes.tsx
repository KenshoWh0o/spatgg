import styles from './DataNotes.module.css';

/** Encadré repliable « D'où viennent ces données » : sources et limites, sans jargon. */
export function DataNotes({ title, notes }: { title: string; notes: string[] }) {
  return (
    <details className={styles.notes}>
      <summary className={styles.summary}>{title}</summary>
      <ul className={styles.list}>
        {notes.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>
    </details>
  );
}
