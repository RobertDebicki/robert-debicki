import type { Jezyk } from './jezyki';

/** Adres podstrony audytu. Na razie istnieje tylko wersja polska. */
export const adresAudytu = (jezyk: Jezyk) => (jezyk === 'pl' ? '/audyt/' : undefined);

/** Teksty podstrony z ustawień albo `undefined`, gdy ustawienia danego języka nie mają bloku `audyt` (wtedy podstrony i linków nie ma). */
export async function audyt(jezyk: Jezyk) {
  const { getEntry } = await import('astro:content');
  return (await getEntry('ustawienia', jezyk))?.data.audyt;
}
