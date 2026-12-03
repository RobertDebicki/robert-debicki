import type { Jezyk } from './jezyki';

/** Adres podstrony audytu w danym języku. */
export const adresAudytu = (jezyk: Jezyk) => (jezyk === 'pl' ? '/audyt/' : '/en/free-audit/');

/** Teksty podstrony z ustawień albo `undefined`, gdy ustawienia danego języka nie mają bloku `audyt` (wtedy podstrony i linków nie ma). */
export async function audyt(jezyk: Jezyk) {
  const { getEntry } = await import('astro:content');
  return (await getEntry('ustawienia', jezyk))?.data.audyt;
}
