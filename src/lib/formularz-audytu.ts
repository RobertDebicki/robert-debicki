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

const KOMUNIKATY = {
  pl: {
    typ: 'Wybierz, co sprawdzić.',
    problem: `Opisz problem w kilku słowach (co najmniej ${MIN_PROBLEM} znaków).`,
    limit: (n: number) => `Najwyżej ${n} znaków.`,
    www: 'Podaj adres strony zaczynający się od https://',
    branza: 'Napisz, czym zajmuje się firma.',
    wielkosc: 'Wybierz wielkość firmy.',
    imie: 'Podaj imię.',
    email: 'Podaj poprawny adres e-mail.',
    telefon: 'Podaj numer, np. +48 600 100 200.',
    zgoda: 'Zaznacz zgodę na kontakt.',
  },
  en: {
    typ: 'Choose what to check.',
    problem: `Describe the problem in a few words (at least ${MIN_PROBLEM} characters).`,
    limit: (n: number) => `At most ${n} characters.`,
    www: 'Enter a website address starting with https://',
    branza: 'Tell me what the company does.',
    wielkosc: 'Choose the company size.',
    imie: 'Enter your first name.',
    email: 'Enter a valid email address.',
    telefon: 'Enter a number, e.g. +48 600 100 200.',
    zgoda: 'Check the consent box.',
  },
} as const;

/** Zwraca błędy w języku strony (pl albo en), pod kluczem pola. Pusty obiekt oznacza zgłoszenie poprawne. */
export function blednePola(z: Zgloszenie, jezyk: 'pl' | 'en' = 'pl'): Bledy {
  const m = KOMUNIKATY[jezyk];
  const b: Bledy = {};
  const tekst = (n: keyof typeof LIMITY, v: string) => {
    if (v.length > LIMITY[n]) b[n] = m.limit(LIMITY[n]);
  };
  if (!RODZAJE.includes(z.typ)) b.typ = m.typ;
  const procesy = z.typ === 'procesy' || z.typ === 'oba';
  const strona = z.typ === 'strona' || z.typ === 'oba';
  if (procesy && z.problem.trim().length < MIN_PROBLEM) b.problem = m.problem;
  tekst('problem', z.problem);
  tekst('cel', z.cel);
  if (strona && !adresHttp(z.www.trim())) b.www = m.www;
  tekst('www', z.www);
  if (!z.branza.trim()) b.branza = m.branza;
  tekst('branza', z.branza);
  if (!WIELKOSCI.includes(z.wielkosc)) b.wielkosc = m.wielkosc;
  tekst('narzedzia', z.narzedzia);
  if (!z.imie.trim()) b.imie = m.imie;
  tekst('imie', z.imie);
  if (!EMAIL.test(z.email.trim())) b.email = m.email;
  tekst('email', z.email);
  if (z.telefon.trim() && !TELEFON.test(z.telefon.trim())) b.telefon = m.telefon;
  tekst('telefon', z.telefon);
  if (!z.zgoda) b.zgoda = m.zgoda;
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
