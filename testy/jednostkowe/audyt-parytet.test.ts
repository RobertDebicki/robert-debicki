// Reguła Roberta (03.12.2026): każda strona w dwóch wersjach językowych. Blok `audyt` w pl.md i en.md ma mieć te same klucze i te same długości list.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { etykietyAudytu } from '../../src/lib/audyt-etykiety';

const blok = (j: 'pl' | 'en') => {
  const tekst = readFileSync(`src/content/ustawienia/${j}.md`, 'utf8');
  return parse(tekst.split('---')[1]).audyt;
};

/** Kształt: klucze obiektów i długości tablic, bez wartości. */
function ksztalt(x: unknown): unknown {
  if (Array.isArray(x)) return x.map(ksztalt);
  if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, ksztalt(v)]));
  return typeof x;
}

describe('parytet PL i EN podstrony audytu', () => {
  it('oba języki mają blok audyt', () => {
    expect(blok('pl')).toBeTruthy();
    expect(blok('en')).toBeTruthy();
  });
  it('blok audyt ma ten sam kształt (klucze i długości list)', () => {
    expect(ksztalt(blok('en'))).toEqual(ksztalt(blok('pl')));
  });
  it('angielskie teksty nie zawierają polskich znaków diakrytycznych (poza nazwą miasta)', () => {
    const wszystkie = JSON.stringify(blok('en')).replaceAll('Wrocław', '');
    expect(wszystkie.match(/[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/g) ?? []).toEqual([]);
  });
  it('etykiety interfejsu: te same klucze w PL i EN, a EN bez polskich znaków', () => {
    const pl = etykietyAudytu('pl');
    const en = etykietyAudytu('en');
    const k = (o: unknown): unknown => (typeof o === 'function' ? 'fn' : Array.isArray(o) ? o.map(k) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([a, b]) => [a, k(b)])) : typeof o);
    expect(k(en)).toEqual(k(pl));
    expect(JSON.stringify(en) + en.formularz.krokZ(2)).not.toMatch(/[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/);
  });
});
