/**
 * Code d'équipe du planificateur du jeu (format « 02 », utilisé depuis le set 18).
 * Forme : "02" + 10 cases de 3 chiffres hexadécimaux (000 = case vide) + identifiant du set ("TFTSet19").
 * Le code ne contient que les champions et leur ordre : ni étoiles, ni objets, ni positions.
 * Format établi par la communauté et vérifié sur un code publié pour le set 19 ; Riot ne le documente pas.
 */
export const TEAM_CODE_VERSION = '02';
export const TEAM_CODE_SLOTS = 10;

export class TeamCodeError extends Error {}

export function encodeTeamCode(codes: number[], setCoreName: string): string {
  if (codes.length > TEAM_CODE_SLOTS) {
    throw new TeamCodeError(`Un code d'équipe contient au plus ${TEAM_CODE_SLOTS} champions.`);
  }
  const slots = codes.map((code) => {
    if (!Number.isInteger(code) || code < 1 || code > 0xfff) {
      throw new TeamCodeError(`Identifiant de champion invalide : ${code}`);
    }
    return code.toString(16).padStart(3, '0');
  });
  while (slots.length < TEAM_CODE_SLOTS) slots.push('000');
  return `${TEAM_CODE_VERSION}${slots.join('')}${setCoreName}`;
}

export type DecodedTeam = { setCoreName: string; codes: number[] };

/** Lit un code collé depuis le jeu (espaces et retours à la ligne ignorés). */
export function decodeTeamCode(input: string): DecodedTeam {
  const code = input.replace(/\s+/g, '');
  const match = /^02([0-9a-fA-F]{30})(TFTSet\d+\w*)$/.exec(code);
  if (!match) throw new TeamCodeError("Ce texte n'est pas un code d'équipe du jeu.");
  const body = match[1];
  const codes: number[] = [];
  for (let i = 0; i < body.length; i += 3) {
    const value = Number.parseInt(body.slice(i, i + 3), 16);
    if (value !== 0) codes.push(value);
  }
  return { setCoreName: match[2], codes };
}
