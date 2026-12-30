import { createFormatter } from 'next-intl';
import { describe, expect, it } from 'vitest';
import { numbers, span } from '@/lib/format';

/** Les espaces insécables d'Intl, ramenées à une espace simple pour lire les tests. */
const plain = (text: string) => text.replace(/[\u00a0\u202f]/g, ' ');

describe('chiffres du site', () => {
  const fr = numbers('fr');
  const en = numbers('en');

  it('écrit une place moyenne avec deux décimales, dans la langue de la page', () => {
    expect(fr.place(4.225)).toBe('4,23');
    expect(fr.place(4)).toBe('4,00');
    expect(en.place(4.258)).toBe('4.26');
  });

  it('écrit un pourcentage entier, avec une décimale sous 10 %', () => {
    expect(plain(fr.percent(0.5404))).toBe('54 %');
    expect(plain(fr.percent(0.0723))).toBe('7,2 %');
    expect(plain(fr.percent(0))).toBe('0 %');
    expect(en.percent(0.0723)).toBe('7.2%');
    // Une part infime ne s'écrit jamais « 0 % ».
    expect(plain(fr.percent(0.0001))).toBe('< 0,1 %');
    expect(plain(en.percent(0.0001))).toBe('< 0.1%');
  });

  it('signe un écart avec un vrai signe moins', () => {
    expect(fr.signed(-0.75)).toBe('−0,75');
    expect(fr.signed(0.41)).toBe('+0,41');
    expect(fr.signed(-0.001)).toBe('0,00');
  });

  it('signe un écart relatif, avec une décimale quand il est minuscule', () => {
    expect(plain(fr.gap(25 / 375))).toBe('+7 %');
    expect(plain(fr.gap(-0.4576))).toBe('−46 %');
    expect(plain(fr.gap(-10 / 1160))).toBe('−0,9 %');
    expect(en.gap(0.0145)).toBe('+1%');
  });

  it('écrit les grands nombres avec un séparateur', () => {
    expect(plain(fr.count(32000))).toBe('32 000');
    expect(en.count(32000)).toBe('32,000');
  });

  it('écrit une petite quantité avec une décimale au plus', () => {
    expect(fr.short(2.04)).toBe('2');
    expect(fr.short(0.58)).toBe('0,6');
    // Une quantité non nulle ne s'écrit jamais « 0 ».
    expect(fr.short(0.031)).toBe('0,03');
    expect(fr.short(0)).toBe('0');
  });
});

describe('période', () => {
  const days = (locale: string) => span(createFormatter({ locale, timeZone: 'Europe/Paris' }), '2026-12-17T00:00:00Z', '2026-12-18T07:22:00Z');

  it('tient sur une ligne : ni espace ni tiret où couper', () => {
    expect(days('fr')).toBe('17–\u206018\u00a0décembre');
    expect(days('fr')).not.toMatch(/ /);
    expect(days('en')).toMatch(/^December\u00a017/);
  });
});
