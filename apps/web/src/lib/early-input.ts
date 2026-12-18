import { useEffect, type RefObject } from 'react';

/**
 * Valeur saisie avant que la page soit prête (téléphone ou réseau lent) : le champ rendu par le serveur la garde,
 * mais l'état de React repart de sa valeur de départ, et la page montre alors un résultat qui ne correspond pas
 * au champ. Au montage, `apply` reçoit la valeur du champ si elle diffère de celle de l'état (`current`).
 * Pour un champ contrôlé (value={…}) rendu par le serveur ; ensuite, son onChange suit chaque saisie.
 */
export function useEarlyInput(
  ref: RefObject<HTMLInputElement | null>,
  current: string,
  apply: (value: string) => void,
): void {
  useEffect(() => {
    const value = ref.current?.value;
    if (value != null && value !== current) apply(value);
    // Une seule fois, au montage.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
