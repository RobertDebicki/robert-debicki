/**
 * Walidacja formularza audytu. Używa jej przeglądarka (komunikaty przy polach), a ten sam zestaw reguł powtarza
 * serwer w `public/wyslij-audyt.php` (serwer nie ufa przeglądarce). Przy zmianie limitu zmień oba miejsca.
 */
export const RODZAJE = ['procesy', 'strona', 'oba'] as const;
export const WIELKOSCI = ['1-3', '4-10', '11-50', '51 i więcej'] as const;
export type Rodzaj = (typeof RODZAJE)[number];
export type Wielkosc = (typeof WIELKOSCI)[number];

export interface Zgloszenie {
  typ: Rodzaj;
  problem: string;
  www: string;
  cel: string;
  branza: string;
  wielkosc: Wielkosc;
  narzedzia: string;
  imie: string;
  email: string;
  telefon: string;
  zgoda: boolean;
}
export type Bledy = Partial<Record<keyof Zgloszenie, string>>;

export const LIMITY = { problem: 2000, cel: 1000, www: 200, branza: 120, narzedzia: 300, imie: 80, email: 120, telefon: 30 } as const;
const MIN_PROBLEM = 10;
// Bez znaków, które w nagłówku maila mogłyby dopisać drugi adres (tak samo w public/wyslij-audyt.php).
const EMAIL = /^[^\s@<>,;"()]+@[^\s@<>,;"()]+\.[^\s@<>,;"()]{2,}$/u;
const TELEFON = /^\+?[0-9][0-9 -]{6,28}$/;

function adresHttp(w: string): boolean {
  try {
    const u = new URL(w);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

/** Zwraca błędy po polsku, pod kluczem pola. Pusty obiekt oznacza zgłoszenie poprawne. */
export function blednePola(z: Zgloszenie): Bledy {
  const b: Bledy = {};
  const tekst = (n: keyof typeof LIMITY, v: string) => {
    if (v.length > LIMITY[n]) b[n] = `Najwyżej ${LIMITY[n]} znaków.`;
  };
  if (!RODZAJE.includes(z.typ)) b.typ = 'Wybierz, co sprawdzić.';
  const procesy = z.typ === 'procesy' || z.typ === 'oba';
  const strona = z.typ === 'strona' || z.typ === 'oba';
  if (procesy && z.problem.trim().length < MIN_PROBLEM) b.problem = `Opisz problem w kilku słowach (co najmniej ${MIN_PROBLEM} znaków).`;
  tekst('problem', z.problem);
  tekst('cel', z.cel);
  if (strona && !adresHttp(z.www.trim())) b.www = 'Podaj adres strony zaczynający się od https://';
  tekst('www', z.www);
  if (!z.branza.trim()) b.branza = 'Napisz, czym zajmuje się firma.';
  tekst('branza', z.branza);
  if (!WIELKOSCI.includes(z.wielkosc)) b.wielkosc = 'Wybierz wielkość firmy.';
  tekst('narzedzia', z.narzedzia);
  if (!z.imie.trim()) b.imie = 'Podaj imię.';
  tekst('imie', z.imie);
  if (!EMAIL.test(z.email.trim())) b.email = 'Podaj poprawny adres e-mail.';
  tekst('email', z.email);
  if (z.telefon.trim() && !TELEFON.test(z.telefon.trim())) b.telefon = 'Podaj numer, np. +48 600 100 200.';
  tekst('telefon', z.telefon);
  if (!z.zgoda) b.zgoda = 'Zaznacz zgodę na kontakt.';
  return b;
}

/** Składa zgłoszenie z pól formularza HTML; tekst jest przycięty ze spacji. */
export function zgloszenieZFormularza(dane: FormData): Zgloszenie {
  const t = (n: string) => String(dane.get(n) ?? '').trim();
  return {
    typ: t('typ') as Rodzaj,
    problem: t('problem'),
    www: t('www'),
    cel: t('cel'),
    branza: t('branza'),
    wielkosc: t('wielkosc') as Wielkosc,
    narzedzia: t('narzedzia'),
    imie: t('imie'),
    email: t('email'),
    telefon: t('telefon'),
    zgoda: dane.get('zgoda') === 'on',
  };
}
